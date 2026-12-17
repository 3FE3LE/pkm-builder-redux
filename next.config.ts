import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.25"],
  // Las view transitions de React funcionan en el App Router sin flag desde Next 16.3.
  // La imagen OG de un Pokémon compartido lee su sprite de public/ (no se rastrea solo: ruta dinámica).
  outputFileTracingIncludes: {
    "/team/share/*/opengraph-image": ["./public/sprites/pokemon/**/*.png"],
  },
};

export default nextConfig;
