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

/** Bust/waist/hip styling rules, in cm. Shoulder loops must not override them. */
export function closestBodyShape(m: Measurements): ShapeResult {
  if (!(['bust', 'waist', 'hips', 'shoulders'] as const).every((key) => validMeasurement(m[key]))) throw new Error('Enter valid measurements first.');
  const epsilon = 1e-9;
  const balanced = m.bust <= m.hips * 1.05 + epsilon && m.hips <= m.bust * 1.05 + epsilon;
  if (balanced && m.waist <= m.bust * 0.8 + epsilon && m.waist <= m.hips * 0.8 + epsilon) {
    return { shape: 'Hourglass', title: 'Hourglass', reason: 'Your bust and hips are balanced, with a waist at least 20% smaller than both.' };
  }
  if (m.waist >= Math.max(m.bust, m.hips) * 0.9 - epsilon) {
    return { shape: 'Apple', title: 'Apple', reason: 'Your waist measures similarly to or fuller than your bust and hips.' };
  }
  if (m.hips > m.bust * 1.05 + epsilon) {
    return { shape: 'Pear', title: 'Pear', reason: 'Your hips measure more than 5% fuller than your bust.' };
  }
  if (m.bust > m.hips * 1.05 + epsilon) {
    return { shape: 'Inverted triangle', title: 'Inverted triangle', reason: 'Your bust measures more than 5% fuller than your hips.' };
  }
  // These rules already resolve the category. A shoulder loop is not comparable
  // to bust width, so secondary shoulder context never changes a primary match.
  return { shape: 'Square', title: 'Rectangle / square', reason: 'Your bust and hips are balanced, with a gentler waist difference.' };
}
