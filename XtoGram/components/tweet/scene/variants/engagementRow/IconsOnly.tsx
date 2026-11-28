import { Group } from "@shopify/react-native-skia";
import { Icon } from "../../../skia/Icon";
import { ENGAGEMENT_ICON_SIZE } from "../../../skia/layout";
import { type IconName } from "../../../skia/icons";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";
import type { TweetMetrics } from "../../../../../types/tweet";

// Icons at current size, no numbers. Each icon is centered within its slot
// (rather than left-anchored like Default, which anchors left to leave
// room for the number that follows) since there's no adjacent text to
// align against anymore.
const ITEMS: { icon: IconName; key: keyof TweetMetrics }[] = [
  { icon: "reply", key: "replies" },
  { icon: "retweet", key: "retweets" },
  { icon: "like", key: "likes" },
  { icon: "share", key: "bookmarks" },
];

function measure({ hiddenParts }: ElementVariantProps): number {
  return ITEMS.some((item) => !hiddenParts?.includes(item.key)) ? ENGAGEMENT_ICON_SIZE : 0;
}

function Render({ x, y, width, palette, hiddenParts }: ElementRenderProps) {
  const items = ITEMS.filter((item) => !hiddenParts?.includes(item.key));
  if (!items.length) return null;
  const slotWidth = width / items.length;

  return (
    <Group>
      {items.map((item, i) => {
        const slotX = x + i * slotWidth + slotWidth / 2 - ENGAGEMENT_ICON_SIZE / 2;
        return <Icon key={item.key} name={item.icon} x={slotX} y={y} size={ENGAGEMENT_ICON_SIZE} color={palette.textMuted} />;
      })}
    </Group>
  );
}

export const EngagementRowIconsOnly: ElementVariant = {
  measure,
  Render,
  parts: [{ id: 'replies', label: 'Replies' }, { id: 'retweets', label: 'Reposts' }, { id: 'likes', label: 'Likes' }, { id: 'bookmarks', label: 'Bookmarks' }],
};
