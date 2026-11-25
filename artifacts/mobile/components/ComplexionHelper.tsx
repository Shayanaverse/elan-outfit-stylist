import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { ComplexionSuggestion } from '@workspace/api-client-react';
import { Button, GoldRule, Kicker, ThemeToggle, useInsets } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { clearTemporarySelfies, SelfieCleanupError, suggestComplexion } from '@/lib/complexion';

export function ComplexionHelper({ onClose, onAccept }: { onClose: () => void; onAccept: (result: ComplexionSuggestion) => void }) {
  const c = useColors();
  const { top, bottom } = useInsets();
  const [result, setResult] = useState<ComplexionSuggestion | null>(null);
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
      const suggestion = await suggestComplexion(request.signal);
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
          e instanceof Error && !('status' in e) ? e.message : 'The selfie could not be analysed. Try another photo or choose a tone yourself.';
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
            <Kicker>Your complexion</Kicker>
            <View style={styles.actions}>
              <ThemeToggle />
              <Pressable accessibilityRole="button" accessibilityLabel="Close skin tone helper" testID="complexion-close" onPress={close} style={styles.close}>
                <Feather name="x" size={20} color={c.primary} />
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 24 }}>
            <Text accessibilityRole="header" style={[styles.title, { color: c.primary }]}>{result ? 'Your closest match.' : 'Find your tone.'}</Text>
            <Text style={[styles.note, { color: c.mutedForeground }]}>{result ? 'A colour-styling suggestion, not a fixed label. Lighting can affect the result.' : 'Choose one clear selfie taken in daylight, with no filter.'}</Text>
            <GoldRule width="100%" style={{ marginVertical: 20 }} />
            {result ? (
              <View testID="complexion-result" accessibilityLiveRegion="polite" style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <Text style={[styles.tone, { color: c.primary }]}>{result.tone}</Text>
                <Text style={[styles.undertone, { color: c.accent }]}>{result.undertone.charAt(0).toUpperCase() + result.undertone.slice(1)} undertone</Text>
                <Text style={[styles.explanation, { color: c.foreground }]}>{result.reason}</Text>
              </View>
            ) : (
              <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <Feather name="sun" size={24} color={c.accent} />
                <Text style={[styles.tipTitle, { color: c.primary }]}>A little natural light.</Text>
                <Text style={[styles.explanation, { color: c.foreground }]}>Face a window in soft daylight. Keep your face evenly lit, avoid direct sun and coloured lamps, and turn off beauty filters.</Text>
              </View>
            )}
            <Text style={[styles.privacy, { color: c.mutedForeground }]}>Sent to AI only for this check. Your selfie is not saved in the app; temporary copies are deleted immediately after analysis. Your original library photo is untouched.</Text>
            {busy ? <View accessibilityLiveRegion="polite" style={styles.progress}>
              <ActivityIndicator color={c.accent} />
              <Text style={[styles.note, { color: c.mutedForeground }]}>Looking at your tone and undertone…</Text>
            </View> : null}
            {error ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: c.destructive }]}>{error}</Text> : null}
            <View style={styles.buttons}>
              {cleanupRequired ? <Button title="Retry deletion" testID="retry-selfie-deletion" onPress={retryCleanup} /> : result ? (
                <>
                  <Button title="Accept this tone" testID="accept-skin-tone" onPress={() => { onAccept(result); close(); }} />
                  <Button title="Choose another tone" variant="ghost" testID="choose-another-tone" onPress={close} />
                </>
              ) : (
                <>
                  <Button title={busy ? 'Analysing selfie…' : error ? 'Try another selfie' : 'Choose a selfie'} icon="image" disabled={busy} testID="choose-selfie" onPress={analyze} />
                  {error && Platform.OS !== 'web' ? <Button title="Open photo settings" variant="ghost" onPress={() => { void Linking.openSettings().catch(() => setError('Please open your device Settings to allow photo access.')); }} /> : null}
                  <Button title="Choose a tone myself" variant="ghost" onPress={close} />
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
  tone: { fontFamily: fonts.serifItalic, fontSize: 34, lineHeight: 40 },
  undertone: { fontFamily: fonts.sansMedium, fontSize: 13, marginTop: 8 },
  explanation: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, marginTop: 10 },
  privacy: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 19, marginTop: 20 },
  progress: { alignItems: 'center', marginTop: 20 },
  error: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, marginTop: 16 },
  buttons: { marginTop: 28, gap: 12 },
});
