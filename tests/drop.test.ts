import { describe, expect, it } from 'vitest';
import { byVariant } from '../src/content/catalog';
import type { EventPayload } from '../src/core/contracts';
import { drop, dropPools, makePools, radius } from '../src/modes/drop/config';
import { DropController, type DropSnapshot } from '../src/modes/drop/controller';

const water = 'c7s3:water:base';
const gold = 'c7s3:water:gold';
const quack = 'c7s3:water:quack';
const fire = 'c7s3:fire:base';
const holo = 'c7s3:water:holofoil';
const peanut = drop.specialId;
const route = dropPools[1];
function setup(pieces: DropSnapshot['pieces'] = [], state: Partial<DropSnapshot> = {}) {
  const events: EventPayload[] = [];
  const empty = new DropController(route, 0, () => {});
  const snapshot = empty.serialize();
  empty.dispose();
  const controller = new DropController(route, 0, batch => events.push(...batch),
    { ...snapshot, pieces, serial: Math.max(0, ...pieces.map(piece => piece.id)), ...state });
  controller.start();
  return { controller, events };
}
const piece = (id: number, variantId: string, x: number, y: number, settled = true) => ({
  id, variantId, position: { x, y }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
  born: 0, settled,
});
const advance = (controller: DropController, steps = 1) => {
  for (let n = 0; n < steps; n++) controller.update(1000 / drop.stepHz);
};
const pair = (a: string, b: string) => [piece(1, a, 120, 690), piece(2, b, 120 + radius(a) + radius(b) - 2, 690)];

describe('DROP v2', () => {
  it.each([[water, gold], [gold, quack]])('merges %s into %s', (source, target) => {
    const { controller, events } = setup(pair(source, source));
    advance(controller);
    expect(events).toMatchObject([{ type: 'spirit_created', sourceId: source, spiritId: target }]);
    expect(controller.serialize().pieces.map(item => item.variantId)).toEqual([target]);
  });

  it.each([[water, fire], [water, gold]])('keeps distinct forms %s and %s apart', (a, b) => {
    const { controller, events } = setup(pair(a, b));
    advance(controller, 80);
    expect(events).toHaveLength(0);
    expect(controller.serialize().pieces).toHaveLength(2);
  });

  it('walks the complete Water branch and clears the final pair once', () => {
    const ids = [water];
    let form = byVariant.get(water)!;
    while (form.nextId) {
      const { controller, events } = setup(pair(form.id, form.id));
      advance(controller);
      expect(events).toMatchObject([{ type: 'spirit_created', spiritId: form.nextId }]);
      form = byVariant.get(controller.serialize().pieces[0].variantId)!;
      ids.push(form.id);
    }
    expect(ids).toEqual([water, gold, quack, 'c7s3:water:gummy', 'c7s3:water:galaxy', 'c7s3:water:gem', holo]);
    const { controller, events } = setup(pair(holo, holo));
    advance(controller, 90);
    expect(events).toMatchObject([{ type: 'max_cleared', spiritId: holo }]);
    expect(controller.serialize().pieces).toHaveLength(0);
  });

  it('reserves one body only once across simultaneous contacts', () => {
    const { controller, events } = setup([
      piece(1, water, 100, 700), piece(2, water, 124, 700), piece(3, water, 148, 700),
    ]);
    advance(controller);
    expect(events).toMatchObject([{ type: 'spirit_created', spiritId: gold, consumedIds: ['1', '2'] }]);
    expect(controller.serialize().pieces.map(item => item.variantId)).toEqual([water, gold]);
  });

  it('explodes on contact with a settled spirit, removing only ordinary bodies in range', () => {
    const { controller, events } = setup([
      piece(1, peanut, 100, 675, false), piece(2, fire, 100, 700),
      piece(3, water, 143, 690), piece(4, peanut, 150, 660, false),
      piece(5, water, 220, 690),
    ]);
    expect(events).toHaveLength(0);
    advance(controller);
    expect(events).toMatchObject([{ type: 'special_used', spiritId: peanut, objectId: '1' }]);
    expect(controller.serialize().pieces.map(item => item.id)).toEqual([4, 5]);
  });

  it('a falling Peanut without targets explodes once at the floor', () => {
    const { controller, events } = setup([piece(1, peanut, 160, drop.spawnY, false)]);
    advance(controller, 5);
    expect(events).toHaveLength(0);
    advance(controller, 150);
    expect(events).toMatchObject([{ type: 'special_used', spiritId: peanut }]);
    expect(controller.serialize().pieces).toHaveLength(0);
  });

  it('preserves bag and RNG, keeps the opening safe and gates incomplete release pools', () => {
    const { controller } = setup();
    const snapshot = controller.serialize();
    expect(new DropController(route, 123, () => {}, snapshot).serialize()).toEqual(snapshot);
    const queue = [];
    for (let index = 0; index < 38; index++) {
      queue.push(controller.view.current);
      controller.input({ type: 'drop' });
      advance(controller, 23);
    }
    expect(queue.slice(0, 8).every(id => id === water || id === fire)).toBe(true);
    expect(queue.slice(0, 4).sort()).toEqual([fire, fire, water, water]);
    expect(queue.every(id => [water, fire, peanut].includes(id))).toBe(true);
    expect(makePools(true, new Set([...byVariant.values()].map(item => item.runtime)))).toEqual([]);
  });

  it('suspends overflow clock during pause and finishes only after grace', () => {
    const { controller, events } = setup([piece(1, holo, 70, 65)], { clock: 1900, dangerSince: 0 });
    advance(controller, 4);
    controller.pause();
    const before = controller.serialize().clock;
    advance(controller, 300);
    expect(controller.serialize().clock).toBe(before);
    expect(events).toHaveLength(0);
    controller.resume();
    advance(controller, 8);
    expect(events).toMatchObject([{ type: 'session_finished', reason: 'overflow' }]);
    expect(controller.serialize().pieces).toHaveLength(1);
  });
});
