import { composeOutfits, personalizeOutfits, type PersonalOutfitRating } from '@workspace/api-client-react';
import type { Occasion, Outfit, Profile } from '@/context/StyleContext';
import { outfitImageDataUrl } from '@/lib/photos';
import { checkedLooks, checkedRatings, isCompleteGroup, lookId, stylingProfile, type StyledLook } from '@/lib/styling-rules';

export async function personalizeWardrobe(
  occasion: Occasion, profile: Profile, outfits: Outfit[], signal: AbortSignal,
  selection: { preservedLooks?: string[][]; selectedPieceIds?: string[] } = {},
): Promise<{ outfits: PersonalOutfitRating[]; looks: StyledLook[] }> {
  if (outfits.length > 200) throw new Error('Please style up to 200 occasion-tagged pieces at a time.');
  const ratings: PersonalOutfitRating[] = [];
  // Bounded batches include the entire eligible wardrobe, not just the newest looks.
  for (let start = 0; start < outfits.length; start += 8) {
    if (signal.aborted) throw new Error('Styling cancelled');
    const batch = outfits.slice(start, start + 8);
    const photos = [];
    try {
      for (const outfit of batch) {
        if (signal.aborted) throw new Error('Styling cancelled');
        const image = await outfitImageDataUrl(outfit.uri, 640, 0.65);
        if (image.length > 1000000) throw new Error('An outfit photo is too large to analyse. Please upload a smaller copy.');
        photos.push({ id: outfit.id, occasions: outfit.occasions, image });
      }
      if (signal.aborted) throw new Error('Styling cancelled');
      // Photos stay out of mutation variables/caches; keep only returned IDs and reasons.
      const result = await personalizeOutfits({ occasion, profile: stylingProfile(profile), outfits: photos }, { signal, cache: 'no-store' });
      ratings.push(...checkedRatings(result.outfits, batch.map((o) => o.id)));
    } finally {
      for (const photo of photos) photo.image = '';
    }
  }
  const pieces = checkedRatings(ratings, outfits.map((o) => o.id));
  if (signal.aborted) throw new Error('Styling cancelled');
  const preservedLooks = [...new Map((selection.preservedLooks ?? [])
    .filter((ids) => isCompleteGroup(ids, pieces)).map((ids) => [lookId(ids), ids])).values()];
  // Compose across every batch, so a top and bottom can pair even if analyzed separately.
  const result = await composeOutfits({
    occasion, profile: stylingProfile(profile),
    pieces: pieces.map(({ id, pieceType, description }) => ({
      id, pieceType, description, occasions: outfits.find((o) => o.id === id)!.occasions,
    })),
    preservedLooks,
    selectedPieceIds: (selection.selectedPieceIds ?? []).filter((id) => outfits.some((o) => o.id === id)),
  }, { signal, cache: 'no-store' });
  const looks = checkedLooks(result.looks, pieces);
  if (preservedLooks.some((ids) => !looks.some((look) => look.id === lookId(ids)))) {
    throw new Error('Your saved complete looks could not be restored. Please retry.');
  }
  return { outfits: pieces, looks };
}
