import { Group, Paragraph, Rect } from '@shopify/react-native-skia';
import type { Tweet } from '../../../types/tweet';
import { buildSimpleParagraph } from '../skia/paragraphs';
import type { ElementVariant, ElementVariantProps } from './types';

function textVariant(label: (tweet: Tweet) => string, size: number, weight: number): ElementVariant {
  function layout({ data, width, fontMgr, palette }: ElementVariantProps) {
    return buildSimpleParagraph(fontMgr, label(data), { size, weight, maxWidth: width, color: palette.textSecondary });
  }
  return {
    measure: props => layout(props).height,
    Render: props => <Paragraph paragraph={layout(props).paragraph} x={props.x} y={props.y} width={props.width} />,
  };
}

export const speaker = textVariant(t => t.author.name, 34, 700);
export const chapter = textVariant(t => t.chapterLabel ?? '01 / 01', 64, 700);
export const excerpt = textVariant(t => {
  const words = t.text.trim().split(/\s+/);
  const snippet = words.slice(0, 22).join(' ') + (words.length > 22 ? '…' : '');
  return t.author.name + '  /  ' + snippet;
}, 29, 400);

export const attribution: ElementVariant = {
  measure: props => speaker.measure(props) + 22,
  Render: props => (
    <Group>
      <speaker.Render {...props} />
      <Rect x={props.x} y={props.y + speaker.measure(props) + 12} width={props.width} height={2} color={props.palette.accent} />
    </Group>
  ),
};
