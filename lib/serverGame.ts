import { cookies } from "next/headers";

import { GAME_COOKIE, resolveGameId, type GameId } from "@/lib/games";

/** Juego activo de la request, según la cookie que sincroniza el cliente. */
export async function getRequestGame(): Promise<GameId> {
  const cookieStore = await cookies();
  return resolveGameId(cookieStore.get(GAME_COOKIE)?.value);
}
