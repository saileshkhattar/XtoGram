import { darkPalette, lightPalette } from "./palletes";
import { AUTHOR_TO_TEXT_GAP, TEXT_TO_MEDIA_GAP, MEDIA_TO_ENGAGEMENT_GAP,  } from "../skia/layout";
import type { CardTemplate, CardElement, TweetType } from "../scene/types";


// Reproduces today's original hardcoded card exactly — this is the
// regression-parity check for the whole scene refactor.
export const darkClassicTemplate: CardTemplate = {
  id: "dark-classic",
  name: "Dark Classic",
  appliesTo: ["original"],
  palette: darkPalette,
  elements: [
    { id: "author", type: "authorBlock", variant: "default" },
    { id: "body", type: "bodyText", variant: "default", gapBefore: AUTHOR_TO_TEXT_GAP },
    { id: "media", type: "media", variant: "default", gapBefore: TEXT_TO_MEDIA_GAP },
    { id: "engagement", type: "engagementRow", variant: "default", gapBefore: MEDIA_TO_ENGAGEMENT_GAP },
  ],
};

// Same structure and gaps as Dark Classic, only the palette differs —
// this is the whole point of separating structure from color.
export const lightClassicTemplate: CardTemplate = {
  id: "light-classic",
  name: "Light Classic",
  appliesTo: ["original"],
  palette: lightPalette,
  elements: [
    { id: "author", type: "authorBlock", variant: "default" },
    { id: "body", type: "bodyText", variant: "default", gapBefore: AUTHOR_TO_TEXT_GAP },
    { id: "media", type: "media", variant: "default", gapBefore: TEXT_TO_MEDIA_GAP },
    { id: "engagement", type: "engagementRow", variant: "default", gapBefore: MEDIA_TO_ENGAGEMENT_GAP },
  ],
};

// Minimalist, centered, no media or metrics — for text-heavy quote-style
// tweets. Media/engagement elements are omitted entirely rather than set
// to visible: false, since this template never shows them regardless of
// what the tweet contains.
export const textOnlyQuoteTemplate: CardTemplate = {
  id: "text-only-quote",
  name: "Text-only Quote",
  appliesTo: ["original"],
  palette: darkPalette,
  elements: [
    { id: "author", type: "authorBlock", variant: "stacked" },
    { id: "body", type: "bodyText", variant: "quote", gapBefore: 40 },
  ],
};

// A familiar Instagram quote treatment: the user adds one photo as the card
// backdrop, while the tweet is centered over a restrained scrim. It is kept
// intentionally narrow in scope instead of making arbitrary photo layering
// available to every card template.
export const photoQuoteTemplate: CardTemplate = {
  id: "photo-quote",
  name: "Photo Quote",
  appliesTo: ["original"],
  palette: darkPalette,
  minHeight: 1350, // 4:5 at the 1080px card width.
  verticalAlign: "center",
  photoBackdrop: true,
  elements: [
    { id: "author", type: "authorBlock", variant: "default" },
    { id: "body", type: "bodyText", variant: "quote", gapBefore: AUTHOR_TO_TEXT_GAP },
  ],
};

// Same as Dark Classic minus the engagement row — a quick example of how
// cheap a new template is once the variants already exist: this one is
// just Dark Classic's element list with one line removed.
export const noEngagementTemplate: CardTemplate = {
  id: "no-engagement",
  name: "No Engagement",
  appliesTo: ["original"],
  palette: darkPalette,
  elements: [
    { id: "author", type: "authorBlock", variant: "default" },
    { id: "body", type: "bodyText", variant: "default", gapBefore: AUTHOR_TO_TEXT_GAP },
    { id: "media", type: "media", variant: "default", gapBefore: TEXT_TO_MEDIA_GAP },
  ],
};

export const minimalCompactTemplate: CardTemplate = {
  id: "minimal-compact",
  name: "Minimal Compact",
  appliesTo: ["original"],
  palette: lightPalette,
  elements: [
    { id: "author", type: "authorBlock", variant: "compact" },
    { id: "body", type: "bodyText", variant: "default", gapBefore: 24 },
    { id: "media", type: "media", variant: "framed", gapBefore: TEXT_TO_MEDIA_GAP },
    { id: "engagement", type: "engagementRow", variant: "minimal", gapBefore: MEDIA_TO_ENGAGEMENT_GAP },
  ],
};


