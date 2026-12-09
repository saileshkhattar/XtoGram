import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors, Spacing } from '../../constants/theme';

export function PreparingCard({ label }: { label: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={styles.overlay}>
      <BlurView intensity={100} blurReductionFactor={1} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.PRIMARY_DIM, opacity: 0.6 }]} />
      <ActivityIndicator size="large" color={Colors.PRIMARY} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 50, elevation: 24, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  label: { color: Colors.TEXT_HIGH, fontSize: 14, fontWeight: '600' },
});
