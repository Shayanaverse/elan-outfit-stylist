import React, { useState } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Button, GoldRule, Kicker, Press, ThemeToggle, useInsets } from '@/components/ui';
import { fonts } from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import {
  closestBodyShape, parseMeasurement, validMeasurement,
  type BodyShape, type MeasurementKey, type Measurements, type MeasurementUnit, type ShapeResult,
} from '@/lib/body-shape';

const FIELDS: { key: MeasurementKey; label: string; help: string }[] = [
  { key: 'bust', label: 'Bust', help: 'Around the fullest part of your bust.' },
  { key: 'waist', label: 'Waist', help: 'Around your natural, narrowest waist.' },
  { key: 'hips', label: 'Hips', help: 'Around the fullest part of your hips.' },
  { key: 'shoulders', label: 'Shoulders', help: 'Around both shoulders at their widest point, arms relaxed—not straight across your back.' },
];

export function MeasurementsHelper({ onClose, onAccept }: { onClose: () => void; onAccept: (shape: BodyShape) => void }) {
  const c = useColors();
  const { top, bottom } = useInsets();
  const [unit, setUnit] = useState<MeasurementUnit>('cm');
  const [values, setValues] = useState<Record<MeasurementKey, string>>({ bust: '', waist: '', hips: '', shoulders: '' });
  // Keep full-precision cm values so repeatedly switching units does not change the result.
  const [cm, setCm] = useState<Measurements>({ bust: NaN, waist: NaN, hips: NaN, shoulders: NaN });
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<ShapeResult | null>(null);

  const switchUnit = (next: MeasurementUnit) => {
    if (unit === next) return;
    const converted = { ...values };
    FIELDS.forEach(({ key }) => {
      if (Number.isFinite(cm[key])) converted[key] = String(Number((cm[key] / (next === 'in' ? 2.54 : 1)).toFixed(2)));
    });
    setValues(converted);
    setUnit(next);
  };
  const calculate = () => {
    setSubmitted(true);
    if (!FIELDS.every(({ key }) => validMeasurement(cm[key]))) return;
    Keyboard.dismiss();
    setResult(closestBodyShape(cm));
  };
  const close = () => { Keyboard.dismiss(); onClose(); };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={[styles.scrim, { backgroundColor: c.overlay, paddingTop: top + 8 }]}>
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.background }]}>
          <View style={styles.header}>
            <Kicker>Your silhouette</Kicker>
            <View style={styles.actions}>
              <ThemeToggle />
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close measurements helper"
                testID="measurements-close" style={styles.close}>
                <Feather name="x" size={20} color={c.primary} />
              </Pressable>
            </View>
          </View>
          <KeyboardAwareScrollViewCompat bottomOffset={24} keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 24 }}>
            <Text accessibilityRole="header" style={[styles.title, { color: c.primary }]}>
              {result ? 'Your closest match.' : 'Find your shape.'}
            </Text>
            <Text style={[styles.note, { color: c.mutedForeground }]}>
              {result ? 'A starting point for styling, never a rule about your body.' : 'Use a soft tape, held comfortably—not tight. Measure around your body for all four entries.'}
            </Text>
            <GoldRule width="100%" style={{ marginVertical: 20 }} />
            {result ? (
              <>
                <View testID="measurements-result" accessibilityLiveRegion="polite" style={[styles.result, { backgroundColor: c.card, borderColor: c.border }]}>
                  <Text style={[styles.shape, { color: c.primary }]}>{result.title}</Text>
                  <Text style={[styles.explanation, { color: c.foreground }]}>{result.reason}</Text>
                </View>
                <View style={styles.buttons}>
                  <Button title="Accept this shape" testID="accept-body-shape" onPress={() => { onAccept(result.shape); close(); }} />
                  <Button title="Choose another shape" variant="ghost" testID="choose-another-shape" onPress={close} />
                  <Press label="Edit measurements" onPress={() => setResult(null)} style={{ alignItems: 'center', paddingVertical: 12 }}>
                    <Text style={[styles.link, { color: c.primary }]}>Edit measurements</Text>
                  </Press>
                </View>
              </>
            ) : (
              <>
                <View style={styles.units}>
                  {(['cm', 'in'] as const).map((u) => (
                    <Press key={u} label={u === 'cm' ? 'Centimetres' : 'Inches'} selected={unit === u} testID={'measurements-unit-' + u}
                      onPress={() => switchUnit(u)} style={[styles.unit, { borderColor: unit === u ? c.primary : c.border, backgroundColor: unit === u ? c.primary : c.card }]}>
                      <Text style={[styles.unitText, { color: unit === u ? c.primaryForeground : c.foreground }]}>{u === 'cm' ? 'cm' : 'inches'}</Text>
                    </Press>
                  ))}
                </View>
                {FIELDS.map(({ key, label, help }) => {
                  const invalid = submitted && !validMeasurement(cm[key]);
                  return (
                    <View key={key} style={styles.field}>
                      <Text style={[styles.label, { color: c.primary }]}>{label} ({unit})</Text>
                      <Text style={[styles.help, { color: c.mutedForeground }]}>{help}</Text>
                      <TextInput
                        accessibilityLabel={label + ' in ' + (unit === 'cm' ? 'centimetres' : 'inches')}
                        accessibilityHint={help} testID={'measurement-' + key} keyboardType="decimal-pad"
                        value={values[key]} maxLength={10} placeholder={unit === 'cm' ? 'cm' : 'inches'}
                        placeholderTextColor={c.mutedForeground} selectionColor={c.accent}
                        onChangeText={(value) => {
                          setValues((previous) => ({ ...previous, [key]: value }));
                          setCm((previous) => ({ ...previous, [key]: parseMeasurement(value, unit) }));
                        }}
                        style={[styles.input, { color: c.foreground, backgroundColor: c.card, borderColor: invalid ? c.destructive : c.border }]}
                      />
                      {invalid ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: c.destructive }]}>
                        {unit === 'cm' ? 'Enter a circumference between 20 and 400 cm.' : 'Enter a circumference between 7.88 and 157.48 inches.'}
                      </Text> : null}
                    </View>
                  );
                })}
                <Text style={[styles.note, { color: c.mutedForeground }]}>This is an approximate styling guide. Your shape may fit more than one category. Measurements are not saved or sent anywhere.</Text>
                <View style={styles.buttons}>
                  <Button title="Find my shape" onPress={calculate} testID="calculate-body-shape" />
                  <Button title="Choose a shape myself" variant="ghost" onPress={close} />
                </View>
              </>
            )}
          </KeyboardAwareScrollViewCompat>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  header: { paddingLeft: 24, paddingRight: 12, minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 40 },
  note: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, marginTop: 10 },
  units: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  unit: { minHeight: 44, paddingHorizontal: 22, justifyContent: 'center', borderWidth: 1, borderRadius: 2 },
  unitText: { fontFamily: fonts.sans, fontSize: 14 },
  field: { marginTop: 18 },
  label: { fontFamily: fonts.serif, fontSize: 24 },
  help: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, marginTop: 3, marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 2, paddingHorizontal: 14, fontFamily: fonts.sans, fontSize: 16 },
  error: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, marginTop: 6 },
  buttons: { marginTop: 28, gap: 12 },
  result: { padding: 24, borderWidth: 1, borderRadius: 2 },
  shape: { fontFamily: fonts.serifItalic, fontSize: 34, lineHeight: 40 },
  explanation: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, marginTop: 10 },
  link: { fontFamily: fonts.sans, fontSize: 14, textDecorationLine: 'underline' },
});
