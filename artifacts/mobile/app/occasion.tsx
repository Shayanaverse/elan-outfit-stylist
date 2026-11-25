import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { FadeIn, Header, Kicker, Press, useInsets } from '@/components/ui';
import { Occasion, useStyle } from '@/context/StyleContext';

const CARDS: { id: Occasion; title: string; line: string; pos: string; tint: string }[] = [
  { id: 'traditional', title: 'Traditional', line: 'Ceremony, family, heritage', pos: 'left top', tint: 'rgba(122,74,40,0.38)' },
  { id: 'casual', title: 'Casual', line: 'Weekend errands, slow brunch', pos: 'center', tint: 'rgba(200,180,140,0.25)' },
  { id: 'classy', title: 'Classy', line: 'Dinners, galleries, the office', pos: 'right center', tint: 'rgba(30,59,47,0.35)' },
  { id: 'party', title: 'Party', line: 'Late evenings, a little shine', pos: 'center bottom', tint: 'rgba(20,24,22,0.45)' },
];

export default function OccasionScreen() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useInsets();
  const { setOccasion, matchesFor, occasion } = useStyle();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header step="03 / 04" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 32 }} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Kicker>The occasion</Kicker>
          <Text style={[styles.h1, { color: c.primary }]}>Where are you{'\n'}<Text style={{ fontFamily: fonts.serifItalic }}>going</Text>?</Text>
        </FadeIn>
        {CARDS.map((k, i) => {
          const n = matchesFor(k.id).length;
          return (
            <FadeIn key={k.id} delay={120 + i * 100} style={{ marginTop: i === 0 ? 24 : 16 }}>
              <Press label={k.title + ', ' + n + ' looks'} testID={'occasion-' + k.id} selected={occasion === k.id}
                onPress={() => { setOccasion(k.id); router.push('/suggestions'); }} style={styles.card}>
                <Image source={require('../assets/images/editorial-hero.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={k.pos as never} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: k.tint }]} />
                <LinearGradient colors={['transparent', 'rgba(18,30,24,0.78)']} style={StyleSheet.absoluteFill} />
                <View style={styles.cardTop}>
                  <Text style={[styles.idx, { color: c.accent }]}>{'0' + (i + 1)}</Text>
                  {occasion === k.id ? <Text style={[styles.last, { color: c.background }]}>LAST CHOSEN</Text> : null}
                </View>
                <View style={styles.cardBody}>
                  <Text style={[styles.cardT, { color: c.background }]}>{k.title}</Text>
                  <View style={styles.row}>
                    <Text style={[styles.line, { color: c.background }]}>{k.line}</Text>
                    <View style={styles.row}>
                      <Text style={[styles.count, { color: c.accent }]}>{n === 0 ? 'No looks yet' : n + (n === 1 ? ' look' : ' looks')}</Text>
                      <Feather name="arrow-up-right" size={16} color={c.accent} />
                    </View>
                  </View>
                </View>
              </Press>
            </FadeIn>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, marginTop: 10 },
  card: { height: 200, overflow: 'hidden', borderRadius: 2, justifyContent: 'space-between', padding: 20 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  idx: { fontFamily: fonts.serifItalic, fontSize: 20 },
  last: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 2 },
  cardBody: {},
  cardT: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 44 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  line: { fontFamily: fonts.sans, fontSize: 13, opacity: 0.9, flexShrink: 1 },
  count: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' },
});
