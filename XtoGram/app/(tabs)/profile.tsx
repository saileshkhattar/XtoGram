import { useState } from 'react';
import type { TweetType } from '../../components/tweet/scene/types';
import { savedKind } from '../../components/tweet/templates/userTemplates';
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
  const { user, isGuest, logout, continueAsGuest } = useAuth();
  const { showToast } = useToast();
  const { templates, loading, remove } = useUserTemplates();
  const [kind, setKind] = useState<TweetType>('original');
  const visible = templates.filter(t => savedKind(t.snapshot) === kind);
  const { tweet, shape, applyTemplateSnapshot } = useCard();
  const signOut = async () => {
    await logout();
    router.replace('/(tabs)/home');
    try { await continueAsGuest(); }
    catch { showToast('Signed out. Guest access is temporarily unavailable.', 'error'); }
  };

  const openTemplate = (id: string) => {
    const saved = templates.find((template) => template._id === id);
    if (!tweet || shape !== kind) { showToast('Open a matching post on Home to apply this design.'); return; }
    if (!saved || !applyTemplateSnapshot(saved.snapshot)) { showToast('This template is no longer compatible.', 'error'); return; }
    if (!tweet) { showToast('Template applied. Load a post, then open Advanced Edit to refine it.'); router.push('/(tabs)/home'); return; }
    router.push(kind === 'original' ? '/edit-advanced' : '/(tabs)/home');
  };

  if (!user || isGuest) return <View style={styles.root}><TopNavBar title="Profile" showBack={false} /><ScrollView contentContainerStyle={styles.content}><DefaultTemplatePicker saved={templates} kind={kind} setKind={setKind} /><Text style={styles.emptyTitle}>Save your design library</Text><Text style={styles.emptyText}>Sign in to save templates and manage your account.</Text><Button label="Sign in" onPress={() => router.push('/login')} /></ScrollView></View>;

  return <View style={styles.root}>
    <TopNavBar title="Profile" showBack={false} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.account}><Text style={styles.name}>{user.name || 'ThreadTile user'}</Text><Text style={styles.email}>{user.email}</Text></View>
      <DefaultTemplatePicker saved={templates} kind={kind} setKind={setKind} />
      <View style={styles.section}><Text style={styles.heading}>Your templates</Text><Text style={styles.hint}>Tap a design to apply it and edit it on your current card.</Text>
        {loading ? <Text style={styles.hint}>Loading templates…</Text> : visible.length ? visible.map((template) => <View key={template._id} style={styles.templateRow}><Pressable style={styles.templateOpen} onPress={() => openTemplate(template._id)}><Text style={styles.templateName}>{template.name}</Text><Text style={styles.templateHint}>Apply to current card</Text></Pressable><Pressable hitSlop={8} onPress={() => remove(template._id).then(deleted => { if (deleted) showToast('Template deleted.'); }).catch(() => showToast('Could not delete template.', 'error'))}><Text style={styles.delete}>Delete</Text></Pressable></View>) : <Text style={styles.hint}>No saved templates yet. Customize a card on Home, then save it.</Text>}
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
