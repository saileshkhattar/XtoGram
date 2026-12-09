import { useRef, useState } from 'react';
import { Redirect, router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import TopNavBar from '../components/ui/TopNavbar';
import TextField from '../components/ui/TextField';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Colors, Spacing } from '../constants/theme';
import { apiFetch } from '../utils/api';

export default function ChangePassword() {
  const { user, isLoading, logout } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function submit(sendCode: boolean) {
    if (pending.current) return;
    if (!currentPassword || newPassword.length < 8) {
      setError('Enter your current password and a new password of at least 8 characters.');
      return;
    }
    if (!sendCode && !/^\d{6}$/.test(otp)) {
      setError('Enter the six-digit code from your email.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      if (sendCode) {
        await apiFetch('/api/account/password/code', { method: 'POST', body: JSON.stringify({ currentPassword }) });
        setOtp('');
        setSent(true);
        showToast('Verification code sent.', 'success');
      } else {
        await apiFetch('/api/account/password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword, otp }) });
        showToast('Password updated. Sign in with your new password.', 'success');
        await logout();
        router.replace('/landing');
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (isLoading) return null;
  if (!user && !busy) return <Redirect href="/landing" />;
  if (user?.provider !== 'password' && !busy) return <Redirect href="/(tabs)/profile" />;
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.BG_BASE }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <TopNavBar title="Change password" />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: Spacing.screen, gap: Spacing.md }}>
      {sent ? <>
        <Text style={{ color: Colors.TEXT_MED }}>Enter the six-digit code sent to {user?.email}. It expires in 10 minutes.</Text>
        <TextField placeholder="Verification code" value={otp} onChangeText={value => setOtp(value.replace(/\D/g, '').slice(0, 6))} />
      </> : <>
        <TextField placeholder="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
        <TextField placeholder="New password (8+ characters)" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
      </>}
      {error ? <Text accessibilityRole="alert" style={{ color: Colors.ERROR }}>{error}</Text> : null}
      <Button label={busy ? 'Please wait...' : sent ? 'Verify and update password' : 'Email verification code'} onPress={() => submit(!sent)} />
      {sent && <Button label="Resend code" variant="ghost" onPress={() => submit(true)} />}
    </ScrollView>
  </KeyboardAvoidingView>;
}
