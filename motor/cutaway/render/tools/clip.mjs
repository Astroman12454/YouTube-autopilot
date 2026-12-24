// Renderiza un TROZO en movimiento (sin sonido, a tamaño reducido) para revisar la animación, no solo fotos sueltas.
// Uso: node tools/clip.mjs <props.json> <salida.mp4> <desde> <hasta> [escala=0.4]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";
const [propsPath, out, a, b, sc] = process.argv.slice(2), inputProps = JSON.parse(readFileSync(propsPath, "utf8"));
await previewFolder(async (temp) => {
  const serveUrl = await bundle({ outDir: temp, entryPoint: path.resolve("src/index.ts") }), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null, chromiumOptions = { gl: "swangle" };
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromiumOptions });
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, inputProps, browserExecutable, chromiumOptions, frameRange: [Number(a), Math.min(Number(b), composition.durationInFrames) - 1], scale: Number(sc ?? 0.4), muted: true, concurrency: Number(b) - Number(a) > 180 ? 1 : 2, crf: 20, timeoutInMilliseconds: 120000 });
});
