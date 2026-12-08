/*
 * Service worker do portfólio (PWA).
 * - Páginas e currículo em PDF: rede primeiro (sempre a versão atual); sem
 *   internet, usa o que está salvo.
 * - Demais arquivos: cache primeiro e atualiza em segundo plano. Os de /assets
 *   têm hash no nome, então nunca ficam velhos.
 */
const CACHE = 'portfolio-v7';
const PRECACHE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/cv-pt.pdf', '/cv-en.pdf'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Rede primeiro. Só guarda respostas boas, na chave sem os parâmetros da URL. */
async function networkFirst(request, key, fallback) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: confere com o servidor em vez de usar a cópia de 10 minutos
    const res = await fetch(request, { cache: 'no-cache' });
    if (res.ok) await cache.put(key, res.clone());
    return res;
  } catch (error) {
    const cached = (await cache.match(key)) || (fallback && (await cache.match(fallback)));
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname.endsWith('.pdf')) {
    event.respondWith(networkFirst(request, url.pathname, request.mode === 'navigate' ? '/' : null));
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached ?? network;
    }),
  );
});
