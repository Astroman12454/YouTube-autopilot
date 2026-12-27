// Renderiza varios fotogramas sueltos con un solo empaquetado (vista previa rápida de un episodio).
// Uso: node tools/stills.mjs <props.json> <dir_salida> <frame1,frame2,...>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";

const [propsPath, outDir, framesArg] = process.argv.slice(2);
const inputProps = JSON.parse(readFileSync(propsPath, "utf8"));
const frames = framesArg.split(",").map(Number);
mkdirSync(outDir, { recursive: true });
await previewFolder(async (temp) => {
  // el empaquetado va en otro proceso (se queda ~1,2 GB que luego faltan para dibujar) y, con STILLS_CACHE=<carpeta>, se guarda por contenido de `src`:
  // repetir planos sin tocar el motor no vuelve a empaquetar (10 s menos)
  const pack = (dir) => execFileSync(process.execPath, ["tools/bundleOnce.mjs", dir], { stdio: ["ignore", "ignore", "inherit"] });
  const cache = process.env.STILLS_CACHE; let serveUrl = temp;
  if (process.env.STILLS_BUNDLE) serveUrl = process.env.STILLS_BUNDLE;   // un motor ya empaquetado (el publicado, por ejemplo): para comparar antes y ahora sin tocar `src`
  else if (cache) {
    const h = createHash("md5"), walk = (d) => readdirSync(d).sort().forEach((f) => { const q = path.join(d, f); if (statSync(q).isDirectory()) walk(q); else if (/\.(tsx?|json|css)$/.test(f)) { h.update(q); h.update(readFileSync(q)); } });
    walk("src"); mkdirSync(cache, { recursive: true }); serveUrl = path.join(cache, h.digest("hex").slice(0, 16));
    if (!existsSync(path.join(serveUrl, "ok"))) { const tmp = `${serveUrl}.${process.pid}`; pack(tmp); writeFileSync(path.join(tmp, "ok"), "1"); try { renameSync(tmp, serveUrl); } catch { rmSync(tmp, { recursive: true, force: true }); } }
    const old = readdirSync(cache).filter((f) => !f.includes(".")).map((f) => [statSync(path.join(cache, f)).mtimeMs, f]).sort((x, y) => y[0] - x[0]).slice(6); old.forEach(([, f]) => rmSync(path.join(cache, f), { recursive: true, force: true }));
  } else pack(temp);
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
  // estilo investigación: decorados 3D (Three.js) → WebGL por software
  const chromiumOptions = (inputProps.scenes || []).some((s) => s.visual && (s.visual.kind === "inv" || String(s.visual.bg || "").startsWith("toon_") || (s.visual.beats || []).some((b) => String(b.bg || "").startsWith("toon_")))) ? { gl: "swangle" } : {};
  // un navegador para varios (25-12-2026: abría uno por fotograma y cada vista previa tardaba casi el doble); uno nuevo cada 4: cada fotograma
  // deja vivo su proceso de Chrome (~500 MB) y con 40 seguidos la máquina se quedaba sin memoria y la vista previa moría («Page crashed»)
  let web = await openBrowser("chrome", { browserExecutable, chromiumOptions }), n = 0;
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromiumOptions, puppeteerInstance: web });
  for (const f of frames) {
    if (n++ && n % 4 === 1) { await web.close({ silent: true }).catch(() => {}); web = await openBrowser("chrome", { browserExecutable, chromiumOptions }); }
    await renderStill({ composition, puppeteerInstance: web, serveUrl, output: path.join(outDir, `f${String(f).padStart(5, "0")}.jpg`), frame: f, inputProps, imageFormat: "jpeg", jpegQuality: 85, browserExecutable, chromiumOptions, onBrowserLog: process.env.STILLS_LOG ? (l) => console.log("[web]", l.text) : undefined });
    process.stdout.write(`frame ${f}\n`);
  }
  await web.close({ silent: true }).catch(() => {});
});
