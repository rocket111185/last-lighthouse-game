import { GameManager } from '../GameManager';
import { PlayerService } from '../services/PlayerService';
import { DriftingPickup } from './DriftingPickup';

// Barrels drift across the sea and react to the beam, just like enemies do.
export class OilBarrel extends DriftingPickup {
  color = '#c8893a';

  // the beam "kills" a barrel by pulling it in
  protected override onDeath(): void {
    new PlayerService().refillOil(GameManager.instance.player, 25);
    GameManager.instance.game.spawnParticles(this.x, this.y, '#ffcf6b', 14);
    GameManager.instance.game.playSound('barrel');
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.bob) * 0.25);
    ctx.fillStyle = this.lit ? '#e8b46a' : this.color;
    ctx.beginPath();
    ctx.roundRect(-9, -12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#6b4520';
    ctx.fillRect(-9, -7, 18, 3);
    ctx.fillRect(-9, 4, 18, 3);
    ctx.restore();

    this.drawCollectionProgress(ctx);
  }
}
