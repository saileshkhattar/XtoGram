import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { BlurView } from 'expo-blur';
import { ActivityIndicator, Text, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useCanvasRef, type SkImage } from '@shopify/react-native-skia';
import { SceneRenderer } from './scene/ScreenRenderer';
import { darkClassicTemplate } from './templates/definations';
import type { CardTemplate } from './scene/types';
import { CARD_WIDTH } from './skia/layout';
import { Colors, Spacing } from '../../constants/theme';
import IconButton from '../ui/iconButton';
// import { InstagramFrame } from './InstagramFrame'; // deferred Instagram preview
import { CardOptions, type FramePreset } from './CardOptions';
import { TransformableView, type TransformableViewHandle } from '../shared/TransformableView';
import { renderFramedImage } from './exportFrame';
import type { Tweet } from '../../types/tweet';
import { useCard } from '../../context/CardContext';
import { PreviewOutline, PREVIEW_RADIUS } from '../ui/PreviewOutline';

export type CardResultHandle = {
  getExportImage: () => Promise<SkImage>;
};

export type FramePlacement = { x: number; y: number; scale: number; rotation: number };
export const FRAME_CONTENT_WIDTH = 0.9;

type Props = {
  onPlacementChange?: (placement: FramePlacement) => void;
  tweet: Tweet;
  onFrameRatioChange: (ratio: number) => void;
  previewWidth: number;
  availableHeight: number;
  template?: CardTemplate;
  onSave: () => void;
  onShare: () => void;
  saving: boolean;
  sharing: boolean;
  onReady?: () => void;
  frameBackgroundColor: string;
  cardColorOverride?: string;
  cardRadius: number;
  cardPadding: number;
  backgroundImageUri?: string;
  cardBackgroundImageUri?: string;
  backgroundImageBlur?: number;
  cardBackgroundImageBlur?: number;
  onOpenAdjust: () => void;
};

const PRESET_RATIOS: Record<Exclude<FramePreset, 'custom'>, number> = {
  post_square: 1,
  story: 9 / 16,
  post_portrait: 4 / 5
};

const EXPORT_SHORT_SIDE = 1080;
const PREVIEW_GAP_HEIGHT = Spacing.md * 2;


