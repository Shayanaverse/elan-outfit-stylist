import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useClassifyOutfit, type PersonalOutfitRating } from '@workspace/api-client-react';
import { outfitImageDataUrl } from '@/lib/photos';
import type { FaceShape } from '@/constants/face-shapes';
import { personalizeWardrobe } from '@/lib/personal-styling';
import { selectedWardrobeIds, stylingKey } from '@/lib/styling-rules';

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
type StyledEdit = {
  key: string;
  status: 'loading' | 'ready' | 'error';
  outfits: PersonalOutfitRating[];
  error?: string;
};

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
  stylingFor: (o: Occasion) => StyledEdit | undefined;
  ensureStyling: (o: Occasion, force?: boolean) => Promise<void>;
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
  const [edits, setEdits] = useState<Partial<Record<Occasion, StyledEdit>>>({});
  const editCache = useRef<Partial<Record<Occasion, StyledEdit>>>({});
  const stylingRequests = useRef(new Map<Occasion, { key: string; controller: AbortController; promise: Promise<void> }>());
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

  useEffect(() => () => {
    for (const request of stylingRequests.current.values()) request.controller.abort();
  }, []);

  const writeEdit = useCallback((o: Occasion, edit: StyledEdit) => {
    editCache.current[o] = edit;
    setEdits((previous) => ({ ...previous, [o]: edit }));
  }, []);

  const ensureStyling = useCallback(async (o: Occasion, force = false) => {
    if (!ready) return;
    const own = matchesFor(o);
    if (!own.length) return;
    const key = stylingKey(o, profile, own);
    const cached = editCache.current[o];
    if (!force && cached?.key === key && cached.status === 'ready') return;
    const previous = stylingRequests.current.get(o);
    if (!force && previous?.key === key) return previous.promise;
    previous?.controller.abort();
    const controller = new AbortController();
    writeEdit(o, { key, status: 'loading', outfits: [] });
    const promise = (async () => {
      try {
        const outfits = await personalizeWardrobe(o, profile, own, controller.signal);
        if (!controller.signal.aborted) writeEdit(o, { key, status: 'ready', outfits });
      } catch (error) {
        if (!controller.signal.aborted) {
          const data = error && typeof error === 'object' && 'data' in error ? error.data : null;
          const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' ? data.error :
            'Personal styling is unavailable. Retry, or choose looks from your wardrobe below.';
          writeEdit(o, { key, status: 'error', outfits: [], error: message });
        }
      } finally {
        if (stylingRequests.current.get(o)?.controller === controller) stylingRequests.current.delete(o);
      }
    })();
    stylingRequests.current.set(o, { key, controller, promise });
    return promise;
  }, [ready, matchesFor, profile, writeEdit]);

  const stylingFor = useCallback((o: Occasion) => {
    const cached = edits[o];
    return cached?.key === stylingKey(o, profile, matchesFor(o)) ? cached : undefined;
  }, [edits, profile, matchesFor]);

  const pickIds = useCallback(
    (o: Occasion) => {
      const m = matchesFor(o);
      const edit = stylingFor(o);
      return selectedWardrobeIds(picks[o], edit?.status === 'ready' ? edit.outfits : [], m.map((x) => x.id));
    },
    [picks, matchesFor, stylingFor],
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
    occasion, setOccasion: setOccasionS, matchesFor, picksFor, addPick, dropPick, stylingFor, ensureStyling,
  }), [ready, profile, wardrobe, occasion, matchesFor, picksFor, addPick, dropPick, analyzeOutfit, changeOutfitTag, stylingFor, ensureStyling]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useStyle() {
  const c = useContext(C);
  if (!c) throw new Error('useStyle must be inside StyleProvider');
  return c;
}
