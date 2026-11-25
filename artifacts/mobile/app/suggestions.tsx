import React, { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { Button, FadeIn, GoldRule, Header, Kicker, Press, useInsets } from '@/components/ui';
import { Occasion, Outfit, useStyle } from '@/context/StyleContext';
import type { StyledLook } from '@/lib/styling-rules';

const NOTES: Record<Occasion, string> = {
  traditional: 'Let one rich piece lead. Keep everything else quiet.',
  casual: 'Ease first. One crisp element keeps it polished.',
  classy: 'Clean lines, a single statement, nothing fussy.',
  party: 'Choose one thing that catches the light.',
};

export default function Suggestions() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useInsets();
  const { width } = useWindowDimensions();
  const { ready, occasion, wardrobe, matchesFor, picksFor, addPick, dropPick, profile, stylingFor, ensureStyling } = useStyle();
  const occ: Occasion = occasion ?? 'classy';
  const matches = matchesFor(occ);
  const picks = picksFor(occ);
  const styling = stylingFor(occ);
  const ratings = new Map(styling?.outfits.map((rating) => [rating.id, rating]) ?? []);
  const looks = styling?.status === 'ready' ? styling.looks : [];
  const loading = !styling || styling.status === 'loading';
  const pickIds = new Set(picks.map((p) => p.id));
  const available = looks.filter((look) => !pickIds.has(look.id));
  const composedIds = new Set(looks.flatMap((look) => look.pieceIds));
  const loosePieces = matches.filter((piece) => !composedIds.has(piece.id));
  const title = occ[0].toUpperCase() + occ.slice(1);
  const W = Math.min(width, 600);
  const small = (W - 48 - 12) / 2;
  const detail = [profile.bodyType, profile.skinTone].filter((x) => x && x !== "I'm not sure").join(' · ');

  useEffect(() => {
    if (ready && matches.length) void ensureStyling(occ);
  }, [ready, occ, matches.length, ensureStyling]);

  const LookCard = ({ look, picked }: { look: StyledLook; picked: boolean }) => (
    <View testID={'card-' + look.id} style={{ width: W - 48 }}>
      <View style={[styles.frame, { backgroundColor: c.card, borderColor: picked ? c.accent : 'transparent' }]}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {look.pieceIds.map((id) => {
            const piece = matches.find((o) => o.id === id)!;
            return <Image key={id} testID={'piece-photo-' + look.id + '-' + id}
              accessibilityLabel="Uploaded wardrobe piece"
              source={{ uri: piece.uri }} style={{ flex: 1, aspectRatio: 3 / 4 }} contentFit="cover" transition={250} />;
          })}
        </View>
      </View>
      <Text style={[styles.lookName, { color: c.primary }]}>{look.name}</Text>
      <Text testID={'reason-' + look.id} style={[styles.reason, { color: c.mutedForeground }]}>{look.reason}</Text>
      <Press label={(picked ? 'Drop ' : 'Add ') + look.name} testID={(picked ? 'drop-' : 'add-') + look.id}
        onPress={() => (picked ? dropPick(occ, look.id) : addPick(occ, look.id))}
        style={[styles.act, picked ? { borderColor: c.primary, borderWidth: 1 } : { backgroundColor: c.primary }]}>
        <Feather name={picked ? 'minus' : 'plus'} size={14} color={picked ? c.primary : c.accent} />
        <Text style={[styles.actT, { color: picked ? c.primary : c.primaryForeground }]}>{picked ? 'Drop' : 'Add'}</Text>
      </Press>
    </View>
  );

  const PieceTile = ({ piece }: { piece: Outfit }) => {
    const type = ratings.get(piece.id)?.pieceType;
    const note = loading ? 'Finding a complete pairing…' : styling?.status === 'error' ? 'Retry styling to find a pairing.' :
      type === 'top' ? 'Needs a matching bottom.' : type === 'bottom' ? 'Needs a matching top.' :
        type === 'other' ? 'Try a clearer photo of the clothing.' : 'Not paired in this edit.';
    return (
      <View testID={'unused-piece-' + piece.id} style={{ width: small }}>
        <View style={[styles.frame, { backgroundColor: c.card, borderColor: 'transparent' }]}>
          <Image source={{ uri: piece.uri }} style={{ width: '100%', aspectRatio: 3 / 4 }} contentFit="cover" transition={250} />
        </View>
        <Text style={[styles.reason, { color: c.mutedForeground }]}>{note}</Text>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header step="04 / 04" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 40 }} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Kicker>{'The edit  ·  ' + title}</Kicker>
          <Text style={[styles.h1, { color: c.primary }]}>Your <Text style={{ fontFamily: fonts.serifItalic }}>{title.toLowerCase()}</Text>{'\n'}edit.</Text>
          <Text style={[styles.note, { color: c.foreground }]}>{NOTES[occ]}</Text>
          {detail ? <Text style={[styles.small, { color: c.mutedForeground }]}>{'Styled for ' + detail}</Text> : null}
        </FadeIn>

        {wardrobe.length === 0 ? (
          <Empty icon="image" title="Your wardrobe is empty" body="Suggestions come only from your own photos. Upload a few outfits to begin."
            cta="Upload outfits" onPress={() => router.push('/wardrobe')} />
        ) : matches.length === 0 ? (
          <Empty icon="tag" title={'No ' + title.toLowerCase() + ' looks yet'} body={'None of your outfits are tagged ' + title.toLowerCase() + '. Add one, or try another occasion.'}
            cta="Add an outfit" onPress={() => router.push('/wardrobe')} secondary={{ label: 'Change occasion', onPress: () => router.back() }} />
        ) : (
          <>
            {loading ? <View accessibilityLiveRegion="polite" style={styles.stylingStatus}>
              <ActivityIndicator size="small" color={c.accent} />
              <Text style={[styles.reason, { color: c.mutedForeground, marginTop: 0 }]}>Styling your wardrobe for you…</Text>
            </View> : styling?.status === 'error' ? <View accessibilityLiveRegion="polite" style={{ marginTop: 20 }}>
              <Text style={[styles.reason, { color: c.mutedForeground }]}>{styling.error}</Text>
              <Press label="Retry personal styling" testID="retry-personal-styling" onPress={() => { void ensureStyling(occ, true); }} style={{ paddingVertical: 10, alignSelf: 'flex-start' }}>
                <Text style={[styles.link, { color: c.primary }]}>Retry</Text>
              </Press>
            </View> : null}
            <FadeIn delay={150} style={styles.secHead}>
              <Text style={[styles.sec, { color: c.primary }]}>Selected</Text>
              <Text style={[styles.cnt, { color: c.mutedForeground }]}>{picks.length + ' of ' + looks.length}</Text>
            </FadeIn>
            <GoldRule width={'100%'} />
            {picks.length === 0 ? (
              <View style={[styles.inlineEmpty, { borderColor: c.border }]}>
                <Text style={[styles.ieT, { color: c.mutedForeground }]}>{loading ? 'Your personal edit is being prepared…' :
                  styling?.status === 'error' ? 'Your wardrobe is safe. Retry to build complete looks.' :
                    looks.length ? 'Nothing selected. Add a look from below.' : 'Add a matching top and bottom, or a one-piece, to complete a look.'}</Text>
              </View>
            ) : (
              <View style={{ marginTop: 20, gap: 24 }}>
                {picks.map((look) => <FadeIn key={look.id}><LookCard look={look} picked /></FadeIn>)}
              </View>
            )}

            <View style={[styles.secHead, { marginTop: 40 }]}>
              <Text style={[styles.sec, { color: c.primary }]}>Also in your wardrobe</Text>
              <Text style={[styles.cnt, { color: c.mutedForeground }]}>{String(available.length + loosePieces.length)}</Text>
            </View>
            <GoldRule width={'100%'} />
            {available.length === 0 && loosePieces.length === 0 ? (
              <View style={[styles.inlineEmpty, { borderColor: c.border }]}>
                <Text style={[styles.ieT, { color: c.mutedForeground }]}>Every complete look is in your edit.</Text>
              </View>
            ) : (
              <View style={{ marginTop: 20, gap: 24 }}>
                {available.map((look) => <FadeIn key={look.id}><LookCard look={look} picked={false} /></FadeIn>)}
                <View style={styles.grid}>
                  {loosePieces.map((piece) => <FadeIn key={piece.id}><PieceTile piece={piece} /></FadeIn>)}
                </View>
              </View>
            )}
          </>
        )}

        <View style={{ marginTop: 44, gap: 12 }}>
          <Button title="Change occasion" variant="ghost" onPress={() => router.canGoBack() ? router.back() : router.replace('/occasion')} />
          <View style={styles.links}>
            <Press label="Edit wardrobe" onPress={() => router.push('/wardrobe')}><Text style={[styles.link, { color: c.primary }]}>Edit wardrobe</Text></Press>
            <Text style={{ color: c.accent }}>·</Text>
            <Press label="Edit profile" onPress={() => router.push('/about')}><Text style={[styles.link, { color: c.primary }]}>Edit profile</Text></Press>
          </View>
        </View>
      </ScrollView>
    </View>
  );

  function Empty({ icon, title: t, body, cta, onPress, secondary }: { icon: 'image' | 'tag'; title: string; body: string; cta: string; onPress: () => void; secondary?: { label: string; onPress: () => void } }) {
    return (
      <FadeIn delay={150} style={[styles.empty, { borderColor: c.border }]}>
        <Feather name={icon} size={26} color={c.accent} />
        <Text style={[styles.emptyT, { color: c.primary }]}>{t}</Text>
        <Text style={[styles.emptyS, { color: c.mutedForeground }]}>{body}</Text>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 10 }}>
          <Button title={cta} icon="plus" onPress={onPress} />
          {secondary ? <Button title={secondary.label} variant="ghost" onPress={secondary.onPress} /> : null}
        </View>
      </FadeIn>
    );
  }
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, marginTop: 10 },
  note: { fontFamily: fonts.serifItalic, fontSize: 21, lineHeight: 28, marginTop: 14 },
  small: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 1, marginTop: 8 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 32, marginBottom: 8 },
  sec: { fontFamily: fonts.serif, fontSize: 26 },
  cnt: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 24 },
  frame: { overflow: 'hidden', borderRadius: 2, borderWidth: 1 },
  lookName: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 28, marginTop: 12 },
  act: { marginTop: 10, height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 2 },
  actT: { fontFamily: fonts.sansMedium, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  reason: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, marginTop: 10 },
  stylingStatus: { marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 10 },
  inlineEmpty: { marginTop: 16, padding: 22, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center' },
  ieT: { fontFamily: fonts.serifItalic, fontSize: 18, textAlign: 'center' },
  empty: { marginTop: 32, borderWidth: 1, borderStyle: 'dashed', padding: 28, alignItems: 'center', gap: 10 },
  emptyT: { fontFamily: fonts.serif, fontSize: 26, textAlign: 'center' },
  emptyS: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14, paddingVertical: 6 },
  link: { fontFamily: fonts.sans, fontSize: 14, textDecorationLine: 'underline' },
});
