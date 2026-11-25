import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkedRatings, selectedWardrobeIds, stylingKey, stylingProfile } from '../lib/styling-rules.ts';

const profile = { bodyType: 'Hourglass', skinTone: 'Medium', undertone: 'warm', faceShape: 'Oval' };
const own = [
  { id: 'one', createdAt: 1, occasions: ['classy'] },
  { id: 'two', createdAt: 2, occasions: [] },
];
const ratings = [
  { id: 'one', score: 60, reason: 'The neckline frames your oval face.' },
  { id: 'two', score: 90, reason: 'The warm colours suit your warm undertone.' },
];

test('forwards all four profile fields without including age or other data', () => {
  assert.deepEqual(stylingProfile({ ...profile, ageRange: '35 – 44' }), profile);
});
test('does not invent unknown or unsure profile answers', () => {
  assert.deepEqual(stylingProfile({ bodyType: "I'm not sure", skinTone: null, faceShape: 'Other' }),
    { bodyType: null, skinTone: null, undertone: null, faceShape: null });
});
test('each relevant profile change invalidates personalized reasons', () => {
  const key = stylingKey('classy', profile, own);
  for (const [field, value] of [['bodyType', 'Pear'], ['skinTone', 'Deep'], ['undertone', 'cool'], ['faceShape', 'Round']]) {
    assert.notEqual(stylingKey('classy', { ...profile, [field]: value }, own), key);
  }
});
test('occasion, tag changes, additions, and removals invalidate the edit', () => {
  const key = stylingKey('classy', profile, own);
  assert.notEqual(stylingKey('party', profile, own), key);
  assert.notEqual(stylingKey('classy', profile, [{ ...own[0], occasions: ['casual'] }, own[1]]), key);
  assert.notEqual(stylingKey('classy', profile, own.slice(1)), key);
  assert.notEqual(stylingKey('classy', profile, [...own, { id: 'three', createdAt: 3, occasions: [] }]), key);
});
test('ranks actual wardrobe IDs by model suitability', () => {
  const result = checkedRatings(ratings, ['one', 'two']);
  assert.deepEqual(result.map((o) => o.id), ['two', 'one']);
  assert.deepEqual(selectedWardrobeIds(undefined, result, ['one', 'two']), ['two', 'one']);
});
test('rejects invented, missing, duplicate or invalid model suggestions', () => {
  for (const result of [
    [ratings[0], { ...ratings[1], id: 'not-uploaded' }],
    [ratings[0]],
    [ratings[0], ratings[0]],
    [ratings[0], { ...ratings[1], reason: '' }],
    [ratings[0], { ...ratings[1], score: 101 }],
  ]) assert.throws(() => checkedRatings(result, ['one', 'two']));
});
test('keeps explicit Add/Drop choices, including dropping everything', () => {
  assert.deepEqual(selectedWardrobeIds(['one'], ratings, ['one', 'two']), ['one']);
  assert.deepEqual(selectedWardrobeIds([], ratings, ['one', 'two']), []);
  assert.deepEqual(selectedWardrobeIds(['deleted', 'two', 'two'], ratings, ['one', 'two']), ['two']);
});
test('AI default picks are limited to three uploaded outfit IDs', () => {
  const many = Array.from({ length: 6 }, (_, i) => ({ id: String(i), score: 100 - i, reason: 'Suited to your oval face.' }));
  assert.deepEqual(selectedWardrobeIds(undefined, many, many.map((o) => o.id)), ['0', '1', '2']);
});
