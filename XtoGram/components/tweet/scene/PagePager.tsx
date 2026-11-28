import { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { PageRenderer } from "./PageRenderer";
import type { Page } from "./plan";
import type { CardTemplate } from "./types";
import { PreviewOutline } from "../../ui/PreviewOutline";
import { Colors, Spacing } from "../../../constants/theme";

export function PagePager({ pages, template, width, pageColor, onReady }: { pages: Page[]; template: CardTemplate, width : number, onReady?: () => void; pageColor? :string }) {

  const [index, setIndex] = useState(0);
  const pageHeight = width * 1.25;
  if (pages.length === 0) return null;

  return (
    <View style={[styles.shell, { width }]}>
      <View style={[styles.viewport, { width, height: pageHeight }]}>
        <FlatList
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          data={pages}
          keyExtractor={(_, i) => String(i)}
          initialNumToRender={1}
          windowSize={3}
          getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item, index: pageIndex }) => (
            <View style={[styles.pageCard, { width, height: pageHeight }]}>
              <PageRenderer onReady={pageIndex === 0 ? onReady : undefined} page={item} template={template} width={width} pageColor={pageColor} />
              <PreviewOutline radius={0} />
            </View>
          )}
        />
        {index > 0 && <View pointerEvents="none" style={[styles.swipeCue, styles.swipeCueLeft]}><Text style={styles.swipeCueText}>‹</Text></View>}
        {index < pages.length - 1 && <View pointerEvents="none" style={[styles.swipeCue, styles.swipeCueRight]}><Text style={styles.swipeCueText}>›</Text></View>}
      </View>
      {pages.length > 1 && (
        <View style={styles.pagination}>
          <View style={styles.dots}>
            {pages.map((_, pageIndex) => <View key={pageIndex} style={[styles.dot, pageIndex === index && styles.dotActive]} />)}
          </View>
          <Text style={styles.count}>Swipe · {index + 1} of {pages.length}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { alignItems: 'center', gap: Spacing.sm },
  viewport: { overflow: 'hidden' },
  pageCard: { overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.34, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 7 },
  swipeCue: { position: 'absolute', top: '48%', width: 26, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.42)' },
  swipeCueLeft: { left: Spacing.xs }, swipeCueRight: { right: Spacing.xs }, swipeCueText: { color: Colors.TEXT_HIGH, fontSize: 28, lineHeight: 30, fontWeight: '300' },
  pagination: { minHeight: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.PRIMARY_DIM },
  dotActive: { width: 16, backgroundColor: Colors.TEXT_HIGH },
  count: { color: Colors.TEXT_MED, fontSize: 12, fontWeight: '600' },
});
