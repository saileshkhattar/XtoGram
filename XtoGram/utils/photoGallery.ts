import type { TweetMedia } from '../types/tweet';

export function sourceUrl(photo: TweetMedia) {
  return photo.sourceUrl ?? photo.url;
}

// Preserve source order, replacing originals with their edited versions.
// Photos added from the device follow the source photos.
export function photoGallery(originals: TweetMedia[], selected: TweetMedia[]) {
  const selectedBySource = new Map(selected.map(photo => [sourceUrl(photo), photo]));
  const sourceUrls = new Set(originals.map(sourceUrl));
  return [
    ...originals.map(photo => selectedBySource.get(sourceUrl(photo)) ?? photo),
    ...selected.filter(photo => !sourceUrls.has(sourceUrl(photo))),
  ];
}
