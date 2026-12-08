import { readFile } from 'node:fs/promises';
import type { SaveV2 } from '../src/progression/save';
import { expect, test } from '@playwright/test';

test('route, drop, merge, pause, reload, collection, offline and backup', async ({ page, context }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = <T extends ArrayBufferView>(data: T): T => {
      if (!(data instanceof Uint32Array) || data.length !== 1) return original(data) as T;
      data[0] = 0;
      return data;
    };
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DROP', exact: true })).toBeVisible();
  const routes = page.getByLabel('Маршрут DROP');
  await routes.selectOption('runners-elements');
  await expect(page.locator('#chain')).toContainText('Fire');
  await routes.selectOption('runners-water');
  await page.getByRole('button', { name: 'Начать DROP' }).click();
  const board = page.getByRole('application', { name: 'Поле DROP' });
  await expect(board.locator('canvas')).toBeVisible();
  await expect(page.locator('#current')).toContainText('Water');
  const box = (await board.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  const dropPiece = () => info.project.name === 'mobile' ?
    page.touchscreen.tap(box.x + box.width / 2, box.y + 38) : board.press('Space');
  await expect(board).toHaveAttribute('data-ready', 'true');
  await dropPiece();
  await expect(board).toHaveAttribute('data-ready', 'true');
  await dropPiece();
  await expect(page.locator('#score')).toHaveText('10');
  if (process.env.SPRITES_SCREENSHOTS) await page.screenshot({ path: process.env.SPRITES_SCREENSHOTS + '/' + info.project.name + '.png', fullPage: true });
  await page.getByRole('button', { name: 'Пауза', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise<number>(resolve => {
    const request = indexedDB.open('sprites', 1);
    request.onsuccess = () => {
      const read = request.result.transaction('profile').objectStore('profile').get('current');
      read.onsuccess = () => { resolve(read.result?.activeSession?.stats.score ?? -1); request.result.close(); };
    };
  }))).toBe(10);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Продолжить партию' }).click();
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible();
  await expect(page.locator('#score')).toHaveText('10');
  await expect(board).toHaveCSS('background-image', /runners\.webp/);
  const offlineAssets = await page.evaluate(async () => {
    const paths = ['/assets/backgrounds/runners.webp', '/icons/sprites-192.png',
      '/icons/sprites-512.png', '/icons/sprites-maskable-512.png', '/icons/apple-touch-icon.png'];
    return Promise.all(paths.map(async path => {
      const response = await fetch(path);
      const bitmap = await createImageBitmap(await response.blob());
      const size = [bitmap.width, bitmap.height];
      bitmap.close();
      return size;
    }));
  });
  expect(offlineAssets).toEqual([[1080, 1920], [192, 192], [512, 512], [512, 512], [180, 180]]);
  await page.getByRole('button', { name: 'Продолжить', exact: true }).click();
  await page.getByRole('button', { name: 'Игра' }).click();
  await page.getByRole('button', { name: 'Коллекция' }).click();
  await page.getByRole('searchbox').fill('Water');
  await expect(page.locator('#cards')).toContainText('2 / 7');
  await page.getByRole('button', { name: 'Настройки' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Экспорт JSON' }).click();
  expect((await download).suggestedFilename()).toBe('sprites-save.json');
  expect(errors).toEqual([]);
});

test('imports a saved game, finishes on overflow and retries without losing XP', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Настройки' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Экспорт JSON' }).click();
  const file = await (await download).path();
  const save = JSON.parse(await readFile(file, 'utf8')) as SaveV2;
  save.activeSession = {
    id: 'import-test', mode: 'drop', seasonId: 'c7s3', routeId: 'runners-water', seed: 0,
    lastEventSeq: 2, status: 'paused',
    board: {
      clock: 1960, dangerSince: 0, serial: 1, rng: 0, current: 'c7s3:water:base', next: 'c7s3:water:base',
      bag: [], ordinaryQueued: 2, sinceSpecial: 2,
      x: 90, readyAt: 0, lastMerge: null, combo: 0, pieces: [{
        id: 1, variantId: 'c7s3:water:holofoil', born: 0, settled: true,
        position: { x: 90, y: 80 }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
      }],
    },
    stats: { score: 80, xp: 40, created: 1, maxTier: 2, clears: 0, elapsed: 0, games: 0, unlocks: [] },
  };
  save.seasonProgress.c7s3 = { xp: 40, bestScore: 80, completed: false, routeRecords: {} };

  page.once('dialog', dialog => dialog.accept());
  await page.locator('#file').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)),
  });
  await expect(page.getByText('Сохранение импортировано.')).toBeVisible();
  await page.getByRole('button', { name: 'Игра', exact: true }).click();
  await page.getByRole('button', { name: 'Продолжить партию' }).click();
  await page.getByRole('button', { name: 'Продолжить', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Поле заполнено' })).toBeVisible();
  await expect(page.locator('#overlay')).toContainText('80 очков');
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.locator('#best')).toHaveText('80');
  await expect(page.locator('#xp')).toContainText('40 /');
});

test('migrates a v1 IndexedDB profile and preserves its collection and historical record', async ({ page }) => {
  await page.goto('/');
  const now = new Date().toISOString();
  await page.evaluate(({ now }) => new Promise<void>((resolve, reject) => {
    const opening = indexedDB.open('sprites', 1);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const transaction = opening.result.transaction('profile', 'readwrite');
      transaction.objectStore('profile').put({
        schemaVersion: 1, revision: 1, createdAt: now, updatedAt: now, profileId: 'old-profile',
        settings: { volume: 0.7, effects: 0.8, music: 0.5, mute: true, reducedMotion: true, quality: 'normal' },
        seasonProgress: { c7s3: { xp: 600, bestScore: 220, completed: false, routeRecords: {} } },
        spiritProgress: { 'c7s3:water': { createdCount: 400, unlockedVariants: ['base', 'gold'], unlockedAt: now } },
        achievements: [], garden: { activePetId: null, petsById: {}, decor: [], scene: 'forest' },
        activeSession: { id: 'old-drop', mode: 'drop' }, completedSessions: [],
      }, 'current');
      transaction.oncomplete = () => { opening.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }), { now });
  await page.reload();
  await expect(page.getByText('Партия DROP v1 завершена', { exact: false })).toBeVisible();
  await expect(page.getByText('Архивный рекорд DROP v1 · 220')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Начать DROP' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise<number>(resolve => {
    const opening = indexedDB.open('sprites', 1);
    opening.onsuccess = () => {
      const get = opening.result.transaction('profile').objectStore('profile').get('current');
      get.onsuccess = () => { opening.result.close(); resolve(get.result.schemaVersion); };
    };
  }))).toBe(2);
  await page.getByRole('button', { name: 'Коллекция' }).click();
  await page.getByRole('searchbox').fill('Water');
  await expect(page.locator('#cards')).toContainText('2 / 7');
});
