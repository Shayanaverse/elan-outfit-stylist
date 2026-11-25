import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

/** Normalise HEIC and large camera images before sending them for analysis. */
export async function outfitImageDataUrl(uri: string, width = 1024, compress = 0.75): Promise<string> {
  const result = await manipulateAsync(uri, [{ resize: { width } }], {
    compress,
    format: SaveFormat.JPEG,
    base64: true,
  });
  if (!result.base64) throw new Error('The outfit photo could not be prepared.');
  return 'data:image/jpeg;base64,' + result.base64;
}

export type PickResult = { ok: true; uris: string[] } | { ok: false; reason: 'denied' | 'cancelled' | 'error' };

export async function pickOutfitPhotos(): Promise<PickResult> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return { ok: false, reason: 'denied' };
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.7,
      base64: Platform.OS === 'web',
    });
    if (res.canceled || !res.assets?.length) return { ok: false, reason: 'cancelled' };
    const uris = res.assets.map((a, i) => persist(a, i));
    return { ok: true, uris };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

function persist(a: ImagePicker.ImagePickerAsset, i: number): string {
  if (Platform.OS === 'web') {
    if (a.base64) return 'data:' + (a.mimeType ?? 'image/jpeg') + ';base64,' + a.base64;
    return a.uri;
  }
  try {
    const dir = new Directory(Paths.document, 'wardrobe');
    if (!dir.exists) dir.create({ intermediates: true });
    const ext = (a.uri.split('.').pop() ?? 'jpg').split('?')[0].slice(0, 4);
    const dest = new File(dir, 'look-' + Date.now() + '-' + i + '.' + ext);
    new File(a.uri).copy(dest);
    return dest.uri;
  } catch {
    return a.uri;
  }
}

export function deletePhoto(uri: string) {
  if (Platform.OS === 'web' || !uri.startsWith('file:')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}
