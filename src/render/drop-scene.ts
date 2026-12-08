import { Application, Assets, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { byFamily, byVariant } from '../content/catalog';
import { colliders, drop, radius, release, type DropPool } from '../modes/drop/config';
import { type Burst, type DropController } from '../modes/drop/controller';
import type { Settings } from '../progression/save';

import { formColor } from './palette';

const hex = (color: number) => '#' + color.toString(16);
const effects = {
  soft: 'ring', water: 'bubble', fire: 'spark', nature: 'leaf', wind: 'arc', cosmic: 'star',
} as Record<string, string>;

type Animation = Burst & { at: number; label: Text };

export class DropScene {
  private app = new Application();
  private background = new Graphics();
  private field = new Graphics();
  private pieces = new Graphics();
  private particles = new Graphics();
  private portraits = new Container();
  private textures = new Map<string, Texture>();
  private views: Sprite[] = [];
  private labels = new Container();
  private animations: Animation[] = [];

  async mount(element: HTMLElement, settings: Settings, pool: DropPool) {
    await this.app.init({
      width: drop.width, height: drop.height, autoStart: false, preference: 'webgl',
      resolution: settings.quality === 'low' ? 1 : Math.min(devicePixelRatio, 2),
      autoDensity: true, antialias: settings.quality !== 'low', backgroundAlpha: 0,
    });
    if (release) {
      const ids = pool.families.flatMap(id => byFamily.get(id)!.variants.map(form => form.id));
      if (pool.specialId) ids.push(pool.specialId);
      try {
        await Promise.all(ids.map(async id => {
          const path = '/' + byVariant.get(id)!.runtime.replace(/^public\//, '');
          this.textures.set(id, await Assets.load<Texture>(path));
        }));
      } catch (error) {
        this.app.destroy({ removeView: true }, { children: true });
        throw error;
      }
    }
    const { width, height, dangerY } = drop;
    this.background.rect(0, 0, width, dangerY).fill({ color: 0x9ca6be, alpha: 0.045 });
    for (let y = dangerY + 27; y < height; y += 24) {
      for (let x = 16; x < width; x += 24) {
        this.background.circle(x, y, 0.9);
      }
    }
    this.background.fill({ color: 0xdae4fc, alpha: 0.15 });
    this.app.stage.addChild(this.background, this.field, this.pieces, this.portraits, this.particles, this.labels);
    this.app.canvas.setAttribute('aria-hidden', 'true');
    element.prepend(this.app.canvas);
  }

  private token(g: Graphics, x: number, y: number, id: string, scale = 1, alpha = 1, angle = 0) {
    const form = byVariant.get(id)!;
    const r = radius(id) * scale;
    const texture = this.textures.get(id);
    if (texture) {
      const sprite = new Sprite(texture);
      const collider = colliders[id]!;
      sprite.anchor.set(...collider.pivot);
      sprite.position.set(x, y);
      sprite.scale.set(r / collider.radiusPx);
      sprite.rotation = angle;
      sprite.alpha = alpha;
      this.portraits.addChild(sprite);
      this.views.push(sprite);
      return;
    }
    const color = formColor(id);
    g.circle(x, y, r).fill({ color, alpha: alpha * 0.96 })
      .stroke({ color: 0xfff8ea, width: 1.25, alpha: alpha * 0.78 });
    if (form.tier === null) {
      g.moveTo(x - r / 2, y).lineTo(x + r / 2, y).moveTo(x, y - r / 2).lineTo(x, y + r / 2)
        .stroke({ color: 0x152436, width: 2, alpha });
      return;
    }
    g.circle(x - r * 0.29, y - r * 0.33, r * 0.34).fill({ color: 0xffffff, alpha: alpha * 0.23 });
    for (let i = 0; i < form.tier; i++) {
      const direction = angle - Math.PI / 2 + i * Math.PI * 2 / form.tier;
      const offset = form.tier === 1 ? 0 : r * 0.39;
      g.circle(x + Math.cos(direction) * offset, y + Math.sin(direction) * offset, Math.max(1.7, r * 0.09))
        .fill({ color: 0x152436, alpha: alpha * 0.88 });
    }
  }

  burst(effect: Burst, clock: number) {
    if (this.animations.length >= 10) this.animations.shift()?.label.destroy();
    const label = new Text({ text: effect.blast ? 'Взрыв' : '+' + effect.xp + ' XP', style: {
      fontFamily: 'system-ui', fontSize: 17, fontWeight: '700', fill: hex(formColor(effect.to ?? effect.from)),
    } });
    label.anchor.set(0.5);
    this.labels.addChild(label);
    this.animations.push({ ...effect, at: clock, label });
  }

  draw(game: DropController, settings: Settings) {
    const { width, height, dangerY, spawnY } = drop;
    const { dangerSince, clock, current } = game.view;
    const aim = game.aimX();
    const warning = dangerSince !== null;
    this.field.clear();
    for (let x = 0; x < width; x += 13) {
      this.field.moveTo(x, dangerY).lineTo(x + 7, dangerY)
        .stroke({ color: warning ? 0xff937d : 0x8e9bb1, width: warning ? 3 : 1, alpha: 0.8 });
    }
    this.field.moveTo(aim, spawnY).lineTo(aim, height).stroke({ color: formColor(current), width: 1, alpha: 0.25 });
    if (warning) {
      const fraction = Math.min(1, (clock - dangerSince) / drop.overflowGrace);
      this.field.rect(0, dangerY + 3, width * fraction, 3).fill(0xff937d);
    }
    for (const sprite of this.views) sprite.destroy();
    this.views = [];
    this.pieces.clear();
    this.token(this.pieces, aim, spawnY, current, 1, game.canDrop ? 0.94 : 0.4);
    for (const { body, piece } of game.bodies()) {
      const age = clock - piece.born;
      const scale = settings.reducedMotion || !piece.settled ? 1 :
        Math.min(1, 0.72 + age / 220);
      this.token(this.pieces, body.position.x, body.position.y, piece.variantId, scale, 1, body.angle);
    }
    this.particles.clear();
    this.animations = this.animations.filter(animation => {
      const age = clock - animation.at;
      const life = animation.to === null ? 600 : 440;
      if (age >= life) {
        animation.label.destroy();
        return false;
      }
      this.drawBurst(animation, age / life, settings);
      return true;
    });
    this.app.render();
  }

  private drawBurst(animation: Animation, t: number, settings: Settings) {
    const { x, y, from, to, sources, label } = animation;
    const color = formColor(to ?? from);
    label.position.set(Math.max(40, Math.min(drop.width - 40, x)), Math.max(30, y - 25 - (settings.reducedMotion ? 0 : 32 * t)));
    label.alpha = 1 - t ** 3;
    const g = this.particles;
    if (settings.reducedMotion) {
      g.circle(x, y, 6).fill({ color, alpha: 1 - t });
      return;
    }
    if (animation.blast) {
      const reach = 2 * radius(from) * drop.blastDiameterFactor;
      if (t < 0.25) g.circle(x, y, reach * t).fill({ color, alpha: 0.3 * (1 - 4 * t) });
      g.circle(x, y, Math.max(1, reach * t)).stroke({ color, alpha: 1 - t, width: 4 });
      return;
    }
    const distance = radius(to ?? from) * (0.65 + 1.3 * t);
    g.circle(x, y, distance).stroke({ color, alpha: (1 - t) * 0.8, width: to === null ? 4 : 2 });
    if (t < 0.45) {
      for (const source of sources) {
        this.token(g, source.x + (x - source.x) * t * 2, source.y + (y - source.y) * t * 2,
          from, 1 - t, (1 - t * 2) * 0.6);
      }
    }
    const count = settings.quality === 'high' ? 20 : settings.quality === 'low' ? 7 : 12;
    const profiles: Record<string, string> = drop.assetProfiles;
    const outgoing = effects[profiles[byVariant.get(from)!.family.familyId]];
    const incoming = effects[profiles[byVariant.get(to ?? from)!.family.familyId]];
    for (let index = 0; index < count; index++) {
      const shape = index % 2 ? outgoing : incoming;
      const angle = index * Math.PI * 2 / count + (shape === 'arc' ? t * 2 : 0);
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance - t * 12;
      const style = { color: index % 2 ? formColor(from) : color, alpha: 1 - t };
      if (shape === 'leaf') g.ellipse(px, py, 5, 2.5).fill(style);
      else if (shape === 'spark' || shape === 'star') {
        g.moveTo(px - 4, py).lineTo(px + 4, py).moveTo(px, py - 4).lineTo(px, py + 4).stroke({ ...style, width: 1.5 });
      } else if (shape === 'bubble' || shape === 'ring') g.circle(px, py, 3.5).stroke({ ...style, width: 1.5 });
      else g.ellipse(px, py, 5, 2.5).stroke({ ...style, width: 1.5 });
    }
  }

  dispose() {
    this.app.destroy({ removeView: true }, { children: true });
    this.animations = [];
  }
}
