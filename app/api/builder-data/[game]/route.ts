import { getBuilderPageData } from "@/lib/builderPageData";
import { GAME_IDS, isGameId } from "@/lib/games";

export const dynamicParams = false;

/**
 * Catálogos del builder (índice, movimientos, objetos, learnsets empaquetados) como JSON estático.
 * La Dex los pide solo cuando hay una run en curso, en vez de incrustarlos en cada ficha.
 */
export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  if (!isGameId(game)) {
    return Response.json({ error: "Juego desconocido" }, { status: 404 });
  }
  return Response.json(getBuilderPageData(game));
}
