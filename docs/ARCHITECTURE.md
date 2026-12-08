# Техническая архитектура

> Правила DROP, формат каталога, коллекция и миграция актуализированы в [ТЗ v2](CODEX_TZ.v2.md). Прежние разделы DROP ниже сохранены как история v1; описания остальных режимов действуют в рамках их этапов.


## Стек
Vite + TypeScript strict, PixiJS для рендера всех режимов, Matter.js только DROP, Howler.js аудио, HTML/CSS UI (доступность, адаптивность). Не использовать два параллельных рендера. IndexedDB (через небольшой адаптер) + PWA service worker; Vitest для чистой логики, Playwright для браузерного smoke. npm lockfile, Node LTS; стабильные совместимые версии агент проверяет и фиксирует. Локальный MVP без бэкенда и аккаунтов; при размещении для друзей — закрытый сервис с серверной аутентификацией и авторизацией всех страниц и файлов ассетов, включая manifest; не использовать публичный GitHub Pages или открытый Render Static Site для закрытого контента. Не размещать без согласования. Позже optional sync, не переписывая ядро.

## Предлагаемая структура
```
src/app/             router, shell, screens, settings, i18n
src/core/            session, rng, clock, event bus, contracts
src/progression/     reducer, collection, unlocks, score, achievements
src/storage/         IDB repository, migrations, backup, validation
src/render/          Pixi scene, asset registry, particles, tween, camera
src/audio/           Howler manager, unlock on gesture, music crossfade
src/modes/drop/      physics adapter, drop controller, merge resolver
src/modes/match/     board, match resolver, refill, move detection
src/modes/flow/      orbit, center, queue, conservation, state machine
src/modes/evolution/ arena, steering, collision, npc, ability
src/garden/          pet model, interactions, decor, scene
src/content/         typed config loader and schema validation
public/assets/       approved local files, licenses, manifests
public/icons/        original app icons
```

## Контракты
`ModeController`: init(config, seed, snapshot?), start(), pause(), resume(), input(action), update(dt), serialize(), dispose(). Режим выдаёт только валидированные `GameEvent`: `base_used`, `spirit_created`, `max_cleared`, `score_changed`, `session_finished`, `pet_interaction`. Каждый idempotency key = sessionUUID + monotonic eventSeq; `spirit_created` содержит seasonId, routeId, spiritId, tier, consumedIds, origin=merge|evolution|center. Не генерировать события из VFX. ProgressReducer — единственный источник истины XP, score, unlock. UI подписан на снимки, не мутирует state. RNG с фиксированным seed, визуальный RNG отдельный. Таймер simulation paused on visibilitychange; при resume ограничивать delta (≤100ms), фиксированный шаг physics, не наверстывать офлайн. Dispose очищает listeners, bodies, textures references, audio callbacks; отмена async при переходе сцены.

## Сохранение
`SaveV1`: schemaVersion, revision, createdAt, updatedAt, profileId, settings, seasonProgress {seasonId: xp, bestScore, completed, routeRecords}, spiritProgress {id: createdCount, unlockedVariants[], unlockedAt}, achievements, garden {activePetId, petsById, decor, scene}, activeSession {mode, season, route, seed, rngState, clock, state, lastEventSeq, status}, completedSessions bounded index. Записывать снимок с соответствующим cursor в одной транзакции IDB при значимом событии; очередь транзакций, retry, обработка ошибки видимым уведомлением; `lastEventSeq` гарантирует идемпотентность, старые sessionId не принимаются после close. Snapshot при pause/exit/visibilitychange, не полагаться только на unload. Несколько вкладок: Web Locks при наличии или блокировка редактора/проверка revision, не сливать конфликт автоматически. Хранить предыдущую валидную версию, резервный JSON экспорт, импорт с проверкой schema + catalog IDs + range; неизвестные IDs сохранять как orphan для миграции, не терять данные. Не сбрасывать существующий прогресс при обновлении каталога; новые цели не отнимают уже earned unlock. В случае очистки браузера восстановить только из backup. Не обещать cloud sync. Локальные рекорды не защищены от внешнего редактирования, никаких публичных рейтингов в MVP.

## Графика/производительность
Логический размер игры 390×780 portrait с масштабом fit, safe-area; desktop поле пропорционально, touch coords через обратную матрицу. DPR cap 2 (low 1), адаптивный particle budget (low 80, normal 200, high 350), spritesheets 2048 max по умолчанию, lazy load только текущий режим/маршрут, кэш общих VFX. Texture cleanup/refcounts. Поддержка WebGL, graceful failure UI, fallback уменьшенного качества. Стабильные 60fps цель на современных устройствах, 30fps low. Не обещать реальные показатели без замера на iPhone. Аудио: музыка lazy/preload metadata, loop без щелчка, fade 300ms, ducking при unlock, лимит 6 одновременных SFX; контекст iOS unlock по жесту, handle playerror, на фоне pause. OGG/MP3 или AAC fallback по тестам Safari, volume/mute persistent, не вставлять autoplay. PWA: manifest, иконки 192/512 и apple touch, offline shell + config + текущий пакет; cache versioned, не обновлять посреди партии, показать «новая версия» на меню; offline reload при предварительном кэше. Запрет удалять save вместе с cache.

## Валидация данных и тесты
При сборке проверить уникальность ID, сезоны, отсутствие дубликатов маршрутов, ссылки, возрастающие tier, доступность всех 79 справочных семейств, корректный lastTierAction, ненулевые spawn weights, корректные пороги, unique variants, fallback для missing assets. Unit: XP пороги включая 9999/10000, duplicate event, save migration/import errors, chain end, route completion, variant unlock, zero rewards from raw spawn, Seed handling, Garden offline clamp. DROP: multiple contacts same body, late callback, two max vanish, game-over grace, paused clock. MATCH: no illegal start matches, valid move, no double count intersection, 4/5/6 line semantics, no moves, cascade cap. FLOW: slots/reserve/queue and object conservation, no progress terminal, max clears, return. EVOLUTION: NPC cap, safe spawn, exact thresholds, immunity, pause, reentry. Playwright desktop & iPhone viewport: launch, play, pause/resume, reload same progress, sound after tap, route selection, collection, Garden, settings, offline with cache, no JS exceptions. Real iPhone manual checklist required before release. Simulation seeds and metrics per route: time to XP, max tier frequency, unlock time P50/P90, impossible/stalled states. Do not silently relax difficulty: report candidate adjustments.
