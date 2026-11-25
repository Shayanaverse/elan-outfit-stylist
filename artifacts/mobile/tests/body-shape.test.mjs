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

test('shoulder circumference affects the suggested shape', () => {
  assert.equal(closestBodyShape({ bust: 90, waist: 70, hips: 96, shoulders: 94 }).shape, 'Hourglass');
  assert.equal(closestBodyShape({ bust: 90, waist: 70, hips: 96, shoulders: 110 }).shape, 'Inverted triangle');
});
