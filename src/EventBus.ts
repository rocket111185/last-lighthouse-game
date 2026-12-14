export interface FlashEvent {
  x: number;
  y: number;
  radius: number;
}

export interface HurtEvent {
  amount: number;
}

export interface GameEvents {
  flash: FlashEvent;
  hurt: HurtEvent;
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private readonly handlers = new Map<keyof GameEvents, Handler<never>[]>();

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    const list = this.handlers.get(event) ?? [];
    list.push(handler);
    this.handlers.set(event, list);
    return () => this.off(event, handler);
  }

  off<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): void {
    const list = this.handlers.get(event);
    if (!list) return;
    const index = list.indexOf(handler);
    if (index !== -1) list.splice(index, 1);
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const list = this.handlers.get(event);
    if (!list) return;
    for (const handler of [...list]) {
      (handler as Handler<GameEvents[K]>)(payload);
    }
  }

  listenerCount(event: keyof GameEvents): number {
    return this.handlers.get(event)?.length ?? 0;
  }
}
