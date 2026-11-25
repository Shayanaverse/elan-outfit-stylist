import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { Button, FadeIn, GoldRule, Header, Kicker, Press, tap, useInsets } from '@/components/ui';
import { Profile, useStyle } from '@/context/StyleContext';
import { MeasurementsHelper } from '@/components/MeasurementsHelper';
import { ComplexionHelper } from '@/components/ComplexionHelper';
import { FaceShapeHelper } from '@/components/FaceShapeHelper';
import { NecklineGuide } from '@/components/NecklineGuide';
import { FACE_SHAPES } from '@/constants/face-shapes';

const UNSURE = "I'm not sure";
const Q: { key: keyof Profile; num: string; title: string; note: string; options: string[] }[] = [
  { key: 'bodyType', num: 'I', title: 'Your silhouette', note: 'Every shape is a good shape. Pick the closest, or skip.',
    options: ['Hourglass', 'Pear', 'Square', 'Apple', 'Inverted triangle', 'Petite', 'Curvy', 'Other', UNSURE] },
  { key: 'ageRange', num: 'II', title: 'Your season', note: 'Helps us balance classic and current.',
    options: ['Under 25', '25 – 34', '35 – 44', '45 – 54', '55 – 64', '65+', UNSURE] },
  { key: 'skinTone', num: 'III', title: 'Your complexion', note: 'For colour that flatters, not fights.',
    options: ['Fair', 'Light', 'Medium', 'Olive', 'Tan', 'Deep', UNSURE] },
  { key: 'faceShape', num: 'IV', title: 'Face shape', note: 'Find necklines that frame you beautifully.',
    options: [...FACE_SHAPES, UNSURE] },
];
const SWATCH: Record<string, string> = { Fair: '#F3DCCB', Light: '#E8C4A6', Medium: '#CFA07C', Olive: '#B48E64', Tan: '#9A6B47', Deep: '#5E3B27' };

export default function About() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useInsets();
  const { profile, setProfile } = useStyle();
  const [p, setP] = useState<Profile>(profile);
  const [measurementsOpen, setMeasurementsOpen] = useState(false);
  const [complexionOpen, setComplexionOpen] = useState(false);
  const [faceShapeOpen, setFaceShapeOpen] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header step="01 / 04" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 40 }} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Kicker>About you</Kicker>
          <Text style={[styles.h1, { color: c.primary }]}>A little about{'\n'}<Text style={{ fontFamily: fonts.serifItalic }}>you</Text>.</Text>
          <Text style={[styles.lede, { color: c.mutedForeground }]}>Four gentle questions. Nothing is required, and you can change your answers any time.</Text>
        </FadeIn>
        {Q.map((q, qi) => (
          <FadeIn key={q.key} delay={150 + qi * 120} style={{ marginTop: 40 }}>
            <View style={styles.qHead}>
              <Text style={[styles.num, { color: c.accent }]}>{q.num}</Text>
              <GoldRule width={'100%'} style={{ flex: 1 }} />
            </View>
            <Text style={[styles.qTitle, { color: c.primary }]}>{q.title}</Text>
            <Text style={[styles.note, { color: c.mutedForeground }]}>{q.note}</Text>
            <View style={styles.chips}>
              {q.options.map((o) => {
                const sel = p[q.key] === o;
                return (
                  <Press key={o} label={q.title + ': ' + o} selected={sel} testID={q.key + '-' + o}
                    onPress={() => {
                      tap('select');
                      if (q.key === 'bodyType' && o === UNSURE) {
                        setMeasurementsOpen(true);
                      } else if (q.key === 'skinTone' && o === UNSURE) {
                        setComplexionOpen(true);
                      } else if (q.key === 'faceShape' && o === UNSURE) {
                        setFaceShapeOpen(true);
                      } else {
                        setP({ ...p, [q.key]: sel ? null : o, ...(q.key === 'skinTone' ? { undertone: undefined } : {}) });
                      }
                    }}
                    style={[styles.chip, { borderColor: sel ? c.primary : c.border, backgroundColor: sel ? c.primary : o === UNSURE ? 'transparent' : c.card }]}>
                    {SWATCH[o] ? <View style={[styles.sw, { backgroundColor: SWATCH[o], borderColor: sel ? c.accent : 'transparent' }]} /> : null}
                    <Text style={[styles.chipT, { color: sel ? c.primaryForeground : c.foreground, fontFamily: o === UNSURE ? fonts.serifItalic : fonts.sans, fontSize: o === UNSURE ? 17 : 14 }]}>{o}</Text>
                  </Press>
                );
              })}
            </View>
            {q.key === 'faceShape' && p.faceShape ? <NecklineGuide shape={p.faceShape} /> : null}
            {q.key === 'skinTone' || q.key === 'faceShape' ? <Text style={[styles.note, { color: c.mutedForeground, marginTop: 12, marginBottom: 0 }]}>
              The selfie helper never saves your photo; temporary copies are deleted after analysis.
            </Text> : null}
          </FadeIn>
        ))}
        <View style={{ marginTop: 48 }}>
          <Button title="Continue to wardrobe" icon="arrow-right" testID="about-continue"
            onPress={() => { setProfile(p); router.push('/wardrobe'); }} />
        </View>
      </ScrollView>
      {measurementsOpen ? <MeasurementsHelper onClose={() => setMeasurementsOpen(false)}
        onAccept={(shape) => setP((previous) => ({ ...previous, bodyType: shape }))} /> : null}
      {complexionOpen ? <ComplexionHelper onClose={() => setComplexionOpen(false)}
        onAccept={(result) => setP((previous) => ({ ...previous, skinTone: result.tone, undertone: result.undertone }))} /> : null}
      {faceShapeOpen ? <FaceShapeHelper onClose={() => setFaceShapeOpen(false)}
        onAccept={(result) => setP((previous) => ({ ...previous, faceShape: result.shape }))} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, marginTop: 10 },
  lede: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, marginTop: 14, maxWidth: 320 },
  qHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  num: { fontFamily: fonts.serifItalic, fontSize: 20 },
  qTitle: { fontFamily: fonts.serif, fontSize: 28, marginTop: 8 },
  note: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 18, borderWidth: 1, borderRadius: 2 },
  chipT: {},
  sw: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5 },
});
