type Evolution = {
  spiritId: string;
  tier: number;
  consumedIds: readonly string[];
  combo: number;
  sourceId: string;
};

export type GameEvent = { sessionId: string; seq: number; seasonId: string; routeId: string } & (
  | { type: 'base_used'; spiritId: string; objectId: string }
  | { type: 'special_used'; spiritId: string; objectId: string }
  | ({ type: 'spirit_created'; origin: 'merge' | 'evolution' | 'center' } & Evolution)
  | ({ type: 'max_cleared' } & Evolution)
  | { type: 'score_changed'; points: number }
  | { type: 'session_finished'; reason: 'overflow' | 'exit' | 'complete'; elapsed: number }
  | { type: 'pet_interaction'; spiritId: string; action: string }
);

export type EventPayload = GameEvent extends infer E
  ? E extends GameEvent ? Omit<E, 'sessionId' | 'seq' | 'seasonId' | 'routeId'> : never
  : never;

export interface ModeController<Action, Snapshot> {
  start(): void;
  pause(): void;
  resume(): void;
  input(action: Action): void;
  update(dt: number): void;
  serialize(): Snapshot;
  dispose(): void;
}
