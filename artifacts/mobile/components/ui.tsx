import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { useTheme } from '@/context/ThemeContext';

export function ThemeToggle({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const { theme, ready, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      accessibilityState={{ checked: dark, disabled: !ready }}
      testID="theme-toggle"
      disabled={!ready}
      onPress={() => { tap('select'); toggleTheme(); }}
      style={({ pressed }) => [{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, style]}
    >
      <Feather name={dark ? 'sun' : 'moon'} size={19} color={c.accent} />
    </Pressable>
  );
}

export function tap(kind: 'light' | 'select' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'select') Haptics.selectionAsync().catch(() => {});
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function useInsets() {
  const i = useSafeAreaInsets();
  const web = Platform.OS === 'web';
  return { top: web ? 67 : i.top, bottom: web ? 34 : i.bottom };
}

export function FadeIn({ delay = 0, children, style }: { delay?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 700, delay, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function Press({ onPress, children, style, label, disabled, testID, selected }: {
  onPress: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle>; label: string; disabled?: boolean; testID?: string; selected?: boolean;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(s, { toValue: x, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 4 }).start();
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected }}
      disabled={disabled} testID={testID}
      onPressIn={() => to(0.97)} onPressOut={() => to(1)}
      onPress={() => { tap(); onPress(); }}
    >
      <Animated.View style={[style, { transform: [{ scale: s }], opacity: disabled ? 0.4 : 1 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, testID }: {
  title: string; onPress: () => void; variant?: 'primary' | 'ghost'; icon?: keyof typeof Feather.glyphMap; disabled?: boolean; testID?: string;
}) {
  const c = useColors();
  const primary = variant === 'primary';
  return (
    <Press label={title} onPress={onPress} disabled={disabled} testID={testID}
      style={[styles.btn, primary ? { backgroundColor: c.primary } : { borderWidth: 1, borderColor: c.primary }]}>
      <Text style={[styles.btnText, { color: primary ? c.primaryForeground : c.primary }]}>{title}</Text>
      {icon ? <Feather name={icon} size={16} color={primary ? c.actionIcon : c.primary} /> : null}
    </Press>
  );
}

export function GoldRule({ width = 40, style }: { width?: number | '100%'; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[{ height: StyleSheet.hairlineWidth * 2, width, backgroundColor: c.accent }, style]} />;
}

export function Kicker({ children, light }: { children: string; light?: boolean }) {
  const c = useColors();
  return <Text style={[styles.kicker, { color: light ? c.accent : c.mutedForeground }]}>{children.toUpperCase()}</Text>;
}

export function Header({ step, title, back = true }: { step?: string; title?: string; back?: boolean }) {
  const c = useColors();
  const router = useRouter();
  const { top } = useInsets();
  return (
    <View style={[styles.header, { paddingTop: top + 8, backgroundColor: c.background }]}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12} testID="back"
          onPress={() => { tap(); router.canGoBack() ? router.back() : router.replace('/'); }} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color={c.primary} />
        </Pressable>
      ) : <View style={styles.backBtn} />}
      <Text style={[styles.brand, { color: c.primary }]}>Élan</Text>
      <View style={[styles.backBtn, { alignItems: 'flex-end' }]}>
        {step ? <Text style={[styles.step, { color: c.mutedForeground }]}>{step}</Text> : null}
      </View>
      <ThemeToggle style={{ position: 'absolute', right: 86, top: top + 4 }} />
      {title ? null : null}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { height: 56, borderRadius: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 28 },
  btnText: { fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 2.2, textTransform: 'uppercase' },
  kicker: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 2.6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 64, height: 36, justifyContent: 'center' },
  brand: { fontFamily: fonts.serifItalic, fontSize: 24 },
  step: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.6 },
});
