import { useState } from 'react';
import type { TweetType } from '../../components/tweet/scene/types';
import { templateChoices } from '../../components/tweet/templates/userTemplates';
import { TemplateThumb } from '../../components/tweet/templatePicker/TemplateThumb';
import { Feather } from '@expo/vector-icons';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { env } from '../../config/env';
import { router } from 'expo-router';
import TopNavBar from '../../components/ui/TopNavbar';
import Button from '../../components/ui/Button';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useUserTemplates } from '../../hooks/useUserTemplates';
import { useCard } from '../../context/CardContext';

import { DefaultTemplatePicker } from '../../components/tweet/templatePicker/DefaultTemplatePicker';

export default function Profile() {
  const { user, isGuest, logout } = useAuth();
  const { showToast } = useToast();
  const { templates, loading, remove } = useUserTemplates();
  const [kind, setKind] = useState<TweetType>('original');
  const [defaultKind, setDefaultKind] = useState<TweetType>('original');
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const visible = templateChoices(templates, [], kind);
  const { tweet, shape, applyTemplateSnapshot } = useCard();
  const signOut = async () => {
    await logout();
    router.replace('/landing');
  };

  const openTemplate = (id: string) => {
    const saved = templates.find((template) => template._id === id);
    if (!tweet || shape !== kind) { showToast('Open a matching post on Home to apply this design.'); return; }
    if (!saved || !applyTemplateSnapshot(saved.snapshot)) { showToast('This template is no longer compatible.', 'error'); return; }
    if (!tweet) { showToast('Template applied. Load a post, then open Advanced Edit to refine it.'); router.push('/(tabs)/home'); return; }
    router.push(kind === 'original' ? '/edit-advanced' : '/(tabs)/home');
  };

  const defaults = <View style={styles.section}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: defaultsOpen }} onPress={() => setDefaultsOpen(!defaultsOpen)} style={styles.templateRow}>
      <Text style={[styles.heading, styles.templateOpen]}>Default templates</Text>
      <Feather name={defaultsOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.TEXT_MED} />
    </Pressable>
    {defaultsOpen && <DefaultTemplatePicker saved={templates} kind={defaultKind} setKind={setDefaultKind} />}
  </View>;
  if (!user || isGuest) return <View style={styles.root}><TopNavBar title="Profile" showBack={false} /><ScrollView contentContainerStyle={styles.content}>{defaults}<Text style={styles.emptyTitle}>Save your design library</Text><Text style={styles.emptyText}>Sign in to save templates and manage your account.</Text><Button label="Sign in" onPress={() => router.push('/login')} /></ScrollView></View>;

  return <View style={styles.root}>
    <TopNavBar title="Profile" showBack={false} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.account}><Text style={styles.name}>{user.name || 'ThreadTile user'}</Text><Text style={styles.email}>{user.email}</Text></View>
      {defaults}
      <View style={styles.section}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: libraryOpen }} onPress={() => setLibraryOpen(!libraryOpen)} style={styles.templateRow}>
          <Text style={[styles.heading, styles.templateOpen]}>Your templates ({templates.length})</Text>
          <Feather name={libraryOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.TEXT_MED} />
        </Pressable>
        {libraryOpen && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }}>
          {(['original', 'quote', 'thread', 'reply'] as const).map(type => <Pressable key={type} accessibilityRole="tab" accessibilityState={{ selected: kind === type }} onPress={() => setKind(type)}
            style={{ padding: Spacing.sm, borderRadius: Radius.sm, backgroundColor: kind === type ? Colors.PRIMARY_DIM : Colors.SURFACE }}>
            <Text style={{ color: kind === type ? Colors.PRIMARY : Colors.TEXT_MED }}>{{ original: 'Post', quote: 'Quote', thread: 'Thread', reply: 'Replies' }[type]}</Text>
          </Pressable>)}
        </View>}
        {libraryOpen && (loading ? <Text style={styles.hint}>Loading templates…</Text> : visible.length ? <>
          <Text style={styles.hint}>Tap a design to apply it to your current card.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }}>
            {visible.map(({ key, template, saved }) => saved && <TemplateThumb key={key} template={template} snapshot={saved.snapshot} selected={false}
              onPress={() => openTemplate(saved._id)} onDelete={() => remove(saved._id).then(deleted => { if (deleted) showToast('Template deleted.'); }).catch(() => showToast('Could not delete template.', 'error'))} />)}
          </View>
        </> : <Text style={styles.hint}>No saved templates for this post type yet.</Text>)}
      </View>
      <View style={styles.section}><Text style={styles.heading}>Password</Text>{user.provider === 'password' ? <Button label="Change password" variant="secondary" onPress={() => router.push('/change-password')} /> : <Text style={styles.hint}>This account uses Google sign-in, so its password is managed by Google.</Text>}</View>
      <Button label="Log out" variant="ghost" onPress={signOut} />
      <Button label="Delete account" variant="ghost" onPress={() =>
        Linking.openURL(`${env.apiUrl}/delete-account`).catch(() => showToast('Could not open the account deletion page.', 'error'))
      } />
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.BG_BASE }, content: { padding: Spacing.screen, gap: Spacing.lg, paddingBottom: Spacing.xxl }, account: { gap: Spacing.xs }, name: { color: Colors.TEXT_HIGH, fontSize: FontSize.h2, fontWeight: '700' }, email: { color: Colors.TEXT_LOW, fontSize: FontSize.body }, section: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, heading: { color: Colors.TEXT_HIGH, fontSize: FontSize.label, fontWeight: '700' }, hint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption, lineHeight: 17 }, templateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.BORDER_SOFT }, templateOpen: { flex: 1, gap: 2 }, templateName: { color: Colors.TEXT_HIGH, fontSize: FontSize.bodySmall, fontWeight: '700' }, templateHint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption }, delete: { color: Colors.ERROR, fontSize: FontSize.caption }, empty: { flex: 1, justifyContent: 'center', padding: Spacing.screen, gap: Spacing.md }, emptyTitle: { color: Colors.TEXT_HIGH, fontSize: FontSize.h2, fontWeight: '700' }, emptyText: { color: Colors.TEXT_LOW, fontSize: FontSize.body, lineHeight: 22 },
});
