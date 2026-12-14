import { Enemy } from './Enemy';

// Tune these base values if needed to match your Brute.ts
const BRUTE_RADIUS = 24;
const BRUTE_SPEED = 32;
const BRUTE_HP = 12;
const BRUTE_DAMAGE = 30;

export class Kraken extends Enemy {
  private animTime = Math.random() * Math.PI * 2;



  constructor(x: number, y: number) {
    super(
      x,
      y,
      Math.round(BRUTE_RADIUS * 1.2), // ~20% larger than Brute
      Math.round(BRUTE_SPEED * 1.15), // slightly faster than Brute
      Math.round(BRUTE_HP * 1.6),     // significantly tankier
    );
    this.damage = Math.round(BRUTE_DAMAGE * 1.4);
    this.scoreValue = 120;
    this.color = '#9b4dff';
  }

  override update(dt: number): void {
    this.animTime += dt;
    super.update(dt);
  }

  protected override drawBody(
    _ctx: CanvasRenderingContext2D,
    _r: number,
    _alpha: number,
    _time: number,
  ): void {}

  protected override drawDetails(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.save();
    ctx.translate(this.x, this.y);

    const facing = Math.atan2(this.vy, this.vx);
    ctx.rotate(facing + Math.PI / 2);

    const flickerTime = performance.now() / 160;
    const flicker = this.lit && Math.sin(flickerTime * 6) > 0;

    // 1. Six undulating tentacles
    const tentacleCount = 6;
    ctx.strokeStyle = flicker ? '#ffffff' : this.lit ? '#b980ff' : '#6824b8';
    ctx.lineWidth = Math.max(3, r * 0.14);
    ctx.lineCap = 'round';

    for (let i = 0; i < tentacleCount; i++) {
      const spread = (i / (tentacleCount - 1) - 0.5) * 1.85;
      const wave = Math.sin(this.animTime * 6 + i * 1.1) * (r * 0.24);
      const startX = Math.sin(spread) * (r * 0.55);
      const startY = Math.cos(spread) * (r * 0.45);
      const endX = Math.sin(spread) * (r * 1.18) + wave;
      const endY = r * 1.18;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(startX + wave * 0.6, (startY + endY) * 0.55, endX, endY);
      ctx.stroke();
    }

    // 2. Bulbous purple mantle / head
    ctx.fillStyle = this.stunTimer > 0
      ? '#e4c7ff'
      : flicker
        ? '#ffffff'
        : this.lit
          ? '#b366ff'
          : this.color;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.15, r * 0.72, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // Side mantle fins
    ctx.fillStyle = '#7329cc';
    ctx.beginPath();
    ctx.ellipse(-r * 0.62, -r * 0.35, r * 0.22, r * 0.38, -0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.62, -r * 0.35, r * 0.22, r * 0.38, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 3. Glowing eyes
    // ctx.fillStyle = '#ffe6a8';
    // ctx.beginPath();
    // ctx.arc(-r * 0.26, r * 0.12, r * 0.14, 0, Math.PI * 2);
    // ctx.arc(r * 0.26, r * 0.12, r * 0.14, 0, Math.PI * 2);
    // ctx.fill();

    // ctx.fillStyle = '#180c2e';
    // ctx.beginPath();
    // ctx.arc(-r * 0.26, r * 0.14, r * 0.06, 0, Math.PI * 2);
    // ctx.arc(r * 0.26, r * 0.14, r * 0.06, 0, Math.PI * 2);
    // ctx.fill();

    ctx.restore();
  }

  protected override drawEyes(
    ctx: CanvasRenderingContext2D,
    r: number,
  ): void {
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath();
    ctx.arc(this.x - r * 0.26, this.y + r * 0.12, r * 0.14, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * 0.53, this.y + r * 0.12);
    ctx.arc(this.x + r * 0.26, this.y + r * 0.12, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#180c2e';
    ctx.beginPath();
    ctx.arc(this.x - r * 0.26, this.y + r * 0.14, r * 0.06, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * 0.32, this.y + r * 0.14);
    ctx.arc(this.x + r * 0.26, this.y + r * 0.14, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}
