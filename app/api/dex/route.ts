import { NextResponse } from "next/server";

import { normalizeName } from "@/lib/domain/names";
import {
  getLocalAbilityIndex,
  getLocalItemIndex,
  getLocalMoveIndex,
  getLocalPokemonIndex,
  getLocalSpeciesList,
  getPokemonAbilitySlots,
} from "@/lib/localDex";
import { GAME_COOKIE, resolveGameId } from "@/lib/games";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cookieGame = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([key]) => key === GAME_COOKIE)?.[1];
  const game = resolveGameId(searchParams.get("game") ?? cookieGame);
  const pokemon = searchParams.get("pokemon");
  const move = searchParams.get("move");
  const item = searchParams.get("item");
  const ability = searchParams.get("ability");
  const speciesList = searchParams.get("speciesList");
  const movesList = searchParams.get("movesList");
  const abilitiesList = searchParams.get("abilitiesList");
  const itemsList = searchParams.get("itemsList");

  if (speciesList) {
    return NextResponse.json(getLocalSpeciesList(game));
  }

  if (movesList) {
    const moveIndex = getLocalMoveIndex(game) as Record<string, any>;
    const pokemonIndex = getLocalPokemonIndex(game) as Record<string, any>;
    const speciesList = getLocalSpeciesList(game);
    const ownersByMove = new Map<string, { levelUp: string[]; machines: string[] }>();

    speciesList.forEach((species) => {
      const pokemon = pokemonIndex[normalizeName(species.slug)] ?? pokemonIndex[normalizeName(species.name)];
      if (!pokemon) {
        return;
      }
      const seenLevelUp = new Set<string>();
      const seenMachines = new Set<string>();

      (pokemon.learnsets?.levelUp ?? []).forEach((entry: any) => {
        const key = normalizeName(entry.move);
        if (!key || seenLevelUp.has(key)) {
          return;
        }
        seenLevelUp.add(key);
        const current = ownersByMove.get(key) ?? { levelUp: [], machines: [] };
        ownersByMove.set(key, {
          ...current,
          levelUp: [...current.levelUp, pokemon.name],
        });
      });

      (pokemon.learnsets?.machines ?? []).forEach((entry: any) => {
        const key = normalizeName(entry.move);
        if (!key || seenMachines.has(key)) {
          return;
        }
        seenMachines.add(key);
        const current = ownersByMove.get(key) ?? { levelUp: [], machines: [] };
        ownersByMove.set(key, {
          ...current,
          machines: [...current.machines, pokemon.name],
        });
      });
    });

    return NextResponse.json({
      entries: Object.values(moveIndex).sort((left: any, right: any) => left.name.localeCompare(right.name)),
      ownersByMove: Object.fromEntries(
        Array.from(ownersByMove.entries()).map(([key, value]) => [
          key,
          {
            levelUp: Array.from(new Set(value.levelUp)).sort((left, right) => left.localeCompare(right)),
            machines: Array.from(new Set(value.machines)).sort((left, right) => left.localeCompare(right)),
          },
        ]),
      ),
    });
  }

  if (abilitiesList) {
    const abilityIndex = getLocalAbilityIndex(game) as Record<string, any>;
    const pokemonIndex = getLocalPokemonIndex(game) as Record<string, any>;
    const speciesList = getLocalSpeciesList(game);
    const ownersByAbility = new Map<string, { regular: string[]; hidden: string[] }>();

    speciesList.forEach((species) => {
      const pokemon = pokemonIndex[normalizeName(species.slug)] ?? pokemonIndex[normalizeName(species.name)];
      if (!pokemon) {
        return;
      }
      const abilitySlots = getPokemonAbilitySlots(pokemon.slug ?? pokemon.name, game);

      abilitySlots.regular.forEach((ability: string) => {
        const key = normalizeName(ability);
        if (!key) {
          return;
        }
        const current = ownersByAbility.get(key) ?? { regular: [], hidden: [] };
        ownersByAbility.set(key, {
          regular: [...current.regular, pokemon.name],
          hidden: current.hidden,
        });
      });

      abilitySlots.hidden.forEach((ability: string) => {
        const key = normalizeName(ability);
        if (!key) {
          return;
        }
        const current = ownersByAbility.get(key) ?? { regular: [], hidden: [] };
        ownersByAbility.set(key, {
          regular: current.regular,
          hidden: [...current.hidden, pokemon.name],
        });
      });
    });

    return NextResponse.json({
      entries: Object.values(abilityIndex).sort((left: any, right: any) => left.name.localeCompare(right.name)),
      ownersByAbility: Object.fromEntries(
        Array.from(ownersByAbility.entries()).map(([key, value]) => [
          key,
          {
            regular: Array.from(new Set(value.regular)).sort((left, right) => left.localeCompare(right)),
            hidden: Array.from(new Set(value.hidden)).sort((left, right) => left.localeCompare(right)),
          },
        ]),
      ),
    });
  }

  if (itemsList) {
    const itemIndex = getLocalItemIndex(game) as Record<string, any>;
    return NextResponse.json({
      entries: Object.values(itemIndex).sort((left: any, right: any) => left.name.localeCompare(right.name)),
    });
  }

  if (!pokemon && !move && !item && !ability) {
    return NextResponse.json({ error: "Missing pokemon, move, item or ability query parameter." }, { status: 400 });
  }

  if (pokemon) {
    const pokemonIndex = getLocalPokemonIndex(game) as Record<string, any>;
    const moveIndex = getLocalMoveIndex(game) as Record<string, any>;
    const entry = pokemonIndex[normalizeName(pokemon)];
    if (!entry) {
      return NextResponse.json({ error: `Pokemon not found: ${pokemon}` }, { status: 404 });
    }
    return NextResponse.json({
      kind: "pokemon",
      ...entry,
      learnsets: {
        levelUp: entry.learnsets.levelUp.map((item: any) => ({
          ...item,
          details: moveIndex[normalizeName(item.move)] ?? null,
        })),
        machines: entry.learnsets.machines.map((item: any) => ({
          ...item,
          details: moveIndex[normalizeName(item.move)] ?? null,
        })),
        eggMoves: entry.learnsets.eggMoves ?? [],
      },
    });
  }

  const moveIndex = getLocalMoveIndex(game) as Record<string, any>;
  if (move) {
    const entry = moveIndex[normalizeName(move)];
    if (!entry) {
      return NextResponse.json({ error: `Move not found: ${move}` }, { status: 404 });
    }
    return NextResponse.json({
      kind: "move",
      ...entry,
    });
  }

  if (item) {
    const itemIndex = getLocalItemIndex(game) as Record<string, any>;
    const entry = itemIndex[normalizeName(item)];
    if (!entry) {
      return NextResponse.json({ error: `Item not found: ${item}` }, { status: 404 });
    }
    return NextResponse.json({
      kind: "item",
      ...entry,
    });
  }

  const abilityIndex = getLocalAbilityIndex(game) as Record<string, any>;
  const entry = abilityIndex[normalizeName(ability!)];
  if (!entry) {
    return NextResponse.json({ error: `Ability not found: ${ability}` }, { status: 404 });
  }
  return NextResponse.json({
    kind: "ability",
    ...entry,
  });
}
