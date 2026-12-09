import { View, Text, Pressable, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';

import { useCard } from '../../context/CardContext';

export type FramePreset = 'post_portrait' | 'post_square' | 'story' | 'custom';


type Props = {
  enabled: boolean;
  onToggle: (value: boolean) => void;
  preset: FramePreset;
  onPresetChange: (preset: FramePreset) => void;
  customWidth: string;
  customHeight: string;
  onCustomWidthChange: (value: string) => void;
  onCustomHeightChange: (value: string) => void;
};

const PRESETS: { key: FramePreset; label: string }[] = [
  { key: 'post_portrait', label: '4:5' },
  { key: 'post_square', label: '1:1' },
  { key: 'story', label: '9:16' },
  { key: 'custom', label: 'Custom' },
];

// const IG_PRESETS = PRESETS.filter((p) => p.key !== 'custom') as {
//   key: InstagramPreset;
//   label: string;
// }[];

export function CardOptions({
  enabled,
  onToggle,
  preset,
  onPresetChange,
  customWidth,
  customHeight,
  onCustomWidthChange,
  onCustomHeightChange,
  // showInstagramPreview,
  // onToggleInstagramPreview,
  // instagramPreset,
  // onInstagramPresetChange,
}: Props) {
  const { transparentCard, setTransparentCard } = useCard();
  return (
    <View style={[styles.wrap, !enabled && { justifyContent: 'flex-end' }]}>
      <Pressable style={styles.checkboxRow} onPress={() => onToggle(!enabled)} hitSlop={8}>
        {enabled ? <View style={[styles.checkbox, enabled && styles.checkboxChecked]}>
          {enabled && <Feather name="check" size={14} color={Colors.BG_BASE} />}
        </View> : <Feather name="plus-square" size={16} color={Colors.TEXT_HIGH} />}
        <Text style={styles.checkboxLabel}>{enabled ? 'Frame' : 'Add frame'}</Text>
      </Pressable>

      {enabled && <Pressable
        style={styles.checkboxRow}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: transparentCard }}
        accessibilityHint="Show the frame behind the card content."
        onPress={() => setTransparentCard(!transparentCard)}
        hitSlop={6}
      >
        <View style={[styles.checkbox, transparentCard && styles.checkboxChecked]}>
          {transparentCard && <Feather name="check" size={14} color={Colors.BG_BASE} />}
        </View>
        <Text style={styles.checkboxLabel}>Transparent card</Text>
      </Pressable>}

      {enabled && (
        <View style={styles.presetsRow}>
          {PRESETS.map((p) => (
            <Pressable
              key={p.key}
              onPress={() => onPresetChange(p.key)}
              style={[styles.presetChip, preset === p.key && styles.presetChipActive]}
            >
              <Text style={[styles.presetText, preset === p.key && styles.presetTextActive]}>
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {enabled && preset === 'custom' && (
        <View style={styles.customRow}>
          <TextInput
            value={customWidth}
            onChangeText={onCustomWidthChange}
            keyboardType="number-pad"
            style={styles.customInput}
            placeholder="Width"
            placeholderTextColor={Colors.TEXT_LOW}
          />
          <Text style={styles.customX}>×</Text>
          <TextInput
            value={customHeight}
            onChangeText={onCustomHeightChange}
            keyboardType="number-pad"
            style={styles.customInput}
            placeholder="Height"
            placeholderTextColor={Colors.TEXT_LOW}
          />
        </View>
      )}

      {/* Instagram-preview feature — deferred.
      <Pressable
        style={[styles.checkboxRow, { marginTop: Spacing.sm }]}
        onPress={() => onToggleInstagramPreview(!showInstagramPreview)}
        hitSlop={8}
      >
        {enabled ? <View style={[styles.checkbox, showInstagramPreview && styles.checkboxChecked]}>
          {showInstagramPreview && <Feather name="check" size={14} color={Colors.BG_BASE} />}
        </View>
        <Text style={styles.checkboxLabel}>See as Instagram preview</Text>
      </Pressable>

      {showInstagramPreview && (
        <View style={styles.presetsRow}>
          {IG_PRESETS.map((p) => (
            <Pressable
              key={p.key}
              onPress={() => onInstagramPresetChange(p.key)}
              style={[styles.presetChip, instagramPreset === p.key && styles.presetChipActive]}
            >
              <Text
                style={[styles.presetText, instagramPreset === p.key && styles.presetTextActive]}
              >
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      */}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, width: '100%' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: Colors.PRIMARY, borderColor: Colors.PRIMARY },
  checkboxLabel: { color: Colors.TEXT_MED, fontSize: FontSize.bodySmall, fontWeight: '600' },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    backgroundColor: Colors.SURFACE_RAISED,
  },
  presetChipActive: { backgroundColor: Colors.PRIMARY, borderColor: Colors.PRIMARY },
  presetText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '600' },
  presetTextActive: { color: Colors.BG_BASE },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, width: '100%' },
  customInput: {
    flex: 1,
    backgroundColor: Colors.SURFACE,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    color: Colors.TEXT_HIGH,
    fontSize: FontSize.bodySmall,
  },
  customX: { color: Colors.TEXT_LOW },
});