// A quote version of any template: identical look, plus the embed before the engagement row.
function withQuoteEmbed(base: CardTemplate): CardTemplate {
  const embed: CardElement = {
    id: "quote", type: "quoteEmbed", variant: "default",
    dataBinding: "quotedTweet", gapBefore: TEXT_TO_MEDIA_GAP,
  };
  const engagementAt = base.elements.findIndex((e) => e.type === "engagementRow");
  const at = engagementAt === -1 ? base.elements.length : engagementAt;
  return {
    ...base,
    id: `${base.id}-quote`,
    appliesTo: ["quote"],
    elements: [...base.elements.slice(0, at), embed, ...base.elements.slice(at)],
  };
}

// Shared editorial families use the same ink, surface and accent in each format.
const families = [
  { id: 'folio', name: 'Folio', surface: '#F5F0E5', ink: '#292820', muted: '#625E52', accent: '#96613B', font: 'Playfair Display', author: 'compact', media: 'default' },
  { id: 'midnight', name: 'Midnight', surface: '#152238', ink: '#F0F5FF', muted: '#A6B7CF', accent: '#84B8FF', font: 'Space Grotesk', author: 'compact', media: 'framed' },
  { id: 'botanical', name: 'Botanical', surface: '#E4EFE5', ink: '#19382B', muted: '#45664F', accent: '#39775B', font: 'DM Sans', author: 'default', media: 'default' },
  { id: 'claret', name: 'Claret', surface: '#432637', ink: '#FFF1EC', muted: '#E0B7C6', accent: '#EAAE91', font: 'Playfair Display', author: 'compact', media: 'framed' },
  { id: 'blueprint', name: 'Blueprint', surface: '#E4EEFA', ink: '#192D4C', muted: '#496381', accent: '#346294', font: 'Space Grotesk', author: 'compact', media: 'fullBleed' },
] as const;

function conversationTemplate(id: string, name: string, palette: CardTemplate['palette'], shape: TweetType,
  author = 'compact', media = 'default', bodyFont: CardTemplate['bodyFont'] = 'DM Sans'): CardTemplate {
  return {
    id, name, palette, appliesTo: [shape], bodyFont,
    elements: [
      { id: 'author', type: 'authorBlock', variant: author },
      { id: 'body', type: 'bodyText', variant: 'default', gapBefore: 8 },
      { id: 'media', type: 'media', variant: media, gapBefore: 20 },
      { id: 'quote', type: 'quoteEmbed', variant: 'default', dataBinding: 'quotedTweet', gapBefore: 20 },
    ],
  };
}

const editorialTemplates = (['quote', 'thread', 'reply'] as const).flatMap(shape =>
  families.map(f => conversationTemplate(f.id + '-' + shape, f.name, {
    background: f.surface, cardSurface: f.surface, textPrimary: f.ink, textSecondary: f.ink,
    textMuted: f.muted, icon: f.muted, accent: f.accent,
  }, shape, f.author, f.media, f.font))
);
const conversationTemplates = (['thread', 'reply'] as const).flatMap(shape => [
  conversationTemplate('dark-classic-' + shape, 'Dark Classic', darkPalette, shape),
  conversationTemplate('light-classic-' + shape, 'Light Classic', lightPalette, shape),
]);

const singleTemplates: CardTemplate[] = [
  darkClassicTemplate,
  lightClassicTemplate,
  textOnlyQuoteTemplate,
  photoQuoteTemplate,
  noEngagementTemplate,
  minimalCompactTemplate,
];



export function getTemplatesForShape(shape: TweetType): CardTemplate[] {
  const exact = cardTemplates.filter((t) => t.appliesTo.includes(shape));
  return exact.length > 0 ? exact : cardTemplates.filter((t) => t.appliesTo.includes("original"));
}


export function counterpartTemplate(current: CardTemplate, shape: TweetType): CardTemplate {
  const available = getTemplatesForShape(shape);
const baseId = current.id.replace(/-(quote|thread|reply)$/, "");
return available.find((t) => t.id === baseId || t.id === `${baseId}-quote` || t.id === `${baseId}-${shape}`) ?? available[0];
}


const existingTemplates: CardTemplate[] = [
  ...singleTemplates,
  ...singleTemplates.map(withQuoteEmbed),
  ...conversationTemplates,
  ...editorialTemplates,
];

