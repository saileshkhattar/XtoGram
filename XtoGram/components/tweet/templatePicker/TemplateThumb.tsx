import { ActivityIndicator, Pressable, View, Text, Image, StyleSheet } from 'react-native';
import { Colors, Radius, FontSize } from '../../../constants/theme';
import { useTemplateThumbnail } from '../thumbnail/useTemplateThumbnail';
import type { CardTemplate } from '../scene/types';

import { Feather } from '@expo/vector-icons';
import type { UserTemplateSnapshot } from '../templates/userTemplates';
import { frameColorFor } from '../../../utils/colors';

type Props = {
  snapshot?: UserTemplateSnapshot;
  onDelete?: () => void;
  template: CardTemplate;
  selected: boolean;
  compact?: boolean;
  onPress: () => void;
};

// Tall rectangle rather than a square — closer to an actual card's own
// proportions, and gives a real preview image (once generated) more room
// to read clearly than a square crop would.
const THUMB_WIDTH = 108;
const THUMB_HEIGHT = 156;

export function TemplateThumbSkeleton() {
  return <View style={styles.wrap} accessible accessibilityLabel="Loading template preview" accessibilityState={{ busy: true }}>
    <View style={[styles.swatch, styles.skeleton]} />
    <Text style={styles.label}>{' '}</Text>
  </View>;
}

export function TemplateThumb({ template, selected, onPress, snapshot, onDelete, compact }: Props) {
  const { uri: thumbnailUri, failed, retry } = useTemplateThumbnail(template, snapshot);

  return (
    <View><Pressable onPress={() => { if (failed) retry(); onPress(); }} style={[styles.wrap, compact && { width: 66 }]} hitSlop={8}>
      <View
        style={[
          styles.swatch,
          compact && { width: 60, height: 84 },
          {
            backgroundColor: snapshot?.frameEnabled ? snapshot.frameBackgroundColor ?? frameColorFor(template.palette.cardSurface) : snapshot?.cardColorOverride ?? template.palette.cardSurface,
            borderColor: selected ? Colors.PRIMARY : Colors.BORDER,
            borderWidth: selected ? 2 : 1,
          },
        ]}
      >
        {thumbnailUri ? (
          <Image source={{ uri: thumbnailUri }} style={styles.image} resizeMode="contain" />
        ) : failed ? (
          <Text style={styles.retry}>Tap to retry</Text>
        ) : (
          // Never show a misleading, cropped placeholder while Skia builds
          // the thumbnail queue. A stable spinner makes loading intentional.
          <ActivityIndicator size="small" color={template.palette.accent} />
        )}
      </View>
      <Text numberOfLines={1} style={[styles.label, selected && styles.labelSelected]}>
        {template.name}
      </Text>
    </Pressable>
    {onDelete && <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${template.name}`} onPress={onDelete} style={styles.remove}><Feather name="x" size={15} color={Colors.TEXT_HIGH} /></Pressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  remove: { position: 'absolute', right: 5, top: 3, padding: 6, borderRadius: 16, backgroundColor: Colors.SURFACE },
  wrap: { width: THUMB_WIDTH + 8, alignItems: 'center', gap: 6 },
  swatch: {
    width: THUMB_WIDTH,
    height: THUMB_HEIGHT,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  skeleton: { backgroundColor: Colors.SURFACE_RAISED, borderWidth: 1, borderColor: Colors.BORDER },
  label: { fontSize: FontSize.caption, color: Colors.TEXT_LOW, textAlign: 'center' },
  labelSelected: { color: Colors.TEXT_HIGH, fontWeight: '600' },
  retry: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '600' },
});
