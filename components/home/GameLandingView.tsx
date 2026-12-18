import Link from "next/link";
import { GeistPixelCircle } from "geist/font/pixel";
import clsx from "clsx";
import { ArrowRight, BookOpenText, Flag, MapPinned, ShieldCheck, WandSparkles } from "lucide-react";

import {
  ActionLink,
  GameActionLink,
  HeroSignal,
  LandingBackdrop,
} from "@/components/home/landingParts";
import { GAME_LANDING_LIST, type GameLanding } from "@/lib/gameLanding";

const FEATURE_ICONS = [WandSparkles, ShieldCheck, MapPinned] as const;

/** Landing dedicada a un juego (/redux, /boundless-black-2). */
export function GameLandingView({ landing }: { landing: GameLanding }) {
  const otherGames = GAME_LANDING_LIST.filter((entry) => entry.game !== landing.game);
  const shortName = landing.badge.replace(/ v[\d.]+$/, "");

  return (
    <main className="relative overflow-hidden">
      <LandingBackdrop />

      <section className="relative mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_22rem]">
          <article className="relative overflow-hidden rounded-[1.4rem] px-5 py-6 sm:px-7 sm:py-8">
            <div className="absolute inset-x-0 top-0 h-px" style={{ background: landing.accent }} />
            <nav aria-label="Breadcrumb" className="text-xs text-muted">
              <ActionLinkText href="/">Inicio</ActionLinkText>
              <span className="mx-2">/</span>
              <span className="text-text-soft">{landing.seoName}</span>
            </nav>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent">
              <span className="primary-badge pill-round px-3 py-1">{landing.badge}</span>
              <span className="pill-round border border-line px-3 py-1 text-muted">Team builder</span>
              <span className="pill-round border border-line px-3 py-1 text-muted">Guía de run</span>
            </div>

            <div className="mt-7 max-w-4xl">
              <h1
                className={clsx(
                  GeistPixelCircle.className,
                  "max-w-4xl text-[clamp(2.4rem,6vw,5.2rem)] leading-[0.92] tracking-[-0.04em] text-text",
                )}
              >
                team builder de
                <br />
                {landing.seoName.replace(/^Pokémon /, "")}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-text-soft sm:text-lg">{landing.description}</p>
            </div>

            <div className="mt-6 grid gap-2.5 sm:max-w-3xl sm:grid-cols-3">
              {landing.features.map((feature, index) => (
                <HeroSignal
                  key={feature.title}
                  icon={FEATURE_ICONS[index % FEATURE_ICONS.length]}
                  title={feature.title}
                  body={feature.body}
                />
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <GameActionLink game={landing.game} href="/onboarding" tone="primary">
                Empezar run de {shortName}
                <ArrowRight className="h-4 w-4" />
              </GameActionLink>
              <GameActionLink game={landing.game} href="/team/dex" tone="secondary">
                Abrir la {shortName} Dex
              </GameActionLink>
            </div>
            <p className="mt-3 text-sm text-muted">
              Si ya tenías una run de {shortName}, continúas donde la dejaste.
            </p>
          </article>

          <aside className="rounded-[1.2rem] px-5 py-5 sm:px-6">
            <section>
              <div className="flex items-center gap-3">
                <span className="icon-tile-md border border-accent-line-soft bg-accent-fill-soft text-accent-soft">
                  <Flag className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="display-face text-base text-accent">Créditos</h2>
                  <p className="text-xs text-muted">Hack original y documentación</p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-muted">{landing.credits.body}</p>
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
            </section>

            <section className="mt-5 pt-5">
              <div className="flex items-center gap-3">
                <span className="icon-tile-md border border-info-line-soft bg-info-fill-soft text-info-soft">
                  <BookOpenText className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="display-face text-base text-accent">Datos integrados</h2>
                  <p className="text-xs text-muted">Lo que la app usa del hack</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {landing.sources.map((entry) => (
                  <span key={entry} className="chip-surface px-3 py-1.5 text-xs text-muted">
                    {entry}
                  </span>
                ))}
              </div>
            </section>

            {otherGames.length ? (
              <section className="mt-5 pt-5">
                <h2 className="display-face text-base text-accent">También disponible</h2>
                <div className="mt-3 flex flex-col gap-2">
                  {otherGames.map((other) => (
                    <ActionLink key={other.game} href={other.path} tone="ghost">
                      {other.title}
                    </ActionLink>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </section>
    </main>
  );
}

function ActionLinkText({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="text-accent transition hover:text-text">
      {children}
    </Link>
  );
}
