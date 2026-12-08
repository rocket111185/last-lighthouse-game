import './style.css';
import { EventBus } from './EventBus';
import { Game } from './Game';
import { HighScoreStore } from './HighScoreStore';
import { Input } from './Input';
import { loadSettings } from './settings';
import { Sound } from './Sound';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D is not supported');

// The composition root: the one place that creates the objects and connects them.
const game = new Game(ctx, new EventBus(), new Input(canvas), new Sound(loadSettings().muted), new HighScoreStore());
game.start();
