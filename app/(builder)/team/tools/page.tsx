import type { Metadata } from "next";
import { Suspense } from "react";

import { ToolsScreen } from "@/components/team/screens/ToolsScreen";
import { absoluteUrl, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Team Tools",
  description:
    "Herramientas del builder para comparar Pokemon, calcular IVs y revisar type tiers ofensivos y defensivos dentro de tu run de Blaze Black 2 Redux, Volt White 2 Redux o Boundless Black 2.",
  keywords: [
    ...siteConfig.keywords,
    "pokemon compare tool",
    "pokemon iv calculator redux",
    "pokemon type tier list",
    "volt white 2 redux tools",
  ],
  alternates: {
    canonical: absoluteUrl("/team/tools"),
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function TeamToolsPage() {
  return (
    <Suspense fallback={null}>
      <ToolsScreen />
    </Suspense>
  );
}
