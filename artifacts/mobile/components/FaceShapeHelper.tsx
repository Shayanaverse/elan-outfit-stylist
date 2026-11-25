import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { analyzeFaceShape, type FaceShapeSuggestion } from '@workspace/api-client-react';
import { Button, GoldRule, Kicker, ThemeToggle, useInsets } from '@/components/ui';
import { NecklineGuide } from '@/components/NecklineGuide';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { clearTemporarySelfies, SelfieCleanupError, withTemporarySelfie } from '@/lib/complexion';

export function FaceShapeHelper({ onClose, onAccept }: { onClose: () => void; onAccept: (result: FaceShapeSuggestion) => void }) {
  const c = useColors();
  const { top, bottom } = useInsets();
  const [result, setResult] = useState<FaceShapeSuggestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cleanupRequired, setCleanupRequired] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controller.current?.abort(); };
  }, []);
  const close = () => { controller.current?.abort(); onClose(); };
  const analyze = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    const request = new AbortController();
    controller.current = request;
    try {
      // No mutation hook: the image must not be retained in a query/mutation cache.
      const suggestion = await withTemporarySelfie(request.signal, (image, signal) =>
        analyzeFaceShape({ image }, { signal, cache: 'no-store' }));
      if (mounted.current && !request.signal.aborted) setResult(suggestion);
    } catch (e) {
      if (e instanceof SelfieCleanupError) {
        if (mounted.current) { setCleanupRequired(true); setError(e.message); }
        else Alert.alert('Photo deletion needs attention', e.message, [{ text: 'Retry deletion', onPress: () => {
          try { clearTemporarySelfies(); } catch { Alert.alert('Please retry', 'The temporary copy could not be removed yet.'); }
        } }]);
      } else if (mounted.current && !request.signal.aborted) {
        const data = e && typeof e === 'object' && 'data' in e ? e.data : null;
        const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' ? data.error :
          e instanceof Error && !('status' in e) ? e.message : 'The selfie could not be analysed. Try another photo or choose a shape yourself.';
        setError(message);
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const retryCleanup = () => {
    try { clearTemporarySelfies(); setCleanupRequired(false); setError(null); }
    catch { setError('The temporary copy could not be removed yet. Please retry deletion.'); }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={[styles.scrim, { backgroundColor: c.overlay, paddingTop: top + 8 }]}>
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.background }]}>
          <View style={styles.header}>
            <Kicker>Your face shape</Kicker>
            <View style={styles.actions}>
              <ThemeToggle />
              <Pressable accessibilityRole="button" accessibilityLabel="Close face shape helper" testID="face-shape-close" onPress={close} style={styles.close}>
                <Feather name="x" size={20} color={c.primary} />
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 24 }}>
            <Text accessibilityRole="header" style={[styles.title, { color: c.primary }]}>{result ? 'Your closest match.' : 'Find your face shape.'}</Text>
            <Text style={[styles.note, { color: c.mutedForeground }]}>{result ? 'An approximate styling guide, not a fixed label. Wear the necklines you love.' : 'Choose one front-facing selfie with your hair pulled back.'}</Text>
            <GoldRule width="100%" style={{ marginVertical: 20 }} />
            {result ? (
              <>
                <View testID="face-shape-result" accessibilityLiveRegion="polite" style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
                  <Text style={[styles.shape, { color: c.primary }]}>{result.shape}</Text>
                  <Text style={[styles.explanation, { color: c.foreground }]}>{result.reason}</Text>
                </View>
                <NecklineGuide shape={result.shape} />
              </>
            ) : (
              <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <Feather name="camera" size={24} color={c.accent} />
                <Text style={[styles.tipTitle, { color: c.primary }]}>Let your outline show.</Text>
                <Text style={[styles.explanation, { color: c.foreground }]}>Look straight at the camera in even daylight. Pull your hair away from your forehead and jaw, keep your chin level, and avoid filters.</Text>
              </View>
            )}
            <Text style={[styles.privacy, { color: c.mutedForeground }]}>Sent to AI only for this check. Your selfie is not saved in the app; temporary copies are deleted immediately after analysis. Your original library photo is untouched.</Text>
            {busy ? <View accessibilityLiveRegion="polite" style={styles.progress}>
              <ActivityIndicator color={c.accent} />
              <Text style={[styles.note, { color: c.mutedForeground }]}>Looking at your face shape…</Text>
            </View> : null}
            {error ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: c.destructive }]}>{error}</Text> : null}
            <View style={styles.buttons}>
              {cleanupRequired ? <Button title="Retry deletion" testID="retry-face-selfie-deletion" onPress={retryCleanup} /> : result ? (
                <>
                  <Button title="Accept this shape" testID="accept-face-shape" onPress={() => { onAccept(result); close(); }} />
                  <Button title="Choose another shape" variant="ghost" testID="choose-another-face-shape" onPress={close} />
                </>
              ) : (
                <>
                  <Button title={busy ? 'Analysing selfie…' : error ? 'Try another selfie' : 'Choose a selfie'} icon="image" disabled={busy} testID="choose-face-selfie" onPress={analyze} />
                  {error && Platform.OS !== 'web' ? <Button title="Open photo settings" variant="ghost" onPress={() => { void Linking.openSettings().catch(() => setError('Please open your device Settings to allow photo access.')); }} /> : null}
                  <Button title="Choose a shape myself" variant="ghost" onPress={close} />
                </>
              )}
            </View>
          </ScrollView>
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
  card: { padding: 24, borderWidth: 1, borderRadius: 2 },
  tipTitle: { fontFamily: fonts.serifItalic, fontSize: 28, marginTop: 12 },
  shape: { fontFamily: fonts.serifItalic, fontSize: 34, lineHeight: 40 },
  explanation: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, marginTop: 10 },
  privacy: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 19, marginTop: 20 },
  progress: { alignItems: 'center', marginTop: 20 },
  error: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, marginTop: 16 },
  buttons: { marginTop: 28, gap: 12 },
});
