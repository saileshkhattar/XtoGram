import { useCallback, useEffect, useMemo, useState } from 'react';
import { useThumbnailGenerator } from './ThumbnailGeneratorProvider';
import { getElementThumbnailCacheKey } from './thumbnailCache';
import { getThumbnailSample } from './sampleTweet';
import type { CardElement, CardTemplate, ElementType, Palette } from '../scene/types';
import type { ThumbnailState } from './useTemplateThumbnail';

const ELEMENT_THUMBNAIL_CARD_WIDTH = 480;

function singleElementTemplate(type: ElementType, variant: string, palette: Palette): CardTemplate {
  const element: CardElement = { id: type, type, variant, ...(type === 'quoteEmbed' ? { dataBinding: 'quotedTweet' } : {}) };
  return {
    id: `thumbnail-${type}-${variant}`,
    name: variant,
    appliesTo: type === 'quoteEmbed' ? ['quote'] : ['original'],
    palette,
    elements: [element],
  };
}

// Uses the real scene renderer so pickers stay in sync with rendered cards.
export function useElementThumbnail(type: ElementType, variant: string, palette: Palette): ThumbnailState {
  const { requestThumbnail } = useThumbnailGenerator();
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cacheKey = useMemo(() => getElementThumbnailCacheKey(type, variant, palette, ELEMENT_THUMBNAIL_CARD_WIDTH), [type, variant, palette]);
  const template = useMemo(() => singleElementTemplate(type, variant, palette), [type, variant, palette]);
  const usesQuoteSample = type === 'quoteEmbed';
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    setUri(null);
    setFailed(false);
    getThumbnailSample(usesQuoteSample)
      .then((sample) => requestThumbnail(template, sample, cacheKey, ELEMENT_THUMBNAIL_CARD_WIDTH))
      .then((result) => {
        if (!cancelled) setUri(result);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [attempt, cacheKey, requestThumbnail, template, usesQuoteSample]);

  return { uri, failed, retry };
}
