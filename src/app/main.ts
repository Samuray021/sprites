import './style.css';
import { GameAudio } from '../audio/audio';
import { byFamily, byVariant, families, seasons } from '../content/catalog';
import { byPool, drop, dropPools, release, type DropPool } from '../modes/drop/config';
import type { EventPayload } from '../core/contracts';
import { DropController, type Burst } from '../modes/drop/controller';
import { beginDrop, hasSeason, reduceEvent, type ActiveSession, type Settings } from '../progression/save';
import { colorCss } from '../render/palette';
import type { DropScene } from '../render/drop-scene';
import { RevisionConflict, SaveRepository } from '../storage/repository';
import { readBackup } from '../storage/validation';

const root = document.querySelector<HTMLElement>('#app')!;
const repository = new SaveRepository();
const audio = new GameAudio();
const names = ['Runners', 'Override', 'Treasure Hunters', 'Infinite'];
const fmt = new Intl.NumberFormat('ru');
let save: Awaited<ReturnType<SaveRepository['open']>>;
let selected: DropPool | undefined = byPool.get('runners-elements') ?? dropPools[0];
let screen = 'play';
let disposeGame: (() => void) | undefined;
let writeError = '';
let conflicted = false;
let busy = false;
let updateWaiting = false;
let updating = false;
let updateRegistration: ServiceWorkerRegistration | undefined;

const button = (label: string, attrs = '') => '<button type="button" ' + attrs + '>' + label + '</button>';
const element = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
function on(selector: string, callback: () => void) {
  element(selector).addEventListener('click', callback);
}
const escape = (text: string) => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!);
const mark = (id: string) => '<span aria-hidden="true" class="orb" style="--orb:' + colorCss(id) + '">' +
  (byVariant.get(id)!.tier ?? '✦') + '</span>';
const routeLabel = (route: DropPool) => route.families.map(id => byFamily.get(id)!.name).join(' + ');
const routeOptions = () => dropPools.map(route =>
  '<option value="' + route.id + '"' + (route.id === selected?.id ? ' selected' : '') + '>' + escape(routeLabel(route)) + '</option>').join('');
const branches = (route: DropPool) => route.families.map(id => {
  const family = byFamily.get(id)!;
  return '<li>' + mark(family.variants[0].id) + '<span>' + escape(family.name) + ' · ' + family.variants.length + '</span></li>';
}).join('');
const seasonXp = () => save.seasonProgress.c7s3?.xp ?? 0;
const targetXp = seasons[0].xpToComplete;
const xpBar = () => '<progress aria-label="Опыт сезона" max="' + targetXp + '" value="' +
  Math.min(targetXp, seasonXp()) + '"></progress>';

function saveStatus() {
  const banner = root.querySelector<HTMLElement>('#notice');
  if (banner) {
    banner.textContent = writeError;
    banner.hidden = !writeError;
  }
}
function persist() {
  return repository.save(save).then(() => {
    writeError = '';
    saveStatus();
    return true;
  }, (error: unknown) => {
    conflicted ||= error instanceof RevisionConflict;
    writeError = conflicted ? (error as Error).message : 'Не удалось сохранить прогресс. Повторите запись в настройках или экспортируйте копию.';
    saveStatus();
    return false;
  });
}
function frame(content: string, nav = true) {
  root.innerHTML = '<header class="top"><div class="brand"><span class="brand-mark" aria-hidden="true">✦</span> SPRITES</div>' +
    ('<span class="tag">' + (release ? 'DROP v2' : 'DROP v2 · тестовая графика') + '</span></header>') +
    (nav && save.migrationNotice ? '<p class="notice" role="status">' + escape(save.migrationNotice) + '</p>' : '') + '<div id="notice" role="status" class="notice" hidden></div>' + content +
    (nav ? '<nav aria-label="Разделы">' + [['play', 'Игра'], ['collection', 'Коллекция'], ['garden', 'Сад'], ['settings', 'Настройки']]
      .map(([id, label]) => button(label, 'data-screen="' + id + '"' + (id === screen ? ' aria-current="page"' : ''))).join('') + '</nav>' : '');
  saveStatus();
  for (const item of root.querySelectorAll<HTMLButtonElement>('[data-screen]')) {
    item.onclick = () => show(item.dataset.screen!);
  }
}

