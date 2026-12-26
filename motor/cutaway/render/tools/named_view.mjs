// ¿Sale en el plano lo que nombra el titular? (24-12-2026: «THE REINDEER LOOK AT YOU» y el reno, fuera de cuadro). Recorre los guiones, monta cada sitio
// fuera del navegador y mide cuánto se ve la pieza nombrada: en el plano que tocaba y en el que elige el motor (Toon3D.shotFor).
// Uso: node tools/named_view.mjs <episodio.json|props.json> [más…] [--todo]   (sin --todo, solo lo que sigue sin verse)
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync, readFileSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), files = process.argv.slice(2).filter((a) => !a.startsWith("--")), ALL = process.argv.includes("--todo");
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "named-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics, SIDE_FROM, NAMED_OK} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export {namedPieces} from "./Named";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, namedPieces, SIDE_FROM, NAMED_OK } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const SETS = new Map(), get = (n) => { if (!SETS.has(n)) { let b = null; try { b = R.SETS[n]?.() ?? null; } catch { /* sitio que no monta: lo dice check_sets */ } if (SETS.size > 14) SETS.delete(SETS.keys().next().value); SETS.set(n, b); } return SETS.get(n); };   // con 60 guiones a la vez no cabían todos los sitios en memoria
let named = 0, seen0 = 0, moved = 0, lost = 0;
for (const f of files) { const d = JSON.parse(readFileSync(f, "utf8"));
  for (const s of d.scenes ?? []) { const v = s.visual ?? {}; (v.beats ?? []).forEach((b, i) => { const bg = b.bg ?? v.bg ?? "", gr = Array.isArray(b.graphic) ? b.graphic : b.graphic ? [b.graphic] : [];
    if (!bg.startsWith("toon_") || b.insert || b.stage || b.vista) return; const who = gr.filter((g) => g.type === "mascot"); if (!who.length || who.some((g) => g.ride || g.path || g.dir || ["walk", "run"].includes(g.pose))) return;
    const set = get(bg); if (!set?.s?.userData?.piezas) return; const text = [b.head, b.hi, b.on, b.say].filter((x) => typeof x === "string").join(" "), hit = namedPieces(set.s.userData.piezas, text); if (!hit.length) return; named++;
    const fx = who.map((g) => g.x ?? 0.5), size = who[0].size, plan = (v.shots ?? []).filter((q) => q.beat === i);
    for (const { k: n, extra } of plan.length ? plan : [{ k: i, extra: false }]) { const k = R.shotFor(set.s, bg, n, text, fx, size ?? 0.33, extra ? (fx.length > 1 ? 1.15 : 1.3) : 1, who.some((g) => g.hat)); if (k.now >= NAMED_OK) seen0++; else if (k.shot !== n) moved++; else lost++;
    if (ALL || (k.now < NAMED_OK && k.shot === n)) console.log(`${path.basename(f, ".json")} ${s.id}.${i} ${bg} «${text}» → ${[...new Set(hit.map((q) => q.kind))].join(", ")}: ${k.now.toFixed(2)}${k.shot !== n ? ` → ${k.best.toFixed(2)} (plano ${k.shot >= SIDE_FROM ? "lateral " + (k.shot - SIDE_FROM) : k.shot})` : ""}`); } }); } }
console.log(`${named} frases nombran algo del sitio: ${seen0} ya se veían, ${moved} ahora se ven, ${lost} siguen sin verse (planos)`);
