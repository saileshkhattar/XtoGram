import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCanvasRef } from '@shopify/react-native-skia';
import { useTweetFonts } from '../skia/fonts';
import { planPages } from '../scene/plan';
import { PageRenderer } from '../scene/PageRenderer';
import { SceneRenderer } from '../scene/ScreenRenderer';
import { getCachedThumbnail, getThumbnailCacheKey, saveThumbnailToCache } from './thumbnailCache';
import type { CardTemplate } from '../scene/types';
import type { Tweet } from '../../../types/tweet';
import { imageUrisOf, loadImage } from '../skia/imageCache';

import type { UserTemplateSnapshot } from '../templates/userTemplates';

type QueueItem = {
  key: string;
  template: CardTemplate;
  tweet: Tweet;
  resolve: (uri: string) => void;
  reject: (err: unknown) => void;
  snapshot?: UserTemplateSnapshot;
  persist: boolean;
  cardWidth?: number;
};

type ContextValue = {
  requestThumbnail: (template: CardTemplate, tweet: Tweet, cacheKey?: string, cardWidth?: number, snapshot?: UserTemplateSnapshot) => Promise<string>;
};

const ThumbnailGeneratorContext = createContext<ContextValue | null>(null);


export function ThumbnailGeneratorProvider({ children }: { children: React.ReactNode }) {
  const canvasRef = useCanvasRef();
  const queueRef = useRef<QueueItem[]>([]);
  const processingRef = useRef(false);
  const inFlightRef = useRef<Map<string, Promise<string>>>(new Map());

  const [current, setCurrent] = useState<QueueItem | null>(null);
  const [renderedHeight, setRenderedHeight] = useState(0);

  const fonts = useTweetFonts();
  const samplePage = useMemo(() => {
    if (!current || !fonts || current.cardWidth) return null;
    const { template, tweet, snapshot } = current;
    if (!template.appliesTo.some(k => k === 'thread' || k === 'reply')) return null;
    const first = {...tweet, text: 'Walk the same street twice. The light changes what you notice.', media: []};
    const second = {...first, id: first.id + '-next', inReplyToId: first.id, text: 'The windows catch the last light before the pavement does.',
      author: template.appliesTo.includes('reply') ? {...first.author, name: 'Alex Chen', handle: 'alexchen'} : first.author};
    const plan = planPages({nodes: [first, second], template, fontMgr: fonts, cardPadding: snapshot?.cardPadding ?? 44, adjustments: snapshot?.adjustments});
    if (template.id.startsWith('chapter-thread')) return plan.series[0];
    if (template.id.startsWith('spotlight-reply')) return plan.series[1] ?? plan.series[0];
    return plan.onePage ?? plan.series[0];
  }, [current, fonts]);
  const processNext = useCallback(() => {
    if (processingRef.current) return;
    const next = queueRef.current.shift();
    if (!next) return;
    processingRef.current = true;
    setRenderedHeight(0);
    setCurrent(next);
  }, []);

  const finishCurrent = useCallback(() => {
    processingRef.current = false;
    setCurrent(null);
    setRenderedHeight(0);
    processNext();
  }, [processNext]);

  useEffect(() => {
    if (!current || !renderedHeight) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(async () => {
        if (cancelled) return;
        try {
          const canvas = canvasRef.current;
          const image = canvas?.makeImageSnapshot();
          if (!image) throw new Error('Thumbnail snapshot failed');
          const uri = await saveThumbnailToCache(current.persist ? current.key : `${current.key}-partial`, image);
          current.resolve(uri);
        } catch (e) {
          current.reject(e);
        } finally {
          if (!cancelled) finishCurrent();
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [current, renderedHeight]);

  // A missing font or a failed canvas mount used to leave this single-file
  // queue permanently blocked. Reject the affected thumbnail and let the
  // next one proceed; callers can request it again on their next mount.
  useEffect(() => {
    if (!current) return;
    const timeout = setTimeout(() => {
      current.reject(new Error('Thumbnail render timed out'));
      finishCurrent();
    }, 10_000);
    return () => clearTimeout(timeout);
  }, [current, finishCurrent]);

  const requestThumbnail = useCallback(
    (template: CardTemplate, tweet: Tweet, cacheKey?: string, cardWidth?: number, snapshot?: UserTemplateSnapshot): Promise<string> => {
      const key = cacheKey ?? getThumbnailCacheKey(template);
      const existing = inFlightRef.current.get(key);
      if (existing) return existing;

      const promise = (async () => {
        const cached = await getCachedThumbnail(key);
        if (cached) return cached;
        const loaded = await Promise.all(imageUrisOf(tweet).map(loadImage));   // wait for the images first
        const complete = loaded.every(Boolean);
        return new Promise<string>((resolve, reject) => {
          queueRef.current.push({ key, template, tweet, snapshot, persist: complete, cardWidth, resolve, reject });
          processNext();
        });
      })();

      inFlightRef.current.set(key, promise);
      promise.finally(() => inFlightRef.current.delete(key));
      return promise;
    },
    [processNext]
  );

  const value = useMemo(() => ({ requestThumbnail }), [requestThumbnail]);

  return (
    <ThumbnailGeneratorContext.Provider value={value}>
      {children}
      <View collapsable={false} style={styles.offscreen} pointerEvents="none">
        {current && samplePage ? <PageRenderer key={current.key} page={samplePage} template={current.template} width={360}
          canvasRef={canvasRef} pageColor={current.snapshot?.cardColorOverride} onReady={() => setRenderedHeight(450)} /> : current && (
          <SceneRenderer
            key={current.key}
            tweet={current.tweet}
            template={current.template}
            adjustments={current.snapshot?.adjustments}
            cardPadding={current.snapshot?.cardPadding}
            cardRadius={current.snapshot?.cardRadius}
            cardColorOverride={current.snapshot?.cardColorOverride}
            transparentCard={current.snapshot?.frameEnabled && current.snapshot.transparentCard}
            cardWidth={current.cardWidth}
            canvasRef={canvasRef}
            onHeightComputed={setRenderedHeight}
          />
        )}
      </View>
    </ThumbnailGeneratorContext.Provider>
  );
}

export function useThumbnailGenerator(): ContextValue {
  const ctx = useContext(ThumbnailGeneratorContext);
  if (!ctx) throw new Error('useThumbnailGenerator must be used within a ThumbnailGeneratorProvider');
  return ctx;
}

const styles = StyleSheet.create({
  offscreen: {
    position: 'absolute',
    // Keeping the Skia surface in the mounted window matters on Android:
    // far-offscreen native views may be culled, producing an all-black
    // snapshot. It remains imperceptible and cannot receive touches.
    top: 0,
    left: 0,
    opacity: 0.01,
    zIndex: -1,
  },
});
