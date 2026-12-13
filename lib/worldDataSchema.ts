export type WorldGift = {
  name: string;
  location: string;
  level: string;
  notes: string[];
};

export type WorldTrade = {
  name: string;
  location: string;
  requested: string;
  received: string;
  traits: string[];
};

export type WorldItemLocation = {
  area: string;
  items: string[];
};

export type WorldEncounter = {
  species: string;
  level: string;
  rate?: string | null;
};

export type WorldMethod = {
  method: string;
  encounters: WorldEncounter[];
};

export type WorldArea = {
  area: string;
  /** Fase de la historia (BB2: "pre" | "post" | "johto"). */
  phase?: string | null;
  methods: WorldMethod[];
};

export type WorldData = {
  gifts: WorldGift[];
  trades: WorldTrade[];
  items: WorldItemLocation[];
  wildAreas: WorldArea[];
};

export function normalizeWorldName(input: string) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findWorldArea(areas: WorldArea[], name: string) {
  const wanted = normalizeWorldName(name);
  return areas.find((area) => normalizeWorldName(area.area) === wanted);
}

export function findWorldGifts(gifts: WorldGift[], locationIncludes: string) {
  const wanted = normalizeWorldName(locationIncludes);
  return gifts.filter((gift) => normalizeWorldName(gift.location).includes(wanted));
}

export function findWorldTrades(trades: WorldTrade[], locationIncludes: string) {
  const wanted = normalizeWorldName(locationIncludes);
  return trades.filter((trade) => normalizeWorldName(trade.location).includes(wanted));
}

export function findWorldItems(items: WorldItemLocation[], areaName: string) {
  const wanted = normalizeWorldName(areaName);
  return items.find((item) => normalizeWorldName(item.area) === wanted);
}

export type GameLevelCap = {
  order: number;
  stage: string | null;
  badges: number | null;
  levelCap: number | null;
  until: string | null;
  nextBoss: string | null;
};

export type GameTrainerPokemon = {
  species: string;
  level: number | null;
  item: string | null;
  nature: string | null;
  ability: string | null;
  moves: string[];
};

export type GameTrainerTeam = {
  pick: number;
  mode: "normal" | "challenge" | null;
  label: string | null;
  playerStarter?: string | null;
  party: GameTrainerPokemon[];
};

export type GameTrainer = {
  location: string | null;
  phase: string | null;
  trainerClass: string | null;
  name: string | null;
  cap: string | null;
  byStarter: boolean;
  teams: GameTrainerTeam[];
};

export type GameMachine = {
  machine: string;
  move: string | null;
  where: string | null;
  stage: string | null;
  group: string | null;
};
