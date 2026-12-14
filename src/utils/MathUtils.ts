
export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const lerp = (a: number, b: number, t: number): number => {
  return a + (b - a) * t;
};

export const distance = (x1: number, y1: number, x2: number, y2: number): number => {
    return Math.hypot(x2 - x1, y2 - y1);
};


export const angleTo = (fromX: number, fromY: number, toX: number, toY: number): number => {
    return Math.atan2(toY - fromY, toX - fromX);
};

/** Signed difference a - b, normalized to (-PI, PI]. */
export const angleDiff = (a: number, b: number): number => {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
};

export const randomRange = (min: number, max: number): number => {
  return min + Math.random() * (max - min);
};

export const chance = (probability: number): boolean => {
  return Math.random() < probability;
};

export const shuffle = (items: unknown[]): unknown[] => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

export const formatScore = (score: number): string => {
  return Math.floor(score).toString().padStart(6, '0');
};









