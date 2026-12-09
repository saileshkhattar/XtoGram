import { createContext, useCallback, useContext, useState, ReactNode, useMemo, useEffect, useRef } from 'react';
import { darkClassicTemplate } from '../components/tweet/templates/definations';
import { PADDING } from '../components/tweet/skia/layout';
import { CARD_WIDTH } from '../components/tweet/skia/layout';
import { MIN_ELEMENT_SIZE } from '../components/tweet/scene/elementConstraints';
import { Colors } from '../constants/theme';
import type { CardTemplate, ElementPosition } from '../components/tweet/scene/types';
import { trimQuoteDepth, getShape } from '../utils/conversation';
import type { ConversationResponse, Tweet } from '../types/tweet';
import { cardTemplates, getTemplatesForShape, counterpartTemplate } from '../components/tweet/templates/definations';
import { TweetType } from '../components/tweet/scene/types';
import { useTweetFonts } from '../components/tweet/skia/fonts';
import { planPages, type Page, type PagePlan } from '../components/tweet/scene/plan';
import { clearImageCache } from '../components/tweet/skia/imageCache';
import { applyOverrides, type Overrides, type TweetOverride } from '../utils/conversation';
import { frameColorFor } from '../utils/colors';
import type { ElementAdjustment, ElementAdjustments } from '../components/tweet/scene/adjustments';
import { LEGACY_FREEFORM_EDITOR_ENABLED } from '../components/tweet/editorAdvanced/legacyFeatureFlag';
import type { UserTemplateSnapshot } from '../components/tweet/templates/userTemplates';




type CardContextType = {
  tweet: Tweet | null;
  conversation: ConversationResponse | null;
  setConversation: (c: ConversationResponse | null) => void;
  selection: { start: number; end: number; quoteDepth: number } | null;
  setSelection: (s: { start: number; end: number; quoteDepth: number }) => void;
  isPlanning: boolean;
  visibleNodes: Tweet[];
  template: CardTemplate;
  setTemplate: (template: CardTemplate) => void;
  frameBackgroundColor: string;
  setFrameBackgroundColor: (color: string) => void;
  textColorOverride?: string;
  setTextColorOverride: (color: string | undefined) => void;
  cardColorOverride?: string;
  setCardColorOverride: (color: string | undefined) => void;
  cardRadius: number;
  setCardRadius: (value: number) => void;
  cardPadding: number;
  setCardPadding: (value: number) => void;
  backgroundImageUri?: string;
  setBackgroundImageUri: (uri: string | undefined) => void;
  cardBackgroundImageUri?: string;
  setCardBackgroundImageUri: (uri: string | undefined) => void;
  backgroundImageBlur: number;
  setBackgroundImageBlur: (value: number) => void;
  cardBackgroundImageBlur: number;
  setCardBackgroundImageBlur: (value: number) => void;
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  updateElementPosition: (id: string, position: ElementPosition) => void;
  deleteElement: (id: string) => void;
  setElementVariant: (id: string, variant: string) => void;
  shape: TweetType;
  isMulti: boolean;                       
  plan: PagePlan | null;
  pages: Page[];                          
  layoutChoice: 'auto' | 'one' | 'series';
  setLayoutChoice: (c: 'auto' | 'one' | 'series') => void;
  pageColor?: string;                     
  transparentCard: boolean;
  setTransparentCard: (value: boolean) => void;
  frameEnabled: boolean; 
  setFrameEnabled: (v: boolean) => void
  overrides: Overrides;
  setOverride: (id: string, o: TweetOverride) => void;
  resetOverride: (id: string) => void;
  adjustments: ElementAdjustments;
  setAdjust: (id: string, update: Partial<ElementAdjustment>) => void;
  resetAdjust: (id: string) => void;
  resetAllAdjustments: () => void;
  canUndoAdjustments: boolean;
  undoAdjustments: () => void;
  moveElement: (id: string, direction: -1 | 1) => void;
  captureTemplateSnapshot: () => UserTemplateSnapshot;
  applyTemplateSnapshot: (snapshot: UserTemplateSnapshot) => boolean;
  hasTemplateChanges: boolean;
};

const CardContext = createContext<CardContextType | null>(null);

