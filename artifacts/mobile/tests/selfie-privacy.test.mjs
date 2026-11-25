import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTemporarySelfieFile } from '../lib/selfie-privacy.ts';

const cache = 'file:///data/app/cache/';
test('allows cleanup of picker and re-encoded files in the app cache', () => {
  assert.equal(isTemporarySelfieFile(cache + 'ImagePicker/selfie.jpg', cache), true);
  assert.equal(isTemporarySelfieFile(cache + 'ImageManipulator/selfie.jpg', cache), true);
  assert.equal(isTemporarySelfieFile(cache + 'selfie.jpg', cache.slice(0, -1)), true);
});
test('never deletes persistent wardrobe files or library originals', () => {
  for (const uri of ['file:///data/app/documents/wardrobe/outfit.jpg', 'file:///DCIM/selfie.jpg', 'ph://library-photo', 'content://media/photo/1']) {
    assert.equal(isTemporarySelfieFile(uri, cache), false, uri);
  }
});
test('rejects similarly named directories and traversal outside the cache', () => {
  for (const uri of ['file:///data/app/cache-other/selfie.jpg', cache + '../documents/selfie.jpg', cache + '%2e%2e/documents/selfie.jpg', cache + '%2fDCIM/selfie.jpg']) {
    assert.equal(isTemporarySelfieFile(uri, cache), false, uri);
  }
});
test('does not treat in-memory web images or remote URLs as deletable native files', () => {
  for (const uri of ['blob:https://example.test/photo', 'data:image/jpeg;base64,aaa', 'https://example.test/photo.jpg', 'bad uri']) {
    assert.equal(isTemporarySelfieFile(uri, cache), false, uri);
  }
});
