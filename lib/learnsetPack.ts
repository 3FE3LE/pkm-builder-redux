// Empaqueta los learnsets del índice de Pokémon para mandarlos al cliente.
// Los learnsets son ~70% del payload del builder (5,5 MB en BB2) y se repiten
// muchísimo: los mismos nombres de movimiento y fuentes de MT en cada especie, y
// learnsets idénticos entre formas. Aquí se pasan a una tabla de movimientos,
// una de fuentes y strings compactos deduplicados; el cliente los reconstruye
// una sola vez con `unpackPokemonIndex`. El resultado es idéntico al original.

type LevelUpEntry = { level: number; move: string };
type MachineEntry = { source: string; move: string; tab: string; machineNumber?: number | null };
type Learnsets = {
  levelUp?: LevelUpEntry[];
  machines?: MachineEntry[];
  eggMoves?: string[];
  [extra: string]: unknown;
};
type IndexEntry = { learnsets?: Learnsets | null; [key: string]: unknown };

export type LearnsetPack = {
  /** Nombres de movimiento. */
  moves: string[];
  /** Fuentes de MT/tutor: [source, tab, machineNumber]; -1 = la entrada no trae número. */
  sources: [string, string, number | null][];
  /** Learnsets codificados, sin repetir. */
  sets: string[];
  /** Clave del índice -> posición en `sets`. */
  byKey: Record<string, number>;
};

const SECTION = "|";
const ENTRY = ",";
const FIELD = ".";
const ABSENT = "-";
const NO_MACHINE_NUMBER = -1;

function createTable<T>(keyOf: (value: T) => string) {
  const values: T[] = [];
  const positions = new Map<string, number>();
  return {
    values,
    indexOf(value: T) {
      const key = keyOf(value);
      let position = positions.get(key);
      if (position === undefined) {
        position = values.length;
        values.push(value);
        positions.set(key, position);
      }
      return position.toString(36);
    },
  };
}

/** Separa los learnsets del índice. El índice resultante es el mismo sin `learnsets`. */
export function packPokemonIndex<T extends Record<string, IndexEntry>>(index: T) {
  const moves = createTable<string>((move) => move);
  const sources = createTable<[string, string, number | null]>((source) => JSON.stringify(source));
  const sets = createTable<string>((set) => set);
  const byKey: Record<string, number> = {};
  const lean: Record<string, IndexEntry> = {};

  for (const [key, entry] of Object.entries(index)) {
    const { learnsets, ...rest } = entry;
    lean[key] = rest;
    if (!learnsets) {
      continue;
    }
    const { levelUp, machines, eggMoves, ...extra } = learnsets;
    const encoded = [
      levelUp ? levelUp.map((item) => `${item.level.toString(36)}${FIELD}${moves.indexOf(item.move)}`).join(ENTRY) : ABSENT,
      machines
        ? machines
            .map(
              (item) =>
                `${sources.indexOf([
                  item.source,
                  item.tab,
                  item.machineNumber === undefined ? NO_MACHINE_NUMBER : item.machineNumber,
                ])}${FIELD}${moves.indexOf(item.move)}`,
            )
            .join(ENTRY)
        : ABSENT,
      eggMoves ? eggMoves.map((move) => moves.indexOf(move)).join(ENTRY) : ABSENT,
      Object.keys(extra).length ? JSON.stringify(extra) : "",
    ].join(SECTION);
    byKey[key] = Number.parseInt(sets.indexOf(encoded), 36);
  }

  return {
    pokemonIndex: lean as { [K in keyof T]: Omit<T[K], "learnsets"> },
    learnsetPack: {
      moves: moves.values,
      sources: sources.values,
      sets: sets.values,
      byKey,
    } satisfies LearnsetPack,
  };
}

function splitList(text: string) {
  return text ? text.split(ENTRY) : [];
}

function decodeSet(encoded: string, pack: LearnsetPack): Learnsets {
  const [levelUpText, machinesText, eggText, ...extraParts] = encoded.split(SECTION);
  const extraText = extraParts.join(SECTION);
  const move = (position: string) => pack.moves[Number.parseInt(position, 36)];
  const learnsets: Learnsets = {};
  if (levelUpText !== ABSENT) {
    learnsets.levelUp = splitList(levelUpText).map((item) => {
      const [level, moveIndex] = item.split(FIELD);
      return { level: Number.parseInt(level, 36), move: move(moveIndex) };
    });
  }
  if (machinesText !== ABSENT) {
    learnsets.machines = splitList(machinesText).map((item) => {
      const [sourceIndex, moveIndex] = item.split(FIELD);
      const [source, tab, machineNumber] = pack.sources[Number.parseInt(sourceIndex, 36)];
      const entry: MachineEntry = { source, move: move(moveIndex), tab };
      if (machineNumber !== NO_MACHINE_NUMBER) {
        entry.machineNumber = machineNumber;
      }
      return entry;
    });
  }
  if (eggText !== ABSENT) {
    learnsets.eggMoves = splitList(eggText).map(move);
  }
  return extraText ? { ...learnsets, ...JSON.parse(extraText) } : learnsets;
}

/** Inverso de `packPokemonIndex`. Las formas con el mismo learnset comparten el objeto. */
export function unpackPokemonIndex<T extends Record<string, object>>(index: T, pack?: LearnsetPack | null) {
  if (!pack) {
    return index;
  }
  const decoded = new Map<number, Learnsets>();
  const full: Record<string, object> = {};
  for (const [key, entry] of Object.entries(index)) {
    const position = pack.byKey[key];
    if (position === undefined) {
      full[key] = entry;
      continue;
    }
    let learnsets = decoded.get(position);
    if (!learnsets) {
      learnsets = decodeSet(pack.sets[position], pack);
      decoded.set(position, learnsets);
    }
    full[key] = { ...entry, learnsets };
  }
  return full as T;
}
