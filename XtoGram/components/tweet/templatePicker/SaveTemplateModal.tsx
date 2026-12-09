import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Platform, Modal, Pressable, ScrollView, Switch, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';
import { postTypePlural, savedKind } from '../templates/userTemplates';
import { useCard } from '../../../context/CardContext';
import { useToast } from '../../../context/ToastContext';
import { setDefaultTemplate, type useUserTemplates } from '../../../hooks/useUserTemplates';

type Props = {
  visible: boolean;
  requireDefault?: boolean;
  library: ReturnType<typeof useUserTemplates>;
  defaultName: string;
  onClose: () => void;
};

export function SaveTemplateModal({ visible, requireDefault = false, library, defaultName, onClose }: Props) {
  const { save, update, remove } = library;
  const { shape, captureTemplateSnapshot } = useCard();
  const templates = library.templates.filter(t => savedKind(t.snapshot) === shape);
  const { showToast } = useToast();
  const [name, setName] = useState(defaultName);
  const [makeDefault, setMakeDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(id?: string) {
    if (busy) return;
    if (!id && !name.trim()) { showToast('Give your template a name.', 'error'); return; }
    setBusy(true);
    try {
      const snapshot = captureTemplateSnapshot();
      const result = id ? await update(id, snapshot) : await save(name.trim(), snapshot);
      onClose();
      if (requireDefault || makeDefault) {
        try { await setDefaultTemplate('saved:' + result._id, shape); }
        catch { showToast('Template saved. Set it as default in Profile to try again.', 'error'); return; }
      }
      showToast(requireDefault || makeDefault ? 'Saved as your default template.' : 'Template saved.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not save template.', 'error');
    } finally { setBusy(false); }
  }
  useEffect(() => { if (visible) { setName(defaultName); setMakeDefault(false); } }, [defaultName, visible]);
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.sheet}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: Spacing.sm }}>
        <Text style={styles.title}>Save template</Text>
        <Text style={styles.hint}>Images are not saved. You can add a new photo whenever you use this design.</Text>
        <TextInput value={name} placeholder="Template name" placeholderTextColor={Colors.TEXT_LOW} style={styles.input} onChangeText={setName} />
        <View style={styles.row}><View style={styles.rowMain}>
          <Text style={styles.rowName}>Use by default for {postTypePlural[shape]}</Text>
          <Text style={styles.rowHint}>Apply this design the next time you paste or quick-share one.</Text>
        </View><Switch accessibilityLabel={`Use by default for ${postTypePlural[shape]}`} value={requireDefault || makeDefault} onValueChange={setMakeDefault} disabled={busy || requireDefault} /></View>
        <Pressable disabled={busy} style={styles.primary} onPress={() => submit()}><Text style={styles.primaryText}>Save as new</Text></Pressable>
        {templates.length > 0 ? <><Text style={styles.section}>Update existing</Text>{templates.map((template) => <View key={template._id} style={styles.row}><Pressable style={styles.rowMain} disabled={busy} onPress={() => submit(template._id)}><Text style={styles.rowName}>{template.name}</Text><Text style={styles.rowHint}>Replace this template’s current style</Text></Pressable><Pressable onPress={() => remove(template._id).catch(() => showToast('Could not delete template.', 'error'))} hitSlop={8}><Text style={styles.delete}>Delete</Text></Pressable></View>)}</> : null}
        <Pressable onPress={onClose} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable>
      </ScrollView></SafeAreaView>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.58)' }, sheet: { backgroundColor: Colors.SURFACE_RAISED, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.screen, gap: Spacing.sm, maxHeight: '80%' }, title: { color: Colors.TEXT_HIGH, fontSize: FontSize.h3, fontWeight: '700' }, hint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption, lineHeight: 17 }, input: { minHeight: 44, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER, paddingHorizontal: Spacing.sm, color: Colors.TEXT_HIGH, fontSize: FontSize.body }, primary: { alignItems: 'center', borderRadius: Radius.sm, backgroundColor: Colors.PRIMARY, paddingVertical: 12 }, primaryText: { color: Colors.BG_BASE, fontSize: FontSize.bodySmall, fontWeight: '800' }, section: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700', marginTop: Spacing.sm, textTransform: 'uppercase' }, row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER, padding: Spacing.sm }, rowMain: { flex: 1, gap: 2 }, rowName: { color: Colors.TEXT_HIGH, fontSize: FontSize.bodySmall, fontWeight: '700' }, rowHint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption }, delete: { color: Colors.ERROR, fontSize: FontSize.caption }, cancel: { alignItems: 'center', paddingVertical: Spacing.sm }, cancelText: { color: Colors.TEXT_MED, fontSize: FontSize.bodySmall, fontWeight: '700' },
});
