import { createHash, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';

const passwordHash = process.env.SPRITES_PREVIEW_PASSWORD_SHA256;
if (!/^[a-f0-9]{64}$/i.test(passwordHash ?? '')) {
  throw new Error('SPRITES_PREVIEW_PASSWORD_SHA256 must contain a SHA-256 digest.');
}
const expected = Buffer.from(passwordHash, 'hex');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const files = new Map(
  (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter(file => file.isFile() && file.name !== 'sw.js')
    .map(file => {
      const source = resolve(join(file.parentPath, file.name));
      const path = '/' + relative(root, source).split(sep).map(encodeURIComponent).join('/');
      return [path, source];
    }),
);
if (!files.has('/index.html')) throw new Error('The preview requires a completed Vite build.');

function authorized(header) {
  const match = /^Basic ([a-z0-9+/]+={0,2})$/i.exec(header ?? '');
  if (!match) return false;
  const credentials = Buffer.from(match[1], 'base64').toString('utf8');
  if (!credentials.startsWith('sprites:')) return false;
  const actual = createHash('sha256').update(credentials.slice('sprites:'.length)).digest();
  return timingSafeEqual(actual, expected);
}

function send(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(message);
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  const path = request.url?.split('?', 1)[0];
  const method = request.method;
  if (path === '/healthz' && (method === 'GET' || method === 'HEAD')) {
    return send(response, 200, 'ok');
  }
  if (!authorized(request.headers.authorization)) {
    response.setHeader('WWW-Authenticate', 'Basic realm="SPRITES playtest", charset="UTF-8"');
    return send(response, 401, 'Playtest credentials required.');
  }
  if (method !== 'GET' && method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(response, 405, 'Method not allowed.');
  }
  const file = files.get(path === '/' ? '/index.html' : path);
  if (!file) return send(response, 404, 'Not found.');
  try {
    const { size } = await stat(file);
    response.writeHead(200, {
      'Content-Length': size,
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    });
    if (method === 'HEAD') return response.end();
    await pipeline(createReadStream(file), response);
  } catch {
    if (!response.headersSent) send(response, 500, 'Unable to read the preview file.');
    else response.destroy();
  }
});

const port = Number(process.env.PORT ?? 10000);
server.listen(port, '0.0.0.0', () => console.log('Protected SPRITES preview listening on port ' + port));
process.once('SIGTERM', () => server.close());
