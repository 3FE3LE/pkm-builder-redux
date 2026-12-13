import { AppLoadingScreen } from "@/components/ui/AppLoadingScreen";

export default function RootLoading() {
  return (
    <AppLoadingScreen
      fullscreen
      label="Cargando Team Builder"
      detail="Sincronizando run, pokedex y herramientas."
    />
  );
}
