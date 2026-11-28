import type { Tweet } from '../../../types/tweet';
import { Asset } from 'expo-asset';

// Bundled locally so template thumbnails remain stable and render offline.
// Keep these assets square/landscape; ImageGrid crops them consistently.
const SAMPLE_MEDIA_MODULES = [
  require('../../../assets/placeholders/sample-city.jpg'),
  require('../../../assets/placeholders/sample-mountains.jpg'),
  require('../../../assets/placeholders/sample-desk.jpg'),
];


export const THUMBNAIL_SAMPLE_TWEET: Tweet = {
  id: 'thumbnail-sample',
  text: 'Small steps every day add up to something big. Keep going.',
  createdAt: new Date().toISOString(),
  lang: 'en',
  url: '',
  isReply: false,
  isQuote: false,
  isRetweet: false,
  inReplyToId: null,
  conversationId: null,
  inReplyToHandle: null,
  quotedTweetId: null,
  metrics: { likes: 1204, retweets: 312, replies: 48, quotes: 12, bookmarks: 96 },
  author: {
    name: 'Sample User',
    handle: '@sampleuser',
    avatar: 'https://i.pravatar.cc/300?img=12',
    verified: true,
    verifiedType: 'blue',
    followers: 10234,
  },
  media: [],
  hashtags: [],
  mentions: [],
  quotedTweet: null,
  parentTweet: null,
};

export const THUMBNAIL_SAMPLE_QUOTE_TWEET: Tweet = {
  ...THUMBNAIL_SAMPLE_TWEET,
  id: 'thumbnail-sample-quote',
  text: 'This is exactly what I needed to read today.',
  isQuote: true,
  media: [],
  quotedTweet: {
    ...THUMBNAIL_SAMPLE_TWEET,
    id: 'thumbnail-sample-quoted',
    text: 'Small steps every day add up to something big. Keep going.',
    author: { ...THUMBNAIL_SAMPLE_TWEET.author, name: 'Another User', handle: '@anotheruser' },
    media: [],
  },
};

// Skia needs a readable file URI, while React Native's resolved asset URI can
// be an Android resource URI. Materialising these bundled files keeps every
// thumbnail deterministic and prevents ImageGrid's placeholder tiles.
export async function getThumbnailSample(quote: boolean): Promise<Tweet> {
  const assets = await Asset.loadAsync(SAMPLE_MEDIA_MODULES);
  const media = assets.map((asset) => ({
    url: asset.localUri ?? asset.uri,
    width: asset.width ?? 1200,
    height: asset.height ?? 800,
  }));
  const author = { ...THUMBNAIL_SAMPLE_TWEET.author, avatar: media[0]?.url ?? THUMBNAIL_SAMPLE_TWEET.author.avatar };
  const base = { ...THUMBNAIL_SAMPLE_TWEET, author, media };

  if (!quote) return base;

  return {
    ...base,
    id: THUMBNAIL_SAMPLE_QUOTE_TWEET.id,
    text: THUMBNAIL_SAMPLE_QUOTE_TWEET.text,
    isQuote: true,
    media: [],
    quotedTweet: {
      ...base,
      id: 'thumbnail-sample-quoted',
      author: { ...author, name: 'Another User', handle: '@anotheruser', avatar: media[1]?.url ?? author.avatar },
      media: media.slice(0, 2),
    },
  };
}
