export type EnemyType = 'wisp' | 'runner' | 'brute' | 'siren';

export enum GameState {
  Menu,
  Playing,
  Paused,
  BetweenWaves,
  GameOver,
}
