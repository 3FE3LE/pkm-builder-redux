"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";

import { LoadingState } from "@/components/team/screens/LoadingState";
import { WorkspaceScreen } from "@/components/team/screens/WorkspaceScreen";
import { useTeamSession } from "@/components/BuilderProvider";
import { writeGameCookie } from "@/components/providers/GameSync";
import { useBuilderStore } from "@/lib/builderStore";
import { importPokemonFromHash } from "@/lib/pokemonTransfer";

export function WorkspaceRoute() {
  const session = useTeamSession();
  const router = useRouter();
  const params = useParams<{ token?: string }>();
  const searchParams = useSearchParams();
  const handledImportRef = useRef<string | null>(null);
  const sharedImportToken = params?.token ?? searchParams.get("m");

  useEffect(() => {
    if (session.hydrated && !session.builderStarted) {
      router.replace("/onboarding");
    }
  }, [router, session.builderStarted, session.hydrated]);

  useEffect(() => {
    if (!session.hydrated || !sharedImportToken || handledImportRef.current === sharedImportToken) {
      return;
    }

    handledImportRef.current = sharedImportToken;
    const imported = importPokemonFromHash(sharedImportToken);
    if (imported.ok) {
      const store = useBuilderStore.getState();
      if (store.run.game !== imported.game) {
        // El Pokémon se guarda en la run de su juego para que se apliquen sus reglas.
        store.switchGame(imported.game);
        writeGameCookie(imported.game);
      }
      const current = useBuilderStore.getState();
      current.saveMemberToPc(imported.member);
      if (!current.run.started) {
        current.setBuilderStarted(true);
      }
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("m");
    const query = nextParams.toString();
    router.replace(query ? `/team?${query}` : "/team");
  }, [
    params,
    router,
    searchParams,
    session.hydrated,
    sharedImportToken,
  ]);

  if (!session.hydrated) {
    return <LoadingState variant="workspace" />;
  }

  if (!session.builderStarted) {
    return <LoadingState variant="workspace" />;
  }

  return <WorkspaceScreen />;
}
