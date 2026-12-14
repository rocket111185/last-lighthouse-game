import { CENTER_X, CENTER_Y } from '../config';

export class Player {
  x = CENTER_X;
  y = CENTER_Y;
  hp = 100;
  maxHp = 100;
  oil = 100;
  maxOil = 100;
  barrelOil = 0;

  get availableOil(): number {
    return this.oil + this.barrelOil * 2;
  }

  beamAngle = -Math.PI / 2;
  focusing = false;
  flashCooldown = 0;
}
