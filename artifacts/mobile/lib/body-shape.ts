export type MeasurementKey = 'bust' | 'waist' | 'hips' | 'shoulders';
export type Measurements = Record<MeasurementKey, number>;
export type MeasurementUnit = 'cm' | 'in';
export type BodyShape = 'Hourglass' | 'Pear' | 'Apple' | 'Square' | 'Inverted triangle';
export interface ShapeResult {
  shape: BodyShape;
  title: string;
  reason: string;
}

export function parseMeasurement(value: string, unit: MeasurementUnit): number {
  const normalised = value.trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(normalised)) return NaN;
  return Number(normalised) * (unit === 'in' ? 2.54 : 1);
}

export function validMeasurement(value: number): boolean {
  return Number.isFinite(value) && value >= 20 && value <= 400;
}

/** Approximate styling categories based on four circumferences, all in cm. */
export function closestBodyShape(m: Measurements): ShapeResult {
  if (!(['bust', 'waist', 'hips', 'shoulders'] as const).every((key) => validMeasurement(m[key]))) throw new Error('Enter valid measurements first.');
  const upper = Math.max(m.bust, m.shoulders);
  const largest = Math.max(upper, m.hips);
  // Compare circumferences, not shoulder width, so the ratios are meaningful.
  if (m.waist / largest >= 0.9) {
    return { shape: 'Apple', title: 'Apple', reason: 'Your waist measures similarly to or fuller than your upper body and hips.' };
  }
  if (Math.abs(upper - m.hips) / largest <= 0.05 && m.waist / Math.min(m.bust, m.hips) <= 0.78) {
    return { shape: 'Hourglass', title: 'Hourglass', reason: 'Your upper body and hips are balanced, with a more defined waist.' };
  }
  if (m.hips > upper * 1.05) {
    return { shape: 'Pear', title: 'Pear', reason: 'Your hips measure fuller than your bust and shoulders.' };
  }
  if (upper > m.hips * 1.05) {
    return { shape: 'Inverted triangle', title: 'Inverted triangle', reason: 'Your bust or shoulders measure broader than your hips.' };
  }
  return { shape: 'Square', title: 'Rectangle / square', reason: 'Your upper body and hips are balanced, with a gentler waist difference.' };
}
