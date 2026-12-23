/**
 * Service Worker mínimo do Quantos Carros.
 * - Não chama skipWaiting no install (deixa a UI pedir a atualização).
 * - Aceita postMessage { type: "SKIP_WAITING" } para ativar a nova versão.
 * - Network-first com fallback de cache para navegação (offline amigável).
 */
/* global self, caches, fetch, URL, Response */

const CACHE_NOME = "qc-shell-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NOME).then((cache) => {
      // Pré-cache só do documento raiz relativo ao escopo do SW.
      const raiz = new URL("./", self.registration.scope).href;
      return cache.addAll([raiz]).catch(() => undefined);
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter((nome) => nome !== CACHE_NOME)
            .map((nome) => caches.delete(nome)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const dados = event.data;
  if (dados === "SKIP_WAITING" || dados?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Só intercepta navegações de documento — dados JSON seguem a rede.
  if (req.mode !== "navigate") return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        const clone = res.clone();
        void caches.open(CACHE_NOME).then((cache) => cache.put(req, clone));
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const raiz = await caches.match(
          new URL("./", self.registration.scope).href,
        );
        if (raiz) return raiz;
        return Response.error();
      }),
  );
});
