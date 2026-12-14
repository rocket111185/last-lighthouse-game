import { GameManager } from '../GameManager';
import { PlayerService } from '../services/PlayerService';
import { DriftingPickup } from './DriftingPickup';

export class BeerBottle extends DriftingPickup {
  color = '#459b55';

  protected override onDeath(): void {
    const gm = GameManager.instance;
    const service = new PlayerService();
    service.repair(gm.player, 50);
    service.refillOil(gm.player, 50);
    gm.game.spawnParticles(this.x, this.y, '#91e58b', 14);
    gm.game.playSound('barrel');
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.bob) * 0.25);
    ctx.fillStyle = this.lit ? '#83d98b' : this.color;
    ctx.beginPath();
    ctx.roundRect(-7, -6, 14, 21, 4);
    ctx.fill();
    ctx.fillRect(-3, -15, 6, 12);
    ctx.fillStyle = '#e8c56c';
    ctx.fillRect(-4, -17, 8, 3);
    ctx.fillRect(-6, 1, 12, 8);
    ctx.fillStyle = '#6b4520';
    ctx.fillRect(-3, 4, 6, 2);
    ctx.restore();
    this.drawCollectionProgress(ctx);
  }
}
