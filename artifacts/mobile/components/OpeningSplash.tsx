import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Image, useImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import colors from '@/constants/colors';

/** Cropped artwork, faded in for 350ms, visible until 2.5s, then cross-faded out. */
export function OpeningSplash({ ready, onImageReady, onComplete }: {
  ready: boolean;
  onImageReady: () => void;
  onComplete: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  // Decode into memory first instead of relying on the first visible render.
  const image = useImage(require('../assets/images/opening-splash.jpg'), {
    onError: () => { onImageReady(); onComplete(); },
  });
  const artworkOpacity = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!loaded || !ready) return;
    const animation = Animated.sequence([
      Animated.timing(artworkOpacity, { toValue: 1, duration: 350, useNativeDriver: Platform.OS !== 'web' }),
      Animated.delay(2150),
      Animated.timing(overlayOpacity, { toValue: 0, duration: 450, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    animation.start(({ finished }) => { if (finished) onComplete(); });
    return () => animation.stop();
  }, [loaded, ready, artworkOpacity, overlayOpacity, onComplete]);

  return (
    <Animated.View testID="opening-splash" accessibilityLabel="Élan. Dress with intention." accessibilityRole="image"
      accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.overlay, { opacity: overlayOpacity }]}>
      <StatusBar hidden />
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: artworkOpacity }]}>
          {image ? <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={0}
            onDisplay={() => { setLoaded(true); onImageReady(); }}
            onError={() => { onImageReady(); onComplete(); }} /> : null}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 100, elevation: 100, backgroundColor: colors.dark.background },
});
