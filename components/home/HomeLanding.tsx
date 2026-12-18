import { GeistPixelCircle } from "geist/font/pixel";
import clsx from "clsx";
import {
  ArrowRight,
  BookOpenText,
  Flag,
  Gamepad2,
  MapPinned,
  Route,
  ShieldCheck,
  Swords,
  WandSparkles,
} from "lucide-react";

import {
  ActionLink,
  GameActionLink,
  HeroSignal,
  LandingBackdrop,
} from "@/components/home/landingParts";
import { GAME_LANDING_LIST, type GameLanding } from "@/lib/gameLanding";

const highlights = [
  {
    title: "Builder centrado en la run",
    body: "Roster editable, spreads, naturalezas, movesets y lectura inmediata de cobertura y presión defensiva.",
    icon: ShieldCheck,
  },
  {
    title: "Path por combates",
    body: "Rivales, líderes, villanos y Liga ordenados por checkpoint, con los equipos que vas a enfrentar.",
    icon: Route,
  },
  {
    title: "Intel de matchup",
    body: "Recomendaciones de capturas, huecos de cobertura, amenazas defensivas y moves útiles para el tramo actual.",
    icon: Swords,
  },
] as const;

export function HomeLanding() {
  return (
    <main className="relative overflow-hidden">
      <LandingBackdrop />

      <section className="relative mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
        <article className="relative overflow-hidden rounded-[1.4rem] px-5 py-6 sm:px-7 sm:py-8">
          <div className="top-accent-rule absolute inset-x-0 top-0 h-px" />
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-accent">
            {GAME_LANDING_LIST.map((landing, index) => (
              <span
                key={landing.game}
                className={clsx(
                  "pill-round px-3 py-1",
                  index === 0 ? "primary-badge" : "border border-line text-muted",
                )}
              >
                {landing.badge}
              </span>
            ))}
            <span className="pill-round border border-line px-3 py-1 text-muted">ROM hacks de Black 2</span>
          </div>

          <div className="mt-7 max-w-4xl">
            <p className={clsx(GeistPixelCircle.className, "text-sm uppercase tracking-[0.12em] text-accent")}>
              Team builder + run guide
            </p>
            <h1
              className={clsx(
                GeistPixelCircle.className,
                "mt-3 max-w-5xl text-[clamp(2.4rem,5.4vw,4.9rem)] leading-[0.92] tracking-[-0.04em] text-text",
              )}
            >
              arma tu equipo
              <span
                className={clsx(
                  GeistPixelCircle.className,
                  "ml-3 inline-block text-[clamp(1.1rem,2vw,1.65rem)] align-top tracking-[0.24em] text-primary",
                )}
              >
                y decide el siguiente fight
              </span>
              <br />
              en Blaze Black 2 Redux
              <br />
              y Boundless Black 2
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-text-soft sm:text-lg">
              Team builder para los ROM hacks de Pokémon Black 2 / White 2: elige tu juego, arma el roster con los
              datos reales del hack, revisa cobertura y sigue los checkpoints de cada combate importante. Cada juego
              guarda su propia run.
            </p>
          </div>

          <div className="mt-6 grid gap-2.5 sm:max-w-3xl sm:grid-cols-3">
            <HeroSignal icon={WandSparkles} title="Arma el roster" body="Starter, naturaleza, moves, IVs, EVs, formas y evoluciones." />
            <HeroSignal icon={ShieldCheck} title="Lee el matchup" body="Cobertura, roles, amenazas y huecos del equipo actual." />
            <HeroSignal icon={MapPinned} title="Planea la ruta" body="Checkpoints, capturas y siguiente combate importante." />
          </div>
        </article>

        <section aria-labelledby="choose-game" className="mt-2 px-1">
          <div className="flex items-center gap-3 px-4 sm:px-6">
            <span className="icon-tile-md border border-primary-line-soft bg-primary-fill text-primary-soft">
              <Gamepad2 className="h-4 w-4" />
            </span>
            <h2 id="choose-game" className="display-face text-base text-accent">
              Elige tu juego
            </h2>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {GAME_LANDING_LIST.map((landing) => (
              <GameCard key={landing.game} landing={landing} />
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-[1.2rem] px-5 py-5 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="px-1 py-1">
                  <div className="icon-tile-md border border-primary-line-soft bg-primary-fill text-primary-soft">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="display-face mt-4 text-sm text-text">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-4 rounded-[1.2rem] px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="icon-tile-md border border-accent-line-soft bg-accent-fill-soft text-accent-soft">
              <Flag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="display-face text-base text-accent">Créditos y fuentes</h2>
              <p className="text-xs text-muted">Hacks originales y documentación</p>
            </div>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {GAME_LANDING_LIST.map((landing) => (
              <div key={landing.game}>
                <p className="display-face text-xs text-text">{landing.seoName}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{landing.credits.body}</p>
                {landing.credits.href ? (
                  <a
                    href={landing.credits.href}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sm text-accent transition hover:text-text"
                  >
                    <BookOpenText className="h-3.5 w-3.5" />
                    {landing.credits.linkLabel}
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

function GameCard({ landing }: { landing: GameLanding }) {
  return (
    <article className="panel-frame relative overflow-hidden border border-line bg-surface-3/70 px-5 py-5 sm:px-6">
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: landing.accent }} />
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{landing.badge}</p>
      <h3 className={clsx(GeistPixelCircle.className, "mt-2 text-3xl leading-none tracking-[-0.03em] text-text")}>
        {landing.seoName.replace(/^Pokémon /, "")}
      </h3>
      <p className="mt-3 text-sm leading-6 text-text-soft">{landing.tagline}</p>
      <ul className="mt-4 space-y-3">
        {landing.features.map((feature) => (
          <li key={feature.title}>
            <p className="display-face text-xs text-text">{feature.title}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{feature.body}</p>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        <GameActionLink game={landing.game} href="/onboarding" tone="primary">
          Empezar con {landing.badge.replace(/ v[\d.]+$/, "")}
          <ArrowRight className="h-4 w-4" />
        </GameActionLink>
        <ActionLink href={landing.path} tone="ghost">
          Ver guía
        </ActionLink>
      </div>
    </article>
  );
}
