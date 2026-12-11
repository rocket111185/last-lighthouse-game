import { CENTER_X, HEIGHT, WIDTH } from './config';

export interface InputCallbacks {
  onInteract: () => void;
  onStartRequested: () => boolean;
  onFlashRequested: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleDebug: () => void;
  onBlur: () => void;
}

export class InputHandler {
  mouseX = CENTER_X;
  mouseY = 0;
  mouseDown = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly callbacks: InputCallbacks,
  ) {
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    window.addEventListener('blur', () => {
      this.mouseDown = false;
      this.callbacks.onBlur();
    });
    this.canvas.addEventListener('mousemove', (event) => this.onMouseMove(event));
    this.canvas.addEventListener('mousedown', (event) => this.onMouseDown(event));
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  resetMouseDown(): void {
    this.mouseDown = false;
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.callbacks.onInteract();
    switch (event.code) {
      case 'Enter':
        this.callbacks.onStartRequested();
        break;
      case 'Space':
        event.preventDefault();
        this.callbacks.onFlashRequested();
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
    this.mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    this.mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  private onMouseDown(event: MouseEvent): void {
    this.callbacks.onInteract();
    this.onMouseMove(event);
    if (this.callbacks.onStartRequested()) return;
    if (event.button === 0) this.mouseDown = true;
    if (event.button === 2) this.callbacks.onFlashRequested();
  }
}