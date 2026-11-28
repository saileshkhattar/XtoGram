import { cardTemplates, counterpartTemplate } from './definations';
import type { CardTemplate, TweetType } from '../scene/types';
import type { ElementAdjustments } from '../scene/adjustments';

export const postTypePlural: Record<TweetType, string> = {
  original: 'standalone posts',
  quote: 'quote posts',
  thread: 'threads',
  reply: 'reply chains',
};

export type UserTemplateSnapshot = {
  kind?: TweetType;
  baseTemplateId: string;
  adjustments: ElementAdjustments;
  frameBackgroundColor?: string;
  textColorOverride?: string;
  cardColorOverride?: string;
  cardRadius: number;
  cardPadding: number;
  backgroundImageBlur: number;
  cardBackgroundImageBlur: number;
  transparentCard?: boolean;
  frameEnabled: boolean;
};

export type UserTemplate = {
  _id: string;
  name: string;
  snapshot: UserTemplateSnapshot;
  updatedAt: string;
};

export function savedKind(snapshot: UserTemplateSnapshot) {
  if (snapshot.kind) return snapshot.kind;
  if (snapshot.baseTemplateId.endsWith('-thread')) return 'thread';
  if (snapshot.baseTemplateId.endsWith('-reply')) return 'reply';
  if (snapshot.baseTemplateId.endsWith('-quote') && !['text-only-quote', 'photo-quote'].includes(snapshot.baseTemplateId)) return 'quote';
  return 'original';
}

export function templateChoices(saved: UserTemplate[], builtIns: CardTemplate[], kind: TweetType) {
  const choices: { key: string; template: CardTemplate; saved?: UserTemplate }[] = [];
  for (const item of saved) {
    if (savedKind(item.snapshot) !== kind) continue;
    const base = cardTemplates.find(t => t.id === item.snapshot.baseTemplateId);
    if (!base) continue;
    const compatible = base.appliesTo.includes(kind) ? base : counterpartTemplate(base, kind);
    const color = item.snapshot.textColorOverride;
    const palette = color ? { ...compatible.palette, textPrimary: color, textMuted: color } : compatible.palette;
    choices.push({ key: 'saved:' + item._id, saved: item, template: { ...compatible, name: item.name, palette } });
  }
  return choices.concat(builtIns.map(template => ({ key: template.id, template })));
}
