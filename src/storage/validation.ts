import { byVariant, catalogVersion } from '../content/catalog';
import { baseIds, byPool, drop, inPool, makePools, type DropPool } from '../modes/drop/config';
import type { DropSnapshot } from '../modes/drop/controller';
import type { RecordEntry, SaveV2 } from '../progression/save';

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

function board(value: unknown, pool: DropPool): value is DropSnapshot {
  const bases = baseIds(pool);
  const queued = (id: unknown) => text(id) && (bases.includes(id) || id === pool.specialId);
  if (!object(value) || !integer(value.rng, 0xffffffff) || !number(value.clock) || !integer(value.serial) ||
      !queued(value.current) || !queued(value.next) || !number(value.x, 0, drop.width) ||
      !strings(value.bag, drop.spawnCopies * bases.length) || !value.bag.every(id => bases.includes(id)) ||
      !integer(value.ordinaryQueued) || !integer(value.sinceSpecial, value.ordinaryQueued) ||
      !number(value.readyAt, 0, value.clock + drop.dropCooldown) || !timestamp(value.dangerSince, value.clock) ||
      !timestamp(value.lastMerge, value.clock) || !integer(value.combo) ||
      !Array.isArray(value.pieces) || value.pieces.length > 1500) return false;
  const ids = new Set<number>();
  const { serial, clock } = value;
  return value.pieces.every((piece: unknown) => {
    if (!object(piece) || !integer(piece.id, serial) || piece.id === 0 || ids.has(piece.id) ||
        !text(piece.variantId) || !inPool(pool, piece.variantId) || !number(piece.born, 0, clock) ||
        !flag(piece.settled) ||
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
  const route = makePools(false).find(pool => pool.id === value.routeId);
  const stats = value.stats;
  return !!route && route.season === 'c7s3' && route.season === value.seasonId &&
    object(stats) && integer(stats.xp) && integer(stats.created) && strings(stats.unlocks) && record(stats) &&
    board(value.board, route);
}

const spiritProgress = (value: unknown) => map(value, item =>
  object(item) && integer(item.createdCount) && strings(item.unlockedVariants) &&
  (item.unlockedAt === null || date(item.unlockedAt)));

export function validateSave(value: unknown): SaveV2 {
  if (!object(value) || (value.schemaVersion !== 1 && value.schemaVersion !== 2)) {
    throw new Error('Неподдерживаемая версия сохранения');
  }
  const { settings, garden } = value;
  if (!integer(value.revision) || !date(value.createdAt) || !date(value.updatedAt) || !text(value.profileId) ||
      !object(settings) || !flag(settings.mute) || !flag(settings.reducedMotion) ||
      !number(settings.volume, 0, 1) || !number(settings.music, 0, 1) || !number(settings.effects, 0, 1) ||
      !['low', 'normal', 'high'].includes(String(settings.quality)) ||
      !map(value.seasonProgress, item => object(item) && integer(item.xp) && integer(item.bestScore) &&
        flag(item.completed) && map(item.routeRecords, record)) ||
      !strings(value.achievements) || !strings(value.completedSessions, 128) ||
      !object(garden) || !(garden.activePetId === null || text(garden.activePetId)) ||
      !map(garden.petsById, object) || !strings(garden.decor) || !text(garden.scene)) {
    throw new Error('Данные сохранения повреждены');
  }
  if (value.schemaVersion === 1) {
    if (!spiritProgress(value.spiritProgress) || !(value.activeSession === null || object(value.activeSession))) {
      throw new Error('Данные сохранения повреждены');
    }
    const { spiritProgress: previous, activeSession: session, ...common } = value;
    const save = common as unknown as SaveV2;
    const legacy = previous as SaveV2['legacy']['spiritProgress'];
    const progress = save.seasonProgress.c7s3;
    const collected = Object.entries(legacy).flatMap(([familyId, item]) =>
      item.unlockedVariants.map(variant => familyId + ':' + variant).filter(id => byVariant.has(id)));
    const legacyDrop = {
      spiritProgress: legacy, dropBestScore: progress?.bestScore ?? 0,
      dropRouteRecords: progress?.routeRecords ?? {},
    };
    if (progress) save.seasonProgress = {
      ...save.seasonProgress, c7s3: { ...progress, bestScore: 0, routeRecords: {} },
    };
    return {
      ...save, schemaVersion: 2, catalogVersion, collectedIds: [...new Set(collected)], legacy: legacyDrop,
      settings: { ...save.settings, visualEffects: true }, activeSession: null,
      completedSessions: object(session) && text(session.id)
        ? [...new Set([...save.completedSessions, session.id])].slice(-128) : save.completedSessions,
      migrationNotice: session ? 'Партия DROP v1 завершена при обновлении. XP, коллекция и старый рекорд сохранены.' : null,
    };
  }
  const legacy = value.legacy;
  if (value.catalogVersion !== catalogVersion || !flag(settings.visualEffects) ||
      !strings(value.collectedIds) || !object(legacy) || !spiritProgress(legacy.spiritProgress) ||
      !integer(legacy.dropBestScore) || !map(legacy.dropRouteRecords, record) ||
      !(value.migrationNotice === null || text(value.migrationNotice)) || !active(value.activeSession)) {
    throw new Error('Данные сохранения повреждены');
  }
  const save = value as SaveV2 & Dict;
  const session = save.activeSession;
  if (session) {
    const route = byPool.get(session.routeId);
    const ids = [session.board.current, session.board.next, ...session.board.bag,
      ...session.board.pieces.map(piece => piece.variantId)];
    if (!route || !ids.every(id => inPool(route, id))) return {
      ...save, activeSession: null,
      migrationNotice: 'Партия завершена: её ветки недоступны в этой сборке. Прогресс сохранён.',
    };
  }
  return save;
}

export function readBackup(source: string) {
  if (source.length > 2_000_000) throw new Error('Файл сохранения слишком большой');
  return validateSave(JSON.parse(source));
}
