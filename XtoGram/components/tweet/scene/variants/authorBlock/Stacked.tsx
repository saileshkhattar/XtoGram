import { Group, Paragraph } from "@shopify/react-native-skia";
import { Avatar } from "../../../skia/Avatar";
import { buildSimpleParagraph, paragraphAlignment, TextAlign } from "../../../skia/paragraphs";
import { formatRelativeTime } from "../../../skia/formatTime";
import {
  FONT_SIZE_NAME,
  FONT_SIZE_HANDLE,
  STACKED_AVATAR_SIZE,
  STACKED_AVATAR_GAP,
  STACKED_NAME_HANDLE_GAP,
} from "../../../skia/layout";
import { FONT_WEIGHT_BOLD, FONT_WEIGHT_REGULAR } from "../../../skia/fonts";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";

// Avatar centered above, name + handle/timestamp centered below — built for
// text-only/quote-style cards. Centering is handled by Skia's own
// TextAlign.Center against the full element width, so the paragraphs don't
// need manually-computed x offsets — only the avatar (not text) needs one,
// since it's drawn as an image rather than laid out text.
function buildLayout({ data, width, palette, fontMgr, contentAlign }: ElementVariantProps) {
  const name = buildSimpleParagraph(fontMgr, data.author.name, {
    size: FONT_SIZE_NAME,
    weight: FONT_WEIGHT_BOLD,
    color: palette.textPrimary,
    maxWidth: width,
    align: paragraphAlignment(contentAlign) ?? TextAlign.Center,
  });
  const handleText = `@${data.author.handle.replace(/^@/, "")} · ${formatRelativeTime(data.createdAt)}`;
  const handle = buildSimpleParagraph(fontMgr, handleText, {
    size: FONT_SIZE_HANDLE,
    weight: FONT_WEIGHT_REGULAR,
    color: palette.textMuted,
    maxWidth: width,
    align: paragraphAlignment(contentAlign) ?? TextAlign.Center,
  });
  return { name, handle };
}

function measure(props: ElementVariantProps): number {
  const { name, handle } = buildLayout(props);
  const hasAvatar = !props.hiddenParts?.includes('avatar');
  const hasName = !props.hiddenParts?.includes('name');
  const hasHandle = !props.hiddenParts?.includes('handle');
  return (hasAvatar ? STACKED_AVATAR_SIZE + ((hasName || hasHandle) ? STACKED_AVATAR_GAP : 0) : 0)
    + (hasName ? name.height : 0)
    + (hasName && hasHandle ? STACKED_NAME_HANDLE_GAP : 0)
    + (hasHandle ? handle.height : 0);
}

function Render({ x, y, width, hiddenParts, ...rest }: ElementRenderProps) {
  const { name, handle } = buildLayout({ ...rest, width });
  const hasAvatar = !hiddenParts?.includes('avatar');
  const hasName = !hiddenParts?.includes('name');
  const hasHandle = !hiddenParts?.includes('handle');
  const avatarX = x + (width - STACKED_AVATAR_SIZE) * (rest.contentAlign === 'left' ? 0 : rest.contentAlign === 'right' ? 1 : 0.5);
  const nameY = y + (hasAvatar ? STACKED_AVATAR_SIZE + ((hasName || hasHandle) ? STACKED_AVATAR_GAP : 0) : 0);
  const handleY = nameY + (hasName ? name.height + STACKED_NAME_HANDLE_GAP : 0);

  return (
    <Group>
      {hasAvatar && <Avatar uri={rest.data.author.avatar} x={avatarX} y={y} size={STACKED_AVATAR_SIZE} />}
      {hasName && <Paragraph paragraph={name.paragraph} x={x} y={nameY} width={width} />}
      {hasHandle && <Paragraph paragraph={handle.paragraph} x={x} y={handleY} width={width} />}
    </Group>
  );
}

export const AuthorBlockStacked: ElementVariant = { measure, Render, parts: [{ id: 'avatar', label: 'Avatar' }, { id: 'name', label: 'Name' }, { id: 'handle', label: 'Handle & time' }] };
