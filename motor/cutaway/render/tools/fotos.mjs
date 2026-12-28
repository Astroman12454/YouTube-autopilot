// FOTOS SUELTAS de muchos episodios a la vez, con un solo navegador: para mirar de una sentada todos los sitios que ha apuntado el ensayo.
// Uso: node tools/fotos.mjs <lista.json> <dir_salida>      lista = [[props.json, fotograma, nombre], …]   (FOTOS_BUNDLE = paquete ya hecho, FOTOS_SCALE = 0.3)
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { previewFolder } from "./previewFolder.mjs";

const [listPath, outDir] = process.argv.slice(2), list = JSON.parse(readFileSync(listPath, "utf8")); mkdirSync(outDir, { recursive: true });
await previewFolder(async (temp) => {
  const serveUrl = process.env.FOTOS_BUNDLE || temp; if (!process.env.FOTOS_BUNDLE) execFileSync(process.execPath, ["tools/bundleOnce.mjs", temp], { stdio: ["ignore", "ignore", "inherit"] });
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null, chromiumOptions = { gl: "swangle" }, logLevel = "error", web = await openBrowser("chrome", { browserExecutable, chromiumOptions, logLevel }); let was = "", composition, inputProps;
  for (const [props, frame, name] of list) {
    if (props !== was) { inputProps = JSON.parse(readFileSync(props, "utf8")); composition = await selectComposition({ serveUrl, id: "Episode", inputProps, puppeteerInstance: web, browserExecutable, chromiumOptions, logLevel }); was = props; }
    await renderStill({ composition, serveUrl, inputProps, frame: Math.min(frame, composition.durationInFrames - 1), output: path.join(outDir, `${name}.jpeg`), imageFormat: "jpeg", jpegQuality: 88, scale: Number(process.env.FOTOS_SCALE || 0.3), puppeteerInstance: web, browserExecutable, chromiumOptions, logLevel, overwrite: true, onBrowserLog: process.env.FOTOS_LOG ? (l) => { if (l.text.startsWith("[ver]")) process.stdout.write(`${name} ${l.text.slice(5)}\n`); } : undefined });   // FOTOS_LOG=1: lo que el motor escriba con console.log("[ver]…")
  }
  await web.close({ silent: true }).catch(() => {});
});
