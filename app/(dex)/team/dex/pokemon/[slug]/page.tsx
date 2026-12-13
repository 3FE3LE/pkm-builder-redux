import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DexPokemonDetailScreen } from "@/components/team/screens/DexPokemonDetailScreen";
import { getDexPokemonDetailPageData, getDexSpeciesRouteEntry } from "@/lib/dexDetailPageData";
import { getGameConfig } from "@/lib/games";
import { getRequestGame } from "@/lib/serverGame";
import { absoluteUrl, siteConfig } from "@/lib/site";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = await getRequestGame();
  const species = getDexSpeciesRouteEntry(slug, game);
  const dexLabel = getGameConfig(game).dexLabel;

  if (!species) {
    return {
      title: "Pokemon Dex",
      alternates: {
        canonical: absoluteUrl("/team/dex"),
      },
    };
  }

  const description = `Stats, tipos, habilidades, evoluciones y learnset de ${species.name} en ${getGameConfig(game).fullName}.`;

  return {
    title: `${species.name} | ${dexLabel}`,
    description,
    alternates: {
      canonical: absoluteUrl(`/team/dex/pokemon/${species.slug}`),
    },
    openGraph: {
      url: absoluteUrl(`/team/dex/pokemon/${species.slug}`),
      title: `${species.name} | ${dexLabel}`,
      description,
    },
    twitter: {
      title: `${species.name} | ${dexLabel}`,
      description,
    },
    keywords: [
      ...siteConfig.keywords,
      species.name,
      `${species.name} blaze black 2 redux`,
      `${species.name} volt white 2 redux`,
      `${species.name} redux dex`,
      `${species.name} boundless black 2`,
    ],
  };
}

export default async function TeamDexPokemonPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const detail = getDexPokemonDetailPageData(slug, resolvedSearchParams, await getRequestGame());
  if (!detail) {
    notFound();
  }

  return <DexPokemonDetailScreen detail={detail} />;
}
