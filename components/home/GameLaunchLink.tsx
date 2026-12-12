"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";

import { writeGameCookie } from "@/components/providers/GameSync";
import { useBuilderStore } from "@/lib/builderStore";
import type { GameId } from "@/lib/games";

/**
 * Enlace que activa un juego antes de navegar: guarda la run actual del otro juego,
 * retoma (o crea) la de este y fija la cookie para que el servidor renderice su data.
 */
export function GameLaunchLink({
  game,
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { game: GameId; href: string }) {
  const router = useRouter();
  const switchGame = useBuilderStore((state) => state.switchGame);
  const currentGame = useBuilderStore((state) => state.run.game);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (currentGame !== game) {
      switchGame(game);
    }
    writeGameCookie(game);
    router.push(href);
  }

  return <Link href={href} onClick={handleClick} {...props} />;
}
