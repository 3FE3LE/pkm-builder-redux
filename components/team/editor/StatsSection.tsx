"use client";

import { useMemo } from 'react';

import { RoleAxesCard } from '@/components/team/shared/RoleAxes';
import { SpreadTable } from "@/components/team/editor/SpreadTable";
import { EffectiveStatsRadar } from '@/components/team/shared/StatRadar';
import { MetaBadge, MiniPill } from '@/components/team/UI';
import {
  applyStatModifiers,
  BattleWeather,
  calculateEffectiveStats,
  getNatureEffect,
  getStatModifiers,
} from '@/lib/domain/battle';

import type {
  AbilityCatalogEntry,
  IssueGetter,
  ItemCatalogEntry,
  Update,
} from "@/components/team/editor/types";
import type { MemberRoleRecommendation } from "@/lib/domain/roleAnalysis";
import type { ResolvedTeamMember } from "@/lib/teamAnalysis";
import type { EditableMember } from "@/lib/builderStore";

const editorSectionTitleClassName = "display-face text-base text-accent";
const editorSectionHeaderRowClassName = "flex flex-wrap items-center justify-between gap-3";

export function StatsSection({
  member,
  resolved,
  roleRecommendation,
  currentLevel,
  currentNature,
  currentAbility,
  currentItem,
  weather,
  abilityCatalog,
  itemCatalog,
  hasEvolution,
  getIssue,
  updateEditorMember,
}: {
  member: EditableMember;
  resolved?: ResolvedTeamMember;
  roleRecommendation?: MemberRoleRecommendation;
  currentLevel: number;
  currentNature: string;
  currentAbility: string;
  currentItem: string;
  weather: BattleWeather;
  abilityCatalog: AbilityCatalogEntry[];
  itemCatalog: ItemCatalogEntry[];
  hasEvolution: boolean;
  getIssue: IssueGetter;
  updateEditorMember: Update;
}) {
  const previewIvs = member.ivs as Partial<EditableMember["ivs"]>;
  const previewEvs = member.evs as Partial<EditableMember["evs"]>;
  const previewAbilityDetails =
    abilityCatalog.find((entry) => entry.name === currentAbility) ??
    resolved?.abilityDetails ??
    null;
  const previewItemDetails =
    itemCatalog.find((entry) => entry.name === currentItem) ??
    resolved?.itemDetails ??
    null;
  const previewNatureEffect = getNatureEffect(currentNature);
  const previewStatModifiers = useMemo(
    () =>
      getStatModifiers({
        species: String(member.species ?? ""),
        itemName: currentItem,
        itemEffect: previewItemDetails?.effect,
        abilityName: currentAbility,
        abilityEffect: previewAbilityDetails?.effect,
        canEvolve: hasEvolution,
        weather,
        resolvedTypes: resolved?.resolvedTypes,
      }),
    [
      currentAbility,
      currentItem,
      hasEvolution,
      member.species,
      previewAbilityDetails?.effect,
      previewItemDetails?.effect,
      resolved?.resolvedTypes,
      weather,
    ],
  );
  const previewEffectiveStats = useMemo(() => {
    if (!resolved?.resolvedStats) {
      return undefined;
    }
    return applyStatModifiers(
      calculateEffectiveStats(
        resolved.resolvedStats,
        currentLevel,
        currentNature,
        previewIvs,
        previewEvs,
      ),
      previewStatModifiers,
    );
  }, [
    currentLevel,
    currentNature,
    previewEvs,
    previewIvs,
    previewStatModifiers,
    resolved?.resolvedStats,
  ]);
  return (
    <section className="flex flex-col gap-3">
      <div className={editorSectionHeaderRowClassName}>
        <p className={editorSectionTitleClassName}>Perfil del slot</p>
        {resolved?.resolvedStats ? (
          <MiniPill>BST {resolved.resolvedStats.bst}</MiniPill>
        ) : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
        <SpreadTable
          baseStats={resolved?.resolvedStats}
          finalStats={previewEffectiveStats}
          natureEffect={previewNatureEffect}
          ivs={member.ivs}
          evs={member.evs}
          getIssue={getIssue}
          onChangeIvs={(updater) =>
            updateEditorMember((current) => ({ ...current, ivs: updater(current.ivs) }))
          }
          onChangeEvs={(updater) =>
            updateEditorMember((current) => ({ ...current, evs: updater(current.evs) }))
          }
        />
        <div className="mx-auto w-full min-w-0 max-w-[24rem] space-y-3">
          {previewEffectiveStats && resolved?.resolvedStats ? (
            <EffectiveStatsRadar
              effectiveStats={previewEffectiveStats}
              baseStats={resolved.resolvedStats}
              level={currentLevel}
              nature={currentNature}
              ivs={previewIvs}
              evs={previewEvs}
              statModifiers={previewStatModifiers}
              natureEffect={previewNatureEffect}
            />
          ) : (
            <p className="text-sm text-muted">
              Completa una especie válida para ver el cálculo.
            </p>
          )}
          {resolved?.statModifiers?.length ? (
            <div className="flex flex-wrap gap-2">
              {resolved.statModifiers.map((modifier) => (
                <MetaBadge
                  key={`stat-mod-${modifier.source}-${modifier.stat}-${modifier.label}`}
                  label={`${modifier.source}: ${modifier.label}`}
                />
              ))}
            </div>
          ) : null}
          {roleRecommendation && resolved?.resolvedStats ? (
            <div className="flex justify-center">
              <RoleAxesCard role={roleRecommendation} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
