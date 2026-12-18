import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Una compilación local por lote. Esta ruta es privada de la llamada, nunca
// procede del usuario, y es independiente de la carpeta de imágenes.
export async function previewFolder(work) {
  const temp = await mkdtemp(join(tmpdir(), "cutaway-stills-"));
  try {
    return await work(temp);
  } finally {
    await rm(temp, {recursive: true, force: true});
  }
}
