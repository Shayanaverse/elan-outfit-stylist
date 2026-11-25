import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { Button, FadeIn, GoldRule, Kicker, Press, ThemeToggle, useInsets } from '@/components/ui';
import { useStyle } from '@/context/StyleContext';

export default function Welcome() {
  const c = useColors();
  const router = useRouter();
  const { top, bottom } = useInsets();
  const { wardrobe } = useStyle();
  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <Image source={require('../assets/images/editorial-hero.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" transition={600} />
      <LinearGradient colors={[c.heroClear, c.heroVeil, c.background]} locations={[0.3, 0.55, 0.82]} style={StyleSheet.absoluteFill} />
      <View style={[styles.top, { paddingTop: top + 12 }]}>
        <FadeIn><Text style={[styles.issue, { color: c.onPhoto }]}>NO. 01  —  YOUR EDIT</Text></FadeIn>
      </View>
      <ThemeToggle style={{ position: 'absolute', right: 20, top: top - 4 }} />
      <View style={[styles.bottom, { paddingBottom: bottom + 24 }]}>
        <FadeIn delay={150}><Kicker>A personal styling companion</Kicker></FadeIn>
        <FadeIn delay={300}><Text style={[styles.title, { color: c.primary }]}>Élan</Text></FadeIn>
        <FadeIn delay={450}>
          <GoldRule width={56} style={{ marginBottom: 18 }} />
          <Text style={[styles.tag, { color: c.foreground }]}>Look classy without overthinking.{'\n'}Your wardrobe, edited for the moment.</Text>
        </FadeIn>
        <FadeIn delay={600} style={{ marginTop: 32, gap: 14 }}>
          <Button title="Get started" icon="arrow-right" onPress={() => router.push('/about')} testID="get-started" />
          {wardrobe.length > 0 ? (
            <Press label="Go to my wardrobe" onPress={() => router.push('/wardrobe')} style={styles.link}>
              <Text style={[styles.linkText, { color: c.primary }]}>Continue to my wardrobe</Text>
            </Press>
          ) : null}
        </FadeIn>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { paddingHorizontal: 28 },
  issue: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 3, textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 6 },
  bottom: { marginTop: 'auto', paddingHorizontal: 28 },
  title: { fontFamily: fonts.serifItalic, fontSize: 96, lineHeight: 104, marginTop: 6, marginBottom: 4 },
  tag: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 30 },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { fontFamily: fonts.sans, fontSize: 14, textDecorationLine: 'underline' },
});
