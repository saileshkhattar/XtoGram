import { PreparingCard } from '../../components/tweet/PreparingCard';
import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ScrollView,
  Dimensions,
  Pressable,
} from 'react-native';
import TopNavBar from '../../components/ui/TopNavbar';
import HomeHero from '../../components/tweet/HomeHero';
import CardResult, { type FramePlacement, type CardResultHandle } from '../../components/tweet/CardResult';
import { EditSheet, type EditSheetHandle, PEEK_HEIGHT } from '../../components/tweet/editSheet/EditSheet';
import { Colors, Spacing } from '../../constants/theme';
import { useCard } from '../../context/CardContext';
import ScatteredIcons from '../../utils/scatteredIcons';
import { imageUrisOf, loadImage } from '../../components/tweet/skia/imageCache';
import { fetchTweetByUrl } from '../../utils/tweetApi';
import { saveImageToLibrary, shareImage } from '../../components/tweet/exportCard';
import { useAuth } from '../../context/AuthContext';
import GuestBanner from '../../components/ui/GuestBanner';
import { useToast } from '../../context/ToastContext';
import { PagePager } from '../../components/tweet/scene/PagePager';
import IconButton from '../../components/ui/iconButton';
import { SeriesExporter, type SeriesExporterHandle } from '../../components/tweet/scene/SeriesExporter';
import { useUserTemplates } from '../../hooks/useUserTemplates';
import { SaveTemplateModal } from '../../components/tweet/templatePicker/SaveTemplateModal';


const SCREEN_WIDTH = Dimensions.get('window').width;
const PREVIEW_WIDTH = SCREEN_WIDTH - Spacing.screen * 2;
// Both single cards and carousel pages share this width budget so switching
// content shape does not make the result jump horizontally.
const RESULT_CHROME_HEIGHT = 128;

