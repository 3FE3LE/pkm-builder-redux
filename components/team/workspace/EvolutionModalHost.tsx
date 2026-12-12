"use client";

import { AnimatePresence } from "motion/react";

import { useTeamEvolution } from "@/components/BuilderProvider";
import { EvolutionModal } from "@/components/team/workspace/EvolutionModal";

/** Monta el modal de evolución donde se pueda pedir una evolución (workspace y editor). */
export function EvolutionModalHost() {
  const evolution = useTeamEvolution();

  return (
    <AnimatePresence>
      {evolution.state ? (
        <EvolutionModal
          open
          currentSpecies={evolution.state.currentSpecies}
          currentSpriteUrl={evolution.state.currentSpriteUrl}
          currentAnimatedSpriteUrl={evolution.state.currentAnimatedSpriteUrl}
          nextOptions={evolution.state.nextOptions}
          selectedNext={evolution.state.selectedNext}
          onSelectNext={evolution.actions.select}
          onClose={evolution.actions.close}
          onComplete={evolution.actions.confirm}
        />
      ) : null}
    </AnimatePresence>
  );
}
