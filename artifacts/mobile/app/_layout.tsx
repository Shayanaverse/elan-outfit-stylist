import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import {
  CormorantGaramond_400Regular_Italic,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { StyleProvider } from '@/context/StyleContext';
import colors from '@/constants/colors';
import { OpeningSplash } from '@/components/OpeningSplash';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { useColors } from '@/hooks/useColors';
import { setBaseUrl } from '@workspace/api-client-react';

setBaseUrl(process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : null);

SplashScreen.preventAutoHideAsync();
// Match the native root view to the browser's pre-JavaScript background.
void SystemUI.setBackgroundColorAsync(colors.dark.background);

const queryClient = new QueryClient();

function RootLayoutNav({ opening }: { opening: boolean }) {
  const c = useColors();
  const { theme, ready } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  return (
    <>
    <StatusBar hidden={opening} style={theme === 'dark' ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', contentStyle: { backgroundColor: c.background } }}>
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="about" />
      <Stack.Screen name="wardrobe" />
      <Stack.Screen name="occasion" />
      <Stack.Screen name="suggestions" />
    </Stack>
    </>
  );
}

export default function RootLayout() {
  const [splashImageReady, setSplashImageReady] = useState(false);
  const [splashFinished, setSplashFinished] = useState(false);
  const [nativeSplashHidden, setNativeSplashHidden] = useState(false);
  const onSplashImageReady = useCallback(() => setSplashImageReady(true), []);
  const onSplashComplete = useCallback(() => setSplashFinished(true), []);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    CormorantGaramond_400Regular_Italic, CormorantGaramond_500Medium, CormorantGaramond_600SemiBold,
  });

  useEffect(() => {
    if (!(fontsLoaded || fontError) || !splashImageReady) return;
    let mounted = true;
    const proceed = () => { if (mounted) setNativeSplashHidden(true); };
    // Only start our fade once the native launch layer has handed off.
    void SplashScreen.hideAsync().then(proceed, proceed);
    return () => { mounted = false; };
  }, [fontsLoaded, fontError, splashImageReady]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.dark.background }}>
    {(fontsLoaded || fontError) ? <SafeAreaProvider>
      <ThemeProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <StyleProvider>
                <RootLayoutNav opening={!splashFinished} />
              </StyleProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
      </ThemeProvider>
    </SafeAreaProvider> : null}
    {!splashFinished ? <OpeningSplash ready={nativeSplashHidden}
      onImageReady={onSplashImageReady} onComplete={onSplashComplete} /> : null}
    </View>
  );
}
