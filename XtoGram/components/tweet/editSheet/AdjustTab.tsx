import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View, Text, Switch, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize } from '../../../constants/theme';
import { ColorSwatchRow } from '../quickAdjust/ColorsWatchRow';
import { ValueSlider } from '../quickAdjust/ValueSlider';
import { ColorPicker } from './ColorPicker';
import { ImagePickerButton } from './ImagePickerButton';

import { useCard } from '../../../context/CardContext';

type Props = {
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  cardRadius: number;
  onCardRadiusChange: (value: number) => void;
  cardPadding: number;
  onCardPaddingChange: (value: number) => void;
  backgroundImageUri?: string;
  onBackgroundImageChange: (uri: string | undefined) => void;
  backgroundImageBlur: number;
  onBackgroundImageBlurChange: (value: number) => void;
  multi?: boolean;
};

const BACKGROUND_SWATCHES = ['#13121E', '#0A0A0F', '#1E1C2A', '#2D1F6E', '#6C5CE7', '#000000', '#F5F4FA', '#FFFFFF'];

function ColorRow({ label, color, onChange, onReset }: {
  label: string;
  color: string;
  onChange: (value: string) => void;
  onReset?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.group}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.colorRow}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={[styles.groupLabel, { flex: 1 }]}>{label}</Text>
      <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.TEXT_MED} />
    </Pressable>
    {expanded && <>
      <ColorSwatchRow swatches={BACKGROUND_SWATCHES} selected={color} onSelect={onChange} />
      <ColorPicker color={color} onChange={onChange} />
      {onReset && <Pressable accessibilityRole="button" onPress={onReset}><Text style={styles.groupLabel}>Use template colors</Text></Pressable>}
    </>}
  </View>;
}

export function AdjustTab({
  backgroundColor,
  onBackgroundColorChange,
  cardRadius,
  onCardRadiusChange,
  cardPadding,
  onCardPaddingChange,
  backgroundImageUri,
  onBackgroundImageChange,
  backgroundImageBlur,
  onBackgroundImageBlurChange,
  multi, 
}: Props) {
  const { cardColorOverride, setCardColorOverride, textColorOverride, setTextColorOverride, template, frameEnabled, transparentCard, setTransparentCard } = useCard();
  return (
    <View style={styles.wrap}>
        {!multi && <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Transparent card</Text>
            <Text style={styles.hint}>{!frameEnabled ? 'Apply a frame to enable transparency.' : template.photoBackdrop ? 'Remove the card color. Your quote photo stays visible.' : 'Show the frame behind the card content.'}</Text>
          </View>
          <Switch accessibilityLabel="Transparent card" disabled={!frameEnabled} value={transparentCard} onValueChange={setTransparentCard} />
        </View>}
      {!multi && <View style={styles.group}>
        <Text style={styles.heading}>Frame</Text>
        <ColorRow label="Frame color" color={backgroundColor} onChange={onBackgroundColorChange} />
        <ImagePickerButton label="background" imageUri={backgroundImageUri} onChange={onBackgroundImageChange} />
        {backgroundImageUri && (
          <>
            <Text style={styles.groupLabel}>Image blur</Text>
            <ValueSlider value={backgroundImageBlur} min={0} max={40} onChange={onBackgroundImageBlurChange} />
          </>
        )}
      </View>}
      <View style={styles.group}>
        <Text style={styles.heading}>{multi ? 'Page' : 'Card'}</Text>
        <ColorRow label={multi ? 'Page color' : 'Card color'} color={cardColorOverride ?? template.palette.cardSurface} onChange={color => {
          setCardColorOverride(color);
          if (!multi) setTransparentCard(false);
        }} onReset={cardColorOverride ? () => setCardColorOverride(undefined) : undefined} />
        {!multi && <><Text style={styles.groupLabel}>Corner rounding</Text>
        <ValueSlider value={cardRadius} min={0} max={64} step={8} onChange={onCardRadiusChange} /></>}
        <Text style={styles.groupLabel}>Card padding</Text>
        <ValueSlider value={cardPadding} min={32} max={96} step={8} onChange={onCardPaddingChange} />
      </View>
      <View style={styles.group}>
        <Text style={styles.heading}>Text</Text>
        <ColorRow label="Text color" color={template.palette.textPrimary} onChange={setTextColorOverride} onReset={textColorOverride ? () => setTextColorOverride(undefined) : undefined} />
        {!multi && <Text style={styles.hint}>Edit individual element colors in Advanced Edit.</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: Colors.TEXT_HIGH, fontSize: FontSize.body, fontWeight: '700' },
  colorRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: Colors.BORDER },
  switchRow: { padding: Spacing.md, borderRadius: 12, borderWidth: 1, borderColor: Colors.BORDER, backgroundColor: Colors.SURFACE, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  hint: { color: Colors.TEXT_MED, fontSize: FontSize.caption },
  wrap: { gap: Spacing.lg },
  group: { gap: Spacing.sm },
  groupLabel: { color: Colors.TEXT_HIGH, fontSize: FontSize.label, fontWeight: '600', marginTop: Spacing.xs },
});
