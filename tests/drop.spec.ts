import { readFile } from 'node:fs/promises';
import type { SaveV1 } from '../src/progression/save';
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
  await routes.selectOption('c7s3-r2');
  await expect(page.locator('#chain')).toContainText('Duck');
  await routes.selectOption('c7s3-r1');
  await page.getByRole('button', { name: 'Начать DROP' }).click();
  const board = page.getByRole('application', { name: 'Поле DROP' });
  await expect(board.locator('canvas')).toBeVisible();
  await expect(page.locator('#current')).toContainText('Seed');
  const box = (await board.boundingBox())!;
  const dropPiece = () => info.project.name === 'mobile' ?
    page.touchscreen.tap(box.x + box.width / 2, box.y + 38) : board.press('Space');
  await expect(board).toHaveAttribute('data-ready', 'true');
  await dropPiece();
  await expect(board).toHaveAttribute('data-ready', 'true');
  await dropPiece();
  await expect(page.locator('#score')).toHaveText('80');
  await page.getByRole('button', { name: 'Пауза', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise<number>(resolve => {
    const request = indexedDB.open('sprites', 1);
    request.onsuccess = () => {
      const read = request.result.transaction('profile').objectStore('profile').get('current');
      read.onsuccess = () => { resolve(read.result?.activeSession?.stats.score ?? -1); request.result.close(); };
    };
  }))).toBe(80);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Продолжить партию' }).click();
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible();
  await expect(page.locator('#score')).toHaveText('80');
  await page.getByRole('button', { name: 'Продолжить', exact: true }).click();
  await page.getByRole('button', { name: 'Игра' }).click();
  await page.getByRole('button', { name: 'Коллекция' }).click();
  await page.getByRole('searchbox').fill('Water');
  await expect(page.locator('#cards')).toContainText('1 / 200');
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
  const save = JSON.parse(await readFile(file, 'utf8')) as SaveV1;
  save.activeSession = {
    id: 'import-test', mode: 'drop', seasonId: 'c7s3', routeId: 'c7s3-r1', seed: 0,
    lastEventSeq: 2, status: 'paused',
    board: {
      clock: 1960, dangerSince: 0, serial: 1, rng: 0, current: 1, next: 1,
      x: 90, readyAt: 0, lastMerge: null, combo: 0, pieces: [{
        id: 1, tier: 6, born: 0, mergeAt: 0, settled: true,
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