const CardResult = forwardRef<CardResultHandle, Props>(function CardResult(
  {
    tweet,
    previewWidth,
    onPlacementChange,
    onFrameRatioChange,
    availableHeight,
    template = darkClassicTemplate,
    onSave,
    onShare,
    saving,
    sharing,
    onReady,
    frameBackgroundColor,
    cardColorOverride,
    cardRadius,
    cardPadding,
    backgroundImageUri,
    cardBackgroundImageUri,
    backgroundImageBlur = 0,
    cardBackgroundImageBlur = 0,
    onOpenAdjust,
  },
  ref
) {
  const cardCanvasRef = useCanvasRef();
  const [cardHeight, setCardHeight] = useState(0);

  const { frameEnabled: showBackground, setFrameEnabled: setShowBackground, transparentCard, adjustments } = useCard();
  const [preset, setPreset] = useState<FramePreset>('post_portrait');
  useEffect(() => {
    if (template.photoBackdrop) {
      setPreset('post_portrait');
      setShowBackground(true);
    }
  }, [template.id, template.photoBackdrop, setShowBackground]);
  const [customWidth, setCustomWidth] = useState('1080');
  const [customHeight, setCustomHeight] = useState('1080');
  const [isRendering, setIsRendering] = useState(true);
  const [optionsHeight, setOptionsHeight] = useState(32);
  const [actionsHeight, setActionsHeight] = useState(36);

  const transformRef = useRef<TransformableViewHandle>(null);

  const frameRatio = preset === 'custom'
    ? (Number(customWidth) || 1) / (Number(customHeight) || 1)
    : PRESET_RATIOS[preset as Exclude<FramePreset, 'custom'>];
  useEffect(() => onFrameRatioChange(frameRatio), [frameRatio, onFrameRatioChange]);
  // Frame controls can grow when Custom is selected. Measure the real chrome
  // rather than guessing at it, so the frame never crowds controls or leaves
  // arbitrary unused space at the bottom of the stage.
  const maxHeight = Math.max(1, availableHeight - optionsHeight - actionsHeight - PREVIEW_GAP_HEIGHT);
  const width = showBackground
    ? Math.min(previewWidth, maxHeight * frameRatio)
    : cardHeight ? Math.min(previewWidth, (maxHeight * CARD_WIDTH) / cardHeight) : previewWidth;
  const previewScale = width / CARD_WIDTH;
  const scaledCardHeight = cardHeight * previewScale;

  const frameWidth = width;
  const frameHeight = frameWidth / frameRatio;
  const initialFrameScale = cardHeight
    ? Math.min(FRAME_CONTENT_WIDTH, frameHeight / scaledCardHeight)
    : 1;

  useImperativeHandle(
    ref,
    () => ({
      getExportImage: async () => {
        const canvas = cardCanvasRef.current;
        if (!canvas) throw new Error('Card is not ready yet');
        const cardImage = canvas.makeImageSnapshot();
        if (!cardImage) throw new Error('Could not snapshot the card');

        if (!showBackground) return cardImage;

        const cardPixelRatio = cardImage.width() / CARD_WIDTH;

        const exportScale = EXPORT_SHORT_SIDE / Math.min(frameWidth, frameHeight);
        const t = transformRef.current?.getSnapshot() ?? {
          translateX: 0,
          translateY: 0,
          scale: 1,
          rotation: 0,
        };

        return renderFramedImage({
          frameWidth: frameWidth * exportScale,
          frameHeight: frameHeight * exportScale,
          backgroundColor: frameBackgroundColor,
          backgroundImageUri,
          backgroundImageBlur,
          cardImage,
          transform: {
            translateX: t.translateX * exportScale,
            translateY: t.translateY * exportScale,
            scale: (t.scale * previewScale * exportScale) / cardPixelRatio,
            rotation: t.rotation,
          },
        });
      },
    }),
    [showBackground, frameWidth, frameHeight, previewScale, frameBackgroundColor, backgroundImageUri, backgroundImageBlur]
  );
  useLayoutEffect(() => {
    setIsRendering(true);
  }, [tweet.id, template.id, cardPadding, cardColorOverride, cardBackgroundImageUri, cardBackgroundImageBlur, adjustments, showBackground, preset, customWidth, customHeight, availableHeight, previewWidth, optionsHeight, actionsHeight]);

  useEffect(() => {
    if (!cardHeight) return;
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        setIsRendering(false);
        onReady?.();
      });
    });
    return () => { cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); };
  }, [tweet.id, template.id, cardHeight, cardPadding, cardColorOverride, cardBackgroundImageUri, cardBackgroundImageBlur, adjustments, showBackground, preset, customWidth, customHeight, availableHeight, previewWidth, optionsHeight, actionsHeight, onReady]);

  useEffect(() => {
    if (backgroundImageUri) setShowBackground(true);
  }, [backgroundImageUri]);

  const cardOnly = (
    <View style={{ width, height: scaledCardHeight, overflow: 'hidden', borderRadius: cardRadius * previewScale }}>
      <View
        style={{
          width: CARD_WIDTH,
          transform: [{ scale: previewScale }],
          transformOrigin: 'top left',
        }}
      >
        <SceneRenderer transparentCard={transparentCard}
          tweet={tweet}
          template={template}
          cardColorOverride={cardColorOverride}
          cardRadius={cardRadius}
          cardPadding={cardPadding}
          cardBackgroundImageUri={cardBackgroundImageUri}
          cardBackgroundImageBlur={cardBackgroundImageBlur}
          adjustments={adjustments}
          canvasRef={cardCanvasRef}
          onHeightComputed={setCardHeight}
        />
      </View>
    </View>
  );

  // gesture logic only exists when there's a box to drag the card within.
  // No `key` here on purpose: remounting would tear down and re-render the
  // Skia card underneath every time the frame size changes. Instead the
  // effect below re-fits the existing transform in place.
  const withBackground = showBackground ? (
    <TransformableView
      ref={transformRef}
      frameWidth={frameWidth}
      frameHeight={frameHeight}
      backgroundColor={frameBackgroundColor}
      backgroundImageUri={backgroundImageUri}
      backgroundImageBlur={backgroundImageBlur}
      minScale={0.05}
      initial={{ scale: initialFrameScale }}
      onChange={t => onPlacementChange?.({ x: t.translateX / frameWidth, y: t.translateY / frameHeight, scale: t.scale, rotation: t.rotation })}
      panMinPointers={1}
    >
      {cardOnly}
    </TransformableView>
  ) : (
    cardOnly
  );

  // Re-fit the card into the frame whenever the frame's own size changes
  // (preset switch, custom width/height edit). This does NOT reset pan or
  // rotation the user has already applied, and never touches the card
  // itself — only the transform wrapping it.
  useEffect(() => {
    if (!showBackground || !cardHeight) return;
    transformRef.current?.setScale(initialFrameScale);
    const t = transformRef.current?.getSnapshot();
    if (t) onPlacementChange?.({ x: t.translateX / frameWidth, y: t.translateY / frameHeight, scale: t.scale, rotation: t.rotation });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBackground, preset, customWidth, customHeight, initialFrameScale, frameWidth, frameHeight]);

  /* Instagram-preview feature — deferred.
  const igFrameHeight = previewWidth / PRESET_RATIOS[instagramPreset];
  const displayed = showInstagramPreview ? (
    <InstagramFrame author={tweet.author}>
      <View
        style={{
          width: previewWidth,
          height: igFrameHeight,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {withBackground}
      </View>
    </InstagramFrame>
  ) : (
    withBackground
  );
  */
  const displayed = withBackground;

  /* Instagram-preview feature — deferred CardOptions props:
  showInstagramPreview={showInstagramPreview}
  onToggleInstagramPreview={setShowInstagramPreview}
  instagramPreset={instagramPreset}
  onInstagramPresetChange={setInstagramPreset}
  */

  return (
    <View style={styles.wrap}>
      <View style={{ alignSelf: 'stretch' }} onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
        setOptionsHeight((current) => Math.abs(current - height) < 1 ? current : height);
      }}>
        <CardOptions
          enabled={showBackground}
          onToggle={setShowBackground}
          preset={preset}
          onPresetChange={setPreset}
          customWidth={customWidth}
          customHeight={customHeight}
          onCustomWidthChange={setCustomWidth}
          onCustomHeightChange={setCustomHeight}
        />
      </View>

      <View
        style={[
          styles.previewWrap,
          {
            minHeight: showBackground
              ? frameHeight
              : cardHeight
                ? scaledCardHeight
                : Math.min(width * 1.25, maxHeight), // placeholder aspect until the real card height is known
          },
        ]}
      >
        <View style={[styles.previewContent, { borderRadius: showBackground ? PREVIEW_RADIUS : cardRadius * previewScale }]}>{displayed}<PreviewOutline radius={showBackground ? PREVIEW_RADIUS : cardRadius * previewScale} /></View>
        {isRendering && (
          <View pointerEvents="none" style={styles.renderingOverlay}>
            <BlurView intensity={100} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
            <ActivityIndicator size="large" color={Colors.PRIMARY} />
            <Text style={styles.renderingLabel}>Rendering card…</Text>
          </View>
        )}
      </View>

      <View style={styles.actions} onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
        setActionsHeight((current) => Math.abs(current - height) < 1 ? current : height);
      }}>
        <IconButton name="sliders" onPress={onOpenAdjust} disabled={saving || sharing} />
        <IconButton name="edit-3" onPress={() => router.push('/edit-advanced')} disabled={saving || sharing} />
        <IconButton name="download" onPress={onSave} loading={saving} disabled={sharing} />
        <IconButton name="share-2" onPress={onShare} loading={sharing} disabled={saving} />
      </View>
    </View>
  );
});

export default CardResult;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: 0,
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  previewWrap: {
    position: 'relative',
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  previewContent: { overflow: 'hidden' },
  renderingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 10, 15, 0.35)',
    gap: Spacing.sm,
  },
  renderingLabel: { color: Colors.TEXT_HIGH, fontSize: 13, fontWeight: '600' },
});
