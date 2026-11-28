import { Skia, TextAlign, type SkTypefaceFontProvider, type SkParagraph } from "@shopify/react-native-skia";
import { formatRelativeTime } from "./formatTime";
import { DEVANAGARI_FALLBACK_FAMILY, FONT_FAMILY, FONT_WEIGHT_BOLD, FONT_WEIGHT_REGULAR, type TweetFontFamily } from "./fonts";
import {
  FONT_SIZE_NAME,
  FONT_SIZE_HANDLE,
  FONT_SIZE_BODY,
  FONT_SIZE_QUOTE,
  LINE_HEIGHT_BODY,
  LINE_HEIGHT_QUOTE,
  NAME_HANDLE_GAP,
  MAX_BODY_TEXT_CHARS,
  EMBED_FONT_SIZE_BODY,
  EMBED_LINE_HEIGHT_BODY,
  EMBED_MAX_CHARS,
} from "./layout";

// All Skia paragraph building is centralized here as plain functions
// (not hooks/components) so a template can compute a full layout —
// every text block's height — in one pass via useMemo, before
// rendering anything. That's what lets later elements (media,
// engagement row) be positioned correctly without measure-then-render
// round trips.

function buildParagraph(
  fontMgr: SkTypefaceFontProvider,
  text: string,
  opts: { size: number; weight: number; color: string; maxWidth: number; height?: number; align?: TextAlign; fontFamily?: TweetFontFamily },
): SkParagraph {
  const builder = Skia.ParagraphBuilder.Make({ textAlign: opts.align ?? TextAlign.Left }, fontMgr);
  builder.pushStyle({
    color: Skia.Color(opts.color),
    fontSize: opts.size,
    // Keep the chosen display face for its supported glyphs, then fall back
    // to a real Devanagari font. Inter is the final Latin-safe fallback.
    fontFamilies: [opts.fontFamily ?? FONT_FAMILY, DEVANAGARI_FALLBACK_FAMILY, FONT_FAMILY],
    fontStyle: { weight: opts.weight },
    ...(opts.height ? { heightMultiplier: opts.height / opts.size } : {}),
  });
  builder.addText(text);
  const paragraph = builder.build();
  paragraph.layout(opts.maxWidth);
  return paragraph;
}

// Caps unusually long tweet bodies (X Premium posts can run up to 25,000
// characters) so the card can't grow unboundedly tall. Free-tier tweets
// (280 chars) are always well under maxChars and are returned unchanged.
// Cuts at the last word boundary rather than mid-word, unless there's no
// reasonable break point nearby, in which case it falls back to a hard cut.
function truncateBodyText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

export interface AuthorRowLayout {
  nameParagraph: SkParagraph;
  subParagraph: SkParagraph;
  nameWidth: number;
  nameHeight: number;
  subHeight: number;
  totalHeight: number;
}

// colors defaults to the original hardcoded values so any existing caller
// (e.g. the now-legacy RegularCard.tsx) keeps rendering identically without
// passing this param.
export function buildAuthorRowLayout(
  fontMgr: SkTypefaceFontProvider,
  name: string,
  handle: string,
  createdAt: string,
  maxWidth: number,
  colors: { name: string; sub: string } = { name: "#F0EEF8", sub: "#6B6880" },
): AuthorRowLayout {
  const nameParagraph = buildParagraph(fontMgr, name, {
    size: FONT_SIZE_NAME,
    weight: FONT_WEIGHT_BOLD,
    color: colors.name,
    maxWidth,
  });

  const subText = `@${handle.replace(/^@/, "")} · ${formatRelativeTime(createdAt)}`;
  const subParagraph = buildParagraph(fontMgr, subText, {
    size: FONT_SIZE_HANDLE,
    weight: FONT_WEIGHT_REGULAR,
    color: colors.sub,
    maxWidth,
  });

  const nameHeight = nameParagraph.getHeight();
  const subHeight = subParagraph.getHeight();

  return {
    nameParagraph,
    subParagraph,
    nameWidth: nameParagraph.getLongestLine(),
    nameHeight,
    subHeight,
    totalHeight: nameHeight + NAME_HANDLE_GAP + subHeight,
  };
}

export interface BodyTextLayout {
  paragraph: SkParagraph;
  height: number;
}

export function paragraphAlignment(align?: import('../scene/types').ContentAlign) {
  if (align === undefined) return undefined;
  return { left: TextAlign.Left, center: TextAlign.Center, right: TextAlign.Right }[align];
}

export function buildBodyTextLayout(
  fontMgr: SkTypefaceFontProvider,
  text: string,
  maxWidth: number,
  color: string = "#F0EEF8",
  fontScale: number = 1,
  fontFamily: TweetFontFamily = FONT_FAMILY,
  contentAlign?: import('../scene/types').ContentAlign,
): BodyTextLayout {
  const paragraph = buildParagraph(fontMgr, truncateBodyText(text, MAX_BODY_TEXT_CHARS), {
    size: FONT_SIZE_BODY * fontScale,
    weight: FONT_WEIGHT_REGULAR,
    color,
    maxWidth,
    align: paragraphAlignment(contentAlign),
    height: LINE_HEIGHT_BODY * fontScale,
    fontFamily,
  });
  return { paragraph, height: paragraph.getHeight() };
}

// bodyText.quote — larger, centered body text. A separate function rather
// than an option on buildBodyTextLayout because it's a genuinely different
// typographic treatment (size, line height, and alignment all change
// together), not a tweak of the default.
export function buildQuoteTextLayout(
  fontMgr: SkTypefaceFontProvider,
  text: string,
  maxWidth: number,
  color: string = "#F0EEF8",
  fontScale: number = 1,
  fontFamily: TweetFontFamily = FONT_FAMILY,
  contentAlign?: import('../scene/types').ContentAlign,
): BodyTextLayout {
  const paragraph = buildParagraph(fontMgr, truncateBodyText(text, MAX_BODY_TEXT_CHARS), {
    size: FONT_SIZE_QUOTE * fontScale,
    weight: FONT_WEIGHT_REGULAR,
    color,
    maxWidth,
    height: LINE_HEIGHT_QUOTE * fontScale,
    align: paragraphAlignment(contentAlign) ?? TextAlign.Center,
    fontFamily,
  });
  return { paragraph, height: paragraph.getHeight() };
}

export function buildSimpleParagraph(
  fontMgr: SkTypefaceFontProvider,
  text: string,
  opts: { size: number; weight: number; color: string; maxWidth: number; align?: TextAlign },
): { paragraph: SkParagraph; height: number; width: number } {
  const paragraph = buildParagraph(fontMgr, text, opts);
  return { paragraph, height: paragraph.getHeight(), width: paragraph.getLongestLine() };
}


// Smaller body text for text inside a quote embed.
export function buildEmbedTextLayout(
  fontMgr: SkTypefaceFontProvider,
  text: string,
  maxWidth: number,
  color: string = "#F0EEF8",
): BodyTextLayout {
  const paragraph = buildParagraph(fontMgr, truncateBodyText(text, EMBED_MAX_CHARS), {
    size: EMBED_FONT_SIZE_BODY,
    weight: FONT_WEIGHT_REGULAR,
    color,
    maxWidth,
    height: EMBED_LINE_HEIGHT_BODY,
  });
  return { paragraph, height: paragraph.getHeight() };
}

export { TextAlign };
