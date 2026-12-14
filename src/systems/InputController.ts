import { CENTER_X, HEIGHT, WIDTH } from '../config';

export interface InputCallbacks {
  onInteract: () => void;
  onStartOrRestart: () => void;
  onFlash: () => void;
  onTogglePause: () => void;
  onWindowBlur: () => void;
  onToggleMute: () => void;
  onToggleDebug: () => void;
}

export class InputController {
  mouseX = CENTER_X;
  mouseY = 0;
  mouseDown = false;
  private readonly abortController = new AbortController();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly callbacks: InputCallbacks,
  ) {
    this.bind();
  }

  dispose(): void {
    this.abortController.abort();
  }

  private bind(): void {
    const options = { signal: this.abortController.signal };

    window.addEventListener('keydown', (e) => this.onKeyDown(e), options);
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    }, options);
    window.addEventListener('blur', () => {
      this.mouseDown = false;
      this.callbacks.onWindowBlur();
    }, options);

    this.canvas.addEventListener('mousemove', (e) => this.updateMouse(e), options);
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e), options);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault(), options);
  }

  private updateMouse(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    this.mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.callbacks.onInteract();
    switch (event.code) {
      case 'Enter':
        this.callbacks.onStartOrRestart();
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

  private onMouseDown(event: MouseEvent): void {
    this.callbacks.onInteract();
    this.updateMouse(event);
    this.callbacks.onStartOrRestart();

    if (event.button === 0) this.mouseDown = true;
    if (event.button === 2) this.callbacks.onFlash();
  }
}
