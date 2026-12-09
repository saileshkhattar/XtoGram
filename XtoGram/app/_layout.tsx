import 'react-native-gesture-handler'; 
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../context/AuthContext';
import { CardProvider } from '../context/CardContext';
import { ToastProvider } from '../context/ToastContext';
import { ThumbnailGeneratorProvider } from '../components/tweet/thumbnail/ThumbnailGeneratorProvider';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    DMSans: require('../assets/fonts/DMSans-Regular.ttf'),
    DMSansBold: require('../assets/fonts/DMSans-Bold.ttf'),
  });
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <CardProvider>
          <SafeAreaProvider>
            <ToastProvider>
              <ThumbnailGeneratorProvider>
                <StatusBar style="light" />
                <Stack screenOptions={{ headerShown: false }} />
              </ThumbnailGeneratorProvider>
            </ToastProvider>
          </SafeAreaProvider>
        </CardProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
