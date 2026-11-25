import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkedLooks, checkedRatings, isCompleteGroup, lookId, selectedLookIds, selectedWardrobeIds, stylingKey, stylingProfile } from '../lib/styling-rules.ts';

const profile = { bodyType: 'Hourglass', skinTone: 'Medium', undertone: 'warm', faceShape: 'Oval' };
const own = [
  { id: 'one', createdAt: 1, occasions: ['classy'] },
  { id: 'two', createdAt: 2, occasions: [] },
];
const ratings = [
  { id: 'one', score: 60, reason: 'The neckline frames your oval face.', pieceType: 'top', description: 'Ivory V-neck blouse' },
  { id: 'two', score: 90, reason: 'The warm colours suit your warm undertone.', pieceType: 'bottom', description: 'High-waisted beige trousers' },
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

const pieces = [...ratings,
  { id: 'dress', score: 90, reason: 'Warm tones suit you.', pieceType: 'one-piece', description: 'Green wrap dress' },
  { id: 'photo', score: 80, reason: 'The waist suits your hourglass shape.', pieceType: 'complete', description: 'Complete photographed blouse and trousers outfit' },
  { id: 'unclear', score: 0, reason: 'Clothing is unclear.', pieceType: 'other', description: 'Unclear photograph' },
];
const pair = { pieceIds: ['two', 'one'], score: 95, name: 'Ivory ease', reason: 'An ivory V-neck frames your oval face for a classy outing.' };
const dress = { pieceIds: ['dress'], score: 90, name: 'Garden evening', reason: 'The wrap waist suits your hourglass shape for a classy evening.' };
test('only a top with a bottom or an already complete upload can stand as a look', () => {
  for (const group of [['one', 'two'], ['two', 'one'], ['dress'], ['photo']]) assert.equal(isCompleteGroup(group, pieces), true);
  for (const group of [[], ['one'], ['two'], ['one', 'one'], ['unclear'], ['dress', 'two'], ['dress', 'photo'], ['missing'], ['one', 'two', 'dress']]) {
    assert.equal(isCompleteGroup(group, pieces), false, JSON.stringify(group));
  }
});
test('complete cards put tops before bottoms and keep stable identity across order and scoring changes', () => {
  const looks = checkedLooks([dress, pair], pieces);
  assert.deepEqual(looks[0].pieceIds, ['one', 'two']);
  assert.equal(looks[0].id, lookId(['two', 'one']));
  assert.equal(looks[0].id, checkedLooks([{ ...pair, score: 20, name: 'A refreshed name' }], pieces)[0].id);
});
test('rejects invented garments, incomplete outfits and reversed duplicate combinations', () => {
  for (const candidates of [
    [{ ...pair, pieceIds: ['one'] }], [{ ...pair, pieceIds: ['one', 'invented'] }],
    [{ ...pair, pieceIds: ['one', 'one'] }], [{ ...pair, pieceIds: ['unclear'] }],
    [pair, { ...pair, pieceIds: ['one', 'two'] }], [{ ...pair, name: '' }], [{ ...pair, reason: '' }],
  ]) assert.throws(() => checkedLooks(candidates, pieces));
});
test('complete look Add/Drop selections, including dropping all, survive new rankings and names', () => {
  const looks = checkedLooks([pair, dress], pieces);
  assert.deepEqual(selectedLookIds(undefined, looks), looks.map((l) => l.id));
  assert.deepEqual(selectedLookIds([], looks), []);
  assert.deepEqual(selectedLookIds([['dress']], looks), [lookId(['dress'])]);
  assert.deepEqual(selectedLookIds([['two', 'one'], ['missing'], ['one', 'two']], looks), [lookId(['one', 'two'])]);
  assert.deepEqual(selectedLookIds([['dress']], checkedLooks([{ ...dress, name: 'New name', score: 99 }, pair], pieces)), [lookId(['dress'])]);
});
test('migrates selected pieces without silently restoring pieces that were dropped', () => {
  const looks = checkedLooks([pair, dress], pieces);
  assert.deepEqual(selectedLookIds(undefined, looks, ['one', 'two']), [lookId(['one', 'two'])]);
  assert.deepEqual(selectedLookIds(undefined, looks, ['one']), []);
  assert.deepEqual(selectedLookIds(undefined, looks, []), []);
  assert.deepEqual(selectedLookIds([['dress']], looks, []), [lookId(['dress'])]);
});
test('removed pieces invalidate the entire pair instead of exposing an incomplete look', () => {
  assert.throws(() => checkedLooks([pair], pieces.filter((p) => p.id !== 'two')));
  assert.deepEqual(selectedLookIds([['one', 'two']], checkedLooks([dress], pieces)), []);
});
test('pairing works across image-analysis batches and does not require adjacent pieces', () => {
  const all = [...pieces.slice(0, 1), ...Array.from({ length: 8 }, (_, i) => ({ ...pieces[4], id: 'unpaired-' + i })), pieces[1]];
  assert.deepEqual(checkedLooks([pair], all)[0].pieceIds, ['one', 'two']);
});
