import { SetTabBarLocked } from '../../../context/TabBarInteraction';
import { LayoutPicker } from '../templatePicker/LayoutPicker';
import { forwardRef, useContext, useImperativeHandle, useState,  useEffect} from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, FontSize } from '../../../constants/theme';
// import { TemplateSection } from '../templatePicker/TemplateSection';
import { TemplatesTab } from './TemplateTab';
import { AdjustTab } from './AdjustTab';
import { DockedCardPreview } from './DockerCardPreview';
// import { useRecentTemplates } from '../../../hooks/useRecentTemplate';
import type { CardTemplate } from '../scene/types';
import type { Tweet } from '../../../types/tweet';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import GuestLock from '../../ui/GuestLock';
import { useCard } from '../../../context/CardContext';
// import { getTemplatesForShape } from '../templates/definations';
import { ContentTab } from './ContentTab';
import { DockedPagesPreview } from './DockedPagesPreview';

export type EditSheetTab = 'templates' | 'adjust' | 'content';

export type EditSheetHandle = {
  expand: (tab?: EditSheetTab) => void;
  collapse: () => void;
};

type Props = {
  placement?: import('../CardResult').FramePlacement;
  library: ReturnType<typeof import('../../../hooks/useUserTemplates').useUserTemplates>;
  onSheetReady: () => void;
  workspaceHeight: number;
  frameRatio: number;
  tweet: Tweet;
  template: CardTemplate;
  selectedTemplateId: string;
  onSelectTemplate: (template: CardTemplate) => void;

  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  cardColor?: string;
  cardRadius: number;
  onCardRadiusChange: (value: number) => void;
  cardPadding: number;
  onCardPaddingChange: (value: number) => void;
  backgroundImageUri?: string;
  onBackgroundImageChange: (uri: string | undefined) => void;
  cardBackgroundImageUri?: string;
  backgroundImageBlur: number;
  onBackgroundImageBlurChange: (value: number) => void;
  cardBackgroundImageBlur: number;
};

const SCREEN_HEIGHT = Dimensions.get('window').height;

export const PEEK_HEIGHT = 168;
const EXPANDED_HEIGHT = Math.min(SCREEN_HEIGHT * 0.58, 480);
const DRAG_RANGE = EXPANDED_HEIGHT - PEEK_HEIGHT;
const TIMING = { duration: 260, easing: Easing.out(Easing.cubic) };


