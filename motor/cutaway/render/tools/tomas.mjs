// TOMAS: dibuja los tramos pedidos de un vídeo, seguidos y con una sola página, y deja cada fotograma en su archivo (engine/takes.py). 29-12-2026
// Uso: node tools/tomas.mjs <props.json> <tramos.json> <dir_salida>      tramos = [[desde, hasta], …] o { tramos, planos: [[primero, último], …] }
//   TOMAS_BUNDLE = paquete ya hecho · TOMAS_Q = tamaño del dibujo (1,5 = más grande de lo que se ve) · TOMAS_SCALE = tamaño de la foto · TOMAS_FMT = png | jpeg
// Si Chrome se cae (planos con mucha gente), se abre otro y sigue por el fotograma que falta.
// Con `planos`, cada vez que se empieza a mitad de uno (también después de una caída) se dibujan antes su primer fotograma y el de justo antes: así sale igual que seguido.
import { openBrowser, renderFrames, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";

const [propsPath, listPath, dir] = process.argv.slice(2), inputProps = JSON.parse(readFileSync(propsPath, "utf8")), job = JSON.parse(readFileSync(listPath, "utf8")), ranges = Array.isArray(job) ? job : job.tramos, shots = Array.isArray(job) ? [] : job.planos ?? [], fmt = process.env.TOMAS_FMT || "png", scale = Number(process.env.TOMAS_SCALE || 1); mkdirSync(dir, { recursive: true });
const file = (f) => path.join(dir, `${String(f).padStart(6, "0")}.${fmt}`), all = ranges.flatMap(([a, b]) => [...Array(b - a + 1)].map((_, i) => a + i)), left = () => all.filter((f) => !existsSync(file(f)));
/** Los que faltan y, delante de cada tramo que empieza a mitad de un plano, los dos que necesita. */
const due = () => { const L = left(), have = new Set(L), out = new Set(L); for (const f of L) { const s = have.has(f - 1) ? null : shots.find(([a, b]) => a < f && f <= b); if (s) { out.add(s[0]); out.add(f - 1); } } return [...out].sort((a, b) => a - b); };
/** En tramos seguidos. */
const runs = (L) => L.reduce((o, f) => { const q = o[o.length - 1]; if (q && q[1] === f - 1) q[1] = f; else o.push([f, f]); return o; }, []);
await previewFolder(async (temp) => {
  const serveUrl = process.env.TOMAS_BUNDLE || temp; if (!process.env.TOMAS_BUNDLE) execFileSync(process.execPath, ["tools/bundleOnce.mjs", temp], { stdio: ["ignore", "ignore", "inherit"] });
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null, chromiumOptions = { gl: "swangle" }, logLevel = "error", envVariables = process.env.TOMAS_Q ? { REMOTION_Q: process.env.TOMAS_Q } : {}, times = {}; let last = null;
  for (let go = 0; go < 4 && left().length; go++) {
    let web = null;
    try {
      web = await openBrowser("chrome", { browserExecutable, chromiumOptions, logLevel });
      const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, puppeteerInstance: web, browserExecutable, chromiumOptions, envVariables, logLevel, timeoutInMilliseconds: 120000 }); let t = Date.now();
      await renderFrames({ composition, serveUrl, inputProps, envVariables, puppeteerInstance: web, browserExecutable, chromiumOptions, logLevel, imageFormat: fmt, ...(fmt === "jpeg" ? { jpegQuality: 95 } : {}), scale, outputDir: null, concurrency: 1, frameRange: runs(due()), muted: true, timeoutInMilliseconds: 120000,
        onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: (buffer, f) => { writeFileSync(file(f) + ".tmp", buffer); renameSync(file(f) + ".tmp", file(f)); const n = Date.now(); times[f] = n - t; t = n; } });
    } catch (e) { last = e; process.stderr.write(`intento ${go + 1}: ${String(e?.message ?? e).slice(0, 300)}\n`); }
    await web?.close({ silent: true }).catch(() => {});
  }
  writeFileSync(path.join(dir, "tiempos.json"), JSON.stringify(times));
  if (left().length) { process.stderr.write(`faltan ${left().length} fotogramas: ${String(last?.stack ?? last).slice(0, 800)}\n`); process.exit(1); }
  process.stdout.write(`${all.length} fotogramas\n`);
});
process.exit(0);