export default function Home() {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [readyCard, setReadyCard] = useState(-1);
  const [readySheet, setReadySheet] = useState(-1);
  const [workspaceHeight, setWorkspaceHeight] = useState(0);
  const [placement, setPlacement] = useState<FramePlacement>();
  const [frameRatio, setFrameRatio] = useState(0.8);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);

  const {
    tweet,
    setConversation,
    template: selectedTemplate,
    setTemplate: setSelectedTemplate,
    frameBackgroundColor,
    setFrameBackgroundColor,
    cardColorOverride,
    cardRadius,
    setCardRadius,
    cardPadding,
    setCardPadding,
    backgroundImageUri,
    setBackgroundImageUri,
    cardBackgroundImageUri,
    backgroundImageBlur,
    setBackgroundImageBlur,
    cardBackgroundImageBlur,
    conversation, 
    selection, 
    isMulti, 
    pages, 
    pageColor,
    isPlanning,
  } = useCard();

  const { setGuestRemaining, isGuest } = useAuth();
  const { showToast } = useToast();
  const library = useUserTemplates();




  const cardResultRef = useRef<CardResultHandle>(null);
  const editSheetRef = useRef<EditSheetHandle>(null);
  const scatterFade = useRef(new Animated.Value(0)).current;
  const lastFetch = useRef<{ url: string; at: number } | null>(null);
  const exporterRef = useRef<SeriesExporterHandle>(null);
  const handleCardReady = useCallback(() => setReadyCard(current => Math.max(current, generation)), [generation]);
  const handleSheetReady = useCallback(() => setReadySheet(current => Math.max(current, generation)), [generation]);

  useEffect(() => {
    Animated.timing(scatterFade, {
      toValue: 1,
      duration: 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);



  const handleSubmit = async () => {
    const trimmed = url.trim();
    if (!trimmed || loading) return;
    const last = lastFetch.current;
    if (conversation && last && last.url === trimmed && Date.now() - last.at < 60_000) return;
    Keyboard.dismiss();
    setError('');

    setLoading(true);
    try {
      const data = await fetchTweetByUrl(trimmed);
      setGeneration(current => current + 1);
      setConversation(data);
      const selected = data.nodes.slice(data.defaultRange.start, data.defaultRange.end + 1);
      await Promise.all([...new Set(selected.flatMap(imageUrisOf))].map(loadImage));
      lastFetch.current = { url: trimmed, at: Date.now() };
      if (data.more.budgetExhausted || data.more.truncatedByPageCap) {
        showToast('Part of this conversation could not be loaded.');
      }
      if (data.guest) {
        setGuestRemaining(data.guest.remaining);
      }
    } catch (e: any) {
      if (e.code === 'GUEST_LIMIT_REACHED') {
        setGuestRemaining(0);
        showToast('Free limit reached. Sign up from the banner to keep creating.', 'error');
      } else {
        setError(e.message || 'Could not fetch that tweet — check the link and try again');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const image = await cardResultRef.current?.getExportImage();
      if (!image) throw new Error('Card is not ready yet');
      await saveImageToLibrary(image);
      showToast('Card saved to your photo library.', 'success');
    } catch (e: any) {
      showToast(e.message || 'Could not save your card.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      const image = await cardResultRef.current?.getExportImage();
      if (!image) throw new Error('Card is not ready yet');
      await shareImage(image);
    } catch (e: any) {
      showToast(e.message || 'Could not share your card.', 'error');
    } finally {
      setSharing(false);
    }
  };

  const handleSaveSeries = async () => {
  if (saving || pages.length === 0) return;
  setSaving(true);
  showToast(`Saving ${pages.length} cards…`);
  try {
    await exporterRef.current?.renderAll(pages, selectedTemplate, pageColor, async (image) => {
      await saveImageToLibrary(image);
    });
    showToast(`${pages.length} cards saved to your photo library.`, 'success');
  } catch (e: any) {
    showToast(e.message || 'Could not save your cards.', 'error');
  } finally {
    setSaving(false);
  }
  };

  const resultPreviewWidth = stage.h > 0
    ? Math.min(PREVIEW_WIDTH, Math.max(152, (stage.h - RESULT_CHROME_HEIGHT) * 0.8))
    : PREVIEW_WIDTH;

  return (
      <View style={styles.root}>
      <ScatteredIcons fadeIn={scatterFade} />
      <SeriesExporter ref={exporterRef} />

      <TopNavBar title="Home" showBack={false} />
      <GuestBanner />
      <KeyboardAvoidingView onLayout={(event) => setWorkspaceHeight(event.nativeEvent.layout.height)} style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {tweet ? (
          <View style={styles.generatedContent}>
          <HomeHero
            url={url}
            onChangeUrl={(text) => {
              setUrl(text);
              if (error) setError('');
            }}
            error={error}
            loading={loading}
            onSubmit={handleSubmit}
            compact
          />
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" style={styles.editButton} onPress={() => editSheetRef.current?.expand('content')}>
              <Feather name="edit-3" size={16} color={Colors.BG_BASE} /><Text style={styles.editLabel}>Edit</Text>
            </Pressable>
            {!isGuest && <Pressable accessibilityRole="button" style={styles.saveTemplate} onPress={() => setSaveTemplateOpen(true)}>
              <Feather name="bookmark" size={16} color={Colors.TEXT_HIGH} /><Text style={styles.saveTemplateText}>Save template</Text>
            </Pressable>}
          </View>
          <View
            style={styles.previewStage}
            onLayout={(e) => {
              if (keyboardOpen) return;
              const { width, height } = e.nativeEvent.layout;
              setStage((current) =>
                Math.abs(current.w - width) < 1 && Math.abs(current.h - height) < 1
                  ? current
                  : { w: width, h: height },
              );
            }}
          >
            {stage.h > 0 && (isMulti ? (
                <View style={styles.pagerStage}>
                <PagePager
                  onReady={handleCardReady}
                  key={`${generation}-${conversation?.focusTweetId}-${selection?.start}-${selection?.end}-${pages.length}`}
                  pages={pages}
                  template={selectedTemplate}
                  width={resultPreviewWidth}
                  pageColor={pageColor}
                />
                <View style={{ flexDirection: 'row', gap: Spacing.md }}>
                  <IconButton name="sliders" onPress={() => editSheetRef.current?.expand('adjust')} />
                  <IconButton name="edit-3" onPress={() => editSheetRef.current?.expand('content')} />
                  <IconButton name="download" onPress={handleSaveSeries} />
                  <IconButton name="share-2" onPress={() => showToast('Sharing a series is coming soon.')} />
                </View>
              </View>
            ) : (
              tweet && (
                <CardResult
                  key={`${generation}-${tweet.id}`}
                  ref={cardResultRef}
                  tweet={tweet}
                  previewWidth={stage.w}
                  onPlacementChange={setPlacement}
                  onFrameRatioChange={setFrameRatio}
                  availableHeight={stage.h - Spacing.xs * 2}
                  template={selectedTemplate}
                  onSave={handleSave}
                  onShare={handleShare}
                  saving={saving}
                  sharing={sharing}
                  onReady={handleCardReady}
                  frameBackgroundColor={frameBackgroundColor}
                  cardColorOverride={cardColorOverride}
                  cardRadius={cardRadius}
                  cardPadding={cardPadding}
                  backgroundImageUri={backgroundImageUri}
                  cardBackgroundImageUri={cardBackgroundImageUri}
                  backgroundImageBlur={backgroundImageBlur}
                  cardBackgroundImageBlur={cardBackgroundImageBlur}
                  onOpenAdjust={() => editSheetRef.current?.expand('adjust')}
                />
              )
            ))}
          </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <HomeHero
              url={url}
              onChangeUrl={(text) => {
                setUrl(text);
                if (error) setError('');
              }}
              error={error}
              loading={loading}
              onSubmit={handleSubmit}
              compact={false}
            />
          </ScrollView>
        )}
      </KeyboardAvoidingView>


      {tweet && (
        <EditSheet
          key={generation}
          library={library}
          onSheetReady={handleSheetReady}
          ref={editSheetRef}
          workspaceHeight={workspaceHeight}
          placement={placement}
          frameRatio={frameRatio}
          tweet={tweet}
          template={selectedTemplate}
          selectedTemplateId={selectedTemplate.id}
          onSelectTemplate={setSelectedTemplate}
          backgroundColor={frameBackgroundColor}
          onBackgroundColorChange={setFrameBackgroundColor}
          cardColor={cardColorOverride}
          cardRadius={cardRadius}
          onCardRadiusChange={setCardRadius}
          cardPadding={cardPadding}
          onCardPaddingChange={setCardPadding}
          backgroundImageUri={backgroundImageUri}
          onBackgroundImageChange={setBackgroundImageUri}
          cardBackgroundImageUri={cardBackgroundImageUri}
          backgroundImageBlur={backgroundImageBlur}
          onBackgroundImageBlurChange={setBackgroundImageBlur}
          cardBackgroundImageBlur={cardBackgroundImageBlur}
        />
      )}
      {(loading || isPlanning || (tweet && (readyCard !== generation || readySheet !== generation))) && (
        <PreparingCard label={isPlanning ? 'Updating cards...' : 'Preparing card...'} />
      )}
      <SaveTemplateModal
        visible={saveTemplateOpen}
        library={library}
        defaultName={`${selectedTemplate.name} style`}
        onClose={() => setSaveTemplateOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.BG_BASE,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md + PEEK_HEIGHT,
  },
  generatedContent: {
    flex: 1,
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.md,
    paddingBottom: PEEK_HEIGHT + Spacing.md,
    gap: Spacing.md,
  },
  previewStage: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.xs },
  pagerStage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm },
  editButton: { minHeight: 44, paddingHorizontal: 20, gap: 8, borderRadius: 12, alignItems: 'center', flexDirection: 'row', backgroundColor: Colors.PRIMARY },
  editLabel: { color: Colors.BG_BASE, fontWeight: '700' },
  saveTemplate: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs }, saveTemplateText: { color: Colors.TEXT_HIGH, fontSize: 12, fontWeight: '700' },

});
