/**
 * La Dex no monta el BuilderProvider: cada página trae solo sus datos y las marcas de la run
 * (capturado/sugerido) cargan los catálogos aparte cuando hacen falta (ver useDexRunMarkers).
 */
export default function TeamDexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
