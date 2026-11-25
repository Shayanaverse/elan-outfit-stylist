export const FACE_SHAPES = ['Oval', 'Round', 'Square', 'Heart', 'Long'] as const;
export type FaceShape = typeof FACE_SHAPES[number];

/** Styling suggestions, not restrictions on what someone can wear. */
export const NECKLINES: Record<FaceShape, readonly string[]> = {
  Oval: ['V-neck', 'Sweetheart', 'Round'],
  Round: ['V-neck', 'Sweetheart', 'Scoop'],
  Square: ['Round', 'Sweetheart', 'Scoop'],
  Heart: ['Round', 'Boat', 'Off-shoulder'],
  Long: ['Boat', 'Round', 'Off-shoulder'],
};
