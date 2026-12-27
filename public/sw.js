/**
 * Service worker do Finanças Tenda 2 (PWA, 27/12/2026).
 *
 * Segurança por construção: NUNCA cacheia páginas autenticadas,
 * respostas de API, comprovantes, fotos de perfil ou dados
 * financeiros. Só entram no cache:
 * - a página offline e os ícones (precache);
 * - assets estáticos versionados do Next (/_next/static/) e
 *   ícones, em cache-first.
 * Navegação é network-first com fallback para /offline.html,
 * sem guardar a página visitada.
 *
 * Atualização: skipWaiting + clients.claim e limpeza de caches
 * antigos na ativação; ninguém fica preso em versão velha.
 * Ao mudar este arquivo, suba a VERSAO.
 */
const VERSAO = "tenda2-v1";
const CACHE = `financas-${VERSAO}`;
const PRECACHE = ["/offline.html", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves.filter((chave) => chave !== CACHE).map((chave) => caches.delete(chave)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function ehEstaticoVersionado(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/favicon.ico"
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navegação: rede primeiro, página offline se cair a conexão.
  // A página em si nunca é guardada.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match("/offline.html", { ignoreSearch: true }),
      ),
    );
    return;
  }

  // Só estáticos versionados e ícones vão para o cache.
  // API, RSC, comprovantes, fotos e páginas ficam fora.
  if (!ehEstaticoVersionado(url)) return;

  event.respondWith(
    caches.match(request).then((emCache) => {
      if (emCache) return emCache;
      return fetch(request).then((resposta) => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
        }
        return resposta;
      });
    }),
  );
});
