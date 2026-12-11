import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function useGoogleAuth() {
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const signIn = async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      if (!webClientId) throw new Error('Google sign-in needs a Web client ID in the app configuration.');
      const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin');
      GoogleSignin.configure({ webClientId });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      if (GoogleSignin.hasPreviousSignIn()) await GoogleSignin.signOut();
      const result = await GoogleSignin.signIn();
      if (!isSuccessResponse(result)) return;
      if (!result.data.idToken) throw new Error('Google did not return an ID token.');
      await loginWithGoogle(result.data.idToken);
      router.replace('/(tabs)/home');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Google sign-in failed.', 'error');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };
  return { signIn, loading };
}
