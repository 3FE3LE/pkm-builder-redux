import { OG_SIZE, renderLandingOg } from "@/lib/og/renderLandingOg";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Team Builder para Blaze Black 2 Redux, Volt White 2 Redux y Boundless Black 2";

export default function OpenGraphImage() {
  return renderLandingOg({
    badges: ["Team Builder", "Redux", "Boundless"],
    titleLines: ["Blaze Black 2 Redux", "Volt White 2 Redux", "Boundless Black 2"],
    subtitle: "Roster, cobertura, matchups, dex del hack y checkpoints para planear la run.",
  });
}
