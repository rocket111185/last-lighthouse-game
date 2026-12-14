// Run with Node 24+: node --test tests/subscriptions.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts') && !specifier.endsWith('.ts')) {
      return nextResolve(specifier + '.ts', context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith('.ts')) return nextLoad(url, context);
    return {
      format: 'module',
      source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }),
      shortCircuit: true,
    };
  },
});

const { EventBus } = await import('../src/EventBus.ts');
const { GameManager } = await import('../src/GameManager.ts');
const { Game } = await import('../src/Game.ts');
const { Wisp } = await import('../src/entities/Wisp.ts');
const { OilBarrel } = await import('../src/entities/OilBarrel.ts');
const { BeerBottle } = await import('../src/entities/BeerBottle.ts');
const { DefaultEnemyFactory } = await import('../src/factories/DefaultEnemyFactory.ts');
const { Utils } = await import('../src/utils/Utils.ts');
const gm = GameManager.instance;

function createGame() {
  globalThis.window = new EventTarget();
  const canvas = new EventTarget();
  canvas.getContext = () => ({});
  const game = new Game(canvas);
  gm.game = game;
  return { game, canvas };
}

test('EventBus removes only the requested handler and supports repeated cleanup', () => {
  const bus = new EventBus();
  const calls = [];
  const unsubscribe = bus.on('hurt', () => calls.push('removed'));
  bus.on('hurt', () => calls.push('active'));
  unsubscribe();
  unsubscribe();
  bus.emit('hurt', { amount: 1 });
  assert.deepEqual(calls, ['active']);
  assert.equal(bus.listenerCount('hurt'), 1);
});

test('death and explicit removal unsubscribe enemies and barrels immediately', () => {
  gm.reset();
  gm.game = { spawnParticles() {}, playSound() {} };
  for (const Entity of [Wisp, OilBarrel, BeerBottle]) {
    const entity = new Entity(0, 0);
    assert.equal(gm.events.listenerCount('flash'), 1);
    entity.takeDamage(100);
    assert.equal(gm.events.listenerCount('flash'), 0);
    entity.dispose();
    const oil = gm.player.availableOil;
    gm.events.emit('flash', { x: 0, y: 0, radius: 220 });
    assert.equal(gm.player.availableOil, oil);
    const removed = new Entity(0, 0);
    removed.dispose();
    assert.equal(gm.events.listenerCount('flash'), 0);
  }
});

test('beer restores 50 health and oil once, caps health and preserves oil overflow', () => {
  gm.reset();
  gm.game = { spawnParticles() {}, playSound() {} };
  gm.player.hp = 20;
  gm.player.oil = 20;
  const bottle = new BeerBottle(0, 0);
  bottle.takeDamage(1);
  bottle.takeDamage(1);
  assert.equal(gm.player.hp, 70);
  assert.equal(gm.player.oil, 70);
  assert.equal(gm.player.barrelOil, 0);
  gm.player.hp = 80;
  gm.player.oil = 80;
  gm.player.barrelOil = 5;
  new BeerBottle(0, 0).takeDamage(1);
  assert.equal(gm.player.hp, 100);
  assert.equal(gm.player.oil, 100);
  assert.equal(gm.player.barrelOil, 35);
  assert.equal(gm.events.listenerCount('flash'), 0);
});

test('factory and pickup spawning support equally likely barrels and beer', () => {
  const factory = new DefaultEnemyFactory();
  const bottle = factory.createEnemy('beer', 123, 456);
  assert.ok(bottle instanceof BeerBottle);
  assert.equal(bottle.x, 123);
  assert.equal(bottle.y, 456);
  bottle.dispose();
  const { game } = createGame();
  const originalChance = Utils.chance;
  try {
    for (const [result, Entity] of [[true, OilBarrel], [false, BeerBottle]]) {
      Utils.chance = probability => {
        assert.equal(probability, 0.5);
        return result;
      };
      game.spawnPickup();
      assert.ok(game.entities.at(-1) instanceof Entity);
    }
  } finally {
    Utils.chance = originalChance;
    game.dispose();
  }
});

test('beer does not block waves or collide with the island and unsubscribes offscreen', () => {
  const { game } = createGame();
  try {
    game.newGame();
    game.spawnQueue = [];
    const bottle = new BeerBottle(gm.player.x, gm.player.y);
    game.entities.push(bottle);
    game.update(0);
    assert.equal(bottle.dead, false);
    assert.equal(game.state, 3);
    bottle.x = -100;
    game.update(0);
    assert.equal(bottle.dead, true);
    assert.equal(game.entities.length, 0);
    assert.equal(gm.events.listenerCount('flash'), 1);
  } finally {
    game.dispose();
  }
});

test('unsubscribe during flash dispatch does not skip other enemies', () => {
  gm.game = { spawnParticles() {}, playSound() {} };
  const first = new Wisp(0, 0);
  const second = new Wisp(0, 0);
  first.hp = second.hp = 1;
  gm.events.emit('flash', { x: 0, y: 0, radius: 220 });
  assert.equal(first.dead, true);
  assert.equal(second.dead, true);
  assert.equal(gm.events.listenerCount('flash'), 0);
});

test('restarts, escaped barrels and collisions restore the game listener baseline', () => {
  const { game } = createGame();
  try {
    for (let i = 0; i < 5; i++) {
      game.entities.push(new Wisp(0, 0), new OilBarrel(0, 0));
      game.newGame();
      assert.equal(gm.events.listenerCount('flash'), 1);
      assert.equal(gm.events.listenerCount('hurt'), 1);
    }
    const escaped = new OilBarrel(-100, 0);
    const colliding = new Wisp(gm.player.x, gm.player.y);
    game.entities.push(escaped, colliding);
    game.update(0);
    assert.equal(escaped.dead, true);
    assert.equal(colliding.dead, true);
    assert.equal(gm.events.listenerCount('flash'), 1);
  } finally {
    game.dispose();
  }
});

test('game disposal clears input, events and animation; repeated start is harmless', () => {
  const frames = new Set();
  let id = 0;
  globalThis.requestAnimationFrame = () => { frames.add(++id); return id; };
  globalThis.cancelAnimationFrame = frame => frames.delete(frame);
  const { game, canvas } = createGame();
  game.entities.push(new Wisp(0, 0));
  game.start();
  game.start();
  assert.equal(frames.size, 1);
  const before = new Event('contextmenu', { cancelable: true });
  canvas.dispatchEvent(before);
  assert.equal(before.defaultPrevented, true);
  game.dispose();
  game.dispose();
  game.start();
  assert.equal(frames.size, 0);
  assert.equal(gm.events.listenerCount('flash'), 0);
  assert.equal(gm.events.listenerCount('hurt'), 0);
  const after = new Event('contextmenu', { cancelable: true });
  canvas.dispatchEvent(after);
  assert.equal(after.defaultPrevented, false);
  game.mouseDown = true;
  window.dispatchEvent(new Event('blur'));
  assert.equal(game.mouseDown, true);
});
