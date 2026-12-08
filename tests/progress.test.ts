import { expect, it } from 'vitest';
import type { GameEvent } from '../src/core/contracts';
import { dropPools } from '../src/modes/drop/config';
import { DropController } from '../src/modes/drop/controller';
import { beginDrop, hasSeason, newSave, reduceEvent } from '../src/progression/save';
import { readBackup, validateSave } from '../src/storage/validation';

const route = dropPools[0];
const water = 'c7s3:water:base';
const gold = 'c7s3:water:gold';
function setup() {
  const save = newSave();
  const session = beginDrop(save, route, 0, new DropController(route, 0, () => {}).serialize());
  const key = { sessionId: session.id, seq: 1, routeId: route.id, seasonId: route.season };
  return { save, session, key };
}

it('opens MATCH at exactly 10k XP and rejects replay and closed sessions', () => {
  const { save, session, key } = setup();
  save.seasonProgress.c7s3 = { xp: 9959, bestScore: 0, completed: false, routeRecords: {} };
  const event = { ...key, type: 'spirit_created', origin: 'merge', spiritId: gold,
    sourceId: water, tier: 2, combo: 1, consumedIds: ['1', '2'] } satisfies GameEvent;
  expect(reduceEvent(save, event)).toBe(true);
  expect(save.seasonProgress.c7s3.xp).toBe(9999);
  expect(hasSeason(save, 'c7s4')).toBe(false);
  expect(reduceEvent(save, event)).toBe(false);
  save.seasonProgress.c7s3.xp = 9960;
  expect(reduceEvent(save, { ...event, seq: 2, consumedIds: ['3', '4'] })).toBe(true);
  expect(hasSeason(save, 'c7s4')).toBe(true);
  expect(session.stats.score).toBe(20);
  expect(reduceEvent(save, { ...key, seq: 3, type: 'session_finished', reason: 'exit', elapsed: 900 })).toBe(true);
  expect(reduceEvent(save, { ...event, seq: 4 })).toBe(false);
  expect(save.collectedIds).toEqual([gold]);
});

it('collects Base on use and Peanut only on activation without awarding XP', () => {
  const { save, key } = setup();
  expect(save.collectedIds).toEqual([]);
  reduceEvent(save, { ...key, type: 'base_used', spiritId: water, objectId: '1' });
  reduceEvent(save, { ...key, seq: 2, type: 'special_used', spiritId: 'c7s3:burnt-peanut:base', objectId: '2' });
  expect(save.collectedIds).toEqual([water, 'c7s3:burnt-peanut:base']);
  expect(save.seasonProgress.c7s3.xp).toBe(0);
});

it('migrates old collection, score, settings, and garden and closes v1 DROP', () => {
  const { save } = setup();
  save.seasonProgress.c7s3 = { xp: 600, bestScore: 230, completed: false, routeRecords: {} };
  save.garden = { activePetId: water, petsById: { [water]: { name: 'Aqua' } }, decor: ['fern'], scene: 'forest' };
  const all = { createdCount: 400, unlockedVariants: ['base', 'gold', 'unknown'], unlockedAt: null };
  const old = { ...save, schemaVersion: 1, spiritProgress: { 'c7s3:water': all, 'c7s3:seed': all, 'old:spirit': all } };
  const migrated = validateSave(old);
  expect(migrated.collectedIds).toEqual([water, gold]);
  expect(migrated.legacy.spiritProgress['old:spirit']).toEqual(all);
  expect(migrated.legacy.dropBestScore).toBe(230);
  expect(migrated.seasonProgress.c7s3).toMatchObject({ xp: 600, bestScore: 0 });
  expect(migrated.garden).toEqual(save.garden);
  expect(migrated.activeSession).toBeNull();
  expect(migrated.migrationNotice).toContain('DROP v1');
  expect(readBackup(JSON.stringify(migrated))).toEqual(migrated);
});

it('validates backup versions and rejects out-of-pool pieces', () => {
  const { save } = setup();
  expect(readBackup(JSON.stringify(save))).toEqual(save);
  expect(() => validateSave({ ...save, schemaVersion: 3 })).toThrow(/версия/);
  save.activeSession!.board.next = 'c7s3:seed:base';
  expect(() => validateSave(save)).toThrow(/повреждены/);
});
