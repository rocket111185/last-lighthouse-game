export function formatScore(score: number): string {
  return Math.floor(score).toString().padStart(6, '0');
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('uk-UA');
}
