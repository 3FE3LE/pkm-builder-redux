import type { Metadata } from "next";
import { Suspense } from "react";

import { WorkspaceRoute } from "@/components/team/screens/WorkspaceRoute";
import { GAMES } from "@/lib/games";
import { inspectPokemonTransfer } from "@/lib/pokemonTransfer";
import { absoluteUrl } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const shared = inspectPokemonTransfer(token);

  if (!shared) {
    return {
      title: "Pokemon compartido",
      description: "Importa este Pokemon directamente en tu caja del builder.",
    };
  }

  const title = `${shared.nickname || shared.species} · ${shared.species}`;
  const description = [
    GAMES[shared.game].fullName,
    `Lv. ${shared.level}`,
    shared.ability ? `Habilidad: ${shared.ability}` : "",
    shared.item ? `Item: ${shared.item}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  // La imagen la agrega Next desde opengraph-image.tsx (su URL lleva un sufijo
  // generado, así que no se escribe a mano).
  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: absoluteUrl(`/team/share/${token}`),
    },
  };
}

export default function TeamSharePage() {
  return (
    <Suspense fallback={null}>
      <WorkspaceRoute />
    </Suspense>
  );
}
