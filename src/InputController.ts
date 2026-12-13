import { CENTER_X, HEIGHT, WIDTH } from './config';

export interface InputCallbacks {
  onInteract(): void;
  onConfirm(): boolean;
  onFlash(): void;
  onTogglePause(): void;
  onToggleMute(): void;
  onToggleDebug(): void;
  onBlur(): void;
}

export class InputController {
  private _mouseX = CENTER_X;
  private _mouseY = 0;
  private _mouseDown = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly callbacks: InputCallbacks,
  ) {
    this.bind();
  }

  get mouseX(): number {
    return this._mouseX;
  }

  get mouseY(): number {
    return this._mouseY;
  }

  get mouseDown(): boolean {
    return this._mouseDown;
  }

  releaseMouse(): void {
    this._mouseDown = false;
  }

  private bind(): void {
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this._mouseDown = false;
    });
    window.addEventListener('blur', () => {
      this._mouseDown = false;
      this.callbacks.onBlur();
    });
    this.canvas.addEventListener('mousemove', (event) => this.onMouseMove(event));
    this.canvas.addEventListener('mousedown', (event) => this.onMouseDown(event));
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.callbacks.onInteract();
    switch (event.code) {
      case 'Enter':
        this.callbacks.onConfirm();
        break;
      case 'Space':
        event.preventDefault();
        this.callbacks.onFlash();
        break;
      case 'KeyP':
      case 'Escape':
        this.callbacks.onTogglePause();
        break;
      case 'KeyM':
        this.callbacks.onToggleMute();
        break;
      case 'Backquote':
        this.callbacks.onToggleDebug();
        break;
    }
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this._mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    this._mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  private onMouseDown(event: MouseEvent): void {
    this.callbacks.onInteract();
    this.onMouseMove(event);
    if (this.callbacks.onConfirm()) return;
    if (event.button === 0) this._mouseDown = true;
    if (event.button === 2) this.callbacks.onFlash();
  }
}