// app/reset-password.tsx
import { useState } from 'react';
import { Text, StyleSheet, Animated, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import AuthScreenShell from '../components/auth/authScreenShell';
import TextField from '../components/ui/TextField';
import Button from '../components/ui/Button';
import { apiFetch } from '../utils/api';
import { useFadeUpSequence } from '../hooks/useFadeUp';
import { Colors, Spacing, FontSize } from '../constants/theme';

export default function ResetPassword() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [f1, f2, f3] = useFadeUpSequence(3);

  const handleSubmit = async () => {
    if (loading) return;
    setError('');
    if (!/^\d{6}$/.test(otp)) { setError('Enter the six-digit code from your email.'); return; }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) });
      router.replace('/login');
    } catch (e: any) {
      setError(e.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  if (!email) return <Redirect href="/forgot-password" />;

  return (
    <AuthScreenShell title="Reset Password">
      <Text style={styles.hint}>If {email} has a password account, check its inbox for a code. It expires in 10 minutes.</Text>
      <TextField value={otp} onChangeText={setOtp} placeholder="Six-digit code" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />
      <Button label="Request another code" variant="ghost" onPress={() => router.replace('/forgot-password')} />
      <Animated.View style={f1}>
        <TextField value={newPassword} onChangeText={setNewPassword} placeholder="New password" secureTextEntry />
      </Animated.View>
      <View style={{ height: Spacing.sm }} />
      <Animated.View style={f2}>
        <TextField value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" secureTextEntry />
      </Animated.View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={{ height: Spacing.md }} />
      <Animated.View style={f3}>
        <Button label={loading ? 'Resetting...' : 'Reset Password'} onPress={handleSubmit} />
      </Animated.View>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  hint: { color: Colors.TEXT_MED, fontSize: FontSize.bodySmall, marginBottom: Spacing.sm },
  error: { color: Colors.ERROR, fontSize: FontSize.bodySmall, marginTop: Spacing.sm },
});