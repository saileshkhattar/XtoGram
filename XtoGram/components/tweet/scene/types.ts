import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { type Tweet } from "../../../types/tweet";
import type { TweetFontFamily } from '../skia/fonts';

export type ContentAlign = 'left' | 'center' | 'right';

export type ElementType = "authorBlock" | "bodyText" | "media" | "engagementRow" | "quoteEmbed";

export type Palette = {
  background: string;
  cardSurface: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  icon: string;
  accent: string;
};

export type ElementPosition = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ElementStyleOverrides = {
  color?: string;
  opacity?: number;
};

export type CardElement = {
  id: string;
  type: ElementType;
  variant: string;
  dataBinding?: string;
  gapBefore?: number;
  visible?: boolean;
  edgeToEdge?: boolean;
  position?: ElementPosition;
  style?: ElementStyleOverrides;
  inset?: number;
};

export type TweetType = "original" | "quote" | "reply" | "thread";

export type CardTemplate = {
  id: string;
  name: string;
  thumbnailUri?: string;
  appliesTo: TweetType[];
  palette: Palette;
  elements: CardElement[];
  bodyFont?: TweetFontFamily;
  rail?: boolean;
  // Used by immersive templates such as Photo Quote. Keeping these on the
  // template makes their fit rules consistent in previews and exports.
  minHeight?: number;
  verticalAlign?: 'top' | 'center';
  photoBackdrop?: boolean;
};

export type ElementVariantProps = {
  data: Tweet;
  width: number;
  palette: Palette;
  style?: ElementStyleOverrides;
  fontMgr: SkTypefaceFontProvider;
  fontScale?: number;
  fontFamily?: TweetFontFamily;
  contentAlign?: ContentAlign;
  hiddenParts?: string[];
};

export type ElementRenderProps = ElementVariantProps & {
  x: number;
  y: number;
  height?: number;
};

export type ElementVariant = {
  contentWidth?: (props: ElementVariantProps) => number;
  measure: (props: ElementVariantProps) => number;
  Render: (props: ElementRenderProps) => React.ReactNode;
  parts?: { id: string; label: string }[];
};

export type ElementRegistry = Record<ElementType, Record<string, ElementVariant>>;
