import type { Game } from "../Game";
import { Brute } from "../entities/Brute";
import type { LivingEntity } from "../entities/LivingEntity";
import { OilBarrel } from "../entities/OilBarrel";
import { Runner } from "../entities/Runner";
import { Siren } from "../entities/Siren";
import { Wisp } from "../entities/Wisp";
import type { EnemyType } from "../types";

export class EnemyFactory {
  static create(
    type: EnemyType,
    x: number,
    y: number,
    game: Game,
  ): LivingEntity {
    switch (type) {
      case "wisp":
        return new Wisp(x, y, game);
      case "runner":
        return new Runner(x, y, game);
      case "brute":
        return new Brute(x, y, game);
      case "siren":
        return new Siren(x, y, game);
      case "barrel":
        return new OilBarrel(x, y, game);
    }
  }
}
