import './style.css';
import { Game } from './Game';
import { GameManager } from './GameManager';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

const game = new Game(canvas);
GameManager.instance.game = game;
game.start();

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
