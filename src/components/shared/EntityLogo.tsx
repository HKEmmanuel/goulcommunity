"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface EntityLogoProps {
  src?: string | null;
  alt: string;
  /** Lettre affichée quand il n'y a pas d'image, ou quand elle ne charge pas. */
  fallback: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Logo d'un club ou d'un établissement, avec repli fiable.
 *
 * Le stockage des fichiers peut être vidé (redéploiement, nettoyage) : une URL
 * morte ne doit jamais laisser une icône cassée. On retombe alors sur l'initiale,
 * comme si aucun logo n'avait été téléversé.
 */
export default function EntityLogo({
  src,
  alt,
  fallback,
  className,
  imgClassName,
}: EntityLogoProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div className={cn("flex items-center justify-center overflow-hidden", className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src as string}
          alt={alt}
          className={cn("w-full h-full object-cover", imgClassName)}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-white font-black text-xl leading-none select-none">
          {fallback.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}
