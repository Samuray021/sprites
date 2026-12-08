import { byVariant, catalogVersion, seasons } from '../content/catalog';
import { byPool, drop, inPool, reward, type DropPool } from '../modes/drop/config';
import type { GameEvent } from '../core/contracts';
import type { DropSnapshot } from '../modes/drop/controller';

export type RecordEntry = { score: number; games: number; maxTier: number; elapsed: number; clears: number };
export type SeasonProgress = { xp: number; bestScore: number; completed: boolean; routeRecords: Record<string, RecordEntry> };
export type SpiritProgress = { createdCount: number; unlockedVariants: string[]; unlockedAt: string | null };
export type Settings = { volume: number; music: number; effects: number; mute: boolean; visualEffects: boolean; reducedMotion: boolean; quality: 'low' | 'normal' | 'high' };
export type ActiveSession = {
  id: string; mode: 'drop'; seasonId: string; routeId: string; seed: number;
  lastEventSeq: number; status: 'running' | 'paused'; board: DropSnapshot;
  stats: RecordEntry & { xp: number; created: number; unlocks: string[] };
};
export type SaveV2 = {
  schemaVersion: 2; catalogVersion: number; revision: number; createdAt: string; updatedAt: string; profileId: string;
  settings: Settings; seasonProgress: Record<string, SeasonProgress>; collectedIds: string[];
  legacy: { spiritProgress: Record<string, SpiritProgress>; dropBestScore: number; dropRouteRecords: Record<string, RecordEntry> };
  migrationNotice: string | null;
  achievements: string[]; garden: { activePetId: string | null; petsById: Record<string, unknown>; decor: string[]; scene: string };
  activeSession: ActiveSession | null; completedSessions: string[];
};

export const emptyRecord = (): RecordEntry => ({ score: 0, games: 0, maxTier: 0, elapsed: 0, clears: 0 });
export function newSave(): SaveV2 {
  const now = new Date().toISOString();
  return {
    schemaVersion: 2, catalogVersion, revision: 0, createdAt: now, updatedAt: now, profileId: crypto.randomUUID(),
    settings: { volume: 0.7, music: 0.6, effects: 0.8, mute: false, visualEffects: true,
      reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, quality: 'normal' },
    seasonProgress: {}, collectedIds: [], achievements: [],
    legacy: { spiritProgress: {}, dropBestScore: 0, dropRouteRecords: {} }, migrationNotice: null,
    garden: { activePetId: null, petsById: {}, decor: [], scene: 'forest' },
    activeSession: null, completedSessions: [],
  };
}

export const hasSeason = (save: SaveV2, id: string) => {
  const index = seasons.findIndex(season => season.id === id);
  return index === 0 || (index > 0 && !!save.seasonProgress[seasons[index - 1].id]?.completed);
};

export function beginDrop(save: SaveV2, route: DropPool, seed: number, board: DropSnapshot): ActiveSession {
  if (save.activeSession || route.season !== seasons[0].id) throw new Error('Нельзя открыть новую партию');
  const session: ActiveSession = {
    id: crypto.randomUUID(), mode: 'drop', seasonId: route.season, routeId: route.id, seed,
    lastEventSeq: 0, status: 'running', board, stats: { ...emptyRecord(), xp: 0, created: 0, unlocks: [] },
  };
  save.activeSession = session;
  return session;
}

export function reduceEvent(save: SaveV2, event: GameEvent): boolean {
  const session = save.activeSession;
  if (!session || event.sessionId !== session.id || event.seq !== session.lastEventSeq + 1 ||
      event.routeId !== session.routeId || event.seasonId !== session.seasonId) return false;
  const route = byPool.get(event.routeId);
  const season = seasons.find(item => item.id === event.seasonId);
  if (!route || !season) return false;
  const stats = session.stats;
  let xp = 0;
  let points = 0;
  let collected: string | undefined;
  if (event.type === 'base_used' || event.type === 'special_used') {
    const form = byVariant.get(event.spiritId);
    if (!form || !inPool(route, form.id) || !event.objectId ||
        (event.type === 'base_used' ? form.tier !== 1 : form.id !== route.specialId)) return false;
    collected = form.id;
  }
  if (event.type === 'spirit_created' || event.type === 'max_cleared') {
    const source = byVariant.get(event.sourceId);
    const form = byVariant.get(event.spiritId);
    if (!source || !form || source.tier === null || !inPool(route, source.id) || form.tier !== event.tier ||
        event.consumedIds.length !== season.mergeArity || new Set(event.consumedIds).size !== season.mergeArity) return false;
    const final = event.type === 'max_cleared';
    if (final) {
      if (!drop.vanishFinalPair || source.nextId || form.id !== source.id) return false;
      stats.clears++;
    } else {
      if (event.origin !== 'merge' || source.nextId !== form.id) return false;
      collected = form.id;
      stats.created++;
    }
    stats.maxTier = Math.max(stats.maxTier, event.tier);
    ({ xp, points } = reward(event.tier, final));
  }
  if (event.type === 'score_changed') {
    if (!Number.isSafeInteger(event.points) || event.points < 0) return false;
    points = event.points;
  }
  if (event.type === 'pet_interaction') return false;
  if (event.type === 'session_finished' && (!Number.isFinite(event.elapsed) || event.elapsed < 0)) return false;
  if (collected && !save.collectedIds.includes(collected)) {
    save.collectedIds.push(collected);
    stats.unlocks.push(byVariant.get(collected)!.catalogLabel);
  }
  session.lastEventSeq = event.seq;
  stats.score += points;
  stats.xp += xp;
  const progress = save.seasonProgress[season.id] ??= { xp: 0, bestScore: 0, completed: false, routeRecords: {} };
  progress.xp += xp;
  if (!progress.completed && progress.xp >= season.xpToComplete) {
    progress.completed = true;
    save.achievements.push('season:' + season.id);
    stats.unlocks.push('Сезон завершён');
  }
  progress.bestScore = Math.max(progress.bestScore, stats.score);
  const record = progress.routeRecords[route.id] ??= emptyRecord();
  record.score = Math.max(record.score, stats.score);
  record.maxTier = Math.max(record.maxTier, stats.maxTier);
  if (event.type === 'session_finished') {
    record.elapsed += event.elapsed;
    record.clears += stats.clears;
    record.games++;
    save.completedSessions = [...save.completedSessions.slice(-127), session.id];
    save.activeSession = null;
  }
  return true;
}
