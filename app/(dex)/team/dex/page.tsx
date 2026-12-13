import type { Metadata } from "next";

import { DexScreen } from "@/components/team/screens/DexScreen";
import { getDexListPageData } from "@/lib/builderPageData";
import { getGameConfig } from "@/lib/games";
import { getRequestGame } from "@/lib/serverGame";
import { absoluteUrl, siteConfig } from "@/lib/site";

const KEYWORDS = [
  ...siteConfig.keywords,
  "pokemon move dex redux",
  "pokemon ability dex redux",
  "pokemon item locations blaze black 2 redux",
  "volt white 2 redux item locations",
  "boundless black 2 dex",
];

export async function generateMetadata(): Promise<Metadata> {
  const game = getGameConfig(await getRequestGame());
  return {
    title: game.dexLabel,
    description: `Referencia rapida de Pokemon, movimientos, habilidades y objetos de ${game.fullName} dentro del builder.`,
    keywords: KEYWORDS,
    alternates: {
      canonical: absoluteUrl("/team/dex"),
    },
    openGraph: {
      url: absoluteUrl("/team/dex"),
      title: game.dexLabel,
      description: `Pokedex de ${game.fullName} con fichas de Pokemon, habilidades, movimientos y objetos.`,
    },
  };
}

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TeamDexPage({ searchParams }: PageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const perfDebug = resolvedSearchParams.perf === "1";
  const data = getDexListPageData(perfDebug, await getRequestGame());

  return <DexScreen data={data} />;
}
