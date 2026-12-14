export interface Entity {
  x: number;
  y: number;
  radius: number;
  dead: boolean;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  dispose?(): void;
}
