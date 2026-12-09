import { memo, useEffect, useMemo } from "react";
import { withTextColor } from './adjustments';
import { Blur, Canvas, Group, Image as SkiaImage, Rect, rect, rrect, useCanvasRef, useImage } from "@shopify/react-native-skia";
import { useTweetFonts } from "../skia/fonts";
import { CARD_WIDTH, CARD_RADIUS } from "../skia/layout";
import { elementRegistry } from "./registry";
import { computeElementLayout, type ComputedLayout } from "./Layoutengine";
import type { CardTemplate } from "./types";
import { type Tweet } from "../../../types/tweet";
import { PADDING } from "../skia/layout";           // extend the existing layout import
import { buildSimpleParagraph } from "../skia/paragraphs";
import { TweetText } from "../skia/TweetText";
import { FONT_WEIGHT_REGULAR } from "../skia/fonts";
import { hasEdits } from "../../../utils/conversation";
import type { ElementAdjustments } from './adjustments';

type Props = {
  tweet: Tweet;
  template: CardTemplate;
  canvasRef: ReturnType<typeof useCanvasRef>;
  onHeightComputed?: (height: number) => void;
  onLayoutComputed?: (layout: ComputedLayout) => void;
  transparentCard?: boolean;
  cardColorOverride?: string;
  cardRadius?: number;
  cardPadding?: number;
  cardWidth?: number;
  cardBackgroundImageUri?: string;
  cardBackgroundImageBlur?: number;
  adjustments?: ElementAdjustments;
};

export const SceneRenderer = memo(function SceneRenderer({
  tweet,
  template,
  canvasRef,
  onHeightComputed,
  onLayoutComputed,
  transparentCard,
  cardColorOverride,
  cardRadius,
  cardPadding,
  cardWidth = CARD_WIDTH,
  cardBackgroundImageUri,
  cardBackgroundImageBlur = 0,
  adjustments,
}: Props) {
  const fontMgr = useTweetFonts();
  const backgroundImage = useImage(template.photoBackdrop ? cardBackgroundImageUri : undefined);

  const layout = useMemo(() => {
    if (!fontMgr) return null;
    return computeElementLayout({ tweet, template, fontMgr, cardPadding, cardWidth, adjustments });
  }, [fontMgr, tweet, template, cardPadding, cardWidth, adjustments]);

  useEffect(() => {
    if (layout) onHeightComputed?.(layout.cardHeight);
  }, [layout?.cardHeight, onHeightComputed]);

  useEffect(() => {
    if (layout) onLayoutComputed?.(layout);
  }, [layout, onLayoutComputed]);

  if (!fontMgr || !layout) return null;

  const mark = hasEdits([tweet])
  ? buildSimpleParagraph(fontMgr, "Edited", { size: 22, weight: FONT_WEIGHT_REGULAR, color: template.palette.textMuted, maxWidth: 200 })
  : null;

  return (
    <Canvas ref={canvasRef} style={{ width: cardWidth, height: layout.cardHeight }}>
      <Group clip={rrect(rect(0, 0, cardWidth, layout.cardHeight), cardRadius ?? CARD_RADIUS, cardRadius ?? CARD_RADIUS)}>
        {backgroundImage ? (
          <Group>
            {cardBackgroundImageBlur > 0 && <Blur blur={cardBackgroundImageBlur} />}
            <SkiaImage image={backgroundImage} x={0} y={0} width={cardWidth} height={layout.cardHeight} fit="cover" />
          </Group>
        ) : !transparentCard ? (
          <Rect x={0} y={0} width={cardWidth} height={layout.cardHeight} color={cardColorOverride ?? template.palette.cardSurface} />
        ) : null}
        {template.photoBackdrop && (backgroundImage || !transparentCard) && <Rect x={0} y={0} width={cardWidth} height={layout.cardHeight} color="rgba(0, 0, 0, 0.34)" />}

        {layout.positioned.map(({ element, x, y, width, height, data, fontScale, fontFamily, hiddenParts, textColor, contentAlign, contentOffset = 0 }) => {
          const variant = elementRegistry[element.type][element.variant];
          if (!variant) return null;
          return (
            <variant.Render
              key={element.id}
              data={data}
              contentAlign={contentAlign}
                    x={x + contentOffset}
              y={y}
              width={width}
              height={height}
              palette={withTextColor(template.palette, textColor)}
              style={element.style}
              fontMgr={fontMgr}
              fontScale={fontScale}
              fontFamily={fontFamily}
              hiddenParts={hiddenParts}
            />
          );
        })}

        {mark && (
        <TweetText paragraph={mark.paragraph} x={cardWidth - PADDING - mark.width} y={layout.cardHeight - 16 - mark.height} width={200} />
      )}
      </Group>
    </Canvas>
  );
});
