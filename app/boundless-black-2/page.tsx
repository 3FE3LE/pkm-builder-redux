import type { Metadata } from "next";

import { GameLandingView } from "@/components/home/GameLandingView";
import { JsonLd } from "@/components/home/landingParts";
import { GAME_LANDINGS } from "@/lib/gameLanding";
import { buildGameLandingJsonLd, buildGameLandingMetadata } from "@/lib/landingSeo";

const landing = GAME_LANDINGS.bb2;

export const metadata: Metadata = buildGameLandingMetadata(landing);

export default function GameLandingPage() {
  return (
    <>
      {buildGameLandingJsonLd(landing).map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}
      <GameLandingView landing={landing} />
    </>
  );
}
