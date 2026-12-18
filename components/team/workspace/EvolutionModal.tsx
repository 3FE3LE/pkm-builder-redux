"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { PokemonSprite } from "@/components/BuilderShared";
import { Button } from "@/components/ui/Button";

const evolutionModalBackdropClassName =
  "modal-backdrop-strong fixed inset-0 z-160 flex items-start justify-center overflow-y-auto px-3 py-4 backdrop-blur-md sm:items-center sm:px-4 sm:py-6";
const evolutionModalSurfaceClassName =
  "panel-strong relative my-auto w-full max-w-3xl overflow-y-auto rounded-2xl p-4 sm:p-5";
const evolutionModalSurfaceMaxHeightClassName =
  "max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)]";
const evolutionOptionGroupClassName = "flex flex-wrap gap-1.5";
const evolutionOptionButtonClassName = "border-line bg-surface-4";
const evolutionOptionButtonActiveClassName =
  "border-primary-line-strong bg-primary-fill-strong text-primary-soft";
const evolutionPreviewGridClassName =
  "grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center";
const evolutionEmptyStateClassName =
  "flex min-h-36 items-center justify-center rounded-xl border border-line px-4 py-5 text-center text-sm text-muted sm:min-h-44";
const evolutionPreviewCardClassName =
  "flex flex-col items-center justify-center px-2 py-2 text-center sm:px-3 sm:py-3";
const evolutionPreviewHighlightClassName = "evolution-preview-highlight rounded-xl";
const evolutionSequenceShellClassName =
  "relative mx-auto flex min-h-72 w-full max-w-88 flex-col items-center justify-center overflow-hidden rounded-[1.2rem] border border-primary-line-emphasis bg-surface-2 px-4 py-5 sm:min-h-80 sm:max-w-96 sm:py-6";