function home() {
  const session = save.activeSession;
  const pool = selected;
  frame('<main class="home"><section class="hero"><div class="hero-copy"><p class="eyebrow">RUNNERS · C7 S3</p>' +
    '<h1>DROP</h1><p class="lead">Соединяйте одинаковых духов<br> одной формы, чтобы открыть следующую.</p>' +
    '<div class="hero-progress"><span>Опыт сезона</span><strong>' + fmt.format(seasonXp()) + ' / ' + fmt.format(targetXp) + ' XP</strong>' +
    xpBar() + '</div></div><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div>' +
    '<div class="orbit orbit-two"></div><span class="hero-orb">✦</span><span class="hero-star">✧</span></div></section>' +
    '<section class="panel setup"><div class="section-title"><h2>Маршрут</h2><span>Рекорд <b>' +
    fmt.format(save.seasonProgress.c7s3?.bestScore ?? 0) + '</b></span></div>' +
    (save.legacy.dropBestScore ? '<p>Архивный рекорд DROP v1 · ' + fmt.format(save.legacy.dropBestScore) + '</p>' : '') +
    (pool ? '<label class="sr" for="route">Маршрут DROP</label><select id="route"' + (session ? ' disabled' : '') + '>' + routeOptions() + '</select>' +
    '<ol id="chain" class="chain"></ol>' +
    button(session ? 'Продолжить партию' : 'Начать DROP', 'id="start" class="primary"') :
      '<p>DROP будет доступен после приёмки всех форм хотя бы одной ветки.</p>') +
    '</section><section class="worlds" aria-label="Другие сезоны">' + seasons.slice(1).map((season, index) =>
      '<article><strong>' + season.mode.toUpperCase() + '</strong><span>' + names[index + 1] + '</span><small>' +
      (hasSeason(save, season.id) ? 'Сезон открыт · режим в плане' : 'Закрыт') + '</small></article>').join('') +
    '</section>' + (updateWaiting ? button('Загрузить новую версию', 'id="update"') : '') + '</main>');
  if (pool) {
    const renderChain = () => { element('#chain').innerHTML = branches(selected ?? pool); };
    element<HTMLSelectElement>('#route').onchange = event => {
      selected = byPool.get((event.currentTarget as HTMLSelectElement).value);
      renderChain();
    };
    renderChain();
    on('#start', () => void openGame(selected ?? pool, session ?? undefined));
  }
  if (updateWaiting) on('#update', () => {
    if (!save.activeSession && updateRegistration?.waiting) {
      updating = true;
      updateRegistration.waiting.postMessage('activate-sprites-update');
    }
    else writeError = 'Завершите партию перед обновлением.';
    saveStatus();
  });
}

function collection() {
  frame('<main><h1>Коллекция</h1><div class="panel filters"><label>Сезон<select id="season">' +
    seasons.map((item, index) => '<option value="' + item.id + '">' + names[index] + '</option>').join('') +
    '</select></label><label>Поиск<input id="search" type="search" placeholder="Имя духа"></label>' +
    '<label>Показать<select id="filter"><option value="all">Все</option><option value="open">Открытые</option>' +
    '<option value="closed">Закрытые</option></select></label></div><p id="count"></p><div id="cards" class="catalog-groups"></div></main>');
  const refresh = () => {
    const season = element<HTMLSelectElement>('#season').value;
    const search = element<HTMLInputElement>('#search').value.toLowerCase().trim();
    const filter = element<HTMLSelectElement>('#filter').value;
    const roster = families.filter(family => family.season === season);
    const collected = new Set(save.collectedIds);
    const counts = (id: string) => byFamily.get(id)!.variants.filter(form => collected.has(form.id)).length;
    const unlocked = roster.filter(family => counts(family.familyId) > 0).length;
    const forms = roster.reduce((sum, family) => sum + family.variants.length, 0);
    const earned = roster.reduce((sum, family) => sum + counts(family.familyId), 0);
    element('#count').textContent = 'Семейства ' + unlocked + ' / ' + roster.length + ' · Формы ' + earned + ' / ' + forms;
    const cards = roster.filter(family => {
      const open = counts(family.familyId) > 0;
      return (family.name.toLowerCase().includes(search) ||
        family.variants.some(form => form.catalogLabel.toLowerCase().includes(search))) &&
        (filter === 'all' || open === (filter === 'open'));
    });
    const section = (kind: string, label: string) => {
      const group = cards.filter(family => family.kind === kind);
      if (!group.length) return '';
      return '<h2>' + label + '</h2><div class="cards">' + group.map(family => {
        const sorted = [...family.variants].sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0));
        return '<details class="panel card"><summary>' + mark(sorted[0].id) + '<strong>' + escape(family.name) +
          '</strong><small>' + counts(family.familyId) + ' / ' + sorted.length + '</small></summary><ul>' +
          sorted.map(form => '<li>' + mark(form.id) + ' ' + escape(form.catalogLabel) + ' · ' +
            (collected.has(form.id) ? 'открыта' : 'закрыта') + '</li>').join('') + '</ul></details>';
      }).join('') + '</div>';
    };
    element('#cards').innerHTML = section('family', 'Семейства') + section('special', 'Спецдухи') ||
      '<p>Подходящих духов нет.</p>';

  };
  for (const selector of ['#season', '#search', '#filter']) element(selector).addEventListener('input', refresh);
  refresh();
}

