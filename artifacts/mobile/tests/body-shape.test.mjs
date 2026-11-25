import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closestBodyShape, parseMeasurement, validMeasurement } from '../lib/body-shape.ts';

const examples = [
  ['Hourglass', { bust: 96, waist: 70, hips: 98, shoulders: 98 }],
  ['Pear', { bust: 86, waist: 72, hips: 106, shoulders: 90 }],
  ['Apple', { bust: 98, waist: 96, hips: 100, shoulders: 100 }],
  ['Square', { bust: 94, waist: 84, hips: 96, shoulders: 96 }],
  ['Inverted triangle', { bust: 105, waist: 74, hips: 90, shoulders: 110 }],
];

for (const [shape, cm] of examples) {
  test(`suggests ${shape} with a one-sentence explanation`, () => {
    const result = closestBodyShape(cm);
    assert.equal(result.shape, shape);
    assert.ok(result.reason.length > 0);
    assert.equal((result.reason.match(/[.!?]/g) ?? []).length, 1);
  });
  test(`${shape} gives the same result in inches`, () => {
    const converted = Object.fromEntries(Object.entries(cm).map(([key, value]) => [key, parseMeasurement(String(value / 2.54), 'in')]));
    assert.equal(closestBodyShape(converted).shape, shape);
  });
}

test('rejects missing, zero, negative, non-numeric and out-of-range entries', () => {
  for (const value of ['', 'zero', '12abc', '-2', '0', 'Infinity', '401', '1e2']) {
    assert.equal(validMeasurement(parseMeasurement(value, 'cm')), false, value);
  }
  assert.throws(() => closestBodyShape({ bust: 90, waist: 70, hips: 100 }));
  assert.throws(() => closestBodyShape({ bust: 90, waist: NaN, hips: 100, shoulders: 90 }));
});

test('accepts decimal commas and whitespace, and converts inches accurately', () => {
  assert.equal(parseMeasurement(' 35,5 ', 'in'), 35.5 * 2.54);
  assert.equal(parseMeasurement('90.5', 'cm'), 90.5);
});

test('shoulder circumference never overrides bust, waist and hip rules', () => {
  for (const [shape, m] of examples) {
    for (const shoulders of [50, 100, 130, 200, 400]) {
      assert.equal(closestBodyShape({ ...m, shoulders }).shape, shape);
    }
  }
  assert.equal(closestBodyShape({ bust: 90, waist: 70, hips: 96, shoulders: 140 }).shape, 'Pear');
  assert.equal(closestBodyShape({ bust: 100, waist: 85, hips: 100, shoulders: 140 }).shape, 'Square');
  assert.equal(closestBodyShape({ bust: 100, waist: 92, hips: 100, shoulders: 140 }).shape, 'Apple');
});

test('includes a 20% smaller waist and an exact 5% bust/hip difference in hourglass', () => {
  assert.equal(closestBodyShape({ bust: 100, waist: 80, hips: 105, shoulders: 130 }).shape, 'Hourglass');
  assert.equal(closestBodyShape({ bust: 105, waist: 80, hips: 100, shoulders: 130 }).shape, 'Hourglass');
  assert.equal(closestBodyShape({ bust: 100, waist: 80.01, hips: 100, shoulders: 130 }).shape, 'Square');
});

test('pear and inverted triangle require a greater than 5% bust/hip difference', () => {
  assert.equal(closestBodyShape({ bust: 100, waist: 83, hips: 105, shoulders: 130 }).shape, 'Square');
  assert.equal(closestBodyShape({ bust: 100, waist: 83, hips: 105.01, shoulders: 130 }).shape, 'Pear');
  assert.equal(closestBodyShape({ bust: 105, waist: 83, hips: 100, shoulders: 130 }).shape, 'Square');
  assert.equal(closestBodyShape({ bust: 105.01, waist: 83, hips: 100, shoulders: 130 }).shape, 'Inverted triangle');
});

test('a waist close to or larger than bust and hips takes precedence over a bust/hip difference', () => {
  assert.equal(closestBodyShape({ bust: 100, waist: 101, hips: 110, shoulders: 140 }).shape, 'Apple');
  assert.equal(closestBodyShape({ bust: 110, waist: 101, hips: 100, shoulders: 140 }).shape, 'Apple');
  assert.equal(closestBodyShape({ bust: 100, waist: 110, hips: 100, shoulders: 140 }).shape, 'Apple');
});
