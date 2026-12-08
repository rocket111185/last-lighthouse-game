import './style.css';
import { EventBus } from './EventBus';
import { Game } from './Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

// The composition root: the one place that creates the objects and connects them.
const game = new Game(canvas, new EventBus());
game.start();
