import { expect, it } from 'vitest';
import { dropRoutes } from '../src/content/catalog';
import type { GameEvent } from '../src/core/contracts';
import { DropController } from '../src/modes/drop/controller';
import { beginDrop, hasSeason, newSave, reduceEvent } from '../src/progression/save';
import { readBackup } from '../src/storage/validation';

const route = dropRoutes[0];
function setup() {
  const save = newSave();
  const session = beginDrop(save, route, 0, new DropController(route, 0, () => {}).serialize());
  const key = { sessionId: session.id, seq: 1, routeId: route.id, seasonId: route.season };
  return { save, session, key };
}

it('opens MATCH at exactly 10k XP and rejects replay and closed sessions', () => {
  const { save, session, key } = setup();
  save.seasonProgress.c7s3 = { xp: 9960, bestScore: 0, completed: false, routeRecords: {} };
  const event: GameEvent = { ...key, type: 'spirit_created', origin: 'merge', spiritId: route.chain[1],
    tier: 2, combo: 1, consumedIds: ['1', '2'] };
  save.seasonProgress.c7s3.xp--;
  expect(reduceEvent(save, event)).toBe(true);
  expect(save.seasonProgress.c7s3.xp).toBe(9999);
  expect(hasSeason(save, 'c7s4')).toBe(false);
  expect(reduceEvent(save, event)).toBe(false);
  save.seasonProgress.c7s3.xp = 9960;
  expect(reduceEvent(save, { ...event, seq: 2, consumedIds: ['3', '4'] })).toBe(true);
  expect(hasSeason(save, 'c7s4')).toBe(true);
  expect(session.stats.score).toBe(160);
  expect(reduceEvent(save, { ...key, seq: 3, type: 'session_finished', reason: 'exit', elapsed: 900 })).toBe(true);
  expect(reduceEvent(save, { ...event, seq: 4 })).toBe(false);
  expect(save.spiritProgress[route.chain[1]].createdCount).toBe(2);
});

it('unlocks Seed only at the hundredth conscious use without granting XP', () => {
  const { save, key } = setup();
  const id = route.chain[0];
  save.spiritProgress[id] = { createdCount: 98, unlockedAt: null, unlockedVariants: [] };
  const event: GameEvent = { ...key, type: 'base_used', spiritId: id, objectId: '1' };
  reduceEvent(save, event);
  expect(save.spiritProgress[id].unlockedVariants).toEqual([]);
  reduceEvent(save, { ...event, seq: 2, objectId: '2' });
  expect(save.spiritProgress[id].unlockedVariants).toEqual(['base']);
  expect(save.seasonProgress.c7s3.xp).toBe(0);
});

it('validates backup versions and preserves unknown catalog keys', () => {
  const { save } = setup();
  save.spiritProgress['old:spirit'] = { createdCount: 10, unlockedAt: null, unlockedVariants: ['old-form'] };
  expect(readBackup(JSON.stringify(save))).toEqual(save);
  expect(() => readBackup(JSON.stringify({ ...save, schemaVersion: 2 }))).toThrow(/версия/);
  save.activeSession!.board.next = 9;
  expect(() => readBackup(JSON.stringify(save))).toThrow(/повреждены/);
});
