import Matter from 'matter-js';
import { drop, spiritAt, type Route } from '../../content/catalog';
import type { EventPayload, ModeController } from '../../core/contracts';

const { Engine, Composite, Bodies, Body, Events } = Matter;
const step = 1000 / drop.stepHz;
type Vector = Matter.Vector;
export type Piece = {
  id: number; tier: number; born: number; mergeAt: number; settled: boolean;
  position: Vector; velocity: Vector; angle: number; angularVelocity: number;
};
export type DropSnapshot = {
  rng: number; clock: number; serial: number; current: number; next: number;
  x: number; readyAt: number; dangerSince: number | null; lastMerge: number | null;
  combo: number; pieces: Piece[];
};
type Action = { type: 'aim'; x: number } | { type: 'drop' };
export type Burst = {
  x: number; y: number; from: number; to: number | null;
  sources: Vector[]; xp: number;
};
export const radius = (tier: number) => drop.width * drop.diameters[tier - 1] / 2;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export class DropController implements ModeController<Action, DropSnapshot> {
  private engine = Engine.create({ gravity: { x: 0, y: drop.gravity, scale: 0.001 } });
  private pieces = new Map<Matter.Body, Piece>();
  private contacts: Matter.Pair[] = [];
  private accumulator = 0;
  private running = false;
  private ended = false;
  private state: Omit<DropSnapshot, 'pieces'>;

  constructor(
    readonly route: Route,
    seed: number,
    private notify: (events: EventPayload[], burst?: Burst) => void,
    snapshot?: DropSnapshot,
  ) {
    const { width, height, wallThickness: wall } = drop;
    Composite.add(this.engine.world, [
      Bodies.rectangle(-wall / 2, height / 2, wall, height + 2 * wall, { isStatic: true }),
      Bodies.rectangle(width + wall / 2, height / 2, wall, height + 2 * wall, { isStatic: true }),
      Bodies.rectangle(width / 2, height + wall / 2, width, wall, { isStatic: true }),
      Bodies.rectangle(width / 2, -wall / 2, width, wall, { isStatic: true }),
    ]);
    this.state = {
      rng: seed >>> 0, clock: 0, serial: 0, current: 1, next: 1, x: width / 2,
      readyAt: 0, dangerSince: null, lastMerge: null, combo: 0,
    };
    if (snapshot) {
      const { pieces, ...state } = structuredClone(snapshot);
      this.state = state;
      for (const piece of pieces) this.add(piece);
    } else {
      this.state.current = this.roll();
      this.state.next = this.roll();
    }
    Events.on(this.engine, 'collisionStart', this.collectContacts);
    Events.on(this.engine, 'collisionActive', this.collectContacts);
  }

  private collectContacts = ({ pairs }: Matter.IEventCollision<Matter.Engine>) => {
    this.contacts.push(...pairs);
  };

  private roll() {
    this.state.rng = (Math.imul(this.state.rng, 1664525) + 1013904223) >>> 0;
    let draw = this.state.rng / 4294967296 * this.route.spawnWeights.reduce((a, b) => a + b, 0);
    for (const [index, weight] of this.route.spawnWeights.entries()) {
      draw -= weight;
      if (draw < 0) return this.route.spawnTiers[index];
    }
    return this.route.spawnTiers[0];
  }

  private add(piece: Piece) {
    const body = Bodies.circle(piece.position.x, piece.position.y, radius(piece.tier), {
      friction: drop.friction, restitution: drop.restitution, frictionAir: 0.015,
    }, 48);
    Body.setAngle(body, piece.angle);
    Body.setVelocity(body, piece.velocity);
    Body.setAngularVelocity(body, piece.angularVelocity);
    this.pieces.set(body, piece);
    Composite.add(this.engine.world, body);
  }

  private spawn(tier: number, x: number, y: number, merged: boolean, velocity = { x: 0, y: 0 }) {
    const r = radius(tier);
    const id = ++this.state.serial;
    this.add({
      id, tier, born: this.state.clock, mergeAt: this.state.clock + (merged ? drop.mergeImmunity : 0),
      settled: merged, position: { x: clamp(x, r, drop.width - r), y: clamp(y, r, drop.height - r) },
      velocity, angle: 0, angularVelocity: 0,
    });
    return id;
  }

  get view() { return this.state; }
  get active() { return this.running; }
  get canDrop() { return this.running && this.state.clock >= this.state.readyAt; }
  *bodies() {
    for (const [body, piece] of this.pieces) yield { body, piece };
  }

  start() { this.resume(); }
  pause() { this.running = false; this.accumulator = 0; }
  resume() { if (!this.ended) this.running = true; }

  input(action: Action) {
    if (!this.running) return;
    if (action.type === 'aim') {
      if (Number.isFinite(action.x)) this.state.x = this.aimX(action.x);
      return;
    }
    if (!this.canDrop) return;
    const tier = this.state.current;
    const id = this.spawn(tier, this.aimX(this.state.x), drop.spawnY, false);
    this.state.current = this.state.next;
    this.state.next = this.roll();
    this.state.readyAt = this.state.clock + drop.dropCooldown;
    this.notify(tier === 1 ? [{
      type: 'base_used', spiritId: spiritAt(this.route, tier).id, objectId: String(id),
    }] : []);
  }

  aimX(x = this.state.x) {
    const r = radius(this.state.current);
    return clamp(x, r, drop.width - r);
  }

  update(dt: number) {
    if (!this.running) return;
    this.accumulator += clamp(dt, 0, 100);
    while (this.running && this.accumulator >= step) {
      this.accumulator -= step;
      this.tick();
    }
  }

  private tick() {
    this.state.clock += step;
    Engine.update(this.engine, step);
    const events: EventPayload[] = [];
    const bursts: Burst[] = [];
    const order = (pair: Matter.Pair) => {
      const a = this.pieces.get(pair.bodyA)?.id ?? 0;
      const b = this.pieces.get(pair.bodyB)?.id ?? 0;
      return [Math.min(a, b), Math.max(a, b)];
    };
    this.contacts.sort((a, b) => {
      const keys = order(a);
      const other = order(b);
      return keys[0] - other[0] || keys[1] - other[1];
    });
    for (const { bodyA, bodyB } of this.contacts) {
      const a = this.pieces.get(bodyA);
      const b = this.pieces.get(bodyB);
      if (a && Math.abs(bodyA.velocity.y) < 1.5) a.settled = true;
      if (b && Math.abs(bodyB.velocity.y) < 1.5) b.settled = true;
      if (!a || !b || a.tier !== b.tier || Math.max(a.mergeAt, b.mergeAt) > this.state.clock) continue;
      const sources = [{ ...bodyA.position }, { ...bodyB.position }];
      const x = (bodyA.position.x + bodyB.position.x) / 2;
      const y = (bodyA.position.y + bodyB.position.y) / 2;
      const velocity = { x: (bodyA.velocity.x + bodyB.velocity.x) / 2, y: (bodyA.velocity.y + bodyB.velocity.y) / 2 };
      for (const body of [bodyA, bodyB]) {
        this.pieces.delete(body);
        Composite.remove(this.engine.world, body);
      }
      const clear = a.tier === this.route.chain.length;
      const tier = clear ? a.tier : a.tier + 1;
      if (!clear) this.spawn(tier, x, y, true, velocity);
      const last = this.state.lastMerge;
      const combo = last !== null && this.state.clock - last <= drop.comboWindow ? this.state.combo + 1 : 1;
      this.state.combo = combo;
      this.state.lastMerge = this.state.clock;
      const payload = { spiritId: spiritAt(this.route, tier).id, tier, combo, consumedIds: [String(a.id), String(b.id)] };
      events.push(clear ? { type: 'max_cleared', ...payload } : { type: 'spirit_created', origin: 'merge', ...payload });
      bursts.push({ x, y, from: a.tier, to: clear ? null : tier, sources,
        xp: clear ? drop.clearXpFactor * tier : drop.createXpFactor * tier ** 2 });
    }
    this.contacts = [];
    const overflowing = [...this.pieces].some(([body, piece]) =>
      (piece.settled || this.state.clock - piece.born >= drop.fallGrace) &&
      body.position.y - radius(piece.tier) < drop.dangerY);
    this.state.dangerSince = overflowing ? this.state.dangerSince ?? this.state.clock : null;
    if (this.state.dangerSince !== null && this.state.clock - this.state.dangerSince >= drop.overflowGrace) {
      this.ended = true;
      this.pause();
      events.push({ type: 'session_finished', reason: 'overflow', elapsed: this.state.clock });
    }
    if (events.length) this.notify(events, bursts[0]);
    for (const burst of bursts.slice(1)) this.notify([], burst);
  }

  serialize(): DropSnapshot {
    return { ...this.state, pieces: [...this.pieces].map(([body, piece]) => ({
      ...piece, position: { ...body.position }, velocity: { ...body.velocity },
      angle: body.angle, angularVelocity: body.angularVelocity,
    })) };
  }

  dispose() {
    this.pause();
    this.ended = true;
    Events.off(this.engine, 'collisionStart collisionActive', this.collectContacts);
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    this.pieces.clear();
    this.contacts = [];
  }
}
