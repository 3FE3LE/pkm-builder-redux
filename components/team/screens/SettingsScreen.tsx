"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { LoadingState } from "@/components/team/screens/LoadingState";
import { LevelCapSettings } from "@/components/team/settings/LevelCapSettings";
import { PreferencesSection } from "@/components/team/settings/PreferencesSection";
import { GamePicker } from "@/components/team/shared/GamePicker";
import { useTeamRoster, useTeamSession } from "@/components/BuilderProvider";

export function SettingsScreen() {
  const router = useRouter();
  const session = useTeamSession();
  const team = useTeamRoster();

  useEffect(() => {
    if (session.hydrated && !session.builderStarted) {
      router.replace("/onboarding");
    }
  }, [router, session.builderStarted, session.hydrated]);

  if (!session.hydrated) {
    return <LoadingState />;
  }

  if (!session.builderStarted) {
    return <LoadingState />;
  }

  return (
    <main className="relative overflow-hidden px-4 py-5 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-4xl">
        <div className="mb-4">
          <p className="display-face text-sm text-accent">Settings</p>
          <h1 className="mt-2 text-2xl text-text">Preferencias del builder</h1>
        </div>
        <div className="mb-5 px-1 py-1">
          <p className="display-face text-sm text-accent">Juego</p>
          <p className="mt-1 text-sm text-muted">
            Cada juego tiene su propia run. Al cambiar, tu run actual queda guardada y puedes volver a ella.
          </p>
          <GamePicker className="mt-3" showParkedHint />
        </div>
        <LevelCapSettings />
        <PreferencesSection
          evolutionConstraints={session.evolutionConstraints}
          recommendationFilters={session.recommendationFilters}
          battleWeather={session.battleWeather}
          theme={session.theme}
          onToggleEvolutionConstraint={session.actions.setEvolutionConstraint}
          onToggleRecommendationFilter={session.actions.setRecommendationFilter}
          onSetBattleWeather={session.actions.setBattleWeather}
          onSetTheme={session.actions.setTheme}
          onResetRun={() => {
            team.actions.resetRun();
            router.replace("/onboarding");
          }}
        />
      </section>
    </main>
  );
}
