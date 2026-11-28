import { Group, Paragraph, Circle } from "@shopify/react-native-skia";
import { Avatar } from "../../../skia/Avatar";
import { Icon } from "../../../skia/Icon";
import { buildAuthorRowLayout } from "../../../skia/paragraphs";
import { AVATAR_SIZE, AVATAR_GAP, NAME_HANDLE_GAP, VERIFIED_BADGE_SIZE } from "../../../skia/layout";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";

const VERIFIED_BADGE_COLOR = "#1D9BF0";

function measure({ data, width, fontMgr, hiddenParts }: ElementVariantProps): number {
  const hasAvatar = !hiddenParts?.includes('avatar');
  const hasName = !hiddenParts?.includes('name');
  const hasHandle = !hiddenParts?.includes('handle');
  const textMaxWidth = width - (hasAvatar ? AVATAR_SIZE + AVATAR_GAP : 0);
  const layout = buildAuthorRowLayout(fontMgr, data.author.name, data.author.handle, data.createdAt, textMaxWidth);
  const textHeight = (hasName ? layout.nameHeight : 0) + (hasName && hasHandle ? NAME_HANDLE_GAP : 0) + (hasHandle ? layout.subHeight : 0);
  return Math.max(hasAvatar ? AVATAR_SIZE : 0, textHeight);
}

function Render({ data, x, y, width, palette, fontMgr, hiddenParts }: ElementRenderProps) {
  const hasAvatar = !hiddenParts?.includes('avatar');
  const hasName = !hiddenParts?.includes('name');
  const hasHandle = !hiddenParts?.includes('handle');
  const textX = x + (hasAvatar ? AVATAR_SIZE + AVATAR_GAP : 0);
  const textMaxWidth = width - (hasAvatar ? AVATAR_SIZE + AVATAR_GAP : 0);
  const layout = buildAuthorRowLayout(fontMgr, data.author.name, data.author.handle, data.createdAt, textMaxWidth, {
    name: palette.textPrimary,
    sub: palette.textMuted,
  });
  const badgeX = textX + layout.nameWidth + 10;
  const badgeCy = y + layout.nameHeight / 2;

  return (
    <Group>
      {hasAvatar && <Avatar uri={data.author.avatar} x={x} y={y} size={AVATAR_SIZE} />}

      {hasName && <Paragraph paragraph={layout.nameParagraph} x={textX} y={y} width={textMaxWidth} />}

      {hasName && data.author.verified && (
        <Group>
          <Circle
            cx={badgeX + VERIFIED_BADGE_SIZE / 2}
            cy={badgeCy}
            r={VERIFIED_BADGE_SIZE / 2}
            color={VERIFIED_BADGE_COLOR}
          />
          <Icon
            name="check"
            x={badgeX + 5}
            y={badgeCy - VERIFIED_BADGE_SIZE / 2 + 6}
            size={VERIFIED_BADGE_SIZE - 12}
            color="#FFFFFF"
            strokeWidth={3}
          />
        </Group>
      )}

      {hasHandle && <Paragraph
        paragraph={layout.subParagraph}
        x={textX}
        y={y + (hasName ? layout.nameHeight + NAME_HANDLE_GAP : 0)}
        width={textMaxWidth}
      />}
    </Group>
  );
}

export const AuthorBlockDefault: ElementVariant = { measure, Render, contentWidth({ data, width, fontMgr, hiddenParts = [] }) {
  const avatar = !hiddenParts.includes('avatar');
  const name = !hiddenParts.includes('name');
  const handle = !hiddenParts.includes('handle');
  const leading = avatar ? AVATAR_SIZE + (name || handle ? AVATAR_GAP : 0) : 0;
  const layout = buildAuthorRowLayout(fontMgr, data.author.name, data.author.handle, data.createdAt, width - leading);
  return leading + Math.max(name ? layout.nameWidth + (data.author.verified ? VERIFIED_BADGE_SIZE + 10 : 0) : 0, handle ? layout.subParagraph.getLongestLine() : 0);
}, parts: [{ id: 'avatar', label: 'Avatar' }, { id: 'name', label: 'Name' }, { id: 'handle', label: 'Handle & time' }] };