export const colorVariants = [
  { id: 'dark', name: 'Dark', palette: darkPalette },
  { id: 'light', name: 'Light', palette: lightPalette },
  ...families.map(f => ({ id: f.id, name: f.name, palette: editorialTemplates.find(t => t.id === f.id + '-quote')!.palette })),
];

const body: CardElement = { id: 'body', type: 'bodyText', variant: 'default', gapBefore: 18 };
const media: CardElement = { id: 'media', type: 'media', variant: 'default', gapBefore: 20 };
const author: CardElement = { id: 'author', type: 'authorBlock', variant: 'compact', gapBefore: 20 };
const embed: CardElement = { id: 'quote', type: 'quoteEmbed', variant: 'default', dataBinding: 'quotedTweet', gapBefore: 20 };

function design(id: string, name: string, kind: TweetType, elements: CardElement[]): CardTemplate {
  return { id, name, appliesTo: [kind], elements, palette: darkPalette };
}

const newLayouts = [
  design('photo-lead', 'Photo Lead', 'original', [{ ...media, edgeToEdge: true }, body, author]),
  design('type-poster', 'Type Poster', 'original', [{ ...body, variant: 'quote' }, author, media]),
  design('pull-quote', 'Pull Quote', 'quote', [
    { ...body, id: 'quotation', dataBinding: 'quotedTweet', variant: 'quote' },
    { ...author, id: 'attribution', dataBinding: 'quotedTweet', variant: 'attribution' },
    { ...media, id: 'quoted-media', dataBinding: 'quotedTweet' },
    author, body, media,
  ]),
  design('split-quote', 'Split', 'quote', [embed, author, { ...body, variant: 'quote' }, media]),
  { ...design('timeline-thread', 'Timeline', 'thread', [
    author, { ...body, inset: 100 }, { ...media, inset: 100 }, { ...embed, inset: 100 },
  ]), rail: true },
  design('numbered-thread', 'Numbered Essay', 'thread', [
    author, { ...body, id: 'number', variant: 'chapter' }, body, media, embed,
  ]),
  design('dialogue-reply', 'Dialogue', 'reply', [author, body, media, embed]),
  design('transcript-reply', 'Transcript', 'reply', [{ ...author, variant: 'speaker' }, body, media, embed]),
  design('spotlight-reply', 'Reply Spotlight', 'reply', [
    { ...body, id: 'context', dataBinding: 'parentTweet', variant: 'excerpt' },
    { ...body, variant: 'quote' }, author, media, embed,
  ]),
  design('chapter-thread', 'Chapter Cards', 'thread', [
    { ...body, id: 'chapter', variant: 'chapter' }, media, body, author, embed,
  ]),
];

function originalColor(t: CardTemplate) {
  if (t.palette === lightPalette) return 'light';
  return families.find(f => f.surface === t.palette.cardSurface)?.id ?? 'dark';
}

const bases = [...existingTemplates, ...newLayouts];
export function layoutId(id: string) {
  return id.split('~')[0].replace(/^light-classic/, 'dark-classic');
}

const layoutNames: Record<string, string> = {
  'dark-classic': 'Classic', 'light-classic': 'Classic', folio: 'Serif Column', midnight: 'Framed Column',
  botanical: 'Byline', claret: 'Serif Frame', blueprint: 'Full Bleed',
};
for (const base of bases) {
  const family = base.id.replace(/-(reply|thread|quote)$/, '');
  base.name = layoutNames[base.id] ?? layoutNames[family] ?? base.name;
}
export const cardTemplates = [...bases];
for (const base of bases.filter(t => layoutId(t.id) === t.id)) {
  for (const color of colorVariants) {
    if (originalColor(base) === color.id || (base.id.startsWith('dark-classic') && color.id === 'light')) continue;
    cardTemplates.push({ ...base, id: base.id + '~' + color.id, palette: color.palette });
  }
}

export function paletteId(template: CardTemplate) {
  return template.id.split('~')[1] ?? originalColor(template);
}

export function withPalette(base: CardTemplate, color: string) {
  const id = layoutId(base.id);
  return cardTemplates.find(t => layoutId(t.id) === id && paletteId(t) === color) ?? base;
}

export function layoutChoices(kind: TweetType, color: string) {
  return bases.filter(t => t.appliesTo.includes(kind) && layoutId(t.id) === t.id)
    .map(t => withPalette(t, color));
}
