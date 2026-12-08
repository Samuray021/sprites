import { byRoute, drop } from '../content/catalog';
import type { DropSnapshot } from '../modes/drop/controller';
import type { RecordEntry, SaveV1 } from '../progression/save';

type Dict = Record<string, unknown>;
const object = (value: unknown): value is Dict => !!value && typeof value === 'object' && !Array.isArray(value);
const number = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const integer = (value: unknown, max?: number): value is number => number(value, 0, max) && Number.isInteger(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 256;
const strings = (value: unknown, max = 1000): value is string[] => Array.isArray(value) && value.length <= max && value.every(text);
const date = (value: unknown) => text(value) && Number.isFinite(Date.parse(value));
const flag = (value: unknown) => typeof value === 'boolean';
const map = (value: unknown, check: (entry: unknown) => boolean) => object(value) &&
  Object.keys(value).length <= 1000 && Object.entries(value).every(([key, entry]) =>
    text(key) && !['__proto__', 'prototype', 'constructor'].includes(key) && check(entry));
const record = (value: unknown): value is RecordEntry => object(value) &&
  integer(value.score) && integer(value.games) && integer(value.maxTier, 32) &&
  number(value.elapsed) && integer(value.clears);
const vector = (value: unknown, minX: number, maxX: number, minY: number, maxY: number) =>
  object(value) && number(value.x, minX, maxX) && number(value.y, minY, maxY);
const timestamp = (value: unknown, clock: number) => value === null || number(value, 0, clock);

function board(value: unknown, spawnTiers: number[], maxTier: number): value is DropSnapshot {
  if (!object(value) || !integer(value.rng, 0xffffffff) || !number(value.clock) || !integer(value.serial) ||
      !integer(value.current) || !spawnTiers.includes(value.current) || !integer(value.next) ||
      !spawnTiers.includes(value.next) || !number(value.x, 0, drop.width) ||
      !number(value.readyAt, 0, value.clock + drop.dropCooldown) || !timestamp(value.dangerSince, value.clock) ||
      !timestamp(value.lastMerge, value.clock) || !integer(value.combo) ||
      !Array.isArray(value.pieces) || value.pieces.length > 300) return false;
  const ids = new Set<number>();
  const { serial, clock } = value;
  return value.pieces.every((piece: unknown) => {
    if (!object(piece) || !integer(piece.id, serial) || piece.id === 0 || ids.has(piece.id) ||
        !integer(piece.tier, maxTier) || piece.tier === 0 || !number(piece.born, 0, clock) ||
        !number(piece.mergeAt, piece.born, clock + drop.mergeImmunity) || !flag(piece.settled) ||
        !vector(piece.position, -30, drop.width + 30, -30, drop.height + 30) ||
        !vector(piece.velocity, -120, 120, -120, 120) || !number(piece.angle, -1e8, 1e8) ||
        !number(piece.angularVelocity, -120, 120)) return false;
    ids.add(piece.id);
    return true;
  });
}

function active(value: unknown) {
  if (value === null) return true;
  if (!object(value) || value.mode !== 'drop' || !text(value.id) || !text(value.routeId) ||
      !integer(value.seed, 0xffffffff) || !integer(value.lastEventSeq) ||
      !['running', 'paused'].includes(String(value.status))) return false;
  const route = byRoute.get(value.routeId);
  const stats = value.stats;
  return !!route && route.season === 'c7s3' && route.season === value.seasonId &&
    object(stats) && integer(stats.xp) && integer(stats.created) && strings(stats.unlocks) && record(stats) &&
    board(value.board, route.spawnTiers, route.chain.length);
}

export function validateSave(value: unknown): SaveV1 {
  if (!object(value) || value.schemaVersion !== 1) throw new Error('Неподдерживаемая версия сохранения');
  const { settings, garden } = value;
  if (!integer(value.revision) || !date(value.createdAt) || !date(value.updatedAt) || !text(value.profileId) ||
      !object(settings) || !flag(settings.mute) || !flag(settings.reducedMotion) ||
      !number(settings.volume, 0, 1) || !number(settings.music, 0, 1) || !number(settings.effects, 0, 1) ||
      !['low', 'normal', 'high'].includes(String(settings.quality)) ||
      !map(value.seasonProgress, item => object(item) && integer(item.xp) && integer(item.bestScore) &&
        flag(item.completed) && map(item.routeRecords, record)) ||
      !map(value.spiritProgress, item => object(item) && integer(item.createdCount) &&
        strings(item.unlockedVariants) && (item.unlockedAt === null || date(item.unlockedAt))) ||
      !strings(value.achievements) || !strings(value.completedSessions, 128) || !active(value.activeSession) ||
      !object(garden) || !(garden.activePetId === null || text(garden.activePetId)) ||
      !map(garden.petsById, object) || !strings(garden.decor) || !text(garden.scene)) {
    throw new Error('Данные сохранения повреждены');
  }
  // Unknown catalog keys stay in their original maps for future catalog migrations.
  return value as SaveV1 & Dict;
}

export function readBackup(source: string) {
  if (source.length > 2_000_000) throw new Error('Файл сохранения слишком большой');
  return validateSave(JSON.parse(source));
}
