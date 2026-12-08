import Matter from 'matter-js';
import { byVariant } from '../../content/catalog';
import type { EventPayload, ModeController } from '../../core/contracts';
import { baseIds, colliders, drop, radius, readyForRelease, release, reward, type DropPool } from './config';

const { Engine, Composite, Bodies, Body, Events } = Matter;
const step = 1000 / drop.stepHz;
type Vector = Matter.Vector;
export type Piece = {
  id: number; variantId: string; born: number; settled: boolean;
  position: Vector; velocity: Vector; angle: number; angularVelocity: number;
};
export type DropSnapshot = {
  rng: number; clock: number; serial: number; current: string; next: string;
  bag: string[]; ordinaryQueued: number; sinceSpecial: number;
  x: number; readyAt: number; dangerSince: number | null; lastMerge: number | null;
  combo: number; pieces: Piece[];
};
type Action = { type: 'aim'; x: number } | { type: 'drop' };
export type Burst = {
  x: number; y: number; from: string; to: string | null;
  sources: Vector[]; xp: number; blast?: boolean;
};
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export class DropController implements ModeController<Action, DropSnapshot> {
  private engine = Engine.create({ gravity: { x: 0, y: drop.gravity, scale: 0.001 } });
  private pieces = new Map<Matter.Body, Piece>();
  private contacts: Matter.Pair[] = [];
  private accumulator = 0;
  private running = false;
  private ended = false;
  private state: Omit<DropSnapshot, 'pieces'>;
  private floor: Matter.Body;

  constructor(
    readonly route: DropPool,
    seed: number,
    private notify: (events: EventPayload[], burst?: Burst) => void,
    snapshot?: DropSnapshot,
  ) {
    const { width, height, wallThickness: wall } = drop;
    this.floor = Bodies.rectangle(width / 2, height + wall / 2, width, wall, { isStatic: true });
    Composite.add(this.engine.world, [
      Bodies.rectangle(-wall / 2, height / 2, wall, height + 2 * wall, { isStatic: true }),
      Bodies.rectangle(width + wall / 2, height / 2, wall, height + 2 * wall, { isStatic: true }),
      this.floor,
      Bodies.rectangle(width / 2, -wall / 2, width, wall, { isStatic: true }),
    ]);
    this.state = {
      rng: seed >>> 0, clock: 0, serial: 0, current: '', next: '', bag: [],
      ordinaryQueued: 0, sinceSpecial: 0, x: width / 2, readyAt: 0, dangerSince: null,
      lastMerge: null, combo: 0,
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

  private random() {
    this.state.rng = (Math.imul(this.state.rng, 1664525) + 1013904223) >>> 0;
    return this.state.rng / 4294967296;
  }

  private roll() {
    const state = this.state;
    if (this.route.specialId && state.ordinaryQueued >= drop.specialWarmup &&
        state.sinceSpecial >= drop.specialInterval && this.random() < drop.specialChance) {
      state.sinceSpecial = 0;
      return this.route.specialId;
    }
    if (!state.bag.length) {
      state.bag = baseIds(this.route).flatMap(id => Array<string>(drop.spawnCopies).fill(id));
      for (let index = state.bag.length - 1; index > 0; index--) {
        const other = Math.floor(this.random() * (index + 1));
        [state.bag[index], state.bag[other]] = [state.bag[other], state.bag[index]];
      }
    }
    state.ordinaryQueued++;
    state.sinceSpecial++;
    return state.bag.pop()!;
  }

  private add(piece: Piece) {
    const { x, y } = piece.position;
    const r = radius(piece.variantId);
    const options = { friction: drop.friction, restitution: drop.restitution, frictionAir: 0.015 };
    const contour = release && readyForRelease(piece.variantId) ? colliders[piece.variantId] : undefined;
    const body = contour
      ? Bodies.fromVertices(x, y, [contour.hull.map(([vx, vy]) => ({ x: vx * r, y: vy * r }))], options)
      : Bodies.circle(x, y, r, options, 48);
    Body.setAngle(body, piece.angle);
    Body.setVelocity(body, piece.velocity);
    Body.setAngularVelocity(body, piece.angularVelocity);
    this.pieces.set(body, piece);
    Composite.add(this.engine.world, body);
  }

  private remove(body: Matter.Body) {
    this.pieces.delete(body);
    Composite.remove(this.engine.world, body);
  }

  private spawn(variantId: string, x: number, y: number, settled: boolean, velocity = { x: 0, y: 0 }) {
    const r = radius(variantId);
    const id = ++this.state.serial;
    this.add({
      id, variantId, born: this.state.clock, settled,
      position: { x: clamp(x, r, drop.width - r), y: clamp(y, r, drop.height - r) },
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
    const variantId = this.state.current;
    const id = this.spawn(variantId, this.aimX(), drop.spawnY, false);
    this.state.current = this.state.next;
    this.state.next = this.roll();
    this.state.readyAt = this.state.clock + drop.dropCooldown;
    this.notify(byVariant.get(variantId)!.tier === 1 ? [{
      type: 'base_used', spiritId: variantId, objectId: String(id),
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
    const contacts = this.contacts.map(({ bodyA, bodyB }) => {
      const ids = [this.pieces.get(bodyA)?.id ?? 0, this.pieces.get(bodyB)?.id ?? 0];
      return { bodyA, bodyB, low: Math.min(...ids), high: Math.max(...ids) };
    }).sort((a, b) => a.low - b.low || a.high - b.high);
    this.contacts = [];
    for (const { bodyA, bodyB } of contacts) {
      for (const body of [bodyA, bodyB]) {
        const piece = this.pieces.get(body);
        if (piece && Math.abs(body.velocity.y) < 1.5) piece.settled = true;
      }
    }
    // Resolve the special's first eligible contact before merges from the same step.
    for (const { bodyA, bodyB } of contacts) {
      this.tryBlast(bodyA, bodyB, events, bursts);
      this.tryBlast(bodyB, bodyA, events, bursts);
    }
    for (const { bodyA, bodyB } of contacts) this.tryMerge(bodyA, bodyB, events, bursts);

    const overflowing = [...this.pieces].some(([body, piece]) =>
      (piece.settled || this.state.clock - piece.born >= drop.fallGrace) &&
      body.position.y - radius(piece.variantId) < drop.dangerY);
    this.state.dangerSince = overflowing ? this.state.dangerSince ?? this.state.clock : null;
    if (this.state.dangerSince !== null && this.state.clock - this.state.dangerSince >= drop.overflowGrace) {
      this.ended = true;
      this.pause();
      events.push({ type: 'session_finished', reason: 'overflow', elapsed: this.state.clock });
    }
    if (events.length) this.notify(events, bursts[0]);
    for (const burst of bursts.slice(1)) this.notify([], burst);
  }

  private tryBlast(body: Matter.Body, other: Matter.Body, events: EventPayload[], bursts: Burst[]) {
    const piece = this.pieces.get(body);
    if (!piece || piece.variantId !== this.route.specialId) return;
    const target = this.pieces.get(other);
    if (other !== this.floor && (!target || target.variantId === this.route.specialId || !target.settled)) return;
    const { x, y } = body.position;
    const reach = 2 * radius(piece.variantId) * drop.blastDiameterFactor;
    this.remove(body);
    for (const [victim, data] of this.pieces) {
      if (data.variantId !== this.route.specialId &&
          Math.hypot(victim.position.x - x, victim.position.y - y) <= reach) this.remove(victim);
    }
    events.push({ type: 'special_used', spiritId: piece.variantId, objectId: String(piece.id) });
    bursts.push({ x, y, from: piece.variantId, to: null, sources: [], xp: 0, blast: true });
  }

  private tryMerge(bodyA: Matter.Body, bodyB: Matter.Body, events: EventPayload[], bursts: Burst[]) {
    const a = this.pieces.get(bodyA);
    const b = this.pieces.get(bodyB);
    if (!a || !b || a.variantId !== b.variantId) return;
    const from = byVariant.get(a.variantId)!;
    if (from.tier === null || (!from.nextId && !drop.vanishFinalPair)) return;
    const to = from.nextId ? byVariant.get(from.nextId)! : null;
    const sources = [{ ...bodyA.position }, { ...bodyB.position }];
    const mass = bodyA.mass + bodyB.mass;
    const average = (a: Vector, b: Vector) => ({
      x: (a.x * bodyA.mass + b.x * bodyB.mass) / mass,
      y: (a.y * bodyA.mass + b.y * bodyB.mass) / mass,
    });
    const { x, y } = average(bodyA.position, bodyB.position);
    const velocity = average(bodyA.velocity, bodyB.velocity);
    this.remove(bodyA);
    this.remove(bodyB);
    if (to) {
      const position = this.mergePosition(to.id, x, y);
      this.spawn(to.id, position.x, position.y, true, { x: clamp(velocity.x, -3, 3), y: clamp(velocity.y, -3, 3) });
    }
    const last = this.state.lastMerge;
    const combo = last !== null && this.state.clock - last <= drop.comboWindow ? this.state.combo + 1 : 1;
    this.state.combo = combo;
    this.state.lastMerge = this.state.clock;
    const tier = to?.tier ?? from.tier;
    const payload = { sourceId: from.id, spiritId: to?.id ?? from.id, tier, combo, consumedIds: [String(a.id), String(b.id)] };
    events.push(to ? { type: 'spirit_created', origin: 'merge', ...payload } : { type: 'max_cleared', ...payload });
    bursts.push({ x, y, from: from.id, to: to?.id ?? null, sources, xp: reward(tier, !to).xp });
  }

  private mergePosition(id: string, x: number, y: number) {
    const r = radius(id);
    // Keep the result near the center of mass. Try nearby positions to avoid deep penetration.
    const options = [[0, 0], [0, -0.5], [-0.5, 0], [0.5, 0], [0, 0.5], [0, -1]];
    let best = { x, y };
    let lowest = Infinity;
    for (const [dx, dy] of options) {
      const candidate = { x: clamp(x + dx * r, r, drop.width - r), y: clamp(y + dy * r, r, drop.height - r) };
      let penetration = 0;
      for (const [body, piece] of this.pieces) {
        const distance = Math.hypot(body.position.x - candidate.x, body.position.y - candidate.y);
        penetration += Math.max(0, r + radius(piece.variantId) - distance) ** 2;
      }
      if (penetration < lowest) {
        best = candidate;
        lowest = penetration;
      }
      if (lowest === 0) break;
    }
    return best;
  }

  serialize(): DropSnapshot {
    return { ...this.state, bag: [...this.state.bag], pieces: [...this.pieces].map(([body, piece]) => ({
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
