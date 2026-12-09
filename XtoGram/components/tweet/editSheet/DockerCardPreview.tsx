import { useState } from 'react';
import { ActivityIndicator, useWindowDimensions, Image, StyleSheet, View } from 'react-native';
import { useCanvasRef } from '@shopify/react-native-skia';
import { SceneRenderer } from '../scene/ScreenRenderer';
import { CARD_WIDTH } from '../skia/layout';
import { Colors, Radius, Spacing } from '../../../constants/theme';
import type { Tweet } from '../../../types/tweet';
import type { CardTemplate } from '../scene/types';
import { useCard } from '../../../context/CardContext';

import { FRAME_CONTENT_WIDTH, type FramePlacement } from '../CardResult';

type Props = {
  placement?: FramePlacement;
  tweet: Tweet;
  template: CardTemplate;
  cardColorOverride?: string;
  cardRadius: number;
  cardPadding: number;
  cardBackgroundImageUri?: string;
  backgroundColor: string;
  backgroundImageUri?: string;
  backgroundImageBlur: number;
  cardBackgroundImageBlur: number;
  frameRatio: number;
  maxHeight: number;
};

export function DockedCardPreview({ tweet, template, cardColorOverride, cardRadius, cardPadding, cardBackgroundImageUri, backgroundColor, backgroundImageUri, backgroundImageBlur, cardBackgroundImageBlur, maxHeight, frameRatio, placement }: Props) {
  const { frameEnabled, transparentCard, adjustments } = useCard();
  const canvasRef = useCanvasRef();
  const [cardHeight, setCardHeight] = useState(0);
  const maxWidth = useWindowDimensions().width - Spacing.md * 2;
  const ratio = frameEnabled ? frameRatio : CARD_WIDTH / (cardHeight || CARD_WIDTH);
  const frameWidth = Math.min(maxWidth, maxHeight * ratio);
  const frameHeight = frameWidth / ratio;
  const scale = frameWidth / CARD_WIDTH;
  const cardScale = placement?.scale ?? Math.min(FRAME_CONTENT_WIDTH, frameHeight / ((cardHeight || CARD_WIDTH) * scale));
  const cardPreviewWidth = CARD_WIDTH * scale;
  const cardPreviewHeight = cardHeight * scale;
  const cardLeft = (frameWidth - cardPreviewWidth) / 2;
  const cardTop = (frameHeight - cardPreviewHeight) / 2;

  return (
    <View
      style={{
        width: frameWidth,
        height: frameHeight,
        alignSelf: 'center',
        overflow: 'hidden',
        borderRadius: frameEnabled ? Radius.md : cardRadius * scale,
        backgroundColor: frameEnabled ? backgroundColor : 'transparent',
      }}
    >
      {frameEnabled && backgroundImageUri && <Image source={{ uri: backgroundImageUri }} resizeMode="cover" blurRadius={backgroundImageBlur} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, frameEnabled && { transform: [
        { translateX: (placement?.x ?? 0) * frameWidth },
        { translateY: (placement?.y ?? 0) * frameHeight },
        { scale: cardScale },
        { rotateZ: `${placement?.rotation ?? 0}rad` },
      ] }]}>
        <View style={{ position: 'absolute', left: cardLeft, top: cardTop, width: CARD_WIDTH, transform: [{ scale }], transformOrigin: 'top left' }}>
          <SceneRenderer transparentCard={transparentCard}
            tweet={tweet}
            template={template}
            cardColorOverride={cardColorOverride}
            cardRadius={cardRadius}
            cardPadding={cardPadding}
            cardBackgroundImageUri={cardBackgroundImageUri}
            cardBackgroundImageBlur={cardBackgroundImageBlur}
            adjustments={adjustments}
            canvasRef={canvasRef}
            onHeightComputed={setCardHeight}
          />
        </View>
      </View>
      {!cardHeight && <View pointerEvents="none" style={styles.loading}><ActivityIndicator color="#FFFFFF" /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