function settingsPage() {
  const settings = save.settings;
  const slider = (key: 'volume' | 'music' | 'effects', label: string) =>
    '<label>' + label + '<input data-setting="' + key + '" type="range" min="0" max="1" step=".05" value="' + settings[key] + '"></label>';
  frame('<main><h1>Настройки</h1><section class="panel settings"><h2>Звук и эффекты</h2><p>Звуковой пакет ещё не подключён.</p>' +
    slider('volume', 'Общая громкость') + slider('music', 'Музыка') + slider('effects', 'Эффекты') +
    '<label><input id="mute" type="checkbox"' + (settings.mute ? ' checked' : '') + '> Без звука</label>' +
    '<label><input id="visual-effects" type="checkbox"' + (settings.visualEffects ? ' checked' : '') + '> Эффекты слияния</label>' +
    '<label><input id="motion" type="checkbox"' + (settings.reducedMotion ? ' checked' : '') + '> Меньше анимаций</label>' +
    '<label>Качество<select id="quality">' + ['low', 'normal', 'high'].map((value, i) =>
      '<option value="' + value + '"' + (settings.quality === value ? ' selected' : '') + '>' +
      ['Низкое', 'Среднее', 'Высокое'][i] + '</option>').join('') +
    '</select></label></section><section class="panel settings"><h2>Сохранение</h2>' +
    '<p>Прогресс хранится в этом браузере. Экспортируйте копию для переноса.</p><div class="actions">' +
    button('Экспорт JSON', 'id="export"') + button('Импорт JSON', 'id="import"') +
    button('Повторить запись', 'id="save"') + '</div><input hidden type="file" id="file" accept=".json,application/json">' +
    '<p id="status" role="status"></p></section></main>');
  for (const input of root.querySelectorAll<HTMLInputElement>('[data-setting]')) {
    input.onchange = () => change(input.dataset.setting as 'volume' | 'music' | 'effects', Number(input.value));
  }
  element<HTMLInputElement>('#mute').onchange = event => change('mute', (event.currentTarget as HTMLInputElement).checked);
  element<HTMLInputElement>('#visual-effects').onchange = event => change('visualEffects', (event.currentTarget as HTMLInputElement).checked);
  element<HTMLInputElement>('#motion').onchange = event => change('reducedMotion', (event.currentTarget as HTMLInputElement).checked);
  element<HTMLSelectElement>('#quality').onchange = event =>
    change('quality', (event.currentTarget as HTMLSelectElement).value as Settings['quality']);
  on('#export', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sprites-save.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  on('#import', () => element<HTMLInputElement>('#file').click());
  element<HTMLInputElement>('#file').onchange = async event => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Файл сохранения слишком большой');
      const imported = readBackup(await file.text());
      if (screen !== 'settings' || !confirm('Заменить текущий прогресс данными из файла?')) return;
      await repository.save(imported);
      save = imported;
      if (screen !== 'settings') { show(); return; }
      writeError = '';
      audio.configure(save.settings);
      settingsPage();
      element('#status').textContent = 'Сохранение импортировано.';
    } catch (error) {
      const status = root.querySelector('#status');
      if (status) status.textContent = error instanceof Error ? error.message : 'Ошибка импорта';
    }
  };
  on('#save', () => void persist().then(ok => { if (ok && screen === 'settings') element('#status').textContent = 'Сохранено.'; }));
}

function change<K extends keyof Settings>(key: K, value: Settings[K]) {
  save.settings[key] = value;
  audio.configure(save.settings);
  void persist();
}

function show(next = 'play') {
  disposeGame?.();
  disposeGame = undefined;
  screen = next;
  window.scrollTo(0, 0);
  if (next === 'play') {
    if (save.activeSession) selected = byPool.get(save.activeSession.routeId);
    home();
  } else if (next === 'collection') collection();
  else if (next === 'settings') settingsPage();
  else frame('<main><h1>Сад</h1><section class="panel"><p>Сад появится после игрового среза DROP.</p></section></main>');
}

