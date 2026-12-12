import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ComponentType, ReactNode } from "react";

import { GameLaunchLink } from "@/components/home/GameLaunchLink";
import type { GameId } from "@/lib/games";

type Tone = "primary" | "secondary" | "ghost";

export function actionClassName(tone: Tone) {
  return clsx(
    "cta-surface",
    tone === "primary" &&
      "border-primary-line-strong bg-primary-fill-strong text-primary-soft hover:bg-primary-fill-hover",
    tone === "secondary" && "border-accent-line bg-accent-fill text-accent-soft hover:bg-accent-fill-hover",
    tone === "ghost" && "border-line bg-surface-3 text-text hover:bg-surface-6",
  );
}

export function ActionLink({
  href,
  children,
  tone,
  ...props
}: Omit<ComponentProps<typeof Link>, "className"> & { href: string; children: ReactNode; tone: Tone }) {
  return (
    <Link href={href} className={actionClassName(tone)} {...props}>
      {children}
    </Link>
  );
}

/** CTA que activa el juego antes de entrar al builder. */
export function GameActionLink({
  game,
  href,
  children,
  tone,
}: {
  game: GameId;
  href: string;
  children: ReactNode;
  tone: Tone;
}) {
  return (
    <GameLaunchLink game={game} href={href} className={actionClassName(tone)}>
      {children}
    </GameLaunchLink>
  );
}

export function HeroSignal({
  icon: Icon,
  title,
  body,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="panel-frame border border-line bg-surface-3/80 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.8rem] border border-line bg-surface-5 text-accent">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="display-face text-sm text-text">{title}</p>
          <p className="mt-1 text-xs leading-5 text-muted">{body}</p>
        </div>
      </div>
    </div>
  );
}

export function LandingBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 opacity-70">
      <div className="spotlight-primary absolute left-[8%] top-16 h-56 w-56 rounded-full blur-2xl" />
      <div className="spotlight-accent absolute right-[10%] top-28 h-72 w-72 rounded-full blur-3xl" />
      <div className="spotlight-info absolute bottom-16 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl" />
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
