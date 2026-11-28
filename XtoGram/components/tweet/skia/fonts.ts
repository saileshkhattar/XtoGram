import { useFonts } from "@shopify/react-native-skia";

export const TWEET_FONT_FAMILIES = ['Inter', 'DM Sans', 'Space Grotesk', 'Playfair Display', 'Caveat', 'Bangers'] as const;
export type TweetFontFamily = (typeof TWEET_FONT_FAMILIES)[number];
export const TWEET_FONT_OPTIONS: ReadonlyArray<{ id: TweetFontFamily; label: string }> = [
  { id: 'Inter', label: 'Clean' },
  { id: 'DM Sans', label: 'Modern' },
  { id: 'Space Grotesk', label: 'Tech' },
  { id: 'Playfair Display', label: 'Editorial' },
  { id: 'Caveat', label: 'Handwritten' },
  { id: 'Bangers', label: 'Comic' },
];

export const FONT_FAMILY: TweetFontFamily = 'Inter';
export const FONT_WEIGHT_REGULAR = 400;
export const FONT_WEIGHT_BOLD = 700;
export const DEVANAGARI_FALLBACK_FAMILY = 'Noto Sans Devanagari';

// All text on the card goes through Skia's Paragraph API, which needs
// an actual font file loaded into a font manager — it can't resolve
// "the system font" the way RN <Text> can. Loaded once and shared by
// every template via this hook.
//
// Requires these two files to exist (download from fonts.google.com/specimen/Inter):
//   frontend/assets/fonts/Inter-Regular.ttf
//   frontend/assets/fonts/Inter-Bold.ttf
export function useTweetFonts() {
  return useFonts({
    Inter: [
      require("../../../assets/fonts/Inter-Regular.ttf"),
      require("../../../assets/fonts/Inter-Bold.ttf"),
    ],
    'DM Sans': [
      require('../../../assets/fonts/DMSans-Regular.ttf'),
      require('../../../assets/fonts/DMSans-Bold.ttf'),
    ],
    'Space Grotesk': [
      require('../../../assets/fonts/SpaceGrotesk-Regular.ttf'),
      require('../../../assets/fonts/SpaceGrotesk-Bold.ttf'),
    ],
    'Playfair Display': [
      require('../../../assets/fonts/PlayfairDisplay-Regular.ttf'),
      require('../../../assets/fonts/PlayfairDisplay-Bold.ttf'),
    ],
    Caveat: [
      require('../../../assets/fonts/Caveat-Regular.ttf'),
      require('../../../assets/fonts/Caveat-Bold.ttf'),
    ],
    Bangers: [require('../../../assets/fonts/Bangers-Regular.ttf')],
    [DEVANAGARI_FALLBACK_FAMILY]: [
      require('../../../assets/fonts/NotoSansDevanagari-Regular.ttf'),
      require('../../../assets/fonts/NotoSansDevanagari-Bold.ttf'),
    ],
  });
}
