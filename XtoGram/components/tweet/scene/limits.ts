import type { PositionedElement } from './Layoutengine';
import type { ElementType } from './types';

export type Range = { min: number; max: number };

export const clamp = (value: number, range: Range) => Math.min(range.max, Math.max(range.min, value));

// Minimums are proportions of the element's real available flow width. They
// keep avatars, quote embeds, and text readable without hard-coding pixels.
export function widthPctLimits(type: ElementType): Range {
  const min = type === 'quoteEmbed' ? 0.58 : type === 'authorBlock' ? 0.5 : type === 'media' ? 0.45 : 0.42;
  return { min, max: 1 };
}

export const mediaHeightPctLimits = (): Range => ({ min: 0.5, max: 1.5 });
export const fontScaleLimits = (): Range => ({ min: 0.8, max: 1.4 });

// The layout entry already includes its current nudge. Reconstruct the flow
// rect first so a subsequent value is constrained against stable card bounds.
export function nudgeLimits(entry: PositionedElement, cardWidth: number, cardHeight: number, dx = 0, dy = 0): { x: Range; y: Range } {
  const flowX = entry.x - dx;
  const flowY = entry.y - dy;
  return {
    x: { min: -flowX, max: cardWidth - flowX - entry.width },
    y: { min: -flowY, max: cardHeight - flowY - entry.height },
  };
}
