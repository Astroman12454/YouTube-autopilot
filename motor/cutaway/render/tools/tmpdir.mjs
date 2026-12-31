// Carpeta de usar y tirar para las comprobaciones: se borra sola al acabar (31-12-2026: cada una dejaba veinte megas en /tmp y llenaban el disco).
import { mkdtempSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
export const tmpDir = (name) => { const d = mkdtempSync(path.join(os.tmpdir(), name)); process.on("exit", () => rmSync(d, { recursive: true, force: true })); return d; };
