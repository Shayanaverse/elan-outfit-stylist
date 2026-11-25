import type { CompleteOutfit, PersonalOutfitRating, StylingProfile } from '@workspace/api-client-react';

export type StyledLook = CompleteOutfit & { id: string };

const BODIES = ['Hourglass', 'Pear', 'Square', 'Apple', 'Inverted triangle', 'Petite', 'Curvy'] as const;
const TONES = ['Fair', 'Light', 'Medium', 'Olive', 'Tan', 'Deep'] as const;
const UNDERTONES = ['warm', 'cool', 'neutral'] as const;
const FACES = ['Oval', 'Round', 'Square', 'Heart', 'Long'] as const;
function known<T extends string>(value: string | null | undefined, choices: readonly T[]): T | null {
  return choices.includes(value as T) ? value as T : null;
}
export function stylingProfile(profile: { bodyType?: string | null; skinTone?: string | null; undertone?: string | null; faceShape?: string | null }): StylingProfile {
  return {
    bodyType: known(profile.bodyType, BODIES), skinTone: known(profile.skinTone, TONES),
    undertone: known(profile.undertone, UNDERTONES), faceShape: known(profile.faceShape, FACES),
  };
}

type WardrobeReference = { id: string; createdAt: number; occasions: readonly string[] };
export function stylingKey(occasion: string, profile: Parameters<typeof stylingProfile>[0], outfits: readonly WardrobeReference[]): string {
  // Wardrobe photo IDs are immutable; don't duplicate base64 photos in cache keys.
  return JSON.stringify({ version: 2, occasion, profile: stylingProfile(profile), outfits: outfits.map(({ id, createdAt, occasions }) => ({ id, createdAt, occasions })) });
}

/** Reject incomplete, duplicate or invented references instead of showing invented looks. */
export function checkedRatings(ratings: PersonalOutfitRating[], wardrobeIds: readonly string[]): PersonalOutfitRating[] {
  const allowed = new Set(wardrobeIds);
  const returned = new Set(ratings.map((r) => r.id));
  if (ratings.length !== allowed.size || returned.size !== allowed.size ||
    ratings.some((r) => !allowed.has(r.id) || !r.reason.trim() || !Number.isInteger(r.score) || r.score < 0 || r.score > 100 ||
      !['top', 'bottom', 'one-piece', 'complete', 'other'].includes(r.pieceType) || !r.description?.trim())) {
    throw new Error('The personal edit did not match your wardrobe. Please retry.');
  }
  return ratings.map((r) => ({ ...r, reason: r.reason.replace(/\s+/g, ' ').trim() }))
    .sort((a, b) => b.score - a.score);
}

export function lookId(pieceIds: readonly string[]): string {
  return 'look-' + encodeURIComponent(JSON.stringify([...pieceIds].sort()));
}

export function isCompleteGroup(pieceIds: readonly string[], pieces: readonly Pick<PersonalOutfitRating, 'id' | 'pieceType'>[]): boolean {
  if (new Set(pieceIds).size !== pieceIds.length) return false;
  const types = pieceIds.map((id) => pieces.find((p) => p.id === id)?.pieceType);
  return types.length === 1 ? types[0] === 'one-piece' || types[0] === 'complete' :
    types.length === 2 && types.includes('top') && types.includes('bottom');
}

/** Validate references and composition before any look can become a visible card. */
export function checkedLooks(looks: CompleteOutfit[], pieces: PersonalOutfitRating[]): StyledLook[] {
  const seen = new Set<string>();
  return looks.map((look) => {
    const id = lookId(look.pieceIds);
    if (!isCompleteGroup(look.pieceIds, pieces) || seen.has(id) || !look.name.trim() || !look.reason.trim() ||
      !Number.isInteger(look.score) || look.score < 0 || look.score > 100) {
      throw new Error('A complete look did not match your wardrobe. Please retry.');
    }
    seen.add(id);
    const pieceIds = [...look.pieceIds].sort((a, b) =>
      Number(pieces.find((p) => p.id === a)?.pieceType === 'bottom') - Number(pieces.find((p) => p.id === b)?.pieceType === 'bottom'));
    return { ...look, id, pieceIds, name: look.name.trim(), reason: look.reason.replace(/\s+/g, ' ').trim() };
  }).sort((a, b) => b.score - a.score);
}

export function selectedLookIds(stored: string[][] | undefined, looks: StyledLook[], legacyPieces?: string[]): string[] {
  const allowed = new Set(looks.map((l) => l.id));
  if (stored !== undefined) return [...new Set(stored.map(lookId))].filter((id) => allowed.has(id));
  // Migrate explicit piece choices without re-adding items the user previously dropped.
  if (legacyPieces !== undefined) {
    const selected = new Set(legacyPieces);
    return looks.filter((l) => l.pieceIds.every((id) => selected.has(id))).map((l) => l.id);
  }
  return looks.slice(0, 3).map((l) => l.id);
}

export function selectedWardrobeIds(stored: string[] | undefined, ratings: PersonalOutfitRating[], ownIds: string[]): string[] {
  const own = new Set(ownIds);
  // An explicit empty selection means the user dropped everything; don't refill it.
  return [...new Set(stored ?? ratings.slice(0, 3).map((r) => r.id))].filter((id) => own.has(id));
}
