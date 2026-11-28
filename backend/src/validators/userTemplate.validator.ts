import { z } from 'zod';

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const adjustment = z.object({
  contentAlign: z.enum(['left', 'center', 'right']).optional(),
  horizontalPosition: z.number().min(0).max(100).optional(),
  textColor: color.optional(),
  variant: z.string().max(40).optional(), hidden: z.boolean().optional(), order: z.number().int().min(0).max(20).optional(),
  hiddenParts: z.array(z.string().max(40)).max(12).optional(), dx: z.number().min(-1080).max(1080).optional(), dy: z.number().min(-4000).max(4000).optional(),
  widthPct: z.number().min(0.2).max(1).optional(), heightPct: z.number().min(0.25).max(2).optional(),
  align: z.enum(['left', 'center', 'right']).optional(), fontScale: z.number().min(0.8).max(1.4).optional(),
  fontFamily: z.enum(['Inter', 'DM Sans', 'Space Grotesk', 'Playfair Display', 'Caveat', 'Bangers']).optional(),
}).strict();

export const userTemplateSnapshotSchema = z.object({
  kind: z.enum(['original', 'quote', 'thread', 'reply']).optional(),
  baseTemplateId: z.string().min(1).max(80),
  adjustments: z.record(z.string().max(80), adjustment).refine((items) => Object.keys(items).length <= 12, 'Too many element adjustments'),
  frameBackgroundColor: color.optional(), textColorOverride: color.optional(), cardColorOverride: color.optional(), cardRadius: z.number().min(0).max(64),
  cardPadding: z.number().min(32).max(96), backgroundImageBlur: z.number().min(0).max(40),
  cardBackgroundImageBlur: z.number().min(0).max(40), transparentCard: z.boolean().optional(), frameEnabled: z.boolean(),
}).strict();

export const createUserTemplateSchema = z.object({ body: z.object({ name: z.string().trim().min(1).max(48), snapshot: userTemplateSnapshotSchema }) });
export const updateUserTemplateSchema = z.object({ body: z.object({ snapshot: userTemplateSnapshotSchema }) });
