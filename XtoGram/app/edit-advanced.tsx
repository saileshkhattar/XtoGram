import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCanvasRef } from '@shopify/react-native-skia';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopNavBar from '../components/ui/TopNavbar';
import { SceneRenderer } from '../components/tweet/scene/ScreenRenderer';
import type { ComputedLayout } from '../components/tweet/scene/Layoutengine';
import { fontScaleLimits, mediaHeightPctLimits, nudgeLimits, widthPctLimits } from '../components/tweet/scene/limits';
import { CARD_WIDTH } from '../components/tweet/skia/layout';
import { elementRegistry } from '../components/tweet/scene/registry';
import { LayoutPicker } from '../components/tweet/templatePicker/LayoutPicker';
import { useElementThumbnail } from '../components/tweet/thumbnail/useElementThumbnail';
import { Colors, FontSize, Radius, Spacing } from '../constants/theme';
import { useCard } from '../context/CardContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ColorPicker } from '../components/tweet/editSheet/ColorPicker';
import { ValueSlider } from '../components/tweet/quickAdjust/ValueSlider';
import { ImagePickerButton } from '../components/tweet/editSheet/ImagePickerButton';
import type { CardTemplate, ElementType, Palette } from '../components/tweet/scene/types';
import { TWEET_FONT_OPTIONS } from '../components/tweet/skia/fonts';

const SCREEN_WIDTH = Dimensions.get('window').width;
const PREVIEW_WIDTH = SCREEN_WIDTH - Spacing.screen * 2;

const elementLabels: Record<ElementType, string> = {
  authorBlock: 'Author', bodyText: 'Text', media: 'Photo', quoteEmbed: 'Quote', engagementRow: 'Stats',
};

function VariantChip({ type, variant, palette, active, onPress }: { type: ElementType; variant: string; palette: Palette; active: boolean; onPress: () => void }) {
  const { uri: thumbnailUri, failed, retry } = useElementThumbnail(type, variant, palette);
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { if (failed) retry(); else onPress(); }} style={[styles.variantChip, active && styles.variantChipActive]}>
    <View style={styles.variantPreview}>{thumbnailUri ? <Image source={{ uri: thumbnailUri }} style={styles.variantImage} resizeMode="contain" /> : failed ? <Text style={styles.retry}>Tap to retry</Text> : <ActivityIndicator size="small" color={palette.accent} />}</View>
    <Text numberOfLines={1} style={[styles.variantLabel, active && styles.variantLabelActive]}>{variant}</Text>
  </Pressable>;
}

