import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { PageRenderer } from '../scene/PageRenderer';
import type { Page } from '../scene/plan';
import type { CardTemplate } from '../scene/types';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';

export function DockedPagesPreview({ pages, template, pageColor, maxHeight }: { pages: Page[]; template: CardTemplate; pageColor?: string; maxHeight: number }) {
  if (!pages[0]) return null;
  const pageHeight = Math.min(maxHeight, (Dimensions.get('window').width - Spacing.md * 2) / 0.8);
  const pageWidth = pageHeight * 0.8;
  return (
    <View style={[s.frame, { width: pageWidth, height: pageHeight }]}>
        <PageRenderer page={pages[0]} template={template} width={pageWidth} pageColor={pageColor} />
      {pages.length > 1 && (
        <View style={s.badge}><Text style={s.badgeText}>{pages.length} cards</Text></View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
frame: { alignSelf: 'center', borderRadius: Radius.md, overflow: 'hidden' },
  badge: { position: 'absolute', top: Spacing.sm, right: Spacing.sm, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: Radius.full },
  badgeText: { color: Colors.TEXT_HIGH, fontSize: FontSize.caption, fontWeight: '600' },
});
