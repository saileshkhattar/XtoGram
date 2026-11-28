import { useCallback, useEffect, useState } from 'react';
import { useThumbnailGenerator } from './ThumbnailGeneratorProvider';
import { getThumbnailSample } from './sampleTweet';
import type { CardTemplate } from '../scene/types';
import { getThumbnailCacheKey } from './thumbnailCache';

import type { UserTemplateSnapshot } from '../templates/userTemplates';

export type ThumbnailState = {
  uri: string | null;
  failed: boolean;
  retry: () => void;
};

// Generated thumbnails may fail because the Skia surface is temporarily not
// ready. Callers get an explicit retry state instead of an endless spinner.
export function useTemplateThumbnail(template: CardTemplate, snapshot?: UserTemplateSnapshot): ThumbnailState {
  const { requestThumbnail } = useThumbnailGenerator();
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cacheKey = getThumbnailCacheKey(template, snapshot);
  const usesQuoteSample = template.appliesTo.includes('quote');
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    setUri(null);
    setFailed(false);
    getThumbnailSample(usesQuoteSample)
      .then((sample) => requestThumbnail(template, sample, cacheKey, undefined, snapshot))
      .then((result) => {
        if (!cancelled) setUri(result);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [attempt, cacheKey, requestThumbnail, template, snapshot, usesQuoteSample]);

  return { uri, failed, retry };
}
