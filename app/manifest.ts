import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/site";

/**
 * Hace la app instalable con ventana propia: instalada desde Chrome se abre en
 * modo standalone, sin barra de direcciones ni pestañas.
 *
 * No hay service worker a propósito: Chrome ya no lo exige para instalar, y la
 * data del builder vive en el navegador (zustand persist), así que no hay nada
 * que cachear para modo offline.
 *
 * Los colores son el fondo oscuro de la interfaz, el mismo de los íconos, para
 * que la pantalla de arranque no destelle en blanco.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteConfig.shortName,
    short_name: "PKM Builder",
    description: siteConfig.description,
    // El ícono instalado es para quien ya usa el builder: entra directo al equipo.
    start_url: "/team",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#060f13",
    theme_color: "#060f13",
    lang: "es",
    categories: ["games", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
