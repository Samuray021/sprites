import { describe, expect, it } from 'vitest';
import { drop, dropRoutes } from '../src/content/catalog';
import type { EventPayload } from '../src/core/contracts';
import { DropController, radius, type DropSnapshot } from '../src/modes/drop/controller';

const route = dropRoutes[0];
function setup(pieces: DropSnapshot['pieces'] = []) {
  const events: EventPayload[] = [];
  const snapshot = new DropController(route, 0, () => {}).serialize();
  const controller = new DropController(route, 0, batch => events.push(...batch),
    { ...snapshot, pieces, serial: Math.max(0, ...pieces.map(piece => piece.id)) });
  return { controller, events };
}
const piece = (id: number, tier: number, x: number, y: number, mergeAt = 0) => ({
  id, tier, position: { x, y }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
  born: 0, mergeAt, settled: true,
});
const advance = (controller: DropController, steps: number) => {
  for (let n = 0; n < steps; n++) controller.update(1000 / drop.stepHz);
};

describe('DROP', () => {
  it('counts only the confirmed base drop and preserves RNG and cooldown on restore', () => {
    const { controller, events } = setup();
    expect(events).toHaveLength(0);
    controller.start();
    controller.input({ type: 'aim', x: -40 });
    controller.input({ type: 'drop' });
    controller.input({ type: 'drop' });
    expect(events.map(event => event.type)).toEqual(['base_used']);
    const snapshot = controller.serialize();
    expect(snapshot.pieces[0].position.x).toBe(radius(1));
    expect(new DropController(route, 123, () => {}, snapshot).serialize()).toEqual(snapshot);
    expect(controller.canDrop).toBe(false);
  });

  it('reserves one body only once across simultaneous contacts', () => {
    const { controller, events } = setup([piece(1, 1, 100, 700), piece(2, 1, 135, 700), piece(3, 1, 170, 700)]);
    controller.start();
    advance(controller, 1);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'spirit_created', tier: 2, consumedIds: ['1', '2'] });
    expect(controller.serialize().pieces.map(item => item.tier)).toEqual([1, 2]);
  });

  it('checks sustained contacts after immunity and clears the maximum pair once', () => {
    const tier = route.chain.length;
    const r = radius(tier);
    const { controller, events } = setup([
      piece(1, tier, r - 1, drop.height - r, 120), piece(2, tier, r * 2.98, drop.height - r, 120),
    ]);
    controller.start();
    advance(controller, 6);
    expect(events).toHaveLength(0);
    advance(controller, 90);
    expect(events).toMatchObject([{ type: 'max_cleared', tier }]);
    expect(controller.serialize().pieces).toHaveLength(0);
  });

  it('suspends overflow clock during pause and finishes only after grace', () => {
    const { controller, events } = setup([piece(1, 6, 70, 65)]);
    controller.start();
    const stationary = controller.serialize();
    stationary.dangerSince = 0;
    stationary.clock = 1900;
    const stack = new DropController(route, 0, batch => events.push(...batch), stationary);
    stack.start();
    advance(stack, 4);
    stack.pause();
    const before = stack.serialize().clock;
    advance(stack, 300);
    expect(stack.serialize().clock).toBe(before);
    expect(events).toHaveLength(0);
    stack.resume();
    advance(stack, 4);
    expect(events).toMatchObject([{ type: 'session_finished', reason: 'overflow' }]);
    stack.dispose();
    advance(stack, 4);
    expect(events).toHaveLength(1);
  });
});