export default function EditAdvanced() {
  const insets = useSafeAreaInsets();
  const { tweet, template, setTemplate, transparentCard, frameBackgroundColor, backgroundImageUri, cardColorOverride, cardRadius, cardPadding, cardBackgroundImageUri, setCardBackgroundImageUri, cardBackgroundImageBlur, selectedElementId, setSelectedElementId, setElementVariant, shape, adjustments, setAdjust, resetAdjust, resetAllAdjustments, canUndoAdjustments, undoAdjustments, moveElement } = useCard();
  const { isGuest } = useAuth();
  const { showToast } = useToast();
  const canvasRef = useCanvasRef();
  const [colorPickerElement, setColorPickerElement] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'Elements' | 'Templates'>('Elements');
  const [cardHeight, setCardHeight] = useState(0);
  const [stageHeight, setStageHeight] = useState(0);
  const [isPreviewSettling, setIsPreviewSettling] = useState(false);
  const [computedLayout, setComputedLayout] = useState<ComputedLayout | null>(null);
  const selectedElement = template.elements.find((element) => element.id === selectedElementId) ?? null;
  const selectedAdjustment = selectedElement ? adjustments[selectedElement.id] : undefined;
  const selectedElementHidden = selectedElement ? adjustments[selectedElement.id]?.hidden === true : false;
  const selectedVariant = selectedElement ? adjustments[selectedElement.id]?.variant ?? selectedElement.variant : null;
  const selectedParts = selectedElement && selectedVariant ? elementRegistry[selectedElement.type][selectedVariant]?.parts ?? [] : [];
  const selectedHiddenParts = selectedAdjustment?.hiddenParts ?? [];
  const selectedPositioned = selectedElement ? computedLayout?.positioned.find((entry) => entry.element.id === selectedElement.id) : undefined;
  const selectedNudgeLimits = selectedPositioned && cardHeight > 0
    ? nudgeLimits(selectedPositioned, CARD_WIDTH, cardHeight, selectedPositioned.appliedDx, selectedPositioned.appliedDy)
    : null;
  const range = selectedPositioned?.horizontalRange;
  const canPosition = !!range && range.max - range.min > 0.01 && (selectedAdjustment?.widthPct ?? 1) < 1;
  const horizontalPosition = canPosition && selectedPositioned ? Math.round(100 * (selectedPositioned.x - range.min) / (range.max - range.min)) : 50;
  const canAlignContent = selectedElement?.type === 'bodyText' || selectedElement?.type === 'authorBlock';
  const contentAlign = selectedAdjustment?.contentAlign ?? (selectedVariant === 'quote' || selectedVariant === 'stacked' ? 'center' : 'left');
  const selectedWidthLimits = selectedElement ? widthPctLimits(selectedElement.type) : null;
  const handleLayoutComputed = useCallback((layout: ComputedLayout) => {
    setComputedLayout(layout);
    setIsPreviewSettling(false);
  }, []);
  const elements = useMemo(() => template.elements.filter((element) => element.visible !== false), [template.elements]);
  const selectedOrder = selectedElement ? [...elements].sort((a, b) => (adjustments[a.id]?.order ?? elements.indexOf(a)) - (adjustments[b.id]?.order ?? elements.indexOf(b))).findIndex((element) => element.id === selectedElement.id) : -1;
  const previewScale = cardHeight && stageHeight ? Math.min(PREVIEW_WIDTH / CARD_WIDTH, Math.max(1, stageHeight - Spacing.md) / cardHeight) : PREVIEW_WIDTH / CARD_WIDTH;
  const previewHeight = cardHeight * previewScale;

  useEffect(() => {
    if (!template.elements.some((element) => element.id === selectedElementId)) setSelectedElementId(template.elements.find(element => element.type === 'bodyText' && element.visible !== false)?.id ?? template.elements[0]?.id ?? null);
  }, [selectedElementId, setSelectedElementId, template.elements]);

  const selectTemplate = useCallback((nextTemplate: CardTemplate) => {
    setSelectedElementId(null);
    setTemplate(nextTemplate);
  }, [setSelectedElementId, setTemplate]);

  if (!tweet) return <View style={[styles.root, { paddingBottom: insets.bottom }]}><TopNavBar title="Edit" /><View style={styles.emptyState}><Text style={styles.emptyText}>No card to edit yet — go back and load a tweet first.</Text></View></View>;

  return <View style={[styles.root, { paddingBottom: insets.bottom }]}>
    <TopNavBar title="Advanced edit" action={<Pressable accessibilityRole="button" style={styles.done} onPress={() => router.dismissTo('/(tabs)/home')}><Text style={styles.elementChipTextActive}>Done</Text></Pressable>} />
    <View style={styles.tabs}>{(['Elements', 'Templates'] as const).map(tab => <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: editorTab === tab }} onPress={() => setEditorTab(tab)} style={[styles.elementChip, editorTab === tab && styles.elementChipActive]}><Text style={[styles.elementChipText, editorTab === tab && styles.elementChipTextActive]}>{tab}</Text></Pressable>)}</View>
    {editorTab === 'Templates' && <View style={styles.templateSection}>
      <LayoutPicker kind={shape} selected={template} onSelect={selectTemplate} />
      {template.photoBackdrop ? <View style={styles.photoPicker}><Text style={styles.sectionHint}>Add a photo to create the backdrop.</Text><ImagePickerButton label="photo" imageUri={cardBackgroundImageUri} onChange={setCardBackgroundImageUri} /></View> : null}
    </View>}
    <View style={[styles.stage, { backgroundColor: frameBackgroundColor }]} onLayout={(event) => setStageHeight(event.nativeEvent.layout.height)}>
      {backgroundImageUri ? <ImageBackground source={{ uri: backgroundImageUri }} resizeMode="cover" style={StyleSheet.absoluteFill} imageStyle={styles.stageImage} /> : null}
      {backgroundImageUri ? <View pointerEvents="none" style={styles.stageScrim} /> : null}
      <View style={[styles.cardShell, { width: CARD_WIDTH * previewScale, height: previewHeight, borderRadius: (template.photoBackdrop ? 0 : cardRadius) * previewScale }]} pointerEvents="none">
        <View style={{ width: CARD_WIDTH, transform: [{ scale: previewScale }], transformOrigin: 'top left' }}>
          <SceneRenderer transparentCard={transparentCard} tweet={tweet} template={template} cardColorOverride={cardColorOverride} cardRadius={cardRadius} cardPadding={cardPadding} cardBackgroundImageUri={cardBackgroundImageUri} cardBackgroundImageBlur={cardBackgroundImageBlur} adjustments={adjustments} canvasRef={canvasRef} onHeightComputed={setCardHeight} onLayoutComputed={handleLayoutComputed} />
        </View>
      </View>
      {isPreviewSettling ? <View pointerEvents="none" style={styles.previewSettling}><ActivityIndicator size="small" color={Colors.PRIMARY} /></View> : null}
    </View>
    {editorTab === 'Elements' && <><View style={styles.elementSection}>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionLabel}>Edit element</Text>
        {Object.keys(adjustments).length > 0 ? <View style={styles.headerActions}>{canUndoAdjustments ? <Pressable onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else undoAdjustments(); }}><Text style={styles.resetAll}>Undo</Text></Pressable> : null}<Pressable onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else resetAllAdjustments(); }}><Text style={styles.resetAll}>Reset all</Text></Pressable></View> : <Text style={styles.sectionHint}>Select what to change</Text>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.elementRow}>
        {elements.map((element) => <Pressable key={element.id} accessibilityRole="button" accessibilityState={{ selected: selectedElementId === element.id }} onPress={() => setSelectedElementId(element.id)} style={[styles.elementChip, selectedElementId === element.id && styles.elementChipActive]}><Text style={[styles.elementChipText, selectedElementId === element.id && styles.elementChipTextActive]}>{elementLabels[element.type]}</Text></Pressable>)}
      </ScrollView>
    </View>
    <ScrollView key={selectedElementId} style={styles.propertyPanel} contentContainerStyle={[styles.propertyPanelContent, { paddingBottom: Spacing.md }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {selectedElement ? <>
        {!selectedElementHidden && selectedElement.type === 'bodyText' ? <View style={styles.widthControl}>
          <Text style={styles.panelTitle}>Font</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fontRow}>
            {TWEET_FONT_OPTIONS.map((font) => {
              const selected = (selectedAdjustment?.fontFamily ?? 'Inter') === font.id;
              return <Pressable key={font.id} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.fontChip, selected && styles.fontChipActive]} onPress={() => { if (selected) return; if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else { setIsPreviewSettling(true); setAdjust(selectedElement.id, { fontFamily: font.id }); } }}><Text style={[styles.fontChipText, selected && styles.fontChipTextActive]}>{font.label}</Text></Pressable>;
            })}
          </ScrollView>
          <Text style={styles.nudgeLabel}>Text size</Text>
          <ValueSlider value={Math.round((selectedAdjustment?.fontScale ?? 1) * 100)} min={Math.round(fontScaleLimits().min * 100)} max={Math.round(fontScaleLimits().max * 100)} suffix="%" onChange={(value) => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { fontScale: value / 100 }); }} />
        </View> : null}
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>{elementLabels[selectedElement.type]} style</Text>
          <Text style={styles.panelHint}>{selectedElementHidden ? 'This element is hidden. Restore it to show it on every card.' : isGuest ? 'Preview styles here. Sign in to apply one.' : 'Choose a layout variation.'}</Text>
          <View style={styles.elementActions}>
            <Pressable disabled={selectedOrder <= 0} style={[styles.panelButton, selectedOrder <= 0 && styles.panelButtonDisabled]} onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else moveElement(selectedElement.id, -1); }}><Text style={styles.panelButtonText}>Move up</Text></Pressable>
            <Pressable disabled={selectedOrder < 0 || selectedOrder >= elements.length - 1} style={[styles.panelButton, (selectedOrder < 0 || selectedOrder >= elements.length - 1) && styles.panelButtonDisabled]} onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else moveElement(selectedElement.id, 1); }}><Text style={styles.panelButtonText}>Move down</Text></Pressable>
            <Pressable style={styles.panelButton} onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { hidden: !selectedElementHidden }); }}><Text style={styles.panelButtonText}>{selectedElementHidden ? 'Restore' : 'Hide'}</Text></Pressable>
            {adjustments[selectedElement.id] ? <Pressable style={styles.panelButton} onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else resetAdjust(selectedElement.id); }}><Text style={styles.panelButtonText}>Reset element</Text></Pressable> : null}
          </View>
        </View>
        {!selectedElementHidden && ['bodyText', 'authorBlock', 'engagementRow'].includes(selectedElement.type) && <View style={styles.widthControl}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: colorPickerElement === selectedElement.id }} style={styles.colorRow} onPress={() => {
            if (isGuest) return showToast('Sign up to change Advanced Edit settings.');
            setColorPickerElement(colorPickerElement === selectedElement.id ? null : selectedElement.id);
          }}>
            <View style={[styles.colorSample, { backgroundColor: selectedAdjustment?.textColor ?? (selectedElement.type === 'engagementRow' ? template.palette.textMuted : template.palette.textPrimary) }]} />
            <Text style={styles.panelButtonText}>Element color</Text>
          </Pressable>
          {!isGuest && colorPickerElement === selectedElement.id && <>
            <ColorPicker color={selectedAdjustment?.textColor ?? (selectedElement.type === 'engagementRow' ? template.palette.textMuted : template.palette.textPrimary)} onChange={(textColor) => setAdjust(selectedElement.id, { textColor })} />
            {selectedAdjustment?.textColor && <Pressable accessibilityRole="button" style={styles.panelButton} onPress={() => setAdjust(selectedElement.id, { textColor: undefined })}><Text style={styles.panelButtonText}>Use card colors</Text></Pressable>}
          </>}
        </View>}
        {!selectedElementHidden && canAlignContent ? <View style={styles.widthControl}>
          <Text style={styles.panelTitle}>Align content</Text>
          <View style={styles.alignRow}>
            {(['left', 'center', 'right'] as const).map((align) => <Pressable key={align} style={[styles.alignButton, contentAlign === align && styles.alignButtonActive]} onPress={() => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { contentAlign: align }); }}><Text style={[styles.alignText, contentAlign === align && styles.alignTextActive]}>{align[0].toUpperCase() + align.slice(1)}</Text></Pressable>)}
          </View>
        </View> : null}
        {!selectedElementHidden && selectedNudgeLimits ? <View style={styles.nudgeGrid}>

          <View style={styles.nudgeControl}><Text style={styles.nudgeLabel}>Vertical position (Y)</Text><ValueSlider value={Math.round(selectedPositioned?.appliedDy ?? 0)} min={Math.ceil(selectedNudgeLimits.y.min)} max={Math.floor(selectedNudgeLimits.y.max)} suffix="" onChange={(dy) => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { dy }); }} /></View>
        </View> : null}
        {!selectedElementHidden && !selectedElement.position && selectedWidthLimits ? <View style={styles.widthControl}>
          <Text style={styles.panelTitle}>Size &amp; position</Text>
          <Text style={styles.nudgeLabel}>Width</Text>
          <ValueSlider value={Math.round((selectedAdjustment?.widthPct ?? 1) * 100)} min={Math.round(selectedWidthLimits.min * 100)} max={100} suffix="%" onChange={(value) => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { widthPct: value / 100 }); }} />
          <Text style={styles.nudgeLabel}>Horizontal position</Text>
          <View pointerEvents={canPosition ? 'auto' : 'none'} style={!canPosition && styles.panelButtonDisabled}>
            <ValueSlider min={0} max={100} value={horizontalPosition} suffix="" onChange={(horizontalPosition) => {
              if (isGuest) showToast('Sign up to change Advanced Edit settings.');
              else setAdjust(selectedElement.id, { horizontalPosition });
            }} />
          </View>
          {!canPosition && <Text style={styles.panelHint}>Reduce width to move this box.{canAlignContent ? ' Use Align content to position its contents at any width.' : ''}</Text>}
        </View> : null}
        {!selectedElementHidden && selectedElement.type === 'media' ? <View style={styles.widthControl}>
          <Text style={styles.nudgeLabel}>Photo height</Text>
          <ValueSlider value={Math.round((selectedAdjustment?.heightPct ?? 1) * 100)} min={Math.round(mediaHeightPctLimits().min * 100)} max={Math.round(mediaHeightPctLimits().max * 100)} suffix="%" onChange={(value) => { if (isGuest) showToast('Sign up to change Advanced Edit settings.'); else setAdjust(selectedElement.id, { heightPct: value / 100 }); }} />
        </View> : null}
        {!selectedElementHidden && selectedParts.length > 0 ? <View style={styles.partsControl}>
          <Text style={styles.nudgeLabel}>Show parts</Text>
          <View style={styles.partsRow}>{selectedParts.map((part) => {
            const shown = !selectedHiddenParts.includes(part.id);
            return <Pressable key={part.id} accessibilityRole="checkbox" accessibilityState={{ checked: shown }} style={[styles.partChip, shown && styles.partChipActive]} onPress={() => { if (isGuest) { showToast('Sign up to change Advanced Edit settings.'); return; } const hiddenParts = shown ? [...selectedHiddenParts, part.id] : selectedHiddenParts.filter((id) => id !== part.id); setAdjust(selectedElement.id, { hiddenParts }); }}><Text style={[styles.partChipText, shown && styles.partChipTextActive]}>{shown ? '✓ ' : ''}{part.label}</Text></Pressable>;
          })}</View>
        </View> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantRow}>
          {Object.keys(elementRegistry[selectedElement.type]).map((variant) => <VariantChip key={variant} type={selectedElement.type} variant={variant} palette={template.palette} active={variant === selectedVariant} onPress={() => { if (isGuest) showToast('Sign up to apply Advanced Edit changes.'); else setElementVariant(selectedElement.id, variant); }} />)}
        </ScrollView>
      </> : <View style={styles.emptySelection}><Text style={styles.panelTitle}>Choose an element</Text><Text style={styles.panelHint}>Select Author, Text, Photo, Quote, or Stats to see its variants.</Text></View>}
    </ScrollView></>}
  </View>;
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.screen, paddingVertical: Spacing.sm },
  done: { backgroundColor: Colors.PRIMARY, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.sm },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm },
  colorSample: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: Colors.BORDER },
  root: { flex: 1, backgroundColor: Colors.BG_BASE },
  templateSection: { backgroundColor: Colors.SURFACE, borderBottomWidth: 1, borderBottomColor: Colors.BORDER, paddingTop: Spacing.sm, paddingBottom: Spacing.sm },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: Spacing.screen, marginBottom: Spacing.xs },
  sectionLabel: { color: Colors.TEXT_HIGH, fontSize: FontSize.label, fontWeight: '700' }, sectionHint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption },
  templateRow: { paddingHorizontal: Spacing.screen, gap: Spacing.sm }, templateChip: { width: 82, gap: 5 }, photoPicker: { paddingHorizontal: Spacing.screen, paddingTop: Spacing.sm, gap: Spacing.xs },
  templatePreview: { height: 58, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER }, templatePreviewActive: { borderWidth: 2, borderColor: Colors.PRIMARY }, templateImage: { width: '100%', height: '100%' }, templateName: { color: Colors.TEXT_LOW, fontSize: 11 }, templateNameActive: { color: Colors.TEXT_HIGH, fontWeight: '700' },
  stage: { flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingVertical: Spacing.sm }, stageImage: { opacity: 0.52 }, stageScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.32)' }, cardShell: { overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.42, shadowRadius: 16, shadowOffset: { width: 0, height: 7 }, elevation: 8 }, previewSettling: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10, 10, 15, 0.24)' },
  elementSection: { backgroundColor: Colors.SURFACE, borderTopWidth: 1, borderTopColor: Colors.BORDER, paddingTop: Spacing.sm, paddingBottom: Spacing.sm }, elementRow: { paddingHorizontal: Spacing.screen, gap: Spacing.xs }, elementChip: { borderWidth: 1, borderColor: Colors.BORDER, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 7, backgroundColor: Colors.SURFACE_RAISED }, elementChipActive: { borderColor: Colors.PRIMARY, backgroundColor: Colors.PRIMARY }, elementChipText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' }, elementChipTextActive: { color: Colors.BG_BASE },
  propertyPanel: { maxHeight: '43%', flexShrink: 1, backgroundColor: Colors.SURFACE_RAISED, borderTopWidth: 1, borderTopColor: Colors.BORDER }, propertyPanelContent: { minHeight: 155, paddingHorizontal: Spacing.screen, paddingTop: Spacing.md, gap: Spacing.md }, panelHeader: { paddingBottom: Spacing.xs, gap: Spacing.xs }, panelTitle: { color: Colors.TEXT_HIGH, fontSize: FontSize.body, fontWeight: '700' }, panelHint: { color: Colors.TEXT_LOW, fontSize: FontSize.caption, lineHeight: 17 }, elementActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }, panelButton: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, panelButtonDisabled: { opacity: 0.38 }, panelButtonText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' }, resetAll: { padding: Spacing.sm, color: Colors.TEXT_HIGH, fontSize: FontSize.caption, fontWeight: '700' }, variantRow: { gap: Spacing.sm, paddingVertical: 2 },
  variantChip: { width: 108, gap: Spacing.xs, padding: Spacing.xs, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, variantChipActive: { borderColor: Colors.PRIMARY, borderWidth: 2 }, variantPreview: { height: 88, borderRadius: Radius.xs, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.BG_BASE }, variantImage: { width: '100%', height: '100%' }, variantLabel: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '600', textAlign: 'center' }, variantLabelActive: { color: Colors.TEXT_HIGH },
  retry: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '600', textAlign: 'center' },
  nudgeGrid: { gap: Spacing.sm }, nudgeControl: { padding: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.SURFACE }, nudgeLabel: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' },
  fontRow: { gap: Spacing.xs, paddingVertical: 2 }, fontChip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, fontChipActive: { borderColor: Colors.PRIMARY, backgroundColor: Colors.PRIMARY }, fontChipText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' }, fontChipTextActive: { color: Colors.BG_BASE },
  widthControl: { gap: Spacing.xs }, headerActions: { flexDirection: 'row', gap: Spacing.md }, alignRow: { flexDirection: 'row', gap: Spacing.xs }, alignButton: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, alignButtonActive: { backgroundColor: Colors.PRIMARY, borderColor: Colors.PRIMARY }, alignText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' }, alignTextActive: { color: Colors.BG_BASE },
  partsControl: { gap: Spacing.xs }, partsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }, partChip: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE }, partChipActive: { borderColor: Colors.PRIMARY, backgroundColor: Colors.PRIMARY }, partChipText: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontWeight: '700' }, partChipTextActive: { color: Colors.BG_BASE },
  emptySelection: { minHeight: 88, justifyContent: 'center', gap: 3 }, emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.screen }, emptyText: { color: Colors.TEXT_LOW, fontSize: FontSize.body, textAlign: 'center' },
});
