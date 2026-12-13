import type { Game } from "../Game";
import { Enemy } from "./Enemy";

export class Wisp extends Enemy {
  damage = 8;
  scoreValue = 10;
  color = "#7fe3ff";

  constructor(x: number, y: number, game: Game) {
    super(x, y, 13, 46, 1, game);
  }
}
