import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { analyzeComplexion, type ComplexionSuggestion } from '@workspace/api-client-react';
import { isTemporarySelfieFile } from '@/lib/selfie-privacy';

const temporaryUris = new Set<string>();
export class SelfieCleanupError extends Error {
  constructor() { super('A temporary selfie could not be deleted. Please retry deletion.'); }
}

export function clearTemporarySelfies(): void {
  let failed = false;
  for (const uri of temporaryUris) {
    try {
      if (Platform.OS === 'web') {
        if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
      } else if (isTemporarySelfieFile(uri, Paths.cache.uri)) {
        const file = new File(uri);
        if (file.exists) file.delete();
        if (file.exists) throw new Error('Temporary copy remains');
      }
      temporaryUris.delete(uri);
    } catch {
      failed = true;
    }
  }
  if (failed) throw new SelfieCleanupError();
}

/** No wardrobe storage, AsyncStorage, image preview/cache, or React Query mutation cache. */
export async function suggestComplexion(signal: AbortSignal): Promise<ComplexionSuggestion | null> {
  return withTemporarySelfie(signal, (image, requestSignal) =>
    analyzeComplexion({ image }, { signal: requestSignal, cache: 'no-store' }));
}

/** Shared single-photo lifecycle; cleanup finishes before a suggestion reaches the UI. */
export async function withTemporarySelfie<T>(
  signal: AbortSignal,
  analyze: (image: string, signal: AbortSignal) => Promise<T>,
): Promise<T | null> {
  let image = '';
  // A cancelled helper must never remove a newer helper's in-flight photo.
  const requestUris = new Set<string>();
  clearTemporarySelfies();
  try {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) throw new Error('Allow photo access in Settings, or choose a tone yourself.');
    }
    if (signal.aborted) return null;
    const selection = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: false, allowsEditing: false, exif: false, base64: false, quality: 0.8,
    });
    if (selection.canceled || !selection.assets?.[0]) return null;
    const uri = selection.assets[0].uri;
    requestUris.add(uri);
    if (signal.aborted) return null;
    const prepared = await manipulateAsync(uri, [{ resize: { width: 768 } }], {
      format: SaveFormat.JPEG, compress: 0.8, base64: true,
    });
    requestUris.add(prepared.uri);
    if (signal.aborted) return null;
    if (!prepared.base64) throw new Error('The selfie could not be prepared. Please try another.');
    image = 'data:image/jpeg;base64,' + prepared.base64;
    // The re-encoded JPEG has no source EXIF; only transient bytes are sent.
    // Use the generated request directly so photo bytes never enter a query cache.
    const result = await analyze(image, signal);
    return result;
  } finally {
    image = '';
    for (const uri of requestUris) temporaryUris.add(uri);
    clearTemporarySelfies();
  }
}
