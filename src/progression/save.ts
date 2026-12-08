import { byRoute, bySpirit, drop, seasons, type Route } from '../content/catalog';
import type { GameEvent } from '../core/contracts';
import type { DropSnapshot } from '../modes/drop/controller';

export type RecordEntry = { score: number; games: number; maxTier: number; elapsed: number; clears: number };
export type SeasonProgress = { xp: number; bestScore: number; completed: boolean; routeRecords: Record<string, RecordEntry> };
export type SpiritProgress = { createdCount: number; unlockedVariants: string[]; unlockedAt: string | null };
export type Settings = { volume: number; music: number; effects: number; mute: boolean; reducedMotion: boolean; quality: 'low' | 'normal' | 'high' };
export type ActiveSession = {
  id: string; mode: 'drop'; seasonId: string; routeId: string; seed: number;
  lastEventSeq: number; status: 'running' | 'paused'; board: DropSnapshot;
  stats: RecordEntry & { xp: number; created: number; unlocks: string[] };
};
export type SaveV1 = {
  schemaVersion: 1; revision: number; createdAt: string; updatedAt: string; profileId: string;
  settings: Settings; seasonProgress: Record<string, SeasonProgress>; spiritProgress: Record<string, SpiritProgress>;
  achievements: string[]; garden: { activePetId: string | null; petsById: Record<string, unknown>; decor: string[]; scene: string };
  activeSession: ActiveSession | null; completedSessions: string[];
};

export const emptyRecord = (): RecordEntry => ({ score: 0, games: 0, maxTier: 0, elapsed: 0, clears: 0 });
export function newSave(): SaveV1 {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1, revision: 0, createdAt: now, updatedAt: now, profileId: crypto.randomUUID(),
    settings: { volume: 0.7, music: 0.6, effects: 0.8, mute: false,
      reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, quality: 'normal' },
    seasonProgress: {}, spiritProgress: {}, achievements: [],
    garden: { activePetId: null, petsById: {}, decor: [], scene: 'forest' },
    activeSession: null, completedSessions: [],
  };
}

export const hasSeason = (save: SaveV1, id: string) => {
  const index = seasons.findIndex(season => season.id === id);
  return index === 0 || (index > 0 && !!save.seasonProgress[seasons[index - 1].id]?.completed);
};

export function beginDrop(save: SaveV1, route: Route, seed: number, board: DropSnapshot): ActiveSession {
  if (save.activeSession || route.season !== seasons[0].id) throw new Error('Нельзя открыть новую партию');
  const session: ActiveSession = {
    id: crypto.randomUUID(), mode: 'drop', seasonId: route.season, routeId: route.id, seed,
    lastEventSeq: 0, status: 'running', board, stats: { ...emptyRecord(), xp: 0, created: 0, unlocks: [] },
  };
  save.activeSession = session;
  return session;
}

export function reduceEvent(save: SaveV1, event: GameEvent, now = new Date().toISOString()): boolean {
  const session = save.activeSession;
  if (!session || event.sessionId !== session.id || event.seq !== session.lastEventSeq + 1 ||
      event.routeId !== session.routeId || event.seasonId !== session.seasonId) return false;
  const route = byRoute.get(event.routeId);
  const season = seasons.find(item => item.id === event.seasonId);
  if (!route || !season) return false;
  const stats = session.stats;
  let xp = 0;
  let points = 0;
  let collected: string | undefined;
  if (event.type === 'base_used') {
    if (event.spiritId !== route.chain[0] || !event.objectId) return false;
    collected = event.spiritId;
  }
  if (event.type === 'spirit_created' || event.type === 'max_cleared') {
    if (!Number.isInteger(event.tier) || event.tier < 2 || route.chain[event.tier - 1] !== event.spiritId ||
        !Number.isInteger(event.combo) || event.combo < 1 ||
        event.consumedIds.length !== season.mergeArity || new Set(event.consumedIds).size !== season.mergeArity) return false;
    if (event.type === 'spirit_created') {
      xp = drop.createXpFactor * event.tier ** 2;
      collected = event.spiritId;
      stats.created++;
    } else {
      if (event.tier !== route.chain.length) return false;
      xp = drop.clearXpFactor * event.tier;
      stats.clears++;
    }
    stats.maxTier = Math.max(stats.maxTier, event.tier);
    points = Math.round(xp * drop.scoreFactor * Math.min(drop.comboCap, 1 + drop.comboIncrement * (event.combo - 1)));
  }
  if (event.type === 'score_changed') {
    if (!Number.isSafeInteger(event.points) || event.points < 0) return false;
    points = event.points;
  }
  if (event.type === 'pet_interaction') return false;
  if (event.type === 'session_finished' && (!Number.isFinite(event.elapsed) || event.elapsed < 0)) return false;
  if (collected) {
    const spirit = bySpirit.get(collected)!;
    const progress = save.spiritProgress[collected] ??= { createdCount: 0, unlockedAt: null, unlockedVariants: [] };
    progress.createdCount++;
    for (const [index, variant] of spirit.variants.entries()) {
      if (variant === 'out-of-time' || progress.unlockedVariants.includes(variant) ||
          progress.createdCount < spirit.unlockCreations + season.collectionStep * index) continue;
      progress.unlockedVariants.push(variant);
      if (variant === 'base') progress.unlockedAt ??= now;
      stats.unlocks.push(variant === 'base' ? spirit.name : spirit.name + ' · ' + variant);
    }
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
