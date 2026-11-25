"""Build the exact imported source kit with an independently authored world/story."""
from pathlib import Path
import hashlib,json,shutil,sys
ROOT=Path(__file__).resolve().parent
UP=ROOT/"upstream"
ARCHIVE_SHA="564ca85a7dc8847d761a3a0c41f33e796c6217de9bf60ae6bf9dd048dd2e79ae"
REQUIRED={
    "engine/web/main_template.js":"cedea9f4cccc747d3c54d1880f6434bdff1e6a9d1f1cfa5072d53d221aed1e56",
    "engine/web/toonbase.js":"8fbe2efb40c8e643c09f01d540d3ec23493a31ae713aac2dcdf7f5f7c5b70c64",
    "engine/web/paint.js":"90b342fc03a632aa192dc98debf2bcc2d6f8e33f5d3ffc2093360c1a90d65a71",
    "engine/web/motion.js":"d895b4d0531fbd1126596e8a558801660edab305c7bfd2d0544dcb64c4e4ffcd",
    "engine/web/lib/three.module.js":"76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495",
    "characters/rick.js":"9dcd7c763cb8675d07283d19c53ff7c79063aa08a2052f490cdc384d173e334a",
    "characters/rick_ext.js":"a1ad9d3a89a46f391397bf32e52cd26255ee4b292728462461e958929082f859",
    "tools/render.mjs":"ca0dbd27b5cd8b8e3cb6a97117d2c6b48b86451c40d9516dce06676579d792ba",
}
def verify_source():
    if not (ROOT/"source-manifest.json").is_file() and (ROOT/"source-kit-bundle.zip").is_file():
        try:
            from .install_bundle import install
        except ImportError:
            from install_bundle import install
        install()
    if not (ROOT/"source-manifest.json").is_file():
        raise FileNotFoundError("Exact source-kit overlay is not installed. Install the owner ZIP package; no old-renderer fallback.")
    m=json.loads((ROOT/"source-manifest.json").read_text())
    if m.get("archive_sha256")!=ARCHIVE_SHA:raise ValueError("Wrong source archive")
    for p,sha in {**m["files"],**REQUIRED}.items():
        if hashlib.sha256((UP/p).read_bytes()).hexdigest()!=sha:raise ValueError("Changed upstream file: "+p)
def between(s,start,end,replacement):
    if s.count(start)!=1 or s.count(end)!=1:raise ValueError("Unexpected source template")
    a=s.index(start);b=s.index(end,a+len(start))
    return s[:a]+replacement+"\n"+s[b:]
def build(ep):
    verify_source()
    ep=Path(ep).resolve();web=ep/"web"
    if not (ep/"world.js").is_file() or not (ep/"story.js").is_file():raise ValueError("Author the episode world and story first")
    if web.exists():raise FileExistsError("Use a fresh project")
    web.mkdir()
    for p in ("index.html","paint.js","motion.js","lib"):
        src=UP/"engine/web"/p;dst=web/p
        shutil.copytree(src,dst) if src.is_dir() else shutil.copy2(src,dst)
    parts=[UP/"engine/web/toonbase.js",UP/"characters/rick.js",UP/"characters/rick_ext.js"]
    cast=ep/"cast.js"
    if cast.is_file():parts.append(cast)
    (web/"toon.js").write_text("\n".join(p.read_text() for p in parts),encoding="utf-8")
    for p in ep.glob("*.js"):
        if p.name!="cast.js":shutil.copy2(p,web/p.name)
    main=(UP/"engine/web/main_template.js").read_text()
    main=main.replace("import * as P from './paint.js';","import * as P from './paint.js';\nimport { buildWorld } from './world.js';")
    main=between(main,"// ---------- world ----------","// ---------- cards ----------","// ---------- world ----------\nconst stage = buildWorld({THREE, scene, add, box, tbox, toon, texM, M, P, rx});")
    main=main.replace("  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);","  stage.applyLight?.(L,f);")
    main=between(main,"function worldState(S, f) {","function drawActors(list, cam) {","function worldState(S, f) { stage.update(S, f); }")
    main=main.replace("if (a.blob !== false && a.y < DECK + 0.5)","if (a.blob !== false && a.y < (a.ground ?? 0) + 0.5)").replace("(a.ground ?? DECK) + 0.02","(a.ground ?? 0) + 0.02")
    main=between(main,"const helmetState = (h) => {","const swapForNd = (on) => {","")
    main=main.replace("  helmetState(W_.helmet);\n","").replace("  for (const c of clouds) c.quaternion.copy(camera.quaternion);","  stage.afterCamera?.(camera,f);")
    (web/"main.js").write_text(main,encoding="utf-8")
    return web
if __name__=="__main__":build(sys.argv[1])
