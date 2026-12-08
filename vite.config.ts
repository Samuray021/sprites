import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'sprites-offline',
    apply: 'build',
    async closeBundle() {
      const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
        .filter(file => file.isFile() && file.name !== 'sw.js')
        .map(file => file.parentPath.replace(/^dist/, '') + '/' + file.name).sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(await readFile('dist' + file));
      const key = 'sprites-' + hash.digest('hex').slice(0, 12);
      await writeFile('dist/sw.js', `
const cacheKey = ${JSON.stringify(key)};
const shell = ${JSON.stringify(files)};
self.addEventListener('message', event => { if (event.data === 'activate-sprites-update') self.skipWaiting(); });
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheKey).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim().then(() => caches.keys()).then(keys => Promise.all(keys
    .filter(key => key.startsWith('sprites-') && key !== cacheKey)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open(cacheKey).then(cache => cache.match('/index.html')));
  } else if (shell.includes(url.pathname)) {
    event.respondWith(caches.open(cacheKey).then(cache => cache.match(url.pathname)));
  }
});
`);
    },
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/pixi.js')) return 'pixi';
        },
      },
    },
  },
});
