import { CARD_WIDTH, PADDING } from "../skia/layout";
import { elementRegistry } from "./registry";
import type { CardElement, CardTemplate, ElementVariantProps, ElementType } from "./types";
import { type Tweet } from "../../../types/tweet";
import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { isElementHidden, type ElementAdjustments } from './adjustments';
import { clamp, fontScaleLimits, mediaHeightPctLimits, nudgeLimits, widthPctLimits } from './limits';
import { FONT_FAMILY, type TweetFontFamily } from '../skia/fonts';

const DEFAULT_GAP = 28;

export type PositionedElement = {
  element: CardElement;
  x: number;
  y: number;
  width: number;
  height: number;
  data: Tweet;
  contentAlign?: ElementVariantProps['contentAlign'];
  contentOffset?: number;
  horizontalRange?: { min: number; max: number };
  appliedDx?: number;
  appliedDy?: number;
  fontScale?: number;
  fontFamily?: TweetFontFamily;
  textColor?: string;
  hiddenParts?: string[];
};

export type ComputedLayout = {
  positioned: PositionedElement[];
  cardHeight: number;
};

function resolveData(tweet: Tweet, dataBinding?: string): Tweet | null {
  if (!dataBinding) return tweet;
  return ((tweet as unknown as Record<string, unknown>)[dataBinding] as Tweet | null) ?? null;
}

type ComputeArgs = {
  tweet: Tweet;
  template: CardTemplate;
  fontMgr: SkTypefaceFontProvider;
  cardPadding?: number;
  cardWidth?: number;           
  bare?: boolean;               
  skipTypes?: ElementType[];  
  mediaMaxHeight?: number;  
  adjustments?: ElementAdjustments;
};

