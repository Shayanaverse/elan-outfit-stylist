import React, { useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { Button, FadeIn, GoldRule, Header, Kicker, Press, tap, useInsets } from '@/components/ui';
import { Occasion, OCCASIONS, useStyle } from '@/context/StyleContext';
import { deletePhoto, pickOutfitPhotos } from '@/lib/photos';

const label = (o: Occasion) => o[0].toUpperCase() + o.slice(1);

export default function Wardrobe() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useInsets();
  const { width } = useWindowDimensions();
  const { wardrobe, addOutfit, removeOutfit, analyzeOutfit, changeOutfitTag } = useStyle();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const editing = wardrobe.find((w) => w.id === editingId);
  const [msg, setMsg] = useState<string | null>(null);
  const col = (Math.min(width, 600) - 48 - 12) / 2;

  const add = async () => {
    setMsg(null);
    setAdding(true);
    try {
      const r = await pickOutfitPhotos();
      if (r.ok) {
        const outfits = r.uris.map((uri, i) => ({
          id: Date.now().toString(36) + i + Math.random().toString(36).slice(2, 7),
          uri, occasions: [] as Occasion[], createdAt: Date.now() + i, analysisStatus: 'pending' as const,
        }));
        outfits.forEach(addOutfit);
        // Sequential requests keep multi-photo uploads within the AI service limits.
        for (const outfit of outfits) await analyzeOutfit(outfit.id, outfit.uri);
      } else if (r.reason === 'denied') setMsg('Photo access is off. Enable it in Settings to add your outfits.');
      else if (r.reason === 'error') setMsg('That photo could not be added. Please try again.');
    } finally {
      setAdding(false);
    }
  };
  const remove = (id: string, uri: string) => {
    const go = () => { removeOutfit(id); deletePhoto(uri); };
    if (Platform.OS === 'web') { go(); return; }
    Alert.alert('Remove this outfit?', 'It will be removed from your wardrobe.', [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: go }]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header step="02 / 04" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 40 }} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Kicker>{'The wardrobe  ·  ' + wardrobe.length + (wardrobe.length === 1 ? ' look' : ' looks')}</Kicker>
          <Text style={[styles.h1, { color: c.primary }]}>Your <Text style={{ fontFamily: fonts.serifItalic }}>closet</Text>,{'\n'}in pictures.</Text>
          <Text style={[styles.lede, { color: c.mutedForeground }]}>Add photos of outfits you already own. We only ever suggest from what you upload.</Text>
        </FadeIn>
        <FadeIn delay={150} style={{ marginTop: 24 }}>
          <Button title="Add an outfit" icon="plus" disabled={adding} variant={wardrobe.length ? 'ghost' : 'primary'} onPress={add} testID="add-outfit" />
          {msg ? <Text style={[styles.msg, { color: c.destructive }]}>{msg}</Text> : null}
        </FadeIn>
        {wardrobe.length === 0 ? (
          <FadeIn delay={250} style={[styles.empty, { borderColor: c.border }]}>
            <Feather name="image" size={28} color={c.accent} />
            <Text style={[styles.emptyT, { color: c.primary }]}>Nothing here yet</Text>
            <Text style={[styles.emptyS, { color: c.mutedForeground }]}>Upload a few favourite outfits from your photos. Three or more makes the edit sing.</Text>
          </FadeIn>
        ) : (
          <View style={styles.grid}>
            {wardrobe.map((w, i) => (
              <FadeIn key={w.id} delay={Math.min(i, 8) * 60} style={{ width: col, marginTop: i % 2 === 1 ? 28 : 0 }}>
                <View style={[styles.frame, { backgroundColor: c.card }]}>
                  <Image source={{ uri: w.uri }} style={{ width: '100%', aspectRatio: 3 / 4 }} contentFit="cover" transition={300} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Remove outfit" hitSlop={8} testID={'remove-' + w.id}
                    onPress={() => { tap(); remove(w.id, w.uri); }} style={[styles.x, { backgroundColor: c.background }]}>
                    <Feather name="x" size={14} color={c.primary} />
                  </Pressable>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={'Change occasion: ' + (w.occasions.map(label).join(', ') || 'Not tagged')}
                  testID={'outfit-tag-' + w.id} onPress={() => { tap(); setEditingId(w.id); }} style={styles.tag}>
                  <Text style={[styles.cap, { color: c.mutedForeground, marginTop: 0, flexShrink: 1 }]} numberOfLines={1}>
                    {w.occasions.length ? w.occasions.map(label).join(' · ') : w.analysisStatus === 'pending' ? 'AI is styling…' : w.analysisStatus === 'error' ? 'Choose a tag' : 'All occasions'}
                  </Text>
                  <Feather name="chevron-down" size={12} color={c.accent} />
                </Pressable>
                {w.aiReason ? <Text style={[styles.reason, { color: c.mutedForeground }]} numberOfLines={1}
                  accessibilityLabel={w.tagSource === 'manual' ? 'Your choice. AI originally suggested ' + label(w.aiOccasion!) + ': ' + w.aiReason : w.aiReason}>
                  {w.tagSource === 'manual' ? 'Your choice · AI suggested ' + label(w.aiOccasion!) + ': ' : ''}{w.aiReason}
                </Text> : w.tagSource === 'manual' ? <Text style={[styles.reason, { color: c.mutedForeground }]}>Chosen by you</Text> : null}
                {w.analysisStatus === 'error' ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Retry AI tagging" testID={'retry-tag-' + w.id}
                    onPress={() => { void analyzeOutfit(w.id, w.uri); }} style={{ paddingVertical: 8 }}>
                    <Text style={[styles.reason, { color: c.destructive }]}>{w.analysisError} Retry</Text>
                  </Pressable>
                ) : null}
              </FadeIn>
            ))}
          </View>
        )}
        <View style={{ marginTop: 40 }}>
          <GoldRule width={'100%'} style={{ marginBottom: 24 }} />
          <Button title="Choose an occasion" icon="arrow-right" disabled={wardrobe.length === 0} onPress={() => router.push('/occasion')} testID="to-occasion" />
          {wardrobe.length === 0 ? <Text style={[styles.hint, { color: c.mutedForeground }]}>Add at least one outfit to continue.</Text> : null}
        </View>
      </ScrollView>

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditingId(null)}>
        <View style={[styles.scrim, { backgroundColor: c.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: c.background, paddingBottom: bottom + 24 }]}>
            <Kicker>Outfit occasion</Kicker>
            <Text style={[styles.sheetT, { color: c.primary }]}>Where would you wear it?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 16 }} contentContainerStyle={{ gap: 8 }}>
              {editing ? <Image source={{ uri: editing.uri }} style={styles.thumb} contentFit="cover" /> : null}
            </ScrollView>
            {editing?.aiReason ? (
              <Text style={[styles.hint, { color: c.mutedForeground, textAlign: 'left', marginTop: 0, marginBottom: 16 }]}>
                AI suggested {label(editing.aiOccasion!)}: {editing.aiReason}
              </Text>
            ) : null}
            <View style={styles.chips}>
              {OCCASIONS.map((o) => {
                const sel = editing?.occasions.includes(o);
                return (
                  <Press key={o} label={label(o)} selected={sel} testID={'tag-' + o}
                    onPress={() => { if (editing) changeOutfitTag(editing.id, o); setEditingId(null); }}
                    style={[styles.chip, { borderColor: sel ? c.primary : c.border, backgroundColor: sel ? c.primary : c.card }]}>
                    <Text style={[styles.chipT, { color: sel ? c.primaryForeground : c.foreground }]}>{label(o)}</Text>
                  </Press>
                );
              })}
            </View>
            <Text style={[styles.hint, { color: c.mutedForeground, textAlign: 'left' }]}>Tap an occasion to save your choice.</Text>
            <View style={{ gap: 10, marginTop: 20 }}>
              <Button title="Cancel" variant="ghost" onPress={() => setEditingId(null)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, marginTop: 10 },
  lede: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, marginTop: 14 },
  msg: { fontFamily: fonts.sans, fontSize: 13, marginTop: 10 },
  empty: { marginTop: 28, borderWidth: 1, borderStyle: 'dashed', padding: 32, alignItems: 'center', gap: 10 },
  emptyT: { fontFamily: fonts.serif, fontSize: 26 },
  emptyS: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 20, marginTop: 28 },
  frame: { overflow: 'hidden', borderRadius: 2 },
  x: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  cap: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.2, marginTop: 8, textTransform: 'uppercase' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  reason: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18 },
  hint: { fontFamily: fonts.sans, fontSize: 12, textAlign: 'center', marginTop: 10 },
  scrim: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: 24, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  sheetT: { fontFamily: fonts.serif, fontSize: 30, marginTop: 6 },
  thumb: { width: 64, height: 84, borderRadius: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { minHeight: 44, paddingHorizontal: 18, borderWidth: 1, borderRadius: 2, justifyContent: 'center' },
  chipT: { fontFamily: fonts.sans, fontSize: 14 },
});
