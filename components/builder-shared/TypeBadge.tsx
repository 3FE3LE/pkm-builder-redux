"use client";

import { type ReactNode } from "react";
import clsx from "clsx";

import { getTypeSurfaceStyle } from "@/lib/domain/typeChart";

const typeBadgeBaseClassName = "type-badge type-badge-surface type-plate-face";
const typeBadgeSmClassName = "type-badge-sm caption-dense";
const typeBadgeMdClassName = "type-badge-md text-xs";
const typeBadgeLgClassName = "type-badge-lg text-base";
const typeBadgeResponsiveClassName =
  "type-badge-responsive text-xs md:text-sm";

export function TypeBadge({
  type,
  trailing,
  emphasis = "normal",
  size,
  className,
}: {
  type: string;
  trailing?: ReactNode;
  emphasis?: "normal" | "danger" | "positive";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      style={getTypeSurfaceStyle(type, "var(--line)", { texture: false })}
      className={clsx(
        typeBadgeClass(size),
        className,
        emphasis === "danger" && "danger-glow-badge",
        emphasis === "positive" && "positive-glow-badge",
      )}
    >
      <span>{type}</span>
      {trailing ? <span className="micro-label tabular-nums opacity-90">{trailing}</span> : null}
    </span>
  );
}

function typeBadgeClass(size?: "sm" | "md" | "lg") {
  if (size === "sm") {
    return `${typeBadgeBaseClassName} ${typeBadgeSmClassName}`;
  }

  if (size === "md") {
    return `${typeBadgeBaseClassName} ${typeBadgeMdClassName}`;
  }

  if (size === "lg") {
    return `${typeBadgeBaseClassName} ${typeBadgeLgClassName}`;
  }

  return `${typeBadgeBaseClassName} ${typeBadgeResponsiveClassName}`;
}
