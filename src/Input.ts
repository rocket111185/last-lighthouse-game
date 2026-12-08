import { CENTER_X, HEIGHT, WIDTH } from './config';

export type Action = 'primary' | 'start' | 'flash' | 'pause' | 'toggleSound' | 'toggleDebug' | 'focusLost';

const KEYS: Partial<Record<string, Action>> = {
  Enter: 'start',
  Space: 'flash',
  KeyP: 'pause',
  Escape: 'pause',
  KeyM: 'toggleSound',
  Backquote: 'toggleDebug',
};

/** Mouse and keyboard: keeps the pointer position and turns presses into game actions. */
export class Input {
  mouseX = CENTER_X;
  mouseY = 0;
  private held = false;
  private readonly handlers: ((action: Action) => void)[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.held = false;
    });
    window.addEventListener('blur', () => {
      this.held = false;
      this.emit('focusLost');
    });
    canvas.addEventListener('mousemove', (event) => this.onMouseMove(event));
    canvas.addEventListener('mousedown', (event) => this.onMouseDown(event));
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** The left mouse button is held down. */
  get focusHeld(): boolean {
    return this.held;
  }

  /** Forget the current press, e.g. when the click that started the game should not focus the beam. */
  releaseFocus(): void {
    this.held = false;
  }

  onAction(handler: (action: Action) => void): void {
    this.handlers.push(handler);
  }

  private emit(action: Action): void {
    for (const handler of this.handlers) handler(action);
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = KEYS[event.code];
    if (!action) return;
    if (event.code === 'Space') event.preventDefault();
    this.emit(action);
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    this.mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  private onMouseDown(event: MouseEvent): void {
    this.onMouseMove(event);
    if (event.button === 0) {
      this.held = true;
      this.emit('primary');
    }
    if (event.button === 2) this.emit('flash');
  }
}
