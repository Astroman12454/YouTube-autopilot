"""RETOCAR UN VÍDEO YA HECHO (29-12-2026, Luis: «no tener que volver a renderizar un vídeo entero solo por 5 segundos… que el sistema sea más fácil»). Todo con el nombre del vídeo, sin buscar rutas ni ejecuciones:

  python -m cutaway.engine.retouch wrong-chair                      qué escenas han cambiado desde el último render y sus fotos, para mirarlas antes de lanzar
  python -m cutaway.engine.retouch wrong-chair --lanza              lo rehace: solo dibuja lo que ha cambiado y une el resto (con --solo s7, s7.2, 41-46 o todo, solo eso)
  python -m cutaway.engine.retouch wrong-chair --lanza --cambiar    y, si pasa el control, pone el vídeo nuevo en lo que siga programado en Buffer (misma hora y mismo texto). SOLO CON EL SÍ DE LUIS
  python -m cutaway.engine.retouch wrong-chair --ver                cómo va; al acabar, cuánto se ha dibujado y cuánto ha tardado, y deja aquí el vídeo y el «antes y ahora»

Cómo decide qué se dibuja: engine/takes.py. En ORYNAX, lo mismo desde `motor/`."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

from . import takes

ROOT = takes.ROOT
HOME = ROOT if (ROOT / ".github").exists() else ROOT.parent   # en ORYNAX el motor vive en motor/
WORKFLOW = "cutaway-render.yml" if HOME == ROOT else "motor-render.yml"
OUT = ROOT / "out" / "retoque"


def _run(cmd: list[str], **k) -> str:
    r = subprocess.run(cmd, cwd=HOME, capture_output=True, text=True, **k)
    if r.returncode:
        raise SystemExit(f"{' '.join(cmd[:4])}…: {(r.stderr or r.stdout).strip()[-400:]}")
    return r.stdout


def repo() -> str:
    return re.sub(r"\.git$", "", re.sub(r"^(https://[^/]*/|git@[^:]*:|.*/git/)", "", _run(["git", "remote", "get-url", "origin"]).strip()))


def find(name: str, folder: Path | None = None) -> Path:
    """El episodio que lleva ese trozo de nombre; si hay varios, el de fecha más nueva con el nombre más parecido."""
    d = folder or ROOT / "episodes"; p = Path(name)
    if p.suffix == ".json" and p.exists():
        return p.resolve()
    L = sorted((q for q in d.glob("*.json") if name.lower().replace(" ", "-") in q.stem), key=lambda q: (len(re.sub(r"^\d{4}-\d\d-\d\d-|-\d\d-en$", "", q.stem)) != len(name), q.stem[:10]), reverse=False)
    exact = [q for q in L if re.sub(r"^\d{4}-\d\d-\d\d-|-\d\d-en$", "", q.stem) == name.lower().replace(" ", "-")]
    L = exact or L
    if not L:
        raise SystemExit(f"ningún episodio se llama «{name}» en {d}")
    if len(L) > 1 and not exact:
        raise SystemExit("hay varios, di cuál:\n" + "\n".join(f"  {q.stem}" for q in L[-12:]))
    return max(L, key=lambda q: q.stem[:10])


def _old(name: str, path: str, raw: bool = False):
    """Un archivo del último render guardado (rama `renders`)."""
    r = subprocess.run(["gh", "api", f"repos/{repo()}/contents/cutaway_out/{name}/{path}?ref=renders", "-H", "Accept: application/vnd.github.raw"], capture_output=True)
    if r.returncode:
        return None
    return r.stdout if raw else json.loads(r.stdout)


def _then(commit: str, path: Path):
    """Un archivo tal como estaba en ese commit."""
    if subprocess.run(["git", "cat-file", "-e", f"{commit}^{{commit}}"], cwd=HOME, capture_output=True).returncode:
        subprocess.run(["git", "fetch", "-q", "--depth=1", "origin", commit], cwd=HOME, capture_output=True, timeout=600)
    r = subprocess.run(["git", "show", f"{commit}:{path.resolve().relative_to(HOME.resolve()).as_posix()}"], cwd=HOME, capture_output=True)
    return json.loads(r.stdout) if r.returncode == 0 else None


def compare(now: dict, then: dict, places_now: list[dict] | None = None, places_then: list[dict] | None = None) -> dict:
    """{escena: por qué} de lo que ha cambiado en el guion o en sus sitios; `video`: lo que ha cambiado de todo el vídeo; `near`: las que solo comparten cosas con un sitio que ha cambiado (la misma casa), que se miran por si acaso."""
    was = {s["id"]: s for s in then["scenes"]}; out: dict[str, str] = {}; near: list[str] = []
    a, b = (takes.sites({"scenes": E["scenes"]}, P) if P else {} for E, P in ((now, places_now), (then, places_then))); A, B = ({f"toon_{q['name']}": q for q in P or []} for P in (places_now, places_then))
    for s in now["scenes"]:
        o = was.get(s["id"])
        if o is None:
            out[s["id"]] = "nueva"; continue
        why = [w for w, k in (("la voz", ("narration", "turns", "speaker", "text")), ("lo que se ve", None)) if (any(s.get(q) != o.get(q) for q in k) if k else {x: v for x, v in s.items() if x not in ("narration", "turns", "speaker", "text")} != {x: v for x, v in o.items() if x not in ("narration", "turns", "speaker", "text")})]
        differ = [q for q in takes._bgs(s) if a and b and a.get(q) != b.get(q) and q in b]; moved = sorted(q[5:] for q in differ if A.get(q) != B.get(q))
        why += [f"el sitio {', '.join(moved)}"] if moved else []
        if why:
            out[s["id"]] = " y ".join(why)
        elif differ:
            near.append(s["id"])
    free = {"scenes", "experiment", "exp", "comment_hook", "sources", "claims", "title", "titles", "nets", "lane", "written_by", "variety_exception", "review", "publish", "descriptions", "replica_of"}   # fichas y textos de publicar: no se dibujan
    return {"scenes": out, "near": near, "video": sorted(k for k in {*now, *then} - free if now.get(k) != then.get(k)), "gone": [k for k in was if k not in {s["id"] for s in now["scenes"]}]}


def state(ep: Path) -> dict:
    m = _old(ep.stem, "manifest.json")
    if not m:
        raise SystemExit(f"{ep.stem} no se ha hecho nunca: la primera vez va entero")
    t = _old(ep.stem, "takes.json") or {}; now = json.loads(ep.read_text(encoding="utf-8")); then = _then(m["commit"], ep) if m.get("commit") else None; old = _then(m["commit"], takes.PLACES) if m.get("commit") else None
    d = compare(now, then, json.loads(takes.PLACES.read_text(encoding="utf-8"))["places"], (old or {}).get("places")) if then else {"scenes": {}, "near": [], "video": ["no se encuentra la versión anterior"], "gone": []}
    return {**d, "commit": m.get("commit"), "takes": bool(t), "engine": t.get("engine") == takes.engine_key(), "form": t.get("form") == takes.FORM}


def tell(s: dict) -> str:
    L = [f"  {k}: ha cambiado {v}" for k, v in s["scenes"].items()] + ([f"  y se miran, porque comparten cosas con esos sitios: {', '.join(s['near'])}"] if s.get("near") else []) + ([f"  escenas que ya no están: {', '.join(s['gone'])}"] if s["gone"] else []) + ([f"  de todo el vídeo: {', '.join(s['video'])}"] if s["video"] else [])
    how = ("no hay planos guardados de la vez anterior (o se guardaron de otra forma): esta vez se dibuja entero y la próxima ya no" if not (s["takes"] and s["form"]) else "se dibujan esas escenas y se aprovecha el resto" if s["engine"] else
           "el motor ha cambiado desde entonces: se mira plano a plano cuáles se ven distintos y se dibujan esos (unos minutos más); con --solo, únicamente lo que digas")
    return "\n".join(["cambios desde el último render:", *(L or ["  ninguno en el guion ni en sus sitios"]), how])


def launch(ep: Path, only: str, swap: bool) -> dict:
    """Guarda este commit en la rama prod/<id> y lanza el render con él. Nada sin subir."""
    dirty = [q for q in _run(["git", "status", "--porcelain", "--", str(ROOT / "cutaway"), str(ep), str(ep.parent / "voz")]).splitlines() if q.strip() and "node_modules" not in q]
    if dirty:
        raise SystemExit("hay cambios sin guardar (commit) y el render no los vería:\n" + "\n".join(dirty[:8]))
    ref = f"prod/{ep.stem}"; _run(["git", "push", "-q", "-f", "origin", f"HEAD:refs/heads/{ref}"], timeout=600)
    r = _run(["gh", "workflow", "run", WORKFLOW, "-R", repo(), "--ref", ref, "-f", f"episode=episodes/{ep.name}", "-f", f"solo={only}", *(["-f", "programado=cambiar"] if swap else [])]); m = re.search(r"/runs/(\d+)", r)
    run = m[1] if m else json.loads(_run(["gh", "run", "list", "-R", repo(), "-w", WORKFLOW, "-L", "1", "--json", "databaseId"]))[0]["databaseId"]
    info = {"run": str(run), "commit": _run(["git", "rev-parse", "HEAD"]).strip(), "solo": only, "cambiar": swap}; d = OUT / ep.stem; d.mkdir(parents=True, exist_ok=True); (d / "lanzado.json").write_text(json.dumps(info), encoding="utf-8")
    return info


def watch(ep: Path) -> str:
    """Cómo va el último lanzado; si ha acabado, baja el vídeo, su ficha y el antes y ahora."""
    d = OUT / ep.stem
    try:
        info = json.loads((d / "lanzado.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        raise SystemExit("desde aquí no se ha lanzado (--lanza)")
    v = json.loads(_run(["gh", "run", "view", info["run"], "-R", repo(), "--json", "status,conclusion,createdAt,updatedAt,url,jobs"])); J = v["jobs"]; from datetime import datetime, timezone
    when = lambda q: datetime.fromisoformat(q.replace("Z", "+00:00")); done = v["status"] == "completed"; mins = ((when(v["updatedAt"]) if done else datetime.now(timezone.utc)) - when(v["createdAt"])).total_seconds() / 60
    if not done:
        P = [j for j in J if j["name"].startswith("part")]; now = [j["name"] for j in J if j["status"] == "in_progress"]
        return f"en marcha desde hace {mins:.0f} min: " + (f"dibujando, {sum(j['status'] == 'completed' for j in P)} de {len(P)} máquinas han acabado" if any(n.startswith("part") for n in now) else "uniendo y controlando" if any(n.startswith("render") for n in now) else "a punto de unirse" if P and all(j["status"] == "completed" for j in P) else "preparando la voz y los planos") + f"\n{v['url']}"
    m, t = _old(ep.stem, "manifest.json") or {}, _old(ep.stem, "takes.json") or {}
    if str(m.get("commit")) != info["commit"]:
        return f"acabó ({v['conclusion']}) y no ha guardado vídeo nuevo: {v['url']}"
    for f in ("final.mp4", "cambios.jpg", "contact.jpg"):
        x = _old(ep.stem, f, raw=True)
        if x:
            (d / f).write_bytes(x)
    k, q = m.get("takes") or {}, m.get("qa") or {}; new = [p["key"] for p in t.get("pieces", []) if p.get("how") == "draw"]
    return "\n".join([f"hecho en {mins:.0f} min: dibujados {k.get('draw_s')} s y aprovechados {k.get('keep_s')} s", f"planos nuevos: {', '.join(new[:40])}", f"control: {'pasa' if q.get('passed') else 'NO pasa: ' + '; '.join(q.get('problems') or [])}", f"aquí: {d}"])


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("video"); ap.add_argument("--solo", default=""); ap.add_argument("--lanza", action="store_true"); ap.add_argument("--cambiar", action="store_true"); ap.add_argument("--ver", action="store_true"); ap.add_argument("--sin-fotos", action="store_true")
    a = ap.parse_args(argv); ep = find(a.video)
    if a.cambiar and not a.lanza:
        raise SystemExit("--cambiar va con --lanza (y con el sí de Luis)")
    if a.ver:
        print(watch(ep)); return 0
    if a.lanza:
        i = launch(ep, a.solo, a.cambiar); print(f"lanzado: https://github.com/{repo()}/actions/runs/{i['run']}\npara ver cómo va: python -m cutaway.engine.retouch {a.video} --ver"); return 0
    s = state(ep); print(ep.stem); print(tell(s)); L = [k for k in s["scenes"]]
    if a.solo:
        L = sorted({w.split(".")[0] for w in re.split(r"[,\s]+", a.solo) if w.startswith("s")} | set(L if not a.solo else []))
    ids = [q["id"] for q in json.loads(ep.read_text(encoding="utf-8"))["scenes"]]; n = [str(ids.index(k) + 1) for k in L if k in ids]
    if n and not a.sin_fotos:
        dest = OUT / ep.stem / "fotos" / "hoja.jpg"; r = subprocess.run([sys.executable, str(HOME / "scripts" / "dev" / "fotos.py") if (HOME / "scripts" / "dev" / "fotos.py").exists() else str(ROOT / "scripts" / "dev" / "fotos.py"), str(ep), "--planos", ",".join(n), "--out", str(dest), "--cols", "6"], capture_output=True, text=True, env=takes._chrome())
        print(f"fotos de lo que cambia: {dest}" if dest.exists() and r.returncode == 0 and " 0 de " not in r.stdout else f"no se han podido hacer las fotos: {(r.stderr or r.stdout)[-300:]}")
    print("si está bien: --lanza"); return 0


if __name__ == "__main__":
    sys.exit(main())
