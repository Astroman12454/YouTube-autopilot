// ENSAYO: pasa el vídeo entero por la página SIN dibujar y guarda lo medido en cada fotograma (cámara, caras y cuerpos contra muebles; src/Ensayo.ts).
// Uso: node tools/ensayo.mjs <props.json> <salida.jsonl> [desde hasta]     → lo lee engine/ensayo.py
import { openBrowser, renderFrames, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { cpus } from "node:os";
import { readFileSync, writeFileSync } from "node:fs";
import { previewFolder } from "./previewFolder.mjs";
const [propsPath, out, a, b] = process.argv.slice(2), inputProps = JSON.parse(readFileSync(propsPath, "utf8"));
await previewFolder(async (temp) => {
  const serveUrl = process.env.ENSAYO_BUNDLE || temp; if (!process.env.ENSAYO_BUNDLE) execFileSync(process.execPath, ["tools/bundleOnce.mjs", temp], { stdio: ["ignore", "ignore", "inherit"] });
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null, chromiumOptions = { gl: "swangle" }, envVariables = { REMOTION_ENSAYO: process.env.ENSAYO_MODO || "1" }   /* ENSAYO_MODO=mano: también los muebles de los planos puestos a mano */, logLevel = "error";
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromiumOptions, envVariables, logLevel });
  const from = Number(a ?? 0), to = Math.min(Number(b ?? composition.durationInFrames), composition.durationInFrames) - 1, procs = Math.max(1, Math.min(Number(process.env.ENSAYO_PROCS || cpus().length), 4)), rows = new Map(), bad = [];
  const cuts = [...Array(procs + 1)].map((_, i) => Math.round(from + ((to + 1 - from) * i) / procs));
  await Promise.all([...Array(procs)].map(async (_, i) => { if (cuts[i + 1] <= cuts[i]) return; const web = await openBrowser("chrome", { browserExecutable, chromiumOptions, logLevel });
    await renderFrames({ composition, serveUrl, inputProps, envVariables, puppeteerInstance: web, browserExecutable, chromiumOptions, logLevel, imageFormat: "none", outputDir: null, concurrency: 1, frameRange: [cuts[i], cuts[i + 1] - 1], muted: true, onStart: () => {}, onFrameUpdate: () => {},
      onBrowserLog: (l) => { if (l.text.startsWith("[ensayo]")) { const r = JSON.parse(l.text.slice(8)); rows.set(`${r.f}|${r.id}`, r); } else if (l.type === "error") bad.push(l.text.slice(0, 200)); } });
    await web.close({ silent: true }).catch(() => {}); }));
  writeFileSync(out, [...rows.values()].sort((x, y) => x.f - y.f).map((r) => JSON.stringify(r)).join("\n") + "\n");
  if (bad.length) process.stderr.write([...new Set(bad)].slice(0, 5).join("\n") + "\n"); process.stdout.write(`ensayo ${rows.size} fotogramas\n`);
});
