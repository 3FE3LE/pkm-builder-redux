import { GAME_LANDINGS } from "@/lib/gameLanding";
import { OG_SIZE, renderLandingOg } from "@/lib/og/renderLandingOg";

const landing = GAME_LANDINGS.redux;

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = landing.title;

export default function OpenGraphImage() {
  return renderLandingOg({
    badges: [landing.badge, "Team Builder"],
    titleLines: landing.seoName.replace(/^Pokémon /, "").split(" / "),
    subtitle: landing.tagline,
    accent: landing.accent,
  });
}
