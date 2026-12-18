export function normalizeName(input?: string | null) {
  return (input ?? "")
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

export function formatName(input: string) {
  return input
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function toTitleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

/** Carpeta pública con el único estilo de sprite de la app (ver scripts/fetch-sprites.mjs). */
export const POKEMON_SPRITE_BASE = "/sprites/pokemon";

/**
 * Sprite de un Pokémon: pixel art estático estilo Black/White para todas las especies y formas,
 * servido desde la propia app. `fallbackSpriteUrl` es el de la especie por número de Pokédex,
 * para formas sin sprite propio (p. ej. megas nuevas) o nombres que no estén en los datos.
 *
 * `animatedSpriteUrl` se mantiene por compatibilidad pero ya no se usa: un solo estilo, estático.
 */
export function buildSpriteUrls(
  name: string,
  dexNumber?: number,
  options?: { shiny?: boolean },
): { spriteUrl?: string; animatedSpriteUrl?: string; fallbackSpriteUrl?: string } {
  const key = normalizeName(name);
  const folder = options?.shiny ? `${POKEMON_SPRITE_BASE}/shiny` : POKEMON_SPRITE_BASE;
  const fallbackSpriteUrl = dexNumber ? `${POKEMON_SPRITE_BASE}/dex/${dexNumber}.png` : undefined;
  return {
    spriteUrl: key ? `${folder}/${encodeURIComponent(key)}.png` : fallbackSpriteUrl,
    animatedSpriteUrl: undefined,
    fallbackSpriteUrl,
  };
}
