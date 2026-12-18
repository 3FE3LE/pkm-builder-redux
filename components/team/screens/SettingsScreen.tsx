"use client";

import { redirect, useRouter } from "next/navigation";

import { LoadingState } from "@/components/team/screens/LoadingState";
import { LevelCapSettings } from "@/components/team/settings/LevelCapSettings";
import { TeamScreenHeader, TeamScreenShell } from "@/components/team/screens/ScreenShell";
import { PreferencesSection } from "@/components/team/settings/PreferencesSection";
import { GamePicker } from "@/components/team/shared/GamePicker";
import { useTeamRoster, useTeamSession } from "@/components/BuilderProvider";

export function SettingsScreen() {
  const router = useRouter();
  const session = useTeamSession();
  const team = useTeamRoster();

  if (!session.hydrated) {
    return <LoadingState />;
  }

  if (!session.builderStarted) {
    redirect("/team");
  }

  return (
    <TeamScreenShell width="narrow">
      <TeamScreenHeader title="Ajustes">
        <p className="max-w-2xl text-sm text-muted">
          Ajusta juego, tema, clima base y reglas que afectan recomendaciones y evolución.
        </p>
      </TeamScreenHeader>
      <div className="mb-4 px-1 py-1">
        <p className="display-face text-base text-accent">Juego</p>
        <p className="mt-1 text-sm text-muted">
          Cada juego tiene su propia run. Al cambiar, tu run actual queda guardada y puedes volver a ella.
        </p>
        <GamePicker className="mt-3" showParkedHint />
      </div>
      <LevelCapSettings />
      <PreferencesSection
        evolutionConstraints={session.evolutionConstraints}
        recommendationFilters={session.recommendationFilters}
        userPreferences={session.userPreferences}
        battleWeather={session.battleWeather}
        theme={session.theme}
        onToggleEvolutionConstraint={session.actions.setEvolutionConstraint}
        onToggleRecommendationFilter={session.actions.setRecommendationFilter}
        onSetRecommendationPlaystyle={session.actions.setRecommendationPlaystyle}
        onToggleFavoriteType={session.actions.toggleFavoriteType}
        onToggleAvoidedType={session.actions.toggleAvoidedType}
        onTogglePreferredRole={session.actions.togglePreferredRole}
        onSetBattleWeather={session.actions.setBattleWeather}
        onSetTheme={session.actions.setTheme}
        onResetRun={() => {
          team.actions.resetRun();
          router.replace("/team");
        }}
      />
    </TeamScreenShell>
  );
}
