import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';
import { apiGet } from '../../../utils/api';
import { setDefaultTemplate } from '../../../hooks/useUserTemplates';
import { LayoutPicker } from './LayoutPicker';
import { TemplateThumb } from './TemplateThumb';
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
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} disabled={busy || (!key && !failed)}
      onPress={() => failed ? setRetry(n => n + 1) : setExpanded(!expanded)}>
      <Text style={styles.title}>Default template</Text>
      <Text style={styles.choice}>{failed ? 'Could not load · Retry' : current ? (current.saved ? current.template.name : current.template.name + ' / ' + colorName) + ' · Change' : 'Loading…'}</Text>
    </Pressable>
    <Text style={styles.hint}>Applied automatically when you paste or quick-share new {postTypePlural[kind]}.</Text>
    <View style={styles.kinds}>{(['original', 'quote', 'thread', 'reply'] as const).map(k =>
      <Pressable key={k} disabled={busy} accessibilityRole="tab" accessibilityState={{ selected: k === kind }}
        onPress={() => { setKind(k); setExpanded(true); }} style={[styles.kind, k === kind && styles.active]}>
        <Text style={styles.title}>{{original: 'Post', quote: 'Quote', thread: 'Thread', reply: 'Replies'}[k]}</Text>
      </Pressable>)}</View>
    {expanded && current && <View style={styles.section}>
      <LayoutPicker kind={kind} selected={choice.template} onSelect={t => setDraft(t.id)} />
      {savedChoices.length > 0 && <><Text style={styles.title}>Your templates</Text>
        <ScrollView horizontal contentContainerStyle={{gap: Spacing.sm}}>{savedChoices.map(t =>
          <TemplateThumb key={t.key} template={t.template} snapshot={t.saved?.snapshot} selected={choice.key === t.key}
            onPress={() => setDraft(t.key)} />)}</ScrollView></>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => select(choice.key)} style={styles.active}>
        <Text style={[styles.choice,{padding:12}]}>{busy ? 'Saving...' : `Set default for ${postTypePlural[kind]}`}</Text>
      </Pressable>
    </View>}
    {!expanded && current && <TemplateThumb template={current.template} snapshot={current.saved?.snapshot} selected onPress={() => setExpanded(true)} />}

  </View>;
}
const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  kind: { padding: 8, borderRadius: Radius.sm },
  active: { backgroundColor: Colors.SURFACE_RAISED, borderWidth: 1, borderColor: Colors.PRIMARY },
  section: { padding: Spacing.md, gap: Spacing.sm, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderTopWidth: 1, borderColor: Colors.BORDER_SOFT },
  title: { color: Colors.TEXT_HIGH, fontWeight: '600', fontSize: FontSize.label },
  hint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption },
  choice: { color: Colors.PRIMARY, fontWeight: '600', paddingVertical: 4 },
});
