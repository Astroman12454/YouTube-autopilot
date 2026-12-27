// Tira de fotogramas SEGUIDOS de un episodio (cada N), con el mismo navegador de principio a fin, como en el render de verdad: las fotos sueltas
// no ven lo que arrastra un plano al siguiente (el cubo que desaparecía, 24-12-2026) ni cómo se llega de una pose a otra.
// Uso: node tools/strip.mjs <props.json> <dir_salida> <cada> [desde-hasta]
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";

const [propsPath, outDir, every = "8", range = ""] = process.argv.slice(2);
const inputProps = JSON.parse(readFileSync(propsPath, "utf8"));
mkdirSync(outDir, { recursive: true });
await previewFolder(async (temp) => {
  const serveUrl = process.env.STRIP_BUNDLE /* un paquete ya hecho */ || await bundle({ outDir: temp, entryPoint: path.resolve("src/index.ts") });
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
  const chromiumOptions = { gl: "swangle" };
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromiumOptions });
  const last = composition.durationInFrames - 1, [a, b] = range ? range.split("-").map(Number) : [0, last];
  await renderFrames({ composition, serveUrl, inputProps, outputDir: outDir, imageFormat: "jpeg", jpegQuality: 82, everyNthFrame: Number(every), frameRange: [a, Math.min(b, last)], concurrency: 1,
    browserExecutable, chromiumOptions, onStart: () => undefined, onFrameUpdate: () => undefined, scale: Number(process.env.STRIP_SCALE || 1), timeoutInMilliseconds: 120000 });
});
