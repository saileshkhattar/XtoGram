import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '../../../constants/theme';

type Props = { value: number; min: number; max: number; step?: number; suffix?: string; onChange: (value: number) => void };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Shared precise drag control for size and image effects. */
export function ValueSlider({ value, min, max, step = 1, suffix = 'px', onChange }: Props) {
  const [width, setWidth] = useState(1);
  const [draft, setDraft] = useState(value);
  const draftRef = useRef(value);
  const dragging = useRef(false);
  useEffect(() => { if (!dragging.current) { setDraft(value); draftRef.current = value; } }, [value]);
  const quantize = (x: number) => {
    const fraction = clamp(x / width, 0, 1);
    if (fraction === 1) return max;
    return clamp(min + Math.round(fraction * (max - min) / step) * step, min, max);
  };
  const update = (x: number) => {
    const next = quantize(x);
    draftRef.current = next;
    setDraft(next);
  };
  const gesture = Gesture.Pan().runOnJS(true).minDistance(0).shouldCancelWhenOutside(false)
    .onBegin(({ x }) => { dragging.current = true; update(x); })
    .onUpdate(({ x }) => update(x))
    .onFinalize((event, success) => {
      dragging.current = false;
      if (success) {
        update(event.x);
        onChange(draftRef.current);
        setDraft(value);
      } else {
        setDraft(value);
      }
    });
  const progress = max === min ? 0 : ((draft - min) / (max - min)) * 100;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}><Text style={styles.value}>{draft}{suffix}</Text></View>
      <GestureDetector gesture={gesture}><View collapsable={false} style={styles.track} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        <View pointerEvents="none" style={styles.rail} />
        <View pointerEvents="none" style={[styles.fill, { width: `${progress}%` }]} />
        {[0, 25, 50, 75, 100].map(mark => <View key={mark} pointerEvents="none" style={[styles.tick, { left: `${mark}%` }]} />)}
        <View pointerEvents="none" style={[styles.thumb, { left: `${progress}%` }]} />
      </View></GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  header: { flexDirection: 'row', justifyContent: 'flex-end' },
  value: { color: Colors.TEXT_MED, fontSize: FontSize.caption, fontVariant: ['tabular-nums'] },
  // Reserve half a thumb at each end so the visual thumb never spills out
  // of its parent while still allowing the value to reach min/max.
  rail: { height: 5, borderRadius: Radius.full, backgroundColor: Colors.TEXT_LOW },
  tick: { position: 'absolute', height: 10, width: 2, backgroundColor: Colors.TEXT_MED },
  track: { height: 44, marginHorizontal: 9, justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: Radius.full, backgroundColor: Colors.TEXT_HIGH },
  thumb: { position: 'absolute', width: 18, height: 18, marginLeft: -9, borderRadius: Radius.full, backgroundColor: Colors.TEXT_HIGH, borderWidth: 3, borderColor: Colors.SURFACE_RAISED },
});
