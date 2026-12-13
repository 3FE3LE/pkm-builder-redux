import type { Metadata } from "next";
import { Suspense } from "react";

import { BuilderProvider } from "@/components/BuilderProvider";
import { getBuilderPageData } from "@/lib/builderPageData";
import { getRequestGame } from "@/lib/serverGame";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Team Builder",
  description:
    "Workspace principal para armar tu equipo de Blaze Black 2 Redux, Volt White 2 Redux o Boundless Black 2 con roster, checkpoints y analisis.",
  alternates: {
    canonical: absoluteUrl("/team"),
  },
};

export default async function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = getBuilderPageData(await getRequestGame());

  return (
    <Suspense fallback={null}>
      <BuilderProvider {...data}>
        {children}
      </BuilderProvider>
    </Suspense>
  );
}
