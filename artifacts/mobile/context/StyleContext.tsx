import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useClassifyOutfit } from '@workspace/api-client-react';
import { outfitImageDataUrl } from '@/lib/photos';
import type { FaceShape } from '@/constants/face-shapes';

export type Occasion = 'traditional' | 'casual' | 'classy' | 'party';
export const OCCASIONS: Occasion[] = ['traditional', 'casual', 'classy', 'party'];

export interface Profile {
  bodyType: string | null;
  ageRange: string | null;
  skinTone: string | null;
  undertone?: 'warm' | 'cool' | 'neutral';
  faceShape?: FaceShape | null;
}
export interface Outfit {
  id: string;
  uri: string;
  occasions: Occasion[]; // empty = all occasions
  createdAt: number;
  aiOccasion?: Occasion;
  aiReason?: string;
  tagSource?: 'ai' | 'manual';
  analysisStatus?: 'pending' | 'done' | 'error';
  analysisError?: string;
}
type Picks = Partial<Record<Occasion, string[]>>;

interface Ctx {
  ready: boolean;
  profile: Profile;
  setProfile: (p: Profile) => void;
  wardrobe: Outfit[];
  addOutfit: (o: Outfit) => void;
  removeOutfit: (id: string) => void;
  analyzeOutfit: (id: string, uri: string) => Promise<void>;
  changeOutfitTag: (id: string, occasion: Occasion) => void;
  occasion: Occasion | null;
  setOccasion: (o: Occasion) => void;
  matchesFor: (o: Occasion) => Outfit[];
  picksFor: (o: Occasion) => Outfit[];
  addPick: (o: Occasion, id: string) => void;
  dropPick: (o: Occasion, id: string) => void;
}

const KEY = 'elan.state.v1';
const C = createContext<Ctx | null>(null);
const EMPTY: Profile = { bodyType: null, ageRange: null, skinTone: null };

export function StyleProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfileS] = useState<Profile>(EMPTY);
  const [wardrobe, setWardrobe] = useState<Outfit[]>([]);
  const [occasion, setOccasionS] = useState<Occasion | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const { mutateAsync: classify } = useClassifyOutfit();

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const s = JSON.parse(raw);
        if (s.profile) setProfileS(s.profile);
        if (Array.isArray(s.wardrobe)) setWardrobe(s.wardrobe.map((outfit: Outfit) => outfit.analysisStatus === 'pending'
          ? { ...outfit, analysisStatus: 'error', analysisError: 'Analysis was interrupted. Tap to retry or choose a tag.' }
          : outfit));
        if (s.occasion) setOccasionS(s.occasion);
        if (s.picks) setPicks(s.picks);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ profile, wardrobe, occasion, picks })).catch(() => {});
  }, [ready, profile, wardrobe, occasion, picks]);

  const analyzeOutfit = useCallback(async (id: string, uri: string) => {
    setWardrobe((items) => items.map((w) => w.id === id
      ? { ...w, analysisStatus: 'pending', analysisError: undefined } : w));
    try {
      const image = await outfitImageDataUrl(uri);
      const result = await classify({ data: { image } });
      setWardrobe((items) => items.map((w) => w.id === id ? {
        ...w, aiOccasion: result.occasion, aiReason: result.reason, analysisStatus: 'done', analysisError: undefined,
        ...(w.tagSource === 'manual' ? {} : { occasions: [result.occasion], tagSource: 'ai' as const }),
      } : w));
    } catch (error) {
      const noOutfit = typeof error === 'object' && error !== null && 'status' in error && error.status === 422;
      setWardrobe((items) => items.map((w) => w.id === id ? {
        ...w, analysisStatus: 'error',
        analysisError: noOutfit ? 'No outfit was visible. Retry with a clearer photo or choose a tag.' : 'AI tagging is unavailable. Tap to retry or choose a tag.',
      } : w));
    }
  }, [classify]);

  const changeOutfitTag = useCallback((id: string, tag: Occasion) => {
    setWardrobe((items) => items.map((w) => w.id === id
      ? { ...w, occasions: [tag], tagSource: 'manual' } : w));
  }, []);

  const matchesFor = useCallback(
    (o: Occasion) =>
      wardrobe
        .filter((w) => w.occasions.length === 0 || w.occasions.includes(o))
        .sort((a, b) => {
          // specific tags rank above "all occasions"
          const sa = a.occasions.includes(o) ? 0 : 1;
          const sb = b.occasions.includes(o) ? 0 : 1;
          return sa - sb || b.createdAt - a.createdAt;
        }),
    [wardrobe],
  );

  const pickIds = useCallback(
    (o: Occasion) => {
      const m = matchesFor(o);
      const ids = new Set(m.map((x) => x.id));
      const stored = picks[o];
      return stored ? stored.filter((id) => ids.has(id)) : m.slice(0, 3).map((x) => x.id);
    },
    [picks, matchesFor],
  );

  const picksFor = useCallback(
    (o: Occasion) => pickIds(o).map((id) => wardrobe.find((w) => w.id === id)!).filter(Boolean),
    [pickIds, wardrobe],
  );

  const addPick = useCallback((o: Occasion, id: string) => {
    const cur = pickIds(o);
    if (!cur.includes(id)) setPicks((p) => ({ ...p, [o]: [...cur, id] }));
  }, [pickIds]);
  const dropPick = useCallback((o: Occasion, id: string) => {
    setPicks((p) => ({ ...p, [o]: pickIds(o).filter((x) => x !== id) }));
  }, [pickIds]);

  const value = useMemo<Ctx>(() => ({
    ready, profile, setProfile: setProfileS, wardrobe, analyzeOutfit, changeOutfitTag,
    addOutfit: (o) => setWardrobe((w) => [o, ...w]),
    removeOutfit: (id) => {
      setWardrobe((w) => w.filter((x) => x.id !== id));
      setPicks((p) => {
        const n: Picks = {};
        (Object.keys(p) as Occasion[]).forEach((k) => (n[k] = p[k]!.filter((x) => x !== id)));
        return n;
      });
    },
    occasion, setOccasion: setOccasionS, matchesFor, picksFor, addPick, dropPick,
  }), [ready, profile, wardrobe, occasion, matchesFor, picksFor, addPick, dropPick, analyzeOutfit, changeOutfitTag]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useStyle() {
  const c = useContext(C);
  if (!c) throw new Error('useStyle must be inside StyleProvider');
  return c;
}
