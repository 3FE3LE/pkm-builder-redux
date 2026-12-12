import type { GameId } from "@/lib/games";
import type { RunProgression } from "@/lib/runEncounters";
"use client";

import type { ParsedDocs } from "@/lib/docsSchema";
import type { RemoteMove, RemotePokemon } from "@/lib/teamAnalysis";
import type { EditableMember } from "@/lib/builderStore";

export type BuilderDataProps = {
  game?: GameId;
  /** Progresión de la run del juego; null/undefined = la de Redux. */
  progression?: RunProgression | null;
  docs: ParsedDocs;
  speciesOptions: string[];
  speciesCatalog: {
    name: string;
    slug: string;
    dex: number;
    types: string[];
  }[];
  moveIndex: Record<string, RemoteMove>;
  canonicalPokemonIndex: Record<string, RemotePokemon>;
  pokemonIndex: Record<string, RemotePokemon>;
  abilityCatalog: { name: string; effect?: string }[];
  itemCatalog: {
    name: string;
    category?: string;
    effect?: string;
    sprite?: string | null;
  }[];
};

export type MoveModalTab = "levelUp" | "machines";

export type MovePickerState = {
  memberId: string;
  slotIndex: number | null;
};

export type EvolutionOption = {
  species: string;
  spriteUrl?: string;
  animatedSpriteUrl?: string;
  eligible?: boolean;
  reasons?: string[];
};

export type EvolutionState = {
  memberId: string;
  currentSpecies: string;
  currentSpriteUrl?: string;
  currentAnimatedSpriteUrl?: string;
  nextOptions: EvolutionOption[];
  selectedNext: string | null;
};

export type CompareMembers = [EditableMember, EditableMember];
