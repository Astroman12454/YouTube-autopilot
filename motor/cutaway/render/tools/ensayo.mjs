// ENSAYO: pasa el vídeo entero por la página SIN dibujar y guarda lo medido en cada fotograma (cámara, caras y cuerpos contra muebles; src/Ensayo.ts).
// Uso: node tools/ensayo.mjs <props.json> <salida.jsonl> [desde hasta | trozos «10-58,300-341», sin incluir el último]     → lo lee engine/ensayo.py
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
  const end = composition.durationInFrames, spans = (a?.includes("-") ? a.split(",").map((q) => q.split("-").map(Number)) : [[Number(a ?? 0), Number(b ?? end)]]).map(([x, z]) => [x, Math.min(z, end)]), all = spans.reduce((n, [x, z]) => n + z - x, 0);
  const procs = Math.max(1, Math.min(Number(process.env.ENSAYO_PROCS || cpus().length), 4)), rows = new Map(), bad = [];
  // varios trozos sueltos (un retoque) van en los mismos Chrome: uno por trozo, y de uno en uno, tardaba diez minutos con doce trozos (30-12-2026)
  const lanes = [...Array(procs)].map((_, i) => { const lo = Math.round((all * i) / procs), hi = Math.round((all * (i + 1)) / procs); let at = 0;
    return spans.flatMap(([x, z]) => { const p = Math.max(x, x + lo - at), q = Math.min(z, x + hi - at); at += z - x; return q > p ? [[p, q - 1]] : []; }); });
  await Promise.all(lanes.map(async (lane) => { if (!lane.length) return; const web = await openBrowser("chrome", { browserExecutable, chromiumOptions, logLevel });
    for (const frameRange of lane) await renderFrames({ composition, serveUrl, inputProps, envVariables, puppeteerInstance: web, browserExecutable, chromiumOptions, logLevel, imageFormat: "none", outputDir: null, concurrency: 1, frameRange, muted: true, onStart: () => {}, onFrameUpdate: () => {},
      onBrowserLog: (l) => { if (l.text.startsWith("[ensayo]")) { const r = JSON.parse(l.text.slice(8)); rows.set(`${r.f}|${r.id}`, r); } else if (l.type === "error") bad.push(l.text.slice(0, 200)); } });
    await web.close({ silent: true }).catch(() => {}); }));
  writeFileSync(out, [...rows.values()].sort((x, y) => x.f - y.f).map((r) => JSON.stringify(r)).join("\n") + "\n");
  if (bad.length) process.stderr.write([...new Set(bad)].slice(0, 5).join("\n") + "\n"); process.stdout.write(`ensayo ${rows.size} fotogramas\n`);
});
