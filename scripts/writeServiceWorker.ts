import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const WORKER = 'sw.js';

function filesIn(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

function workerSource(cacheName: string, urls: readonly string[]): string {
  return `const CACHE = ${JSON.stringify(cacheName)};
const FILES = ${JSON.stringify(urls)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('owo-back-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(async (hit) => {
      if (hit) return hit;
      if (request.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      return fetch(request);
    }),
  );
});
`;
}

const files = filesIn(DIST)
  .map((path) => relative(DIST, path).split(sep).join('/'))
  .filter((file) => file !== WORKER && !file.endsWith('.map'))
  .sort();

const hash = createHash('sha256');
for (const file of files) hash.update(file).update(readFileSync(join(DIST, file)));
const cacheName = `owo-back-${hash.digest('hex').slice(0, 12)}`;
const urls = ['./', ...files.map((file) => `./${file}`)];

writeFileSync(join(DIST, WORKER), workerSource(cacheName, urls));
console.log(`${WORKER}: ${urls.length} files cached as ${cacheName}`);