export const EditSheet = forwardRef<EditSheetHandle, Props>(function EditSheet(
  {
    tweet,
    template,
    library, onSheetReady,
    workspaceHeight,
    frameRatio, placement,
    selectedTemplateId,
    onSelectTemplate,
    backgroundColor,
    onBackgroundColorChange,
    cardColor,
    cardRadius,
    onCardRadiusChange,
    cardPadding,
    onCardPaddingChange,
    backgroundImageUri,
    onBackgroundImageChange,
    cardBackgroundImageUri,
    backgroundImageBlur,
    onBackgroundImageBlurChange,
    cardBackgroundImageBlur,
  },
  ref
) {
  const insets = useSafeAreaInsets();
  const [dockReady, setDockReady] = useState(false);
  const dockedPreviewMaxHeight = Math.max(0, workspaceHeight - EXPANDED_HEIGHT - Spacing.sm * 2);
  const [tab, setTab] = useState<EditSheetTab>('templates');
  const [expandedUI, setExpandedUI] = useState(false);
  const setTabBarLocked = useContext(SetTabBarLocked);
  useEffect(() => {
    if (!expandedUI) return;
    setTabBarLocked(true);
    return () => setTabBarLocked(false);
  }, [expandedUI, setTabBarLocked]);

  // const { recentIds, recordTemplateUsed } = useRecentTemplates();

  const { shape, conversation, isMulti, pages, pageColor } = useCard();
  // const templates = useMemo(() => getTemplatesForShape(shape), [shape]);

  const hasContent = !!conversation;

// A new paste with nothing to choose must not leave the sheet on a tab that no longer exists.
useEffect(() => {
  if (tab === 'content' && !hasContent) setTab('templates');
}, [tab, hasContent]);


  
  /* Recent recommendations are paused.
  const recentTemplates = useMemo(() => {
    const byId = new Map(templates.map((t) => [t.id, t]));
    const resolved = recentIds.map((id) => byId.get(id)).filter((t): t is CardTemplate => !!t);
    return resolved.length > 0 ? resolved : templates.slice(0, 5);
  }, [recentIds, templates]);
  */

  const translateY = useSharedValue(DRAG_RANGE);
  const startY = useSharedValue(DRAG_RANGE);
  const isExpanded = useSharedValue(false);

    const { isGuest } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (isGuest && expandedUI && tab === 'adjust') {
      showToast('Preview only. Sign up to use these tools.');
    }
  }, [isGuest, expandedUI, tab, showToast]);

  const setExpanded = (next: boolean) => {
    'worklet';
    isExpanded.value = next;
    if (!next) runOnJS(setDockReady)(false);
    translateY.value = withTiming(next ? 0 : DRAG_RANGE, TIMING, (finished) => {
      if (finished && next) runOnJS(setDockReady)(true);
    });
    runOnJS(setExpandedUI)(next);
  };

  useImperativeHandle(ref, () => ({
    expand: (nextTab) => {
      if (nextTab) setTab(nextTab);
      setExpanded(true);
    },
    collapse: () => setExpanded(false),
  }));

  const pan = Gesture.Pan()
    .activeOffsetY([-10, 10])
    .onStart(() => {
      cancelAnimation(translateY);
      startY.value = translateY.value;
    })
    .onUpdate((e) => {
      translateY.value = Math.min(DRAG_RANGE, Math.max(0, startY.value + e.translationY));
    })
    .onEnd((e) => {
      const shouldExpand = translateY.value < DRAG_RANGE / 2 || e.velocityY < -500;
      setExpanded(shouldExpand);
    });

  const handleSelectTemplate = (next: CardTemplate) => {
    onSelectTemplate(next);
    // recordTemplateUsed(next.id);
  };

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(translateY.value, [0, DRAG_RANGE], [180, 0])}deg` }],
  }));
  return (
    <>
    {expandedUI && (
      <View style={styles.backdrop} onStartShouldSetResponder={() => true} accessible={false}>
        <BlurView pointerEvents="none" intensity={100} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
      </View>
    )}
    <Animated.View accessibilityViewIsModal={expandedUI} onLayout={onSheetReady}
      style={[
        styles.sheet,
        { height: EXPANDED_HEIGHT, paddingBottom: Spacing.md + insets.bottom },
        sheetStyle,
      ]}
    >

      <GestureDetector gesture={pan}>
        <View>
          <View style={styles.handleRow}>
            <Pressable onPress={() => setExpanded(!expandedUI)} hitSlop={12}>
              <Animated.View style={arrowStyle}>
                <Feather name="chevron-up" size={20} color={Colors.TEXT_LOW} />
              </Animated.View>
            </Pressable>
            {expandedUI && (
              <Pressable onPress={() => setExpanded(false)} hitSlop={12} style={styles.doneButton}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
            )}
          </View>

          {/*{!expandedUI && (
            <TemplateSection
              title="For you"
              compact
              saved={library.templates}
              onDelete={id => library.remove(id).catch(() => showToast('Could not delete template.', 'error'))}
              templates={recentTemplates}
              selectedId={selectedTemplateId}
              onSelect={handleSelectTemplate}
            />
          )} */}
          {!expandedUI && <LayoutPicker compact kind={shape} selected={template} onSelect={handleSelectTemplate} />}

          {expandedUI && (
            <>
              <View style={styles.tabs}>
                <Pressable onPress={() => setTab('templates')} style={styles.tab}>
                  <Text style={[styles.tabLabel, tab === 'templates' && styles.tabLabelActive]}>Templates</Text>
                </Pressable>
                  <Pressable onPress={() => setTab('adjust')} style={styles.tab}>
                  <Text style={[styles.tabLabel, tab === 'adjust' && styles.tabLabelActive]}>Adjust</Text>
                </Pressable>
                {hasContent && (
                  <Pressable onPress={() => setTab('content')} style={styles.tab}>
                    <Text style={[styles.tabLabel, tab === 'content' && styles.tabLabelActive]}>Edit</Text>
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>
      </GestureDetector>

      {expandedUI && (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} showsVerticalScrollIndicator={false}>
          <View style={tab === 'templates' ? undefined : styles.inactiveTab}>
            <TemplatesTab library={library} selectedTemplateId={selectedTemplateId} onSelect={handleSelectTemplate} />
          </View>
          <View style={tab === 'adjust' ? undefined : styles.inactiveTab}>
            <GuestLock>
            <AdjustTab
              backgroundColor={backgroundColor}
              onBackgroundColorChange={onBackgroundColorChange}
              cardRadius={cardRadius}
              onCardRadiusChange={onCardRadiusChange}
              cardPadding={cardPadding}
              onCardPaddingChange={onCardPaddingChange}
              backgroundImageUri={backgroundImageUri}
              onBackgroundImageChange={onBackgroundImageChange}
              backgroundImageBlur={backgroundImageBlur}
              onBackgroundImageBlurChange={onBackgroundImageBlurChange}
              multi={isMulti}
            />
            </GuestLock>
          </View>
              {hasContent && (
                <View style={tab === 'content' ? undefined : styles.inactiveTab}>
                  <ContentTab />
                </View>
              )}
        </ScrollView>
      )}
      {dockReady && dockedPreviewMaxHeight > 48 && <View pointerEvents="none" style={styles.dockedPreview}>

        {isMulti && pages.length > 0 ? (
        <DockedPagesPreview pages={pages} template={template} pageColor={pageColor} maxHeight={dockedPreviewMaxHeight} />
      ) : (
        <DockedCardPreview placement={placement} frameRatio={frameRatio} tweet={tweet} template={template} cardColorOverride={cardColor} cardRadius={cardRadius} cardPadding={cardPadding} cardBackgroundImageUri={cardBackgroundImageUri} backgroundColor={backgroundColor} backgroundImageUri={backgroundImageUri} backgroundImageBlur={backgroundImageBlur} cardBackgroundImageBlur={cardBackgroundImageBlur} maxHeight={dockedPreviewMaxHeight} />
      )}
      </View>}
    </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  sheet: {
    zIndex: 11,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.SURFACE_RAISED,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  handleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  doneButton: { position: 'absolute', right: 0 },
  doneLabel: { color: Colors.PRIMARY, fontSize: FontSize.bodySmall, fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: Spacing.lg, justifyContent: 'center', marginTop: Spacing.sm },
  tab: { paddingBottom: Spacing.xs },
  tabLabel: { color: Colors.TEXT_LOW, fontSize: FontSize.bodySmall, fontWeight: '600' },
  tabLabelActive: { color: Colors.TEXT_HIGH, borderBottomWidth: 2, borderBottomColor: Colors.PRIMARY },
  content: { marginTop: Spacing.md },
  contentInner: { paddingBottom: Spacing.lg },
  dockedPreview: { position: 'absolute', bottom: EXPANDED_HEIGHT + Spacing.sm, left: 0, right: 0, zIndex: 2 },
  inactiveTab: { display: 'none' },
});
