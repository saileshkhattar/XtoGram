import { photoGallery, sourceUrl } from '../../../utils/photoGallery';
import { useEffect, useState } from 'react';
import {
  Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, Switch, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PhotoViewer } from './PhotoViewer';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';
import { useCard } from '../../../context/CardContext';
import { useToast } from '../../../context/ToastContext';
import { applyOverrides } from '../../../utils/conversation';
import type { Tweet, TweetMedia } from '../../../types/tweet';

const MAX_PHOTOS = 4;
const MAX_CHARS = 5000;
type Draft = { text: string; media: TweetMedia[] };

const sameMedia = (a: TweetMedia[], b: TweetMedia[]) =>
  a.length === b.length && a.every((m, i) => m.url === b[i].url && m.fit === b[i].fit);

export function TweetEditorModal({ node, initialPhoto, onClose }: { node: Tweet | null; initialPhoto?: TweetMedia; onClose: () => void }) {
  const { overrides, setOverride, resetOverride } = useCard();
  const { showToast } = useToast();
  const [viewing, setViewing] = useState<TweetMedia | null>(null);
  const [target, setTarget] = useState<'tweet' | 'quote'>('tweet');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  // Start from what the user currently sees (their earlier edits included).
  useEffect(() => {
    if (!node) return;
    const current = applyOverrides(node, overrides);
    const next: Record<string, Draft> = { [node.id]: { text: current.text, media: current.media.slice(0, MAX_PHOTOS) } };
    if (current.quotedTweet) {
      next[current.quotedTweet.id] = { text: current.quotedTweet.text, media: current.quotedTweet.media.slice(0, MAX_PHOTOS) };
    }
    setDrafts(next);
    setViewing(initialPhoto ?? null);
    setTarget('tweet');
  }, [node?.id]);

  if (!node) return null;
  const quote = node.quotedTweet;
  const original = target === 'quote' && quote ? quote : node;
  const draft = drafts[original.id];
  if (!draft) return null;

  const update = (patch: Partial<Draft>) =>
    setDrafts((d) => ({ ...d, [original.id]: { ...d[original.id], ...patch } }));

  const addPhotos = async () => {
    const room = MAX_PHOTOS - draft.media.length;
    if (room <= 0) { showToast(`Up to ${MAX_PHOTOS} photos per tweet.`); return; }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { showToast('Allow photo access to add photos.', 'error'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: room, quality: 1,
    });
    if (result.canceled) return;
    const added = result.assets.map((a) => ({ url: a.uri, width: a.width, height: a.height }));
    update({ media: [...draft.media, ...added].slice(0, MAX_PHOTOS) });
  };

  const done = () => {
    for (const t of quote ? [node, quote] : [node]) {
      const d = drafts[t.id];
      if (!d) continue;
      if (d.text === t.text && sameMedia(d.media, t.media.slice(0, MAX_PHOTOS))) resetOverride(t.id);   // back to the original
      else setOverride(t.id, { text: d.text, media: d.media });
    }
    onClose();
  };

  const photos = photoGallery(original.media, draft.media);
  const fit = draft.media.length > 0 && draft.media.every(m => m.fit === 'contain');
  function toggle(photo: TweetMedia) {
    const selected = draft.media.some(m => sourceUrl(m) === sourceUrl(photo));
    if (selected) update({ media: draft.media.filter(m => sourceUrl(m) !== sourceUrl(photo)) });
    else if (draft.media.length < MAX_PHOTOS) update({ media: [...draft.media, photo] });
    else showToast('Deselect a photo to add another.');
  }
  return (
    <Modal visible animationType="slide" onRequestClose={() => viewing ? setViewing(null) : onClose()}>
      <SafeAreaProvider style={s.root}>
      {viewing ? <PhotoViewer photo={viewing} onClose={() => setViewing(null)} onCrop={photo => {
        const i = draft.media.findIndex(m => sourceUrl(m) === sourceUrl(viewing));
        if (i < 0 && draft.media.length >= MAX_PHOTOS) { showToast('Deselect a photo before adding the crop.'); return; }
        update({ media: i < 0 ? [...draft.media, photo] : draft.media.map((m,j) => j === i ? photo : m) });
        setViewing(null);
      }} /> : <SafeAreaView style={s.root}><KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={s.link}>Cancel</Text></Pressable>
          <Text style={s.title}>Edit tweet</Text>
          <Pressable onPress={done} hitSlop={10}><Text style={[s.link, s.done]}>Done</Text></Pressable>
        </View>

        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          {quote && (
            <View style={s.segment}>
              {(['tweet', 'quote'] as const).map((k) => (
                <Pressable key={k} onPress={() => setTarget(k)} style={[s.seg, target === k && s.segActive]}>
                  <Text style={[s.segText, target === k && s.segTextActive]}>{k === 'tweet' ? 'Tweet' : 'Quoted tweet'}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={s.label}>Photos ({draft.media.length} of {MAX_PHOTOS} selected)</Text>
          <View style={s.fitRow}><Text style={s.title}>Fit whole images</Text>
            <Switch accessibilityLabel="Fit whole images" disabled={!draft.media.length} value={fit}
              onValueChange={enabled => update({media: draft.media.map(m => ({...m, fit: enabled ? 'contain' : 'cover'}))})} />
          </View>
          <ScrollView horizontal contentContainerStyle={{gap: Spacing.sm}}>
            {photos.map(photo => {
              const index = draft.media.findIndex(m => sourceUrl(m) === sourceUrl(photo));
              return <View key={sourceUrl(photo)}>
                <Pressable accessibilityLabel="View or crop photo" onPress={() => setViewing(photo)}>
                  <Image source={{uri: photo.url}} style={s.thumb} /></Pressable>
                <Pressable accessibilityRole="checkbox" accessibilityState={{checked: index >= 0}} onPress={() => toggle(photo)} style={s.photoAction}>
                  <Text style={s.link}>{index >= 0 ? 'Selected ' + (index + 1) : 'Select'}</Text>
                </Pressable>
              </View>;
            })}
            <Pressable onPress={addPhotos} style={[s.thumb,s.add]}><Feather name="plus" size={22} color={Colors.TEXT_HIGH}/><Text style={s.link}>Add</Text></Pressable>
          </ScrollView>
          {photos.length > 0 && <Text style={s.link}>Tap a photo to view or crop it.</Text>}
          <Text style={s.label}>Text</Text>
          <TextInput
            multiline
            value={draft.text}
            onChangeText={(text) => update({ text })}
            maxLength={MAX_CHARS}
            placeholder="Tweet text"
            placeholderTextColor={Colors.TEXT_LOW}
            textAlignVertical="top"
            style={s.input}
          />

          <Pressable onPress={() => update({ text: original.text, media: original.media.slice(0, MAX_PHOTOS) })} style={{ marginTop: Spacing.lg }}>
            <Text style={s.reset}>Reset to original</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView></SafeAreaView>}
      </SafeAreaProvider>
    </Modal>
  );
}

const s = StyleSheet.create({
  fitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoAction: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  root: { flex: 1, backgroundColor: Colors.BG_BASE },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  title: { color: Colors.TEXT_HIGH, fontSize: FontSize.body, fontWeight: '700' },
  link: { color: Colors.TEXT_MED, fontSize: FontSize.body },
  done: { color: Colors.PRIMARY, fontWeight: '700' },
  body: { padding: Spacing.lg, gap: Spacing.sm },
  label: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '600', textTransform: 'uppercase', marginTop: Spacing.md },
  input: { minHeight: 180, color: Colors.TEXT_HIGH, fontSize: FontSize.body, backgroundColor: Colors.SURFACE, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.BORDER },
  thumb: { width: 84, height: 84, borderRadius: Radius.sm, backgroundColor: Colors.SURFACE },
  add: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.BORDER, borderStyle: 'dashed' },
  remove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
  reset: { color: Colors.TEXT_MED, fontSize: FontSize.bodySmall, textAlign: 'center' },
  segment: { flexDirection: 'row', borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER, overflow: 'hidden' },
  seg: { flex: 1, paddingVertical: Spacing.sm, alignItems: 'center' },
  segActive: { backgroundColor: Colors.PRIMARY },
  segText: { color: Colors.TEXT_MED, fontSize: FontSize.bodySmall, fontWeight: '600' },
  segTextActive: { color: '#000' },
});