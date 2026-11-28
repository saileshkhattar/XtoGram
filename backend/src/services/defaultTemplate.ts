import { Guest } from '../models/Guest.js';
import { User } from '../models/User.js';
import { UserTemplate } from '../models/UserTemplate.js';
import { AppError } from '../utils/appError.js';

const originals = ['dark-classic', 'light-classic', 'text-only-quote', 'photo-quote', 'no-engagement', 'minimal-compact'];
const families = ['folio', 'midnight', 'botanical', 'claret', 'blueprint'];
const fallback = { original: 'dark-classic', quote: 'folio-quote', thread: 'midnight-thread', reply: 'botanical-reply' };
type Kind = keyof typeof fallback;

function parseKind(value: unknown): Kind {
  if (value === undefined) return 'original';
  if (typeof value !== 'string' || !Object.hasOwn(fallback, value)) throw new AppError('Unknown post kind.');
  return value as Kind;
}

function matches(key: string, kind: Kind) {
  const [base, palette, ...extra] = key.split('~');
  if (extra.length || (palette !== undefined && !['dark', 'light', ...families].includes(palette))) return false;
  const layouts = { original: ['photo-lead', 'type-poster'], quote: ['pull-quote', 'split-quote'], reply: ['spotlight-reply', 'transcript-reply', 'dialogue-reply'], thread: ['chapter-thread', 'timeline-thread', 'numbered-thread'] };
  if (layouts[kind].includes(base)) return true;
  if (kind === 'original') return originals.includes(base);
  const bases = kind === 'quote' ? originals : originals.slice(0, 2);
  return [...bases, ...families].some(layout => base === layout + '-' + kind);
}

function snapshotMatches(snapshot: { kind?: string; baseTemplateId: string }, kind: Kind) {
  return snapshot.kind ? snapshot.kind === kind : matches(snapshot.baseTemplateId, kind);
}

export async function readDefaults(ownerId: string, guest: boolean) {
  const fields = 'defaultTemplate templateDefaults';
  const owner = guest ? await Guest.findById(ownerId).select(fields) : await User.findById(ownerId).select(fields);
  const kinds = Object.keys(fallback) as Kind[];
  const keys = kinds.map(kind => owner?.templateDefaults?.get(kind) ?? (kind === 'original' ? owner?.defaultTemplate : undefined));
  const ids = keys.flatMap(key => key && /^saved:[a-f0-9]{24}$/.test(key) ? [key.slice(6)] : []);
  const saved = !guest && ids.length ? await UserTemplate.find({ ownerId, _id: { $in: ids } }).select('snapshot').lean() : [];
  const result: Partial<Record<Kind, { key: string; snapshot?: typeof saved[number]['snapshot'] }>> = {};
  kinds.forEach((kind, i) => {
    const key = keys[i];
    const design = key && saved.find(t => 'saved:' + t._id === key);
    result[kind] = design && snapshotMatches(design.snapshot, kind) ? { key, snapshot: design.snapshot }
      : { key: key && matches(key, kind) ? key : fallback[kind] };
  });
  return result;
}

export async function readDefault(ownerId: string, guest: boolean, requestedKind?: unknown) {
  const kind = parseKind(requestedKind);
  return (await readDefaults(ownerId, guest))[kind];
}

export async function writeDefault(ownerId: string, guest: boolean, key: unknown, requestedKind?: unknown) {
  const kind = parseKind(requestedKind);
  if (typeof key !== 'string') throw new AppError('Choose a template.');
  if (!matches(key, kind)) {
    if (guest || !/^saved:[a-f0-9]{24}$/.test(key)) throw new AppError('Invalid template.');
    const saved = await UserTemplate.findOne({ _id: key.slice(6), ownerId }).select('snapshot').lean();
    if (!saved || !snapshotMatches(saved.snapshot, kind)) throw new AppError('Choose a saved template for this post kind.');
  }
  const update = { $set: { ['templateDefaults.' + kind]: key } };
  const result = guest ? await Guest.updateOne({ _id: ownerId }, update) : await User.updateOne({ _id: ownerId }, update);
  if (!result.matchedCount) throw new AppError('Account not found.', 404);
}
