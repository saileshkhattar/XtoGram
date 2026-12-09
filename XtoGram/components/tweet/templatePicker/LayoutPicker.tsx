import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { Colors, Spacing } from '../../../constants/theme';
import type { CardTemplate, TweetType } from '../scene/types';
import { colorVariants, layoutChoices, layoutId, paletteId, withPalette } from '../templates/definations';
import { TemplateThumb } from './TemplateThumb';

type Props = { kind: TweetType; selected: CardTemplate; onSelect: (template: CardTemplate) => void; compact?: boolean; children?: React.ReactNode; savedSelected?: boolean };

export function LayoutPicker({ kind, selected, onSelect, compact, children, savedSelected }: Props) {
  const color = paletteId(selected);
  const layouts = useMemo(() => layoutChoices(kind, color), [kind, color]);
  return <View style={styles.group}>
    <Text style={styles.title}>Layouts</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children}
      {layouts.map(layout => <TemplateThumb key={layoutId(layout.id)} compact={compact} template={layout}
        selected={!savedSelected && layoutId(selected.id) === layoutId(layout.id)} onPress={() => onSelect(layout)} />)}
    </ScrollView>
    {!compact && <>
      <Text style={styles.title}>Colors</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {colorVariants.map(variant => <Pressable key={variant.id} accessibilityRole="radio"
          accessibilityState={{checked: color === variant.id}} onPress={() => onSelect(withPalette(selected, variant.id))}
          style={[styles.swatch, color === variant.id && styles.active]}>
          <View style={[styles.dot, {backgroundColor:variant.palette.cardSurface, borderColor:variant.palette.textMuted}]} />
          <Text style={styles.label}>{variant.name}</Text>
        </Pressable>)}
      </ScrollView>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  group: { gap: Spacing.sm },
  title: { color: Colors.TEXT_HIGH, fontWeight: '600' },
  row: { gap: Spacing.sm },
  swatch: { flexDirection:'row', alignItems:'center', gap:6, minHeight:44, paddingHorizontal:10, borderWidth:1, borderColor:Colors.BORDER, borderRadius:12 },
  active: { borderColor: Colors.PRIMARY },
  dot: { width:20, height:20, borderWidth:1, borderRadius:10 },
  label: { color: Colors.TEXT_HIGH },
});
