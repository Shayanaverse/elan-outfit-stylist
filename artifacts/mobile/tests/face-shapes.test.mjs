import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACE_SHAPES, NECKLINES } from '../constants/face-shapes.ts';

test('offers exactly the five requested face shapes', () => {
  assert.deepEqual(FACE_SHAPES, ['Oval', 'Round', 'Square', 'Heart', 'Long']);
});
test('each face shape has a short, nonempty list of distinct neckline suggestions', () => {
  for (const shape of FACE_SHAPES) {
    assert.equal(NECKLINES[shape].length, 3);
    assert.equal(new Set(NECKLINES[shape]).size, 3);
    assert.ok(NECKLINES[shape].every((neckline) => typeof neckline === 'string' && neckline.length > 0));
  }
});
test('suggestions include the requested example neckline styles', () => {
  const suggestions = new Set(Object.values(NECKLINES).flat());
  for (const name of ['V-neck', 'Sweetheart', 'Round', 'Boat', 'Off-shoulder']) assert.ok(suggestions.has(name));
});