export function CardProvider({ children }: { children: ReactNode }) {
const [conversation, setConversationState] = useState<ConversationResponse | null>(null);
const [layoutChoice, setLayoutChoice] = useState<'auto' | 'one' | 'series'>('auto');
const [selection, setSelectionState] = useState<{ start: number; end: number; quoteDepth: number } | null>(null);
const [isPlanning, setIsPlanning] = useState(false);
const planningFrames = useRef<number[]>([]);
const setSelection = useCallback((next: { start: number; end: number; quoteDepth: number }) => {
  planningFrames.current.forEach(cancelAnimationFrame);
  planningFrames.current = [];
  setIsPlanning(true);
  // Paint the guard first, then apply the potentially expensive re-plan. A
  // second frame keeps it up until the new derived pages have mounted.
  const first = requestAnimationFrame(() => {
    setSelectionState(next);
    const second = requestAnimationFrame(() => {
      planningFrames.current = [];
      setIsPlanning(false);
    });
    planningFrames.current.push(second);
  });
  planningFrames.current.push(first);
}, []);

const [overrides, setOverrides] = useState<Overrides>({});
const [adjustments, setAdjustments] = useState<ElementAdjustments>({});
const [adjustmentHistory, setAdjustmentHistory] = useState<ElementAdjustments[]>([]);


const setOverride = (id: string, o: TweetOverride) => setOverrides((prev) => ({ ...prev, [id]: o }));
const resetOverride = (id: string) =>
  setOverrides((prev) => { const { [id]: _removed, ...rest } = prev; return rest; });
const commitAdjustments = (update: (previous: ElementAdjustments) => ElementAdjustments) => {
  setAdjustments((previous) => {
    const next = update(previous);
    setAdjustmentHistory((history) => [...history, previous].slice(-30));
    return next;
  });
};
const setAdjust = (id: string, update: Partial<ElementAdjustment>) => {
  commitAdjustments((previous) => ({ ...previous, [id]: { ...previous[id], ...update } }));
};
const resetAdjust = (id: string) => {
  commitAdjustments((previous) => {
    const { [id]: _removed, ...rest } = previous;
    return rest;
  });
};
const resetAllAdjustments = () => commitAdjustments(() => ({}));
const undoAdjustments = () => {
  setAdjustmentHistory((history) => {
    const previous = history.at(-1);
    if (previous) setAdjustments(previous);
    return previous ? history.slice(0, -1) : history;
  });
};
const moveElement = (id: string, direction: -1 | 1) => {
  commitAdjustments((previous) => {
    const ordered = template.elements
      .map((element, index) => ({ element, index, order: previous[element.id]?.order ?? index }))
      .sort((a, b) => a.order - b.order || a.index - b.index);
    const from = ordered.findIndex((entry) => entry.element.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ordered.length) return previous;
    const swapped = [...ordered];
    [swapped[from], swapped[to]] = [swapped[to], swapped[from]];
    return swapped.reduce<ElementAdjustments>((next, entry, index) => ({ ...next, [entry.element.id]: { ...previous[entry.element.id], order: index } }), {});
  });
};



function applyDefault(c: ConversationResponse, targetShape: TweetType) {
    const preference = c.templateDefaults?.[targetShape] ?? c.defaultTemplate;
    const snapshot = preference?.snapshot;
    if (!snapshot || !applyTemplateSnapshot(snapshot, targetShape)) {
      const base = cardTemplates.find(t => t.id === preference?.key) ?? darkClassicTemplate;
      setTemplate(base.appliesTo.includes(targetShape) ? base : counterpartTemplate(base, targetShape));
      setFrameColorOverride(undefined);
      setTextColorOverride(undefined);
      setCardColorOverride(undefined);
      setCardRadiusOverride(undefined);
      setCardPadding(targetShape === 'original' ? PADDING : 44);
      setBackgroundImageUri(undefined);
      setCardBackgroundImageUri(undefined);
      setBackgroundImageBlur(0);
      setCardBackgroundImageBlur(0);
      setFrame({ enabled: true, transparent: true });
      setSelectedElementId(null);
    }
}

const setConversation = (c: ConversationResponse | null) => {
  clearImageCache();
  setOverrides({});
  setAdjustments({});
  setAdjustmentHistory([]);
  if (c) {
    const nodes = c.nodes.slice(c.defaultRange.start, c.defaultRange.end + 1)
      .map(node => trimQuoteDepth(node, Math.min(1, c.limits.quoteDepth)));
    const targetShape = getShape(nodes);
    applyDefault(c, targetShape);
  }
  setConversationState(c);
  setLayoutChoice('auto');
  // Default selection: the server's suggested range, level-1 quote only (tier permitting).
  setSelectionState(c ? { ...c.defaultRange, quoteDepth: Math.min(1, c.limits.quoteDepth) } : null);
};

  const visibleNodes = useMemo(() => {
    if (!conversation || !selection) return [];
    return conversation.nodes
      .slice(selection.start, selection.end + 1)
      .map((n) => trimQuoteDepth(applyOverrides(n, overrides), selection.quoteDepth));
  }, [conversation, selection, overrides]);

// Until the pager exists (later steps), every card still renders the pasted tweet only.
  const tweet = useMemo<Tweet | null>(() => {
    if (!conversation || !selection) return null;
   return trimQuoteDepth(applyOverrides(conversation.nodes[conversation.focusIndex], overrides), selection.quoteDepth);
  }, [conversation, selection, overrides]);

  const shape = useMemo(() => getShape(visibleNodes), [visibleNodes]);



  const [template, setTemplate] = useState<CardTemplate>(darkClassicTemplate);

  const previousShape = useRef<{conversation: ConversationResponse | null; shape: TweetType} | null>(null);
  useEffect(() => {
    const previous = previousShape.current;
    previousShape.current = { conversation, shape };
    if (conversation && previous?.conversation === conversation && previous.shape !== shape) {
      setAdjustments({});
      setAdjustmentHistory([]);
      applyDefault(conversation, shape);
    }
  }, [conversation, shape]);

  const [frameColorOverride, setFrameColorOverride] = useState<string | undefined>(undefined);
    const frameBackgroundColor = frameColorOverride ?? frameColorFor(template.palette.cardSurface);
  const [textColorOverride, setTextColorOverride] = useState<string>();
  const renderedTemplate = useMemo(() => textColorOverride
    ? { ...template, palette: { ...template.palette, textPrimary: textColorOverride, textMuted: textColorOverride } }
    : template, [template, textColorOverride]);
  const [cardColorOverride, setCardColorOverride] = useState<string | undefined>(undefined);
  const [cardPadding, setCardPadding] = useState(PADDING);
  const [backgroundImageUri, setBackgroundImageUri] = useState<string | undefined>();
  const [cardBackgroundImageUri, setCardBackgroundImageUri] = useState<string | undefined>();
  const [backgroundImageBlur, setBackgroundImageBlur] = useState(0);
  const [cardBackgroundImageBlur, setCardBackgroundImageBlur] = useState(0);
  const [{ enabled: frameEnabled, transparent: transparentCard }, setFrame] = useState({ enabled: true, transparent: true });
  const setTransparentCard = useCallback((transparent: boolean) => {
    setFrame(frame => ({ ...frame, transparent }));
  }, []);
  const setFrameEnabled = useCallback((enabled: boolean) => {
    setFrame(frame => frame.enabled === enabled ? frame : { enabled, transparent: enabled });
  }, []);
  const [cardRadiusOverride, setCardRadiusOverride] = useState<number | undefined>(undefined);
  const cardRadius = cardRadiusOverride ?? (frameEnabled ? 24 : 0);

  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  
  const fontMgr = useTweetFonts();

  const plan = useMemo(
    () => (fontMgr && visibleNodes.length > 0 ? planPages({ nodes: visibleNodes, template, fontMgr, cardPadding, adjustments }) : null),
    [fontMgr, visibleNodes, template, cardPadding, adjustments],
  );

  useEffect(() => () => planningFrames.current.forEach(cancelAnimationFrame), []);

  const isMulti = visibleNodes.length > 1 || (!!plan && plan.mode === 'series' && plan.series.length > 1);

  const pages = useMemo(() => {
    if (!plan || !isMulti) return [];
    const one = layoutChoice === 'one' || (layoutChoice === 'auto' && plan.mode === 'one');
    return one && plan.onePage ? [plan.onePage] : plan.series;
  }, [plan, layoutChoice]);


  // Series pages are the cards themselves, not a framed single-card preview.
  // Keep their surface tied to the selected template unless the user explicitly
  // overrides the card colour.
  const pageColor = cardColorOverride;

  const updateElementPosition = (id: string, position: ElementPosition) => {
    if (!LEGACY_FREEFORM_EDITOR_ENABLED) return;
    setTemplate((prev) => ({
      ...prev,
      elements: prev.elements.map((el) => {
        if (el.id !== id) return el;
        const minimum = MIN_ELEMENT_SIZE[el.type];
        const width = Math.min(CARD_WIDTH, Math.max(minimum.width, position.width));
        const height = Math.max(minimum.height, position.height);
        const x = Math.min(Math.max(0, position.x), CARD_WIDTH - width);
        const y = Math.max(0, position.y);
        return { ...el, position: { x, y, width, height } };
      }),
    }));
  };

  const deleteElement = (id: string) => {
    // Compatibility for the quarantined legacy editor: deletion is now a
    // reversible hide, never a destructive template mutation.
    setAdjust(id, { hidden: true });
  };

  const setElementVariant = (id: string, variant: string) => {
    setAdjust(id, { variant });
  };

  const captureTemplateSnapshot = (): UserTemplateSnapshot => ({
    kind: shape,
    baseTemplateId: template.id,
    adjustments,
    frameBackgroundColor: frameColorOverride,
    textColorOverride,
    cardColorOverride,
    cardRadius,
    cardPadding,
    backgroundImageBlur,
    cardBackgroundImageBlur,
    frameEnabled,
    transparentCard,
  });

  const applyTemplateSnapshot = (snapshot: UserTemplateSnapshot, targetShape = shape): boolean => {
    const savedBase = cardTemplates.find((item) => item.id === snapshot.baseTemplateId);
    if (!savedBase) return false;
    const nextTemplate = getTemplatesForShape(targetShape).find((item) => item.id === savedBase.id) ?? counterpartTemplate(savedBase, targetShape);
    setTemplate(nextTemplate);
    setAdjustments(snapshot.adjustments ?? {});
    setAdjustmentHistory([]);
    setFrameColorOverride(snapshot.frameBackgroundColor);
    setTextColorOverride(snapshot.textColorOverride);
    setCardColorOverride(snapshot.cardColorOverride);
    setCardRadiusOverride(snapshot.cardRadius);
    setCardPadding(snapshot.cardPadding);
    setBackgroundImageBlur(snapshot.backgroundImageBlur);
    setCardBackgroundImageBlur(snapshot.cardBackgroundImageBlur);
    setFrame({ enabled: snapshot.frameEnabled, transparent: snapshot.transparentCard ?? false });
    // Photo library URIs belong to a device and are intentionally not saved.
    setBackgroundImageUri(undefined);
    setCardBackgroundImageUri(undefined);
    setSelectedElementId(null);
    return true;
  };

  const hasTemplateChanges = Object.keys(adjustments).length > 0
    || frameColorOverride !== undefined
    || textColorOverride !== undefined
    || cardColorOverride !== undefined
    || cardRadius !== (frameEnabled ? 24 : 0)
    || cardPadding !== (shape === 'original' ? PADDING : 44)
    || backgroundImageBlur !== 0
    || cardBackgroundImageBlur !== 0
    || (!isMulti && !transparentCard)
    || !frameEnabled;

  return (
    <CardContext.Provider
      value={{
        tweet,
        conversation,
        setConversation,
        selection,
        setSelection,
        isPlanning,
        visibleNodes,
        template: renderedTemplate,
        textColorOverride,
        setTextColorOverride,
        setTemplate,
        frameBackgroundColor,
        setFrameBackgroundColor: setFrameColorOverride,
        cardColorOverride,
        setCardColorOverride,
        cardRadius,
        setCardRadius: setCardRadiusOverride,
        cardPadding,
        setCardPadding,
        backgroundImageUri,
        setBackgroundImageUri,
        cardBackgroundImageUri,
        setCardBackgroundImageUri,
        backgroundImageBlur,
        setBackgroundImageBlur,
        cardBackgroundImageBlur,
        setCardBackgroundImageBlur,
        selectedElementId,
        setSelectedElementId,
        updateElementPosition,
        deleteElement,
        setElementVariant,
        shape,
        isMulti, 
        plan, 
        pages, 
        layoutChoice, 
        setLayoutChoice, 
        pageColor,
        transparentCard: transparentCard && frameEnabled && !isMulti,
        setTransparentCard,
        frameEnabled, 
        setFrameEnabled,
        overrides, 
        setOverride,
        resetOverride,
        adjustments,
        setAdjust,
        resetAdjust,
        resetAllAdjustments,
        canUndoAdjustments: adjustmentHistory.length > 0,
        undoAdjustments,
        moveElement,
        captureTemplateSnapshot,
        applyTemplateSnapshot,
        hasTemplateChanges,
      }}
    >
      {children}
    </CardContext.Provider>
  );
}

export function useCard() {
  const ctx = useContext(CardContext);
  if (!ctx) throw new Error('useCard must be used inside CardProvider');
  return ctx;
}
