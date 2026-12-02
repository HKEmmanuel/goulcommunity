/**
 * Service worker GOULCOMMUNITY.
 *
 * Objectif : consulter l'application **hors connexion**. Trois règles simples.
 *
 *  1. Navigation (pages) → réseau d'abord, cache en secours, puis page hors-ligne.
 *     Les pages privées (tableau de bord, administration, gestion) ne sont jamais
 *     mises en cache : hors connexion, elles ne doivent pas s'afficher.
 *  2. Fichiers statiques (build Next, logos, drapeaux) → cache d'abord : ils sont
 *     versionnés par leur empreinte, donc jamais périmés.
 *  3. Tout le reste (API, formulaires) → réseau uniquement. Écrire hors connexion
 *     donnerait une fausse impression de réussite.
 *
 * Incrémenter VERSION à chaque changement de ce fichier pour purger l'ancien cache.
 */

const VERSION = "goulcommunity-v1";
const PRECACHE = ["/", "/offline", "/manifest.webmanifest", "/brand/logo-goul.png"];

const PRIVATE_PREFIXES = ["/dashboard", "/admin", "/gestion", "/auth"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);

  try {
    const response = await fetch(request);

    if (response.ok) {
      cache.put(request, response.clone());
    }

    return response;
  } catch {
    const cached = await cache.match(request);

    if (cached) {
      return cached;
    }

    return (await cache.match("/offline")) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  const response = await fetch(request);

  if (response.ok) {
    cache.put(request, response.clone());
  }

  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  // Les appels API ne sont jamais servis depuis le cache.
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (request.mode === "navigate") {
    if (PRIVATE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
      return;
    }

    event.respondWith(networkFirst(request));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname.startsWith("/flags/")
  ) {
    event.respondWith(cacheFirst(request));
  }
});
