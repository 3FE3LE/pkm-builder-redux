import { Suspense } from "react";

import { BuilderOnboarding } from "@/components/onboarding/OnboardingApp";
import { getBuilderPageData } from "@/lib/builderPageData";
import { getRequestGame } from "@/lib/serverGame";

export default async function OnboardingPage() {
  const data = getBuilderPageData(await getRequestGame());

  return (
    <Suspense fallback={null}>
      <BuilderOnboarding {...data} />
    </Suspense>
  );
}
