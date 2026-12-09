import { postTypePlural } from '../templates/userTemplates';
import { LayoutPicker } from '../templatePicker/LayoutPicker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';
import { TemplateSection } from '../templatePicker/TemplateSection';
// import { useRecentTemplates } from '../../../hooks/useRecentTemplate';
import type { CardTemplate } from '../scene/types';
// import { getTemplatesForShape } from '../templates/definations';
import { useCard } from '../../../context/CardContext';
import { setDefaultTemplate, useUserTemplates } from '../../../hooks/useUserTemplates';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { SaveTemplateModal } from '../templatePicker/SaveTemplateModal';

type Props = {
  library: ReturnType<typeof useUserTemplates>;
  selectedTemplateId: string;
  onSelect: (template: CardTemplate) => void;
};

export function TemplatesTab({ selectedTemplateId, onSelect, library }: Props) {
  // const { recentIds, recordTemplateUsed } = useRecentTemplates();

  const { shape, template, hasTemplateChanges } = useCard();
  const { isGuest } = useAuth();
  const { showToast } = useToast();
  const { templates: userTemplates, remove } = library;
  const [saveMode, setSaveMode] = useState<'save' | 'default' | null>(null);
  // const templates = useMemo(() => getTemplatesForShape(shape), [shape]);

  /* Recent recommendations are paused.
  const recentTemplates = useMemo(() => {
    const byId = new Map(templates.map((t) => [t.id, t]));
    const resolved = recentIds.map((id) => byId.get(id)).filter((t): t is CardTemplate => !!t);
    return resolved.length > 0 ? resolved : templates.slice(0, 5);
  }, [recentIds, templates]);
  */

  const [savingDefault, setSavingDefault] = useState(false);
  async function makeDefault() {
    if (hasTemplateChanges) {
      if (isGuest) showToast('Sign in to save a customized template as your default.');
      else setSaveMode('default');
      return;
    }
    setSavingDefault(true);
    try {
      await setDefaultTemplate(template.id, shape);
      showToast(`New ${postTypePlural[shape]} will use this layout and color.`);
    } catch { showToast('Could not save the default.', 'error'); }
    finally { setSavingDefault(false); }
  }

  const storeTemplates: CardTemplate[] = [];

  const handleSelect = (template: CardTemplate) => {
    onSelect(template);
    // recordTemplateUsed(template.id);
  };

  return (
    <View style={styles.wrap}>
      {/* <TemplateSection
        title="For you"
        templates={recentTemplates}
        selectedId={selectedTemplateId}
        onSelect={handleSelect}
      /> */}
      <LayoutPicker kind={shape} selected={template} onSelect={handleSelect} />
      <Pressable accessibilityRole="button" disabled={savingDefault} onPress={makeDefault} style={styles.defaultButton}>
        <Text style={styles.save}>{savingDefault ? 'Saving...' : `Set as default for ${postTypePlural[shape]}`}</Text>
      </Pressable>
      <View style={styles.userSection}>
        <View style={styles.userHeader}><Text style={styles.title}>Your templates</Text><Pressable onPress={() => { if (isGuest) showToast('Sign up to save templates.'); else setSaveMode('save'); }}><Text style={styles.save}>Save as template</Text></Pressable></View>
        <TemplateSection title="" templates={[]} saved={userTemplates} selectedId={selectedTemplateId} onSelect={handleSelect} onDelete={id => remove(id).catch(() => showToast('Could not delete template.', 'error'))} emptyLabel="Save a style to reuse it with new posts" />
      </View>
      <TemplateSection
        title="Template store"
        templates={storeTemplates}
        selectedId={selectedTemplateId}
        onSelect={handleSelect}
        emptyLabel="Coming soon — templates shared by other users"
      />
      <SaveTemplateModal visible={saveMode !== null} requireDefault={saveMode === 'default'} library={library} defaultName={`${template.name} style`} onClose={() => setSaveMode(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  defaultButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: Radius.sm, borderColor: Colors.BORDER },
  wrap: { gap: Spacing.lg }, userSection: { gap: Spacing.sm }, userHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: Colors.TEXT_HIGH, fontSize: FontSize.label, fontWeight: '600' }, save: { color: Colors.PRIMARY, fontSize: FontSize.caption, fontWeight: '700' }, empty: { color: Colors.TEXT_LOW, fontSize: FontSize.caption }, savedRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.SURFACE, borderWidth: 1, borderColor: Colors.BORDER }, savedApply: { flex: 1, gap: 2 }, savedName: { color: Colors.TEXT_HIGH, fontSize: FontSize.bodySmall, fontWeight: '700' }, savedMeta: { color: Colors.TEXT_LOW, fontSize: FontSize.caption }, delete: { color: Colors.TEXT_LOW, fontSize: FontSize.caption },
});
