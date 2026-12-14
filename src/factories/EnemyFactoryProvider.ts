import { DefaultEnemyFactory } from './DefaultEnemyFactory';
import type { IEnemyFactory } from './IEnemyFactory';

/**
 * Entry point for enemy creation.
 * Lets us swap the whole enemy set later (seasonal events, mods, tests)
 * without touching the game code.
 */
export class EnemyFactoryProvider {
  private static factory: IEnemyFactory = new DefaultEnemyFactory();

  static getFactory(): IEnemyFactory {
    return EnemyFactoryProvider.factory;
  }

  static setFactory(factory: IEnemyFactory): void {
    EnemyFactoryProvider.factory = factory;
  }
}
