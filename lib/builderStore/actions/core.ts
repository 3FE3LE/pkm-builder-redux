import { createEmptyRunState, createStartedRunState } from "@/lib/runState";
import { createEditable } from "@/lib/builderStore/factory";
import type { BuilderStore } from "@/lib/builderStore/types";

import type { BuilderSet } from "@/lib/builderStore/actions/shared";

type CoreActions = Pick<
  BuilderStore,
  | "setHydrated"
  | "setBuilderStarted"
  | "setStarter"
  | "beginRun"
  | "setMilestoneId"
  | "resetRun"
  | "switchGame"
>;

export function createCoreActions(set: BuilderSet): CoreActions {
  return {
    setHydrated: (hydrated) => set({ hydrated }),
    setBuilderStarted: (builderStarted) =>
      set((state) => ({
        run: {
          ...state.run,
          started: builderStarted,
        },
      })),
    setStarter: (starter) =>
      set((state) => ({
        run: {
          ...state.run,
          starter,
        },
      })),
    beginRun: (starter, species, nickname = "") => {
      const lead = createEditable(species, true);
      lead.nickname = nickname.trim() || species;
      set((state) => ({
        run: createStartedRunState(starter, lead, state.run.game),
      }));
    },
    setMilestoneId: (milestoneId) =>
      set((state) => ({
        run: {
          ...state.run,
          progress: {
            ...state.run.progress,
            milestoneId,
          },
        },
      })),
    resetRun: () =>
      set((state) => ({
        run: createEmptyRunState(state.run.game),
      })),
    switchGame: (game) =>
      set((state) => {
        if (state.run.game === game) {
          return {};
        }
        const { [game]: parked, ...rest } = state.parkedRuns;
        const nextRun = parked ?? {
          ...createEmptyRunState(game),
          preferences: {
            ...createEmptyRunState(game).preferences,
            theme: state.run.preferences.theme,
          },
        };
        return {
          run: nextRun,
          parkedRuns: {
            ...rest,
            [state.run.game]: state.run,
          },
        };
      }),
  };
}
