import path from "node:path";

/**
 * Rutas a los archivos de datos de los juegos, con un prefijo fijo en cada `path.join`.
 *
 * Turbopack rastrea qué archivos lee el servidor para empaquetarlos. Con la carpeta
 * entera como variable (`path.join(cwd, dir, file)`) no puede acotarla y mete todo el
 * proyecto en el bundle del servidor; con `data/` o `Documentation/` fijos solo
 * incluye esas carpetas.
 */
const DATA_PREFIX = "data/";

export function resolveDataPath(dir: string, fileName: string) {
  if (!dir.startsWith(DATA_PREFIX)) {
    throw new Error(`La carpeta de datos debe estar dentro de data/: ${dir}`);
  }
  return path.join(process.cwd(), "data", dir.slice(DATA_PREFIX.length), fileName);
}

export function resolveDocsPath(dir: string, fileName: string) {
  if (dir !== "Documentation") {
    throw new Error(`La documentación debe estar en Documentation/: ${dir}`);
  }
  return path.join(process.cwd(), "Documentation", fileName);
}
