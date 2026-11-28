"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import SearchBar from "@/components/shared/SearchBar";

const slides = [
  {
    eyebrow: "Togo • Lancement en cours",
    title: "La vie universitaire du Togo,",
    accent: "au même endroit.",
    description:
      "Établissements, formations, clubs et actualités campus — tout ce que les étudiants et futurs étudiants togolais cherchent, réuni sur une seule plateforme.",
  },
  {
    eyebrow: "Établissements & formations",
    title: "Trouve ton école,",
    accent: "choisis ton avenir.",
    description:
      "Explore les universités, grandes écoles et formations du Togo grâce à un annuaire simple, moderne et régulièrement mis à jour.",
  },
  {
    eyebrow: "Clubs & communauté",
    title: "Participe à la vie campus",
    accent: "et développe ton réseau.",
    description:
      "Découvre les clubs étudiants, rejoins une communauté qui te ressemble et reste informé de toutes les activités autour de toi.",
  },
];

export default function HeroCarousel() {
  const [activeSlide, setActiveSlide] = useState(0);
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  const slide = slides[activeSlide];

  return (
    <div
      className="max-w-3xl mx-auto text-center"
    >
      <div key={`content-${activeSlide}`} className="hero-slide-content">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-xs font-semibold text-blue-700">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span>{slide.eyebrow}</span>
        </div>

        <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
          {slide.title}{" "}
          <span className="block text-blue-600">{slide.accent}</span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-500 leading-relaxed max-w-2xl mx-auto">
          {slide.description}
        </p>

        <div className="mt-6 max-w-lg mx-auto">
          <SearchBar
            placeholder="Nom, sigle ou ville (ex: ESGIS, UL, Kara)..."
            variant="hero"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3 justify-center items-center">
          <Link href="/etablissements">
            <Button
              size="lg"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-7"
            >
              Découvrir les établissements
              <ArrowRight size={16} />
            </Button>
          </Link>
          <Link href="/auth/inscription">
            <Button
              size="lg"
              variant="outline"
              className="font-semibold rounded-xl px-6 text-slate-700"
            >
              Rejoindre la communauté
            </Button>
          </Link>
        </div>

        <p className="mt-5 text-xs text-slate-400 font-medium">
          ✓ Consultation libre, sans inscription requise.
        </p>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2" aria-label="Choisir une diapositive du hero">
        {slides.map((item, index) => (
          <button
            key={item.eyebrow}
            type="button"
            onClick={() => setActiveSlide(index)}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              index === activeSlide
                ? "w-8 bg-blue-600"
                : "w-2 bg-slate-300 hover:bg-slate-400"
            }`}
            aria-label={`Afficher la diapositive ${index + 1}`}
            aria-current={index === activeSlide ? "true" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