export function EvolutionModal({
  open,
  currentSpecies,
  currentSpriteUrl,
  currentAnimatedSpriteUrl,
  nextOptions,
  selectedNext,
  onSelectNext,
  onClose,
  onComplete,
}: {
  open: boolean;
  currentSpecies: string;
  currentSpriteUrl?: string;
  currentAnimatedSpriteUrl?: string;
  nextOptions: {
    species: string;
    spriteUrl?: string;
    animatedSpriteUrl?: string;
    eligible?: boolean;
    reasons?: string[];
  }[];
  selectedNext: string | null;
  onSelectNext: (species: string) => void;
  onClose: () => void;
  onComplete: (species: string) => void;
}) {
  const [phase, setPhase] = useState<"confirm" | "animating">("confirm");
  const [animationStage, setAnimationStage] = useState<
    "charge" | "flare" | "morph" | "reveal"
  >("charge");

  function resetSequence() {
    setPhase("confirm");
    setAnimationStage("charge");
  }

  function handleClose() {
    resetSequence();
    onClose();
  }

  function handleComplete(nextSpecies: string) {
    resetSequence();
    onComplete(nextSpecies);
  }

  function handleStartEvolution() {
    if (!selectedNext) {
      return;
    }
    setPhase("animating");
    setAnimationStage("charge");
  }

  if (!open) {
    return null;
  }

  const nextSelection =
    nextOptions.find((option) => option.species === selectedNext) ?? nextOptions[0] ?? null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={evolutionModalBackdropClassName}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        className={clsx(
          evolutionModalSurfaceClassName,
          evolutionModalSurfaceMaxHeightClassName,
        )}
      >
        <div className="sheet-highlight absolute inset-x-0 top-0 h-28" />
        <div className="relative flex justify-end gap-1.5">
            {phase === "animating" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!selectedNext) {
                    return;
                  }
                  handleComplete(selectedNext);
                }}
                className="border-primary-line-strong bg-primary-fill-strong text-primary-soft hover:bg-primary-fill-hover"
              >
                Skip
              </Button>
            ) : null}
            <Button type="button" variant="ghost" size="icon-sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
        </div>

        {phase === "confirm" ? (
          <div className="relative space-y-4">
            {nextOptions.length > 1 ? (
              <div className={evolutionOptionGroupClassName}>
                {nextOptions.map((option) => (
                  <Button
                    key={`evolution-option-${option.species}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={option.eligible === false}
                    onClick={() => onSelectNext(option.species)}
                    title={option.eligible === false ? option.reasons?.join(" · ") : undefined}
                    className={clsx(
                      evolutionOptionButtonClassName,
                      option.eligible === false && "opacity-45",
                      selectedNext === option.species && evolutionOptionButtonActiveClassName,
                    )}
                  >
                    {option.species}
                  </Button>
                ))}
              </div>
            ) : null}

            <div className={evolutionPreviewGridClassName}>
              <EvolutionPreviewCard
                species={currentSpecies}
                spriteUrl={currentSpriteUrl}
                animatedSpriteUrl={currentAnimatedSpriteUrl}
              />
              <div className="flex justify-center">
                <div className="primary-badge flex h-11 w-11 items-center justify-center rounded-full text-accent sm:h-12 sm:w-12">
                  <span className="block text-2xl leading-none sm:text-3xl">→</span>
                </div>
              </div>
              {nextSelection ? (
                <EvolutionPreviewCard
                  species={nextSelection.species}
                  spriteUrl={nextSelection.spriteUrl}
                  animatedSpriteUrl={nextSelection.animatedSpriteUrl}
                  highlight
                />
              ) : (
                <div className={evolutionEmptyStateClassName}>
                    No hay evolución disponible.
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={handleClose}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleStartEvolution}
                disabled={!selectedNext || nextOptions.find((option) => option.species === selectedNext)?.eligible === false}
              >
                Iniciar evolución
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative mt-5">
            <EvolutionSequenceStage
              currentSpecies={currentSpecies}
              currentSpriteUrl={currentSpriteUrl}
              currentAnimatedSpriteUrl={currentAnimatedSpriteUrl}
              nextSpecies={nextSelection?.species ?? "Evolution"}
              nextSpriteUrl={nextSelection?.spriteUrl}
              nextAnimatedSpriteUrl={nextSelection?.animatedSpriteUrl}
              stage={animationStage}
              onAdvanceStage={setAnimationStage}
              onComplete={() => {
                if (!selectedNext) {
                  return;
                }
                handleComplete(selectedNext);
              }}
            />
            <p className="mt-4 text-center text-sm text-muted">
              {animationStage === "charge"
                ? `What? ${currentSpecies} is evolving!`
                : animationStage === "flare"
                  ? `${currentSpecies} is glowing!`
                  : animationStage === "morph"
                    ? "..."
                    : `Congratulations! Your ${currentSpecies} evolved into ${nextSelection?.species ?? "its next form"}!`}
            </p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function EvolutionPreviewCard({
  species,
  spriteUrl,
  animatedSpriteUrl,
  highlight = false,
}: {
  species: string;
  spriteUrl?: string;
  animatedSpriteUrl?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={clsx(
        evolutionPreviewCardClassName,
        highlight && evolutionPreviewHighlightClassName,
      )}
    >
        <PokemonSprite
          species={species}
          spriteUrl={spriteUrl}
          animatedSpriteUrl={animatedSpriteUrl}
          size="large"
        />
        <p className="pixel-face mt-3 text-lg sm:text-xl">{species}</p>
    </div>
  );
}

function EvolutionSequenceStage({
  currentSpecies,
  currentSpriteUrl,
  currentAnimatedSpriteUrl,
  nextSpecies,
  nextSpriteUrl,
  nextAnimatedSpriteUrl,
  stage,
  onAdvanceStage,
  onComplete,
}: {
  currentSpecies: string;
  currentSpriteUrl?: string;
  currentAnimatedSpriteUrl?: string;
  nextSpecies: string;
  nextSpriteUrl?: string;
  nextAnimatedSpriteUrl?: string;
  stage: "charge" | "flare" | "morph" | "reveal";
  onAdvanceStage: (stage: "charge" | "flare" | "morph" | "reveal") => void;
  onComplete: () => void;
}) {
  return (
    <motion.div
      key={stage}
      initial={{ opacity: 0.86, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration:
          stage === "charge" ? 1.1 : stage === "flare" ? 0.95 : 0.35,
      }}
      onAnimationComplete={() => {
        if (stage === "charge") {
          onAdvanceStage("flare");
        } else if (stage === "flare") {
          onAdvanceStage("morph");
        }
      }}
      className={evolutionSequenceShellClassName}
    >
      <div
        className={clsx(
          "evo-stage-backdrop absolute inset-0",
          stage === "charge" && "evo-stage-backdrop-charge",
          stage === "flare" && "evo-stage-backdrop-flare",
          stage === "morph" && "evo-stage-backdrop-morph",
          stage === "reveal" && "evo-stage-backdrop-reveal",
        )}
      />
      <div
        className={clsx(
          "evo-energy-ring evo-energy-ring-1",
          stage !== "reveal" && "opacity-100",
        )}
      />
      <div
        className={clsx(
          "evo-energy-ring evo-energy-ring-2",
          stage !== "reveal" && "opacity-100",
        )}
      />
      <div
        className={clsx(
          "evo-energy-ring evo-energy-ring-3",
          (stage === "flare" || stage === "morph") && "opacity-100",
        )}
      />
      <div
        className={clsx(
          "evo-flash absolute inset-[16%] rounded-full",
          stage === "flare" && "evo-flash-active",
          stage === "morph" && "evo-flash-morph",
          stage === "reveal" && "evo-flash-reveal",
        )}
      />
      <div className="relative h-36 w-36 sm:h-44 sm:w-44">
        <div
          className={clsx(
            "absolute inset-0 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
            stage === "charge" && "opacity-100 scale-100 evo-sprite-charge",
            stage === "flare" && "evo-sprite-charge",
            stage === "morph" && "evo-sprite-fade evo-pixel-morph-out",
            stage === "reveal" && "opacity-0 scale-125",
          )}
          onAnimationEnd={() => {
            if (stage === "morph") {
              onAdvanceStage("reveal");
            }
          }}
        >
          <PokemonSprite
            species={currentSpecies}
            spriteUrl={currentSpriteUrl}
            animatedSpriteUrl={currentAnimatedSpriteUrl}
            size="large"
            isEvolving={stage !== "reveal"}
            chrome="plain"
          />
        </div>
        <div
          className={clsx(
            "absolute inset-0 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none",
            stage === "charge" && "opacity-0 scale-75",
            stage === "flare" && "opacity-0 scale-90",
            stage === "morph" && "evo-silhouette-rise evo-pixel-morph-in",
            stage === "reveal" && "evo-sprite-reveal",
          )}
          onAnimationEnd={() => {
            if (stage === "reveal") {
              onComplete();
            }
          }}
        >
          <PokemonSprite
            species={nextSpecies}
            spriteUrl={nextSpriteUrl}
            animatedSpriteUrl={nextAnimatedSpriteUrl}
            size="large"
            isEvolving={stage !== "reveal"}
            chrome="plain"
          />
        </div>
      </div>
      <div className="relative mt-2.5 flex flex-col items-center gap-1.5 text-accent">
        <div className="evolution-divider h-px w-24" />
        <div className="display-face text-sm text-primary-soft">
          {stage === "charge"
            ? "..."
            : stage === "flare"
              ? "?"
              : stage === "morph"
                ? "What?"
                : "Congratulations!"}
        </div>
        <div className="evolution-divider h-px w-24" />
      </div>
    </motion.div>
  );
}
