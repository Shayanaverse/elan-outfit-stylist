import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '@/constants/colors';
import { NECKLINES, type FaceShape } from '@/constants/face-shapes';
import { useColors } from '@/hooks/useColors';

export function NecklineGuide({ shape }: { shape: FaceShape }) {
  const c = useColors();
  return (
    <View testID="neckline-guide" accessibilityLiveRegion="polite" style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.title, { color: c.primary }]}>Necklines to try</Text>
      {NECKLINES[shape].map((neckline) => (
        <Text key={neckline} style={[styles.item, { color: c.foreground }]}>• {neckline}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 16, padding: 20, borderWidth: 1, borderRadius: 2 },
  title: { fontFamily: fonts.serif, fontSize: 23, marginBottom: 8 },
  item: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 24 },
});
