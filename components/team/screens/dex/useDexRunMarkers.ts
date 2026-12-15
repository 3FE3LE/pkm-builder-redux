"use client";

import { useMemo } from "react";
import useSWRImmutable from "swr/immutable";

import type { BuilderDataProps } from "@/hooks/types";
import { useBuilderStoreState } from "@/hooks/useBuilderStoreState";
import {
  buildNameIndex,
  resolveEditableMember,
  type BuilderResolverContext,
} from "@/lib/builderResolver";
import { normalizeName } from "@/lib/domain/names";
import { buildCaptureRecommendations } from "@/lib/domain/contextualRecommendations";
import type { GameId } from "@/lib/games";
import { unpackPokemonIndex } from "@/lib/learnsetPack";
import {
  getFurthestMilestoneId,
  getNextRelevantEncounter,
  getRunEncounterCatalog,
  mapEncounterOrderToMilestoneId,
} from "@/lib/runEncounters";

async function fetchBuilderData(url: string): Promise<BuilderDataProps> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudieron cargar los catálogos (${response.status})`);
  }
  const payload = (await response.json()) as BuilderDataProps;
  return {
    ...payload,
    pokemonIndex: unpackPokemonIndex(payload.pokemonIndex, payload.learnsetPack),
  };
}

const EMPTY_SPECIES = new Set<string>();

/**
 * Marcas de "capturado" y "sugerido" en la Dex. Las sugerencias necesitan los catálogos completos
 * del builder: se descargan aparte (JSON estático, cacheado) y solo si hay una run con equipo.
 */
export function useDexRunMarkers(game: GameId) {
  const store = useBuilderStoreState();
  const needsCatalogs =
    store.hydrated && store.run.started && store.currentTeam.some((member) => member.species.trim());
  const { data } = useSWRImmutable(
    needsCatalogs ? `/api/builder-data/${game}` : null,
    fetchBuilderData,
  );

  const encounterCatalog = useMemo(
    () => getRunEncounterCatalog(store.run.progress.mode, data?.progression),
    [store.run.progress.mode, data?.progression],
  );
  const nextEncounter = useMemo(
    () => getNextRelevantEncounter(encounterCatalog, store.completedEncounterIds),
    [encounterCatalog, store.completedEncounterIds],
  );
  const contextualMilestoneId = useMemo(
    () =>
      getFurthestMilestoneId(
        store.milestoneId,
        nextEncounter ? mapEncounterOrderToMilestoneId(nextEncounter.order) : null,
      ),
    [store.milestoneId, nextEncounter],
  );
  const resolverContext = useMemo<BuilderResolverContext | null>(
    () =>
      data
        ? {
            docs: data.docs,
            pokemonByName: data.pokemonIndex,
            abilitiesByName: buildNameIndex(data.abilityCatalog),
            itemsByName: buildNameIndex(data.itemCatalog),
            movesByName: data.moveIndex,
            weather: store.battleWeather,
          }
        : null,
    [data, store.battleWeather],
  );
  const resolvedTeam = useMemo(
    () =>
      !resolverContext
        ? []
        : store.currentTeam.map((member) => ({
            ...resolveEditableMember(member, resolverContext),
            locked: member.locked,
          })),
    [resolverContext, store.currentTeam],
  );
  const captureRecommendations = useMemo(
    () =>
      !data || !needsCatalogs
        ? []
        : buildCaptureRecommendations({
            docs: data.docs,
            team: resolvedTeam,
            nextEncounter,
            milestoneId: contextualMilestoneId,
            pokemonByName: data.pokemonIndex,
            moveIndex: data.moveIndex,
            reduxBySpecies: data.reduxBySpecies,
            starter: store.starter,
            filters: store.recommendationFilters,
          }),
    [
      contextualMilestoneId,
      data,
      needsCatalogs,
      nextEncounter,
      resolvedTeam,
      store.recommendationFilters,
      store.starter,
    ],
  );
  const capturedSpecies = useMemo(
    () =>
      new Set(
        (store.hydrated ? store.pokemonLibrary : [])
          .map((member) => normalizeName(member.species))
          .filter(Boolean),
      ),
    [store.hydrated, store.pokemonLibrary],
  );
  const suggestedSpecies = useMemo(
    () =>
      captureRecommendations.length === 0
        ? EMPTY_SPECIES
        : new Set(
            captureRecommendations.map((recommendation) =>
              normalizeName(recommendation.species),
            ),
          ),
    [captureRecommendations],
  );

  return {
    capturedSpecies,
    suggestedSpecies,
  };
}
