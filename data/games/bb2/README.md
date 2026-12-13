# Boundless Black 2

Data del juego `bb2` (ver `lib/games.ts`).

## Base moderna

`pnpm fetch:bb2` descarga los archivos de data de
[Pokémon Showdown](https://github.com/smogon/pokemon-showdown) (MIT) y los
convierte al formato de la app. Los `.ts` se leen con
`scripts/lib/parse-js-literal.mjs`, que **no ejecuta código**. Los fuentes
quedan cacheados en `data/games/bb2/.cache/` (ignorado por git); con
`--offline` se regenera desde esa caché. `--ref <commit>` fija una versión.

Genera en `reference/`:

| Archivo | Contenido |
| --- | --- |
| `pokemon-canonical.json` | 1025 especies (clave `"001"`) + formas, megas y regionales (clave = slug) |
| `pokemon-canonical-learnsets.json` | Learnset de la generación más reciente disponible por forma |
| `moves-canonical.json`, `abilities-canonical.json`, `items-canonical.json` | Catálogos modernos |
| `sprite-form-ids.json` | Slug de forma → id de PokéAPI, para sprites 2D |

y `local-dex/species-list.json` con las especies base.

## Data de la ROM (documentación oficial)

`pnpm extract:bb2` (`scripts/extract-bb2-docs.mjs`) lee
<https://magickappy.github.io/boundless-black-2/docs/>. La página trae un
bloque JSON (`dexdata`) con la data real de la ROM: stats, tipos, habilidades,
learnsets por nivel, MT, tutores y huevo, movimientos y evoluciones. Se lee con
`JSON.parse`, no se ejecuta nada. El resto de las secciones (encuentros,
entrenadores, level caps, MT, legendarios) se lee del HTML. La página queda
cacheada en `.cache/docs/` (`--offline` reutiliza la caché).

Requiere haber corrido antes `pnpm fetch:bb2`, porque usa la base moderna para
mapear los nombres de la ROM ("Mega Charizard X", "Cosplay Pikachu",
"AncientPower") a los slugs y nombres de la app. Ojo: el número `d` de la ROM
**no** es el de la Pokédex nacional desde Gen 6.

| Archivo | Contenido |
| --- | --- |
| `reference/pokemon-overrides.json` | Data de la ROM sobre la base moderna (se regenera) |
| `reference/ability-overrides.json` | Habilidades de la ROM que la base no trae |
| `reference/wild-areas.json` | Encuentros por zona y método, con `phase` (pre/post/johto) |
| `reference/gift-pokemon.json` | Legendarios y secretos (nivel, lugar, requisito) |
| `reference/item-locations.json` | MT y objetos clave por lugar |
| `reference/level-caps.json` | Level cap por medalla y siguiente jefe |
| `reference/tms.json`, `reference/key-items.json` | MT nuevas y objetos clave |
| `reference/trainers.json` | Equipos de entrenadores por modo (Normal/Challenge) o starter |
| `local-dex/move-index.json` | Movimientos con los números de la ROM y nombres modernos |
| `local-dex/dex-docs.json` | Encuentros/regalos/objetos para la dex |

Las Gigamax de la ROM son megas (`tag: "Mega"`): se agregan como formas nuevas
(`charizard-gmax`, …) con `entry`, y heredan el learnset de su especie base.

## Ajustes manuales

`reference/pokemon-overrides-custom.json` **no** se regenera. Se fusiona encima
de la data extraída cada vez que corre `pnpm extract:bb2`. Por slug:

- `complete.{types,stats,abilities}` reemplaza,
- `learnsets.levelUp` reemplaza; `learnsets.machines` reemplaza si
  `replaceMachines: true`, si no se suma,
- `hidden: true` oculta una forma,
- `entry: {…}` agrega una forma que no existe en la base.

`reference/item-overrides.json` se fusiona por slug sobre el catálogo de objetos.

## Regenerar todo

```bash
pnpm fetch:bb2     # base moderna (Showdown)
pnpm extract:bb2   # data de la ROM (docs oficiales)
```
