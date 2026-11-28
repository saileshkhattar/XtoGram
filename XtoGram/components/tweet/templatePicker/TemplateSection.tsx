import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize } from '../../../constants/theme';
import { TemplateThumb } from './TemplateThumb';
import type { CardTemplate } from '../scene/types';

import { useMemo } from 'react';
import { useCard } from '../../../context/CardContext';
import { templateChoices, type UserTemplate } from '../templates/userTemplates';
import { useToast } from '../../../context/ToastContext';

type Props = {
  compact?: boolean;
  saved?: UserTemplate[];
  onDelete?: (id: string) => void;
  title: string;
  templates: CardTemplate[];
  selectedId: string;
  onSelect: (template: CardTemplate) => void;
  emptyLabel?: string;
};

export function TemplateSection({ title, templates, selectedId, onSelect, emptyLabel, saved, compact, onDelete }: Props) {
  const { shape, applyTemplateSnapshot } = useCard();
  const { showToast } = useToast();
  const entries = useMemo(() => templateChoices(saved ?? [], templates, shape), [saved, templates, shape]);
  return (
    <View style={styles.section}>
      {!!title && <Text style={styles.title}>{title}</Text>}
      {entries.length > 0 ? (
        <FlatList
          horizontal
          data={entries}
          keyExtractor={item => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
          renderItem={({ item }) => (
            <TemplateThumb compact={compact} template={item.template} snapshot={item.saved?.snapshot} selected={!item.saved && item.template.id === selectedId}
              onDelete={item.saved && onDelete ? () => onDelete(item.saved!._id) : undefined}
              onPress={() => {
                if (!item.saved) onSelect(item.template);
                else if (!applyTemplateSnapshot(item.saved.snapshot)) showToast('Could not apply this template.', 'error');
              }} />
          )}
        />
      ) : (
        <Text style={styles.empty}>{emptyLabel ?? 'Nothing here yet'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  title: { fontSize: FontSize.label, fontWeight: '600', color: Colors.TEXT_HIGH },
  row: { gap: Spacing.sm, paddingRight: Spacing.md },
  empty: { fontSize: FontSize.caption, color: Colors.TEXT_LOW, fontStyle: 'italic' },
});