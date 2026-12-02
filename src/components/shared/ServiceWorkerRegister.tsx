"use client";

import { useEffect } from "react";

/**
 * Enregistre le service worker qui permet la consultation hors connexion.
 *
 * Il n'est activé qu'en production : en développement, le rechargement à chaud
 * serait servi depuis le cache et donnerait des résultats trompeurs.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* échec silencieux : l'application reste utilisable en ligne */
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }

    window.addEventListener("load", register);

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