async function openGame(route: DropPool, restored?: ActiveSession) {
  if (busy || conflicted) return;
  busy = true;
  audio.unlock();
  screen = 'drop';
  window.scrollTo(0, 0);
  frame('<main class="game"><div class="game-top">' + button('← Игра', 'id="leave"') + '<div><p class="eyebrow">RUNNERS</p><h1>DROP</h1></div>' +
    button('Пауза', 'id="pause" disabled') + '</div><div class="game-layout"><div class="board-wrap">' +
    '<div id="board" tabindex="0" role="application" aria-label="Поле DROP" aria-describedby="controls">' +
    '<span class="board-hint">Линия переполнения</span></div><div id="overlay" class="overlay"><div class="dialog">Загрузка поля…</div></div></div>' +
    '<aside class="game-side"><section class="panel hud"><div><span>Очки</span><strong id="score">0</strong></div>' +
    '<div><span>Рекорд</span><strong id="best">0</strong></div><div class="hud-xp"><span id="xp"></span><div id="xp-bar"></div></div></section>' +
    '<section class="panel queue"><div><span>Текущий</span><strong id="current"></strong></div><div><span>Следующий</span><strong id="next"></strong></div></section>' +
    '<section class="panel trail"><h2>Активные ветки</h2><ol class="chain">' + branches(route) +
    '</ol><p id="upgrade"></p></section><p id="controls">Цельтесь и отпускайте на поле. Клавиши ← → и пробел.</p><p id="combo" aria-live="polite"></p></aside></div></main>', false);
  const scope = new AbortController();
  const options = { signal: scope.signal };
  const host = element('#board');
  const overlay = element('#overlay');
  const pauseButton = element<HTMLButtonElement>('#pause');
  let renderer: DropScene | undefined;
  let raf = 0;
  let previous = 0;
  let session: ActiveSession;
  let pointer: number | null = null;
  let paused = true;
  let finished = false;

  const seed = restored?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  const game = new DropController(route, seed, (events, burst) => apply(events, burst), restored?.board);
  disposeGame = () => {
    scope.abort();
    cancelAnimationFrame(raf);
    game.dispose();
    renderer?.dispose();
    audio.pause();
  };
  on('#leave', () => {
    pause();
    show();
  });

  function checkpoint() {
    if (!session || finished) return;
    session.board = game.serialize();
    session.status = paused ? 'paused' : 'running';
    void persist();
  }

  function hud() {
    element('#score').textContent = fmt.format(session.stats.score);
    element('#best').textContent = fmt.format(save.seasonProgress.c7s3?.bestScore ?? 0);
    element('#xp').textContent = fmt.format(seasonXp()) + ' / ' + fmt.format(targetXp) + ' XP';
    element('#xp-bar').innerHTML = xpBar();
    for (const key of ['current', 'next'] as const) {
      const form = byVariant.get(game.view[key])!;
      element('#' + key).innerHTML = mark(form.id) + escape(form.catalogLabel) + (form.tier === null ? ' · взрыв' : '');
    }
    const current = byVariant.get(game.view.current)!;
    element('#upgrade').textContent = current.nextId
      ? 'После слияния · ' + byVariant.get(current.nextId)!.catalogLabel
      : 'Burnt Peanut · взрыв при контакте';

    element('#combo').textContent = game.view.combo > 1 ? 'Комбо ×' + game.view.combo : '';
  }

  function apply(events: EventPayload[], burst?: Burst) {
    for (const event of events) reduceEvent(save, { ...event, sessionId: session.id,
      seq: session.lastEventSeq + 1, seasonId: session.seasonId, routeId: session.routeId });
    if (burst) {
      if (save.settings.visualEffects) renderer?.burst(burst, game.view.clock);
      audio.play(burst.to === null ? 'clear' : 'merge');
    }
    if (events.some(event => event.type === 'session_finished')) {
      finished = true;
      void persist();
      hud();
      result();
    } else {
      checkpoint();
      hud();
    }
  }

  function loop(now: number) {
    game.update(previous ? now - previous : 0);
    previous = now;
    host.dataset.ready = String(game.canDrop);
    renderer?.draw(game, save.settings);
    if (!paused && !finished) raf = requestAnimationFrame(loop);
  }

  function resume() {
    if (finished || document.hidden) return;
    paused = false;
    previous = 0;
    game.resume();
    overlay.hidden = true;
    pauseButton.disabled = false;
    audio.unlock();
    host.focus({ preventScroll: true });
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function finishEarly() {
    if (!session || finished) return;
    apply([{ type: 'session_finished', reason: 'exit', elapsed: game.view.clock }]);
    show();
  }

  function pause() {
    if (!session || paused || finished) return;
    paused = true;
    pointer = null;
    game.pause();
    audio.pause();
    cancelAnimationFrame(raf);
    checkpoint();
    pausePanel();
  }

  function pausePanel() {
    pauseButton.disabled = true;
    overlay.hidden = false;
    overlay.innerHTML = '<section class="dialog" aria-label="Пауза"><h2>Пауза</h2>' +
      button('Продолжить', 'id="resume" class="primary"') + button('Завершить партию', 'id="end"') + '</section>';
    on('#resume', resume);
    on('#end', finishEarly);
    element('#resume').focus({ preventScroll: true });
  }

  function result() {
    game.pause();
    pauseButton.disabled = true;
    overlay.hidden = false;
    overlay.innerHTML = '<section class="dialog" aria-label="Результат партии"><h2>Поле заполнено</h2><p>' +
      fmt.format(session.stats.score) + ' очков · +' + fmt.format(session.stats.xp) + ' XP</p><p>Создано духов ' +
      fmt.format(session.stats.created) + '</p>' + (session.stats.unlocks.length ?
        '<p>' + session.stats.unlocks.map(escape).join(' · ') + '</p>' : '') +
      button('Повторить', 'id="retry" class="primary"') + button('Коллекция', 'id="to-collection"') +
      button('К выбору маршрута', 'id="to-home"') + '</section>';
    on('#retry', () => {
      disposeGame?.();
      void openGame(route);
    });
    on('#to-collection', () => show('collection'));
    on('#to-home', () => show());
    element('#retry').focus({ preventScroll: true });
  }

  try {
    const { DropScene } = await import('../render/drop-scene');
    if (scope.signal.aborted) return;
    const scene = new DropScene();
    await scene.mount(host, save.settings, route);
    if (scope.signal.aborted) {
      scene.dispose();
      return;
    }
    renderer = scene;
    session = restored ?? beginDrop(save, route, seed, game.serialize());
    checkpoint();
    hud();
    renderer.draw(game, save.settings);
    if (restored || document.hidden) pausePanel();
    else resume();
  } catch {
    if (scope.signal.aborted) return;
    overlay.innerHTML = '<section class="dialog"><h2>Поле недоступно</h2><p>Не удалось загрузить локальную графику или запустить WebGL.</p>' +
      button('В меню', 'id="graphics-back"') + '</section>';
    on('#graphics-back', () => show());
  } finally {
    busy = false;
  }
  if (!renderer) return;

  const aim = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    game.input({ type: 'aim', x: (event.clientX - rect.left) / rect.width * drop.width });
  };
  const release = () => {
    if (!game.canDrop) return;
    audio.unlock();
    game.input({ type: 'drop' });
    host.dataset.ready = 'false';
    audio.play('drop');
  };
  host.addEventListener('pointerdown', event => {
    if (paused || finished || pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    host.setPointerCapture(pointer);
    aim(event);
    host.focus({ preventScroll: true });
  }, options);
  host.addEventListener('pointermove', event => {
    if (event.pointerId === pointer || (event.pointerType === 'mouse' && pointer === null)) aim(event);
  }, options);
  host.addEventListener('pointerup', event => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    aim(event);
    release();
  }, options);
  for (const name of ['pointercancel', 'lostpointercapture']) {
    host.addEventListener(name, () => { pointer = null; }, options);
  }
  host.addEventListener('keydown', event => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) release();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      game.input({ type: 'aim', x: game.aimX() + (event.key === 'ArrowLeft' ? -14 : 14) });
    } else if (event.key === 'Escape') pause();
  }, options);
  pauseButton.addEventListener('click', pause, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
  window.addEventListener('pagehide', pause, options);
}

root.textContent = 'Загрузка сохранения…';
try {
  save = await repository.open();
  audio.configure(save.settings);
  writeError = repository.recovery;
  show();
  if (repository.migrated) void persist();
} catch {
  root.textContent = 'Не удалось открыть сохранение. Попробуйте перезагрузить страницу или проверить доступ к хранилищу браузера.';
}

if (import.meta.env.PROD && import.meta.env.VITE_SPRITES_PROTECTED !== '1' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  void navigator.serviceWorker.register('/sw.js').then(registration => {
    updateRegistration = registration;
    const available = () => {
      if (!registration.waiting || !navigator.serviceWorker.controller) return;
      updateWaiting = true;
      if (screen === 'play' && save) home();
    };
    available();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', available));
  }).catch(() => { /* Online play remains available. */ });
}
