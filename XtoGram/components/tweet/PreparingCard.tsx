import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing } from '../../constants/theme';

export function PreparingCard({ label }: { label: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={styles.overlay}>
      <BlurView intensity={100} blurReductionFactor={1} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(72,54,112,0.55)', 'rgba(30,46,63,0.40)', 'rgba(52,32,62,0.6)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <ActivityIndicator size="large" color={Colors.PRIMARY} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 50, elevation: 24, justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  label: { color: Colors.TEXT_HIGH, fontSize: 14, fontWeight: '600' },
});
