"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/**
 * Bascule clair / nuit.
 *
 * Le thème est stocké dans `localStorage` ("goul-theme") et appliqué par un
 * script inline dans le layout avant le premier rendu (pas de flash blanc).
 */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setMounted(true);
  }, []);

  const toggle = () => {
    const next = !dark;

    setDark(next);
    document.documentElement.classList.toggle("dark", next);

    try {
      localStorage.setItem("goul-theme", next ? "dark" : "light");
    } catch {
      /* stockage indisponible (navigation privée) : le thème reste pour la session */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Passer en mode clair" : "Passer en mode nuit"}
      title={dark ? "Mode clair" : "Mode nuit"}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer ${className}`}
    >
      {/* Le rendu initial est neutre : l'icône n'apparaît qu'après montage. */}
      {mounted ? dark ? <Sun size={16} /> : <Moon size={16} /> : <span className="w-4 h-4" />}
    </button>
  );
}
