import { Group } from "@shopify/react-native-skia";
import { Avatar } from "../../../skia/Avatar";
import { TweetText } from "../../../skia/TweetText";
import { buildSimpleParagraph } from "../../../skia/paragraphs";
import { FONT_SIZE_NAME, FONT_SIZE_HANDLE, COMPACT_AVATAR_SIZE, COMPACT_AVATAR_GAP } from "../../../skia/layout";
import { FONT_WEIGHT_BOLD, FONT_WEIGHT_REGULAR } from "../../../skia/fonts";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";

// Smaller avatar, name + handle on a single line, no timestamp — per spec,
// the timestamp is intentionally dropped, not just hidden. Two short
// paragraphs placed inline rather than one multi-run paragraph — simpler,
// and short enough that width/wrap edge cases don't matter here.
const NAME_HANDLE_GAP = 4;

function buildLayout(data: ElementRenderProps['data'], width: number, palette: ElementRenderProps['palette'], fontMgr: ElementRenderProps['fontMgr'], hiddenParts: string[] = []) {
  const hasAvatar = !hiddenParts.includes('avatar');
  const hasName = !hiddenParts.includes('name');
  const hasHandle = !hiddenParts.includes('handle');
  const textWidth = Math.max(1, width - (hasAvatar ? COMPACT_AVATAR_SIZE + COMPACT_AVATAR_GAP : 0));
  const name = buildSimpleParagraph(fontMgr, data.author.name, {
    size: FONT_SIZE_NAME * 0.7,
    weight: FONT_WEIGHT_BOLD,
    color: palette.textPrimary,
    maxWidth: textWidth,
  });
  const handle = buildSimpleParagraph(fontMgr, `@${data.author.handle.replace(/^@/, '')}`, {
    size: FONT_SIZE_HANDLE * 0.7,
    weight: FONT_WEIGHT_REGULAR,
    color: palette.textMuted,
    maxWidth: textWidth,
  });
  const textHeight = (hasName ? name.height : 0) + (hasName && hasHandle ? NAME_HANDLE_GAP : 0) + (hasHandle ? handle.height : 0);
  return { name, handle, textWidth, hasAvatar, hasName, hasHandle, height: Math.max(hasAvatar ? COMPACT_AVATAR_SIZE : 0, textHeight) };
}

function measure({ data, width, palette, fontMgr, hiddenParts }: ElementVariantProps): number {
  return buildLayout(data, width, palette, fontMgr, hiddenParts).height;
}

function Render({ data, x, y, width, palette, fontMgr, hiddenParts }: ElementRenderProps) {
  const { name, handle, textWidth, hasAvatar, hasName, hasHandle } = buildLayout(data, width, palette, fontMgr, hiddenParts);
  const textX = x + (hasAvatar ? COMPACT_AVATAR_SIZE + COMPACT_AVATAR_GAP : 0);
  const nameY = y;
  const handleY = nameY + (hasName ? name.height + NAME_HANDLE_GAP : 0);

  return (
    <Group>
      {hasAvatar && <Avatar uri={data.author.avatar} x={x} y={y} size={COMPACT_AVATAR_SIZE} />}
      {hasName && <TweetText paragraph={name.paragraph} x={textX} y={nameY} width={textWidth} />}
      {hasHandle && <TweetText
        paragraph={handle.paragraph}
        x={textX}
        y={handleY}
        width={textWidth}
      />}
    </Group>
  );
}

export const AuthorBlockCompact: ElementVariant = { measure, Render, contentWidth({ data, width, palette, fontMgr, hiddenParts }) {
  const { name, handle, hasName, hasHandle, hasAvatar } = buildLayout(data, width, palette, fontMgr, hiddenParts);
  const leading = hasAvatar ? COMPACT_AVATAR_SIZE + (hasName || hasHandle ? COMPACT_AVATAR_GAP : 0) : 0;
  return leading + Math.max(hasName ? name.width : 0, hasHandle ? handle.width : 0);
}, parts: [{ id: 'avatar', label: 'Avatar' }, { id: 'name', label: 'Name' }, { id: 'handle', label: 'Handle' }] };
