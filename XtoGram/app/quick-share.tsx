import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../components/ui/Button';
import { Colors, Spacing } from '../constants/theme';
import { Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PreparingCard } from '../components/tweet/PreparingCard';
import { presentationNodes } from '../components/tweet/scene/plan';
import CardResult, { type CardResultHandle } from '../components/tweet/CardResult';
import { saveImageToLibrary, shareImage } from '../components/tweet/exportCard';
import { imageUrisOf, loadImage } from '../components/tweet/skia/imageCache';
import { useAuth } from '../context/AuthContext';
import { useCard } from '../context/CardContext';
import { fetchTweetByUrl } from '../utils/tweetApi';
import { trimQuoteDepth } from '../utils/conversation';

export default function QuickShare() {
  const { id, request } = useLocalSearchParams<{ id?: string; request?: string }>();
  return <SharedPost key={request ?? id} id={id} />;
}

function SharedPost({ id }: { id?: string }) {
  const auth = useAuth();
  const card = useCard();
  const sharedTweet = useMemo(() => presentationNodes(card.visibleNodes, card.template)
    .find(n => n.id === card.tweet?.id) ?? card.tweet, [card.visibleNodes, card.template, card.tweet]);
  const latest = useRef({ auth, card });
  latest.current = { auth, card };
  const focused = useIsFocused();
  const active = useRef(false);
  const result = useRef<CardResultHandle>(null);
  const opened = useRef(false);
  const busy = useRef(false);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const [stageHeight, setStageHeight] = useState(0);
  const { width } = useWindowDimensions();
  const valid = !!id && /^\d{1,20}$/.test(id);

  useEffect(() => {
    active.current = focused;
    return () => { active.current = false; };
  }, [focused]);

  useEffect(() => {
    if (!focused || prepared || auth.isLoading || !valid) return;
    let cancelled = false;
    async function prepare() {
      try {
        const session = latest.current.auth;
        if (!session.user && !session.isGuest) await session.continueAsGuest();
        if (cancelled) return;
        const data = await fetchTweetByUrl('https://x.com/i/status/' + id);
        if (cancelled) return;
        if (data.guest) latest.current.auth.setGuestRemaining(data.guest.remaining);
        const focus = data.focusIndex;
        const tweet = trimQuoteDepth(data.nodes[focus], Math.min(1, data.limits.quoteDepth));
        latest.current.card.setConversation(data);
        const images = await Promise.all([...new Set(imageUrisOf(tweet))].map(loadImage));
        if (images.some(image => !image)) throw new Error('One of the post images could not be loaded.');
        if (!cancelled) setPrepared(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not prepare this post.');
      }
    }
    void prepare();
    return () => { cancelled = true; };
  }, [auth.isLoading, valid, id, attempt, focused, prepared]);

  async function share() {
    if (busy.current || !active.current) return;
    busy.current = true;
    setSharing(true);
    setError('');
    try {
      const image = await result.current?.getExportImage();
      if (!image) throw new Error('The card could not be rendered.');
      if (active.current) await shareImage(image);
    } catch (e) {
      if (active.current) setError(e instanceof Error ? e.message : 'Could not open sharing.');
    } finally {
      busy.current = false;
      if (active.current) setSharing(false);
    }
  }

  useEffect(() => {
    if (ready && focused && !opened.current) {
      opened.current = true;
      void share();
    }
  }, [ready, focused]);

  async function save() {
    setSaving(true);
    try {
      const image = await result.current?.getExportImage();
      if (image) await saveImageToLibrary(image);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the card.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, padding: Spacing.md, gap: Spacing.sm, backgroundColor: Colors.BG_BASE }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        onLayout={event => setStageHeight(event.nativeEvent.layout.height)}>
        {prepared && sharedTweet && stageHeight > 0 ? (
          <CardResult ref={result} tweet={sharedTweet} template={card.template}
            previewWidth={width - 32} availableHeight={stageHeight}
            onFrameRatioChange={ignoreRatio} frameBackgroundColor={card.frameBackgroundColor}
            cardPadding={card.cardPadding} cardRadius={card.cardRadius} cardColorOverride={card.cardColorOverride}
            saving={saving} sharing={sharing} onSave={save} onShare={share}
            onReady={() => setReady(true)} onOpenAdjust={() => router.replace('/(tabs)/home')} />
        ) : valid && !error ? <PreparingCard label="Preparing your post..." /> : null}
      </View>
      {!valid && <Text style={{ color: Colors.TEXT_HIGH }}>Share an X post link to create a card.</Text>}
      {!!error && <Text style={{ color: Colors.ERROR }} accessibilityRole="alert">{error}</Text>}
      {!!error && valid && <Button label="Retry" onPress={() => {
        setError('');
        if (prepared) void share();
        else setAttempt(value => value + 1);
      }} />}
      <Button label={prepared ? 'Edit card' : 'Open ThreadTile'} onPress={() => router.replace(
        auth.user || auth.isGuest ? '/(tabs)/home' : '/landing'
      )} />
    </SafeAreaView>
  );
}

function ignoreRatio() {}
