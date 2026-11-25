import type { PersonalOutfitRating, StylingProfile } from '@workspace/api-client-react';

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
  return JSON.stringify({ occasion, profile: stylingProfile(profile), outfits: outfits.map(({ id, createdAt, occasions }) => ({ id, createdAt, occasions })) });
}

/** Reject incomplete, duplicate or invented references instead of showing invented looks. */
export function checkedRatings(ratings: PersonalOutfitRating[], wardrobeIds: readonly string[]): PersonalOutfitRating[] {
  const allowed = new Set(wardrobeIds);
  const returned = new Set(ratings.map((r) => r.id));
  if (ratings.length !== allowed.size || returned.size !== allowed.size ||
    ratings.some((r) => !allowed.has(r.id) || !r.reason.trim() || !Number.isInteger(r.score) || r.score < 0 || r.score > 100)) {
    throw new Error('The personal edit did not match your wardrobe. Please retry.');
  }
  return ratings.map((r) => ({ ...r, reason: r.reason.replace(/\s+/g, ' ').trim() }))
    .sort((a, b) => b.score - a.score);
}

export function selectedWardrobeIds(stored: string[] | undefined, ratings: PersonalOutfitRating[], ownIds: string[]): string[] {
  const own = new Set(ownIds);
  // An explicit empty selection means the user dropped everything; don't refill it.
  return [...new Set(stored ?? ratings.slice(0, 3).map((r) => r.id))].filter((id) => own.has(id));
}