export function computeElementLayout({ tweet, template, fontMgr, cardPadding, cardWidth, bare, skipTypes, mediaMaxHeight, adjustments }: ComputeArgs): ComputedLayout {
  const padding = cardPadding ?? PADDING;
  const width = cardWidth ?? CARD_WIDTH;
  const dialogueInset = tweet.dialogueSide ? width * 0.14 : 0;
  const contentWidth = width - padding * 2 - dialogueInset;     // replaces the existing contentWidth line

  const visibleElements = template.elements
    .map((element, index) => ({ element, index, order: adjustments?.[element.id]?.order ?? index }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ element }) => element)
    .filter((element) => element.visible !== false && !isElementHidden(adjustments, element.id) && !skipTypes?.includes(element.type));
  const positioned: PositionedElement[] = [];
  let flowY = bare ? 0 : padding;
  let flowElementCount = 0;

  for (const baseElement of visibleElements) {
    const requestedVariant = adjustments?.[baseElement.id]?.variant;
    // An override is deliberately ignored if the new template does not
    // support it. This lets adjustments survive shape/template switches
    // without making the card disappear.
    const element = requestedVariant && elementRegistry[baseElement.type][requestedVariant]
      ? { ...baseElement, variant: requestedVariant }
      : baseElement;
    const variant = elementRegistry[element.type][element.variant];
    if (!variant) continue; 
    const adjustment = adjustments?.[element.id];

    const contentAlign = adjustment?.contentAlign;
    const data = resolveData(tweet, element.dataBinding);

    if (!data) continue;

    if (element.position) {
      positioned.push({
        element,
        contentAlign,
        contentOffset: contentAlign && variant.contentWidth ? Math.max(0, element.position.width - variant.contentWidth({ data, width: element.position.width, palette: template.palette, fontMgr, hiddenParts: adjustment?.hiddenParts })) * (contentAlign === 'right' ? 1 : contentAlign === 'center' ? 0.5 : 0) : 0,
        x: element.position.x,
        y: element.position.y,
        width: element.position.width,
        height: element.position.height,
        data,
        fontScale: clamp(adjustment?.fontScale ?? 1, fontScaleLimits()),
        fontFamily: element.type === 'bodyText' ? adjustment?.fontFamily ?? template.bodyFont ?? FONT_FAMILY : undefined,
        textColor: adjustment?.textColor,
        hiddenParts: adjustment?.hiddenParts,
      });
      continue;
    }

    const inset = element.inset ?? 0;
    const flowX = (element.edgeToEdge ? 0 : padding) + inset + (tweet.dialogueSide === 'right' ? dialogueInset : 0);
    const availableWidth = (element.edgeToEdge ? width : contentWidth) - inset;
    const widthPct = clamp(adjustment?.widthPct ?? 1, widthPctLimits(element.type));
    const elementWidth = availableWidth * widthPct;
    const align = adjustment?.align ?? 'left';
    const elementX = align === 'right' ? flowX + availableWidth - elementWidth : align === 'center' ? flowX + (availableWidth - elementWidth) / 2 : flowX;

    const variantProps: ElementVariantProps = {
      data,
      width: elementWidth,
      palette: template.palette,
      style: element.style,
      fontMgr,
      fontScale: clamp(adjustment?.fontScale ?? 1, fontScaleLimits()),
      fontFamily: element.type === 'bodyText' ? adjustment?.fontFamily ?? template.bodyFont ?? FONT_FAMILY : undefined,
      hiddenParts: adjustment?.hiddenParts,
    };

    const measured = variant.measure(variantProps);
    const adjustedHeight = element.type === 'media'
      ? measured * clamp(adjustment?.heightPct ?? 1, mediaHeightPctLimits())
      : measured;
    const height = element.type === 'media' && mediaMaxHeight ? Math.min(adjustedHeight, mediaMaxHeight) : adjustedHeight;

    if (height <= 0) continue;

    const gap = flowElementCount > 0 ? (element.gapBefore ?? DEFAULT_GAP) : 0;
    flowY += gap;
    const freeWidth = availableWidth - elementWidth;
    const legacyX = clamp(elementX + (adjustment?.dx ?? 0), { min: 0, max: width - elementWidth });
    const horizontalRange = { min: Math.min(flowX, legacyX), max: Math.max(flowX + freeWidth, legacyX) };
    const contentOffset = contentAlign && variant.contentWidth
      ? Math.max(0, elementWidth - variant.contentWidth(variantProps)) * (contentAlign === 'right' ? 1 : contentAlign === 'center' ? 0.5 : 0)
      : 0;
    positioned.push({ element, horizontalRange, contentAlign, contentOffset, x: elementX, y: flowY, width: elementWidth, height, data, textColor: adjustment?.textColor, fontScale: variantProps.fontScale, fontFamily: variantProps.fontFamily, hiddenParts: variantProps.hiddenParts });
    flowY += height;
    flowElementCount += 1;
  }

  const positionedBottom = positioned.reduce((bottom, entry) => Math.max(bottom, entry.y + entry.height), 0);

  const cardHeight = bare
    ? Math.max(flowY, positionedBottom)
    : Math.max(flowY + padding, positionedBottom + padding, padding * 2 + 180, template.minHeight ?? 0);
  const contentTop = positioned.reduce((top, entry) => Math.min(top, entry.y), cardHeight);
  const contentHeight = Math.max(0, positionedBottom - contentTop);
  const verticalOffset = !bare && template.verticalAlign === 'center'
    ? Math.max(0, (cardHeight - contentHeight) / 2 - contentTop)
    : 0;
  const verticallyPlaced = positioned.map((entry) => ({ ...entry, y: entry.y + verticalOffset }));
  const nudged = verticallyPlaced.map((entry) => {
    const adjustment = adjustments?.[entry.element.id];
    const limits = nudgeLimits(entry, width, cardHeight);
    const normalizedX = entry.horizontalRange && adjustment?.horizontalPosition !== undefined
      ? entry.horizontalRange.min + (entry.horizontalRange.max - entry.horizontalRange.min) * clamp(adjustment.horizontalPosition, { min: 0, max: 100 }) / 100
      : undefined;
    const appliedDx = normalizedX !== undefined ? normalizedX - entry.x : clamp(adjustment?.dx ?? 0, limits.x);
    const appliedDy = clamp(adjustment?.dy ?? 0, limits.y);
    return {
      ...entry, appliedDx, appliedDy,
      x: entry.x + appliedDx,
      y: entry.y + appliedDy,
    };
  });
  return { positioned: nudged, cardHeight };
}
