// Renderiza varios fotogramas sueltos con un solo empaquetado (vista previa rápida de un episodio).
// Uso: node tools/stills.mjs <props.json> <dir_salida> <frame1,frame2,...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";

const [propsPath, outDir, framesArg] = process.argv.slice(2);
const inputProps = JSON.parse(readFileSync(propsPath, "utf8"));
const frames = framesArg.split(",").map(Number);
mkdirSync(outDir, { recursive: true });
await previewFolder(async (temp) => {
  const serveUrl = await bundle({ outDir: temp, entryPoint: path.resolve("src/index.ts") });
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
  // estilo investigación: decorados 3D (Three.js) → WebGL por software
  const chromiumOptions = (inputProps.scenes || []).some((s) => s.visual && (s.visual.kind === "inv" || String(s.visual.bg || "").startsWith("toon_") || (s.visual.beats || []).some((b) => String(b.bg || "").startsWith("toon_")))) ? { gl: "swangle" } : {};
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromiumOptions });
  for (const f of frames) {
    await renderStill({ composition, serveUrl, output: path.join(outDir, `f${String(f).padStart(5, "0")}.jpg`), frame: f, inputProps, imageFormat: "jpeg", jpegQuality: 85, browserExecutable, chromiumOptions, onBrowserLog: process.env.STILLS_LOG ? (l) => console.log("[web]", l.text) : undefined });
    process.stdout.write(`frame ${f}\n`);
  }
});
