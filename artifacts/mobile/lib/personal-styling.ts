import { personalizeOutfits, type PersonalOutfitRating } from '@workspace/api-client-react';
import type { Occasion, Outfit, Profile } from '@/context/StyleContext';
import { outfitImageDataUrl } from '@/lib/photos';
import { checkedRatings, stylingProfile } from '@/lib/styling-rules';

export async function personalizeWardrobe(occasion: Occasion, profile: Profile, outfits: Outfit[], signal: AbortSignal): Promise<PersonalOutfitRating[]> {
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
  return checkedRatings(ratings, outfits.map((o) => o.id));
}
