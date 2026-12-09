import { useCallback, useMemo, useState } from 'react';
import { AppState, Pressable, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';
import { apiGet } from '../../../utils/api';
import { setDefaultTemplate } from '../../../hooks/useUserTemplates';
import { LayoutPicker } from './LayoutPicker';
import { TemplateThumb, TemplateThumbSkeleton } from './TemplateThumb';
import type { TweetType } from '../scene/types';
import { colorVariants, paletteId, getTemplatesForShape } from '../templates/definations';
import { postTypePlural, templateChoices, type UserTemplate } from '../templates/userTemplates';

export function DefaultTemplatePicker({ saved, kind, setKind }: { saved: UserTemplate[]; kind: TweetType; setKind: (kind: TweetType) => void }) {
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const [key, setKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const cancel = useCallback(() => {
    setDraft(null);
    setExpanded(false);
  }, []);
  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') cancel();
    });
    return () => { subscription.remove(); cancel(); };
  }, [cancel]));
  useFocusEffect(useCallback(() => {
    if (!user && !isGuest) return;
    let active = true;
    setKey(null);
    setDraft(null);
    setFailed(false);
    apiGet('/api/user-templates/default?kind=' + kind).then(result => {
      if (active) setKey(result.key);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [user?.id, isGuest, retry, saved, kind]));

  const choices = useMemo(() => templateChoices(saved, getTemplatesForShape(kind), kind), [saved, kind]);
  async function select(value: string) {
    if (busy) return;
    setBusy(true);
    try {
      await setDefaultTemplate(value, kind);
      setKey(value);
      setDraft(null);
      setExpanded(false);

    } catch { showToast('Could not change your default template.', 'error'); }
    finally { setBusy(false); }
  }
  const current = choices.find(t => t.key === key);
  const choice = choices.find(t => t.key === draft) ?? current ?? choices[0];
  const colorName = current && colorVariants.find(v => v.id === paletteId(current.template))?.name;
  const savedChoices = choices.filter(t => t.saved);
  return <View style={styles.section}>
    <View style={styles.headerRow}>
      <View style={[styles.summary, expanded && styles.currentDefault]}>
        <Text style={styles.templateName}><Text style={styles.title}>Current default – </Text>{failed ? 'Could not load' : current ? [current.template.name, !current.saved && colorName].filter(Boolean).join(' / ') : 'Loading…'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={failed ? 'Retry loading default template' : expanded ? 'Cancel default template changes' : 'Change default template'}
        accessibilityState={{ expanded, disabled: busy || (!key && !failed) }} disabled={busy || (!key && !failed)}
        onPress={() => failed ? setRetry(n => n + 1) : expanded ? cancel() : setExpanded(true)}
        hitSlop={6} style={({ pressed }) => [styles.button, styles.changeButton, (pressed || busy || (!key && !failed)) && styles.dimmed]}>
        <Text style={styles.changeLabel}>{failed ? 'Retry' : expanded ? 'Cancel' : 'Change'}</Text>
      </Pressable>
    </View>
    <Text style={styles.hint}>Applied automatically when you paste or quick-share new {postTypePlural[kind]}.</Text>
    <View style={styles.kinds}>{(['original', 'quote', 'thread', 'reply'] as const).map(k =>
      <Pressable key={k} disabled={busy} accessibilityRole="tab" accessibilityState={{ selected: k === kind }}
        onPress={() => { if (k !== kind) { cancel(); setKind(k); } }} style={[styles.kind, k === kind && styles.active]}>
        <Text style={styles.title}>{{original: 'Post', quote: 'Quote', thread: 'Thread', reply: 'Replies'}[k]}</Text>
      </Pressable>)}</View>
    {expanded && current && <View style={styles.section}>
      <LayoutPicker kind={kind} selected={choice.template} savedSelected={!!choice.saved} onSelect={t => setDraft(t.id)}>
        {savedChoices.map(t =>
          <TemplateThumb key={t.key} template={t.template} snapshot={t.saved?.snapshot} selected={choice.key === t.key}
            onPress={() => setDraft(t.key)} />)}
      </LayoutPicker>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => select(choice.key)} style={({ pressed }) => [styles.button, styles.saveButton, (pressed || busy) && styles.dimmed]}>
        <Text style={styles.saveLabel}>{busy ? 'Saving...' : 'Set default'}</Text>
      </Pressable>
    </View>}
    {!expanded && (current
      ? <TemplateThumb key={current.key} template={current.template} snapshot={current.saved?.snapshot} selected onPress={() => setExpanded(true)} />
      : !failed && <TemplateThumbSkeleton />)}

  </View>;
}
const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  summary: { flex: 1, gap: Spacing.xs },
  templateName: { color: Colors.TEXT_MED, fontSize: FontSize.body },
  currentDefault: { borderLeftWidth: 2, borderColor: Colors.PRIMARY, paddingLeft: Spacing.sm },
  button: { alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm, backgroundColor: Colors.PRIMARY },
  changeButton: { minHeight: 32, paddingHorizontal: 10 },
  saveButton: { minHeight: 48, marginTop: Spacing.sm, padding: Spacing.sm },
  saveLabel: { color: Colors.BG_BASE, fontSize: FontSize.body, fontWeight: '700', textAlign: 'center' },
  changeLabel: { color: Colors.BG_BASE, fontSize: FontSize.label, fontWeight: '700' },
  dimmed: { opacity: 0.6 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  kind: { padding: 8, borderRadius: Radius.sm },
  active: { backgroundColor: Colors.SURFACE_RAISED, borderWidth: 1, borderColor: Colors.PRIMARY },
  section: { gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderTopWidth: 1, borderColor: Colors.BORDER_SOFT },
  title: { color: Colors.TEXT_HIGH, fontWeight: '600', fontSize: FontSize.label },
  hint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption },
  choice: { color: Colors.PRIMARY, fontWeight: '600', paddingVertical: 4 },
});
