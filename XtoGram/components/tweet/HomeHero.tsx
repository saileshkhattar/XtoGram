import { View, Text, StyleSheet, Animated, ActivityIndicator, Pressable } from 'react-native';
import { FontAwesome6, Feather } from '@expo/vector-icons';
import TextField from '../ui/TextField';
import Button from '../ui/Button';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { useFadeUpSequence } from '../../hooks/useFadeUp';

type Props = {
  url: string;
  onChangeUrl: (text: string) => void;
  error: string;
  loading: boolean;
  onSubmit: () => void;
  // true once a card has been generated — collapses the badge/headline/tagline
  // so the input + button read as a compact "generate another" bar.
  compact: boolean;
};

export default function HomeHero({ url, onChangeUrl, error, loading, onSubmit, compact }: Props) {
  const [badgeAnim, headlineAnim, subAnim, fieldAnim, btnAnim] = useFadeUpSequence(5);

  if (compact) {
    return (
      <View style={styles.compactRow}>
        <View style={{ flex: 1 }}>
          <TextField value={url} onChangeText={onChangeUrl} placeholder="Paste another tweet link" />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
        <Pressable onPress={onSubmit} disabled={loading} style={styles.compactBtn}>
          {loading
            ? <ActivityIndicator size="small" color={Colors.BG_BASE} />
            : <Feather name="arrow-right" size={20} color={Colors.BG_BASE} />}
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!compact && (
        <>
          <Animated.View style={[styles.badge, badgeAnim]}>
            <FontAwesome6 name="x-twitter" size={13} color={Colors.TEXT_HIGH} />
            <Feather name="arrow-right" size={13} color={Colors.TEXT_MED} style={styles.badgeArrow} />
            <Text style={styles.badgeText}>paste a link to begin</Text>
          </Animated.View>

          <Animated.View style={headlineAnim}>
            <Text style={styles.headline}>
              <Text style={styles.headlineDim}>Turn any tweet into{'\n'}something </Text>
              <Text style={styles.headlineBright}>worth sharing</Text>
            </Text>
          </Animated.View>

          <Animated.Text style={[styles.tagline, subAnim]}>
            Drop in a tweet link below and we'll pull everything we need to build your card.
          </Animated.Text>
        </>
      )}

      <Animated.View style={[styles.fieldWrap, fieldAnim]}>
        <TextField
          value={url}
          onChangeText={onChangeUrl}
          placeholder="https://x.com/user/status/..."
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </Animated.View>

      <Animated.View style={[styles.btnWrap, btnAnim]}>
        <Button
          label={loading ? 'Fetching…' : compact ? 'Generate another' : 'Generate card'}
          onPress={onSubmit}
          icon={loading ? <ActivityIndicator size="small" color={Colors.BG_BASE} /> : undefined}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  compactRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  compactBtn: { width: 50, height: 50, borderRadius: Radius.md, backgroundColor: Colors.PRIMARY, alignItems: 'center', justifyContent: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.BORDER_SOFT,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    marginBottom: Spacing.sm,
  },
  badgeArrow: {
    marginHorizontal: Spacing.sm,
  },
  badgeText: {
    color: Colors.TEXT_MED,
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  headline: {
    fontSize: FontSize.display,
    fontWeight: '700',
    lineHeight: 38,
  },
  headlineDim: {
    color: Colors.TEXT_DIM,
  },
  headlineBright: {
    color: Colors.PRIMARY,
    fontFamily: 'DMSansBold',
  },
  tagline: {
    fontFamily: 'DMSans',
    fontSize: FontSize.body,
    color: Colors.TEXT_MED,
    lineHeight: 22,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  fieldWrap: {
    marginBottom: Spacing.xs,
  },
  error: {
    color: Colors.ERROR,
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.sm,
  },
  btnWrap: {
    marginTop: Spacing.xs,
  },
});
