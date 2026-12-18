"use client";

import { useState } from "react";
import clsx from "clsx";

export function PokemonSprite({
  species,
  spriteUrl,
  fallbackSpriteUrl,
  isEvolving = false,
  size = "default",
  chrome = "framed",
  eager = false,
}: {
  species: string;
  spriteUrl?: string;
  /** Se ignora: la app usa un solo estilo de sprite, estático. Se acepta por compatibilidad. */
  animatedSpriteUrl?: string;
  fallbackSpriteUrl?: string;
  isEvolving?: boolean;
  size?: "tiny" | "small" | "default" | "large" | "fill";
  chrome?: "framed" | "plain";
  eager?: boolean;
  /** Se ignora (sprites estáticos). */
  allowCoarsePointerAnimation?: boolean;
}) {
  // Si el sprite falla, se prueba el respaldo por número de Pokédex y, si tampoco está, el nombre.
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source =
    failedSource === spriteUrl
      ? fallbackSpriteUrl && fallbackSpriteUrl !== spriteUrl
        ? fallbackSpriteUrl
        : undefined
      : failedSource && failedSource === fallbackSpriteUrl
        ? undefined
        : spriteUrl;
  const imageSize =
    size === "large" ? 140 : size === "small" ? 64 : size === "tiny" ? 40 : size === "fill" ? 192 : 112;

  return (
    <div
      className={clsx(
        "relative flex shrink-0 items-center justify-center overflow-hidden",
        chrome === "framed"
          ? size === "tiny"
            ? "sprite-frame h-9 w-9 rounded-3xl"
            : size === "small"
              ? "sprite-frame h-14 w-14 rounded-xl"
              : size === "fill"
                ? "sprite-frame h-full w-full rounded-[inherit]"
              : "sprite-frame h-24 w-24 rounded-xl"
          : size === "large"
            ? "h-36 w-36 rounded-2xl bg-transparent"
            : size === "tiny"
              ? "h-9 w-9 rounded-3xl bg-transparent"
            : size === "small"
              ? "h-14 w-14 rounded-xl bg-transparent"
            : size === "fill"
                ? "h-full w-full rounded-[inherit] bg-transparent"
              : "h-24 w-24 rounded-xl bg-transparent",
        isEvolving && "animate-[pulse_1.4s_ease-in-out_infinite]",
      )}
    >
      {source ? (
        <img
          src={source}
          alt={species}
          width={imageSize}
          height={imageSize}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={clsx(
            "pixelated h-full w-full object-contain transition-[filter,transform] duration-200 ease-out",
            isEvolving ? "scale-[1.08] brightness-125 saturate-150" : "brightness-100",
          )}
          draggable={false}
          onError={() => setFailedSource(source ?? null)}
        />
      ) : (
        <div className="display-face micro-copy text-center text-muted">{species}</div>
      )}
      {chrome === "framed" ? <div className="sprite-highlight pointer-events-none absolute inset-0" /> : null}
    </div>
  );
}
