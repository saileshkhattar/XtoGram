import type { TweetFontFamily } from '../skia/fonts';

// User edits live independently from server data and template definitions.
// Keeping this serialisable makes it safe to retain through template/shape
// switches and gives the future AI/canvas editor one validation boundary.
export type ElementAdjustment = {
  contentAlign?: import('./types').ContentAlign;
  horizontalPosition?: number;
  textColor?: string;
  variant?: string;
  hidden?: boolean;
  order?: number;
  hiddenParts?: string[];
  dx?: number;
  dy?: number;
  widthPct?: number;
  heightPct?: number;
  align?: 'left' | 'center' | 'right';
  fontScale?: number;
  fontFamily?: TweetFontFamily;
  // Reserved for canvas mode. Advanced Editor v1 remains flow-only.
  placement?: 'flow' | 'absolute';
  absolute?: { x: number; y: number; w: number; h: number };
};

export function withTextColor(palette: import('./types').Palette, textColor?: string) {
  return textColor ? { ...palette, textPrimary: textColor, textMuted: textColor } : palette;
}

export type ElementAdjustments = Record<string, ElementAdjustment>;

export function isElementHidden(adjustments: ElementAdjustments | undefined, elementId: string): boolean {
  return adjustments?.[elementId]?.hidden === true;
}
