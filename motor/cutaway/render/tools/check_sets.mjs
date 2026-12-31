// Construye todos los escenarios 3D de dibujos fuera del navegador y aplica las normas comunes de Toon3D.camera():
// nada flota, escala real, nada delante del personaje, nada (salvo vehículos) sobre la calzada y nada atraviesa nada en 40 s.
// Uso: node tools/check_sets.mjs  → sale con código 1 y el motivo si algún escenario incumple una norma.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";

// Sin argumentos prueba el aspecto de producción: con el acabado de Codex (clay_depth), norma del humor desde el 18-12-2026.
// --base prueba el aspecto anterior (episodios antiguos que no son de humor).
// --only toon_a,toon_b: solo esos escenarios (para iterar rápido con sitios nuevos)
// --part 0/2: la primera mitad (24-12-2026: con 550 sitios de uno en uno son diez minutos; las pruebas lanzan las dos mitades a la vez)
let all = process.argv.slice(2); const pi = all.indexOf("--part"), part = pi >= 0 ? all[pi + 1].split("/").map(Number) : undefined; if (pi >= 0) all = all.filter((_, i) => i !== pi && i !== pi + 1);
// --skip toon_a,toon_b: todos menos esos (30-12-2026)
const ki = all.indexOf("--skip"), skip = new Set(ki >= 0 ? all[ki + 1].split(",") : []); if (ki >= 0) all = all.filter((_, i) => i !== ki && i !== ki + 1);
const oi = all.indexOf("--only"), only = oi >= 0 ? all[oi + 1].split(",") : undefined;
const args = oi >= 0 ? all.filter((_, i) => i !== oi && i !== oi + 1) : all;
if (args.length && !(args.length === 1 && args[0] === "--base") && !(args.length === 2 && args[0] === "--upgrade" && args[1] === "clay_depth")) {
  throw new Error("Uso: node tools/check_sets.mjs [--base | --upgrade clay_depth]");
}
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const dir = mkdtempSync(path.join(os.tmpdir(), "sets-")), out = path.join(dir, "sets.mjs"); process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
await build({ stdin: { contents: 'export {checkAllSets, initPhysics, TOON_SETS} from "./Toon3D"; export {setUpgrades} from "./upgrades";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", jsx: "automatic" });
const { checkAllSets, initPhysics, setUpgrades, TOON_SETS } = await import(pathToFileURL(out).href);
await initPhysics();   // Rapier (rapier3d.ts): los escenarios con escombros lo necesitan
setUpgrades(args[0] === "--base" ? [] : ["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);   // tight_frame: norma desde el 20-12-2026
const list = (only ?? TOON_SETS).filter((n) => !skip.has(n)), res = checkAllSets(part ? list.filter((_, i) => i % part[1] === part[0]) : only || skip.size ? list : undefined);
const bad = res.filter((r) => r.error);
for (const r of res) console.log(`${r.error ? "FALLA" : "ok   "} ${r.name}${r.error ? " — " + r.error : ""}`);
process.exit(bad.length ? 1 : 0);
