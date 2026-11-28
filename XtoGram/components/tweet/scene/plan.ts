import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { computeStack, getNodeRoles, type StackItem } from "./stack";
import type { CardTemplate } from "./types";
import type { Tweet } from "../../../types/tweet";
import { splitTweetForPages } from "./split";
import type { ElementAdjustments } from './adjustments';
export const MEDIA_MAX_HEIGHT = 700;      // keeps a tall photo from filling a whole page

export const PAGE_WIDTH = 1080;
export const PAGE_HEIGHT = 1350;          // 4:5
export const FIT_AUTO = 0.8;              // at or above: one card automatically
export const FIT_FLOOR = 0.6;             // below: "fit on one page" is not offered
const FIT_STEPS = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];

export type Page = { items: StackItem[]; scale: number; contentHeight: number, railTop?: boolean; railBottom?: boolean; };  // contentHeight in layout units
export type PlanMode = "one" | "option" | "series";
export type PagePlan = {
  mode: PlanMode;               // one: single card; option: series by default, one page offered; series: no one-page option
  fitScale: number | null;      // largest scale at which everything fits one page, null if below the floor
  onePage: Page | null;
  series: Page[];               // one page per node
};

type PlanArgs = { nodes: Tweet[]; template: CardTemplate; fontMgr: SkTypefaceFontProvider; cardPadding?: number; adjustments?: ElementAdjustments };

function chapterLabel(index: number, total: number) {
  return [index + 1, total].map(n => String(n).padStart(2, '0')).join(' / ');
}

export function presentationNodes(nodes: Tweet[], template: CardTemplate): Tweet[] {
  const layout = template.id.split('~')[0];
  if (layout === 'chapter-thread' || layout === 'numbered-thread') {
    return nodes.map((n, i) => ({ ...n, chapterLabel: chapterLabel(i, nodes.length) }));
  }
  if (layout === 'spotlight-reply') {
    const byId = new Map(nodes.map(n => [n.id, n]));
    return nodes.map(n => ({ ...n, parentTweet: (n.inReplyToId && byId.get(n.inReplyToId)) || n.parentTweet }));
  }
  if (layout === 'dialogue-reply') {
    const speakers = [...new Set(nodes.map(n => n.author.handle.toLowerCase()))];
    return nodes.map(n => ({ ...n, dialogueSide: speakers.indexOf(n.author.handle.toLowerCase()) % 2 === 1 ? 'right' : 'left' }));
  }
  return nodes;
}

export function planPages(input: PlanArgs): PagePlan {
  const args = { ...input, nodes: presentationNodes(input.nodes, input.template) };
  // Lay out at a wider virtual width (1080 / scale), then draw shrunk: the page stays edge to edge.
  let fitScale: number | null = null;
  let onePage: Page | null = null;
  const stackRoles = getNodeRoles(args.nodes, "stack", !!args.template.rail)
  for (const s of FIT_STEPS) {
    const stack = computeStack({ ...args, roles: stackRoles, cardWidth: PAGE_WIDTH / s });
    if (stack.height <= PAGE_HEIGHT / s) {
      fitScale = s;
      onePage = { items: stack.items, scale: s, contentHeight: stack.height };
      break;
    }
  }

  const lastIndex = args.nodes.length - 1;
  const series: Page[] = args.nodes.flatMap((tweet, i) =>
    splitTweetForPages({
      tweet,
      showEngagement: i === lastIndex,
      template: args.template,
      fontMgr: args.fontMgr,
      cardPadding: args.cardPadding,
      pageWidth: PAGE_WIDTH,
      pageHeight: PAGE_HEIGHT,
      mediaMaxHeight: MEDIA_MAX_HEIGHT,
      adjustments: args.adjustments,
    }).map((part): Page => {
      const stack = computeStack({
        nodes: [part.tweet],
        roles: [{ showAuthor: true, showEngagement: part.showEngagement }],
        template: args.template,
        fontMgr: args.fontMgr,
        cardPadding: args.cardPadding,
        cardWidth: PAGE_WIDTH,
        mediaMaxHeight: MEDIA_MAX_HEIGHT,
        adjustments: args.adjustments,
      });
      return { items: stack.items, scale: 1, contentHeight: stack.height };
    }),
  );

  if (args.template.id.startsWith('chapter-thread')) {
    series.forEach((page, index) => {
      for (const item of page.items) {
        const marker = item.layout.positioned.find(p => p.element.id === 'chapter');
        if (marker) marker.data = { ...marker.data, chapterLabel: chapterLabel(index, series.length) };
      }
    });
  }
  if (args.template.rail) {
  series.forEach((p, i) => {
    p.railTop = i > 0;                       
    p.railBottom = i < series.length - 1;    
  });
}

  const mode: PlanMode = fitScale === null ? "series" : fitScale >= FIT_AUTO ? "one" : "option";
  return { mode, fitScale, onePage, series };
}
