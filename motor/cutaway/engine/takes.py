"""TOMAS (29-12-2026, Luis: «no tener que volver a renderizar un vídeo entero solo por 5 segundos… que el sistema sea más fácil aumentando incluso la calidad»).

Cada plano se dibuja una vez, sin pérdida, y se guarda ya comprimido como va en el vídeo final: eso es una toma. El vídeo es la unión de sus tomas, sin volver a comprimir ninguna.
Al rehacer un vídeo solo se dibujan las que cambian; las demás se cogen de la vez anterior, idénticas fotograma a fotograma:

- lo mismo de siempre y el mismo motor → se aprovecha sin mirar;
- ha cambiado el motor o algo de la escena → se MIRA: unos cuantos fotogramas en pequeño con el motor de entonces y con el de ahora; si se ven iguales, se aprovecha;
- se ve distinto, dura distinto o dice otra cosa → se dibuja otra vez.

`solo` manda sobre lo anterior: `s7`, `s7.2` o `41-46` (segundos) dibuja eso y no mira nada más; `todo` lo dibuja entero.
Lo que hace falta de la vez anterior está en la rama `renders` (ficha y planos) y en el artefacto `tomas-<id>` de aquella ejecución (las tomas).

Uso a mano: python -m cutaway.engine.takes episodes/<id>.json [--solo s7]   → qué se dibujaría, sin dibujar nada
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RENDER = ROOT / "cutaway" / "render"
FPS = 30
Q = "1.5"          # se dibuja a vez y media de lo que se ve y se reduce: las líneas salen lisas en vez de a escalones (medido: 1,86 veces el tiempo de cada fotograma)
PIECE, SHORT = 36, 12   # una toma, como mucho 1,2 segundos (un retoque de cinco se reparte entre cinco máquinas); un plano de menos de 12 fotogramas va con el de antes
KEEP_DAYS = 30     # lo que duran guardadas las tomas en GitHub
LITTLE = 15        # segundos: por debajo de esto no se mira si cambia, se dibuja
ROLL = 480         # fotos seguidas que se guardan antes de comprimirlas (cada una, 1–2 MB)
CHROMES = 1        # Chrome a la vez en cada máquina

BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
# Del dibujo sin pérdida al vídeo final de una sola vez. Antes: foto JPEG → vídeo intermedio → vídeo final (dos compresiones y dos reducciones de color).
# Medido con 70 fotogramas contra el dibujo: 39,7 dB antes; 41,7 ahora, con un 13 % más de peso.
TO_VIDEO = "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p"
ENC = ["-c:v", "libx264", "-preset", "slower", "-crf", "15", "-tune", "animation", "-maxrate", "12M", "-bufsize", "24M", "-profile:v", "high", "-level:v", "4.2",
       "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", *BT709]
FORM = hashlib.sha256(json.dumps([1, Q, TO_VIDEO, ENC]).encode()).hexdigest()[:10]   # tomas hechas de otra forma no se pueden unir con estas

LOOK_Q, STEP = "0.3", 6      # para mirar: en pequeño y uno de cada seis fotogramas (empezando por el primero del plano, que es donde se decide su encuadre)
JUMP, SEEN = 22, 14          # cuánto tiene que cambiar un punto (de 255) y cuántos puntos juntos, de los 186.000 de la foto pequeña, para que se note


# ------------------------------------------------------------------ los planos y sus tomas
def shots(props: dict) -> list[dict]:
    """Los planos del vídeo: `key` (escena.plano), escena y sus fotogramas `a`…`b`. Un plano entero sale igual se dibuje donde se dibuje; a medias, no (el encuadre se decide en su primer fotograma)."""
    fps, S, out = int(props.get("fps") or FPS), props["scenes"], []
    for i, s in enumerate(S):
        a, n, B = int(s["start"]), int(s["frames"]), s["visual"].get("beats") or [{}]
        n = (int(S[i + 1]["start"]) if i + 1 < len(S) else int(props["total_frames"])) - a; cuts = [0]
        for k, b in enumerate(B[1:], 1):
            at = b.get("at"); c = math.floor((float(at) if at is not None else int(s["frames"]) / fps * k / len(B)) * fps + 0.5)
            if cuts[-1] + SHORT <= c <= n - SHORT:
                cuts.append(c)
        out += [{"key": f"{s['id']}.{k + 1}", "scene": i, "a": a + x, "b": a + y - 1} for k, (x, y) in enumerate(zip(cuts, cuts[1:] + [n]))]
    return out


def pieces(props: dict) -> list[dict]:
    """Las tomas: los planos, partidos si son largos para que varias máquinas se los repartan. `seed` = primer fotograma de su plano."""
    out = []
    for q in shots(props):
        n = q["b"] - q["a"] + 1; m = max(1, math.ceil(n / PIECE)); cuts = [q["a"] + round(n * j / m) for j in range(m + 1)]
        out += [{"key": q["key"] if m == 1 else f"{q['key']}-{j + 1}", "shot": q["key"], "scene": q["scene"], "a": cuts[j], "b": cuts[j + 1] - 1, "seed": q["a"]} for j in range(m)]
    return out


def _digest(x) -> str:
    return hashlib.sha256(json.dumps(x, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]


def _shift(x, a: int, fps: int):
    """Los tiempos de una escena, contados desde su principio (en fotogramas y en segundos)."""
    if isinstance(x, list):
        return [_shift(v, a, fps) for v in x]
    if not isinstance(x, dict):
        return x
    out = {}
    for k, v in x.items():
        if k in ("start", "from", "s", "e") and isinstance(v, (int, float)) and not isinstance(v, bool):
            out[k] = v - a
        elif k == "hics" and isinstance(v, list):
            out[k] = [round(h - a / fps, 3) for h in v]
        else:
            out[k] = _shift(v, a, fps)
    return out


def _moves(s: dict | None) -> bool:
    """Entra con una transición: asoma al final de la escena de antes."""
    return bool(s) and s["visual"].get("transition") not in (None, "cut")


def scene_key(props: dict, i: int) -> str:
    """Todo lo que decide cómo se ve la escena `i` (Episode.tsx): ella, su voz y lo que es de todo el vídeo. De la de antes, solo su última etiqueta («DAY 5») y quién acabó hablando; de la siguiente, quién empieza y,
    si entra con una transición, ella entera (ya asoma, quieta, al final de esta). De más, no pasa nada: se mira y se aprovecha."""
    S, fps = props["scenes"], int(props.get("fps") or FPS); s, prev, nxt = S[i], S[i - 1] if i else None, S[i + 1] if i + 1 < len(S) else None; a, z = int(s["start"]), int(s["start"]) + int(s["frames"])
    whole = {k: v for k, v in props.items() if k not in ("scenes", "mouth", "voiceLevel", "accents", "total_frames")}; who = lambda q, k: (q.get("turns") or [{"who": q.get("speaker")}])[k].get("who") if q else None
    tag = next((b["tag"] for b in reversed(prev["visual"].get("beats") or []) if b.get("tag") is not None), prev["visual"].get("tag")) if prev else None
    voice = [(props.get("mouth") or "")[a:z], [round(v, 2) for v in (props.get("voiceLevel") or [])[a:z]], [_beat(q, a, fps) for q in props.get("accents") or [] if a <= _at(q) * fps + 0.35 < z]]
    other = [_shift(S[0], int(S[0]["start"]), fps), int(props["total_frames"]) - a] if props.get("loop") and nxt is None else None   # en un final en bucle, la última escena acaba enseñando el principio
    first = _shift(q := S[min(len(S) - 1, int(props["teaser"].get("scene") or 0))], int(q["start"]), fps) if i == 0 and isinstance(props.get("teaser"), dict) else None   # y con avance, el vídeo empieza enseñando otra
    return _digest([whole, _shift(s, a, fps), voice, i == 0, nxt is None, tag, who(prev, -1), who(nxt, 0), i if _moves(s) or _moves(nxt) else None, _shift(nxt, int(nxt["start"]), fps) if _moves(nxt) else None, other, first])


def _at(q) -> float:
    return float(q[0] if isinstance(q, list) else q.get("at", q.get("t", 0)) if isinstance(q, dict) else q)


def _beat(q, a: int, fps: int):
    t = math.floor(_at(q) * fps - a + 0.35)   # en fotogramas; van de centésima en centésima de segundo, así que con 0,35 ningún redondeo cae justo en el límite
    return [t, *q[1:]] if isinstance(q, list) else {**q, "at": t, "t": t} if isinstance(q, dict) else t


def speech(props: dict, q: dict) -> str:
    """Lo que se dice y se lee en una toma, contado desde su primer fotograma: si cambia, se dibuja sin mirar (una boca distinta en un solo fotograma se escaparía mirando uno de cada seis)."""
    a, b, fps = q["a"], q["b"], int(props.get("fps") or FPS); s = props["scenes"][q["scene"]]
    W = [[w["s"] - a, w["e"] - a, w["w"]] for w in s.get("words") or [] if w["e"] >= a - 8 and w["s"] <= b + 1]
    T = [[t["from"] - a, t.get("who")] for t in s.get("turns") or []]
    return _digest([(props.get("mouth") or "")[max(0, a - 1):b + 1], [round(v, 2) for v in (props.get("voiceLevel") or [])[a:b + 1]], W, T, s.get("speaker"), s.get("buzz"), [_beat(x, a, fps) for x in props.get("accents") or [] if a - 6 <= _at(x) * fps <= b + 6]])


DRAWS = ("src", "public", "package-lock.json", "remotion.config.ts")   # lo que decide cómo se ve un fotograma
PLACES = RENDER / "src" / "kit_places.json"


def engine_key() -> str:
    """Huella del código que dibuja, sin los sitios (`kit_places.json` cambia con cada vídeo nuevo y lleva los de todos: los de este van aparte, `sites`)."""
    r = subprocess.run(["git", "ls-tree", "-r", "HEAD", "--", *DRAWS], cwd=RENDER, capture_output=True, text=True); d = subprocess.run(["git", "status", "--porcelain", "--", *DRAWS], cwd=RENDER, capture_output=True, text=True)
    own = lambda L: [q for q in L if q.strip() and PLACES.name not in q]
    if r.returncode == 0 and d.returncode == 0 and r.stdout.strip() and not own(d.stdout.splitlines()):
        return hashlib.sha256("\n".join(own(r.stdout.splitlines())).encode()).hexdigest()[:12]
    h = hashlib.sha256()
    for f in sorted(q for n in DRAWS for q in ([RENDER / n] if (RENDER / n).is_file() else (RENDER / n).rglob("*")) if q.is_file() and q != PLACES):
        h.update(f.relative_to(RENDER).as_posix().encode()); h.update(f.read_bytes())
    return "x" + h.hexdigest()[:11]


def lock() -> str:
    """Las librerías con las que se dibuja. Con otras no vale mirar: el motor de entonces se empaquetaría con las de ahora."""
    f = RENDER / "package-lock.json"; return hashlib.sha256(f.read_bytes()).hexdigest()[:10] if f.exists() else ""


def _bgs(s: dict) -> set[str]:
    return {str(b["bg"]) for b in [s["visual"], *(s["visual"].get("beats") or [])] if b.get("bg")}


def sites(props: dict, places: list[dict] | None = None) -> dict[str, str]:
    """La huella de cada sitio del vídeo: él entero y, de sus hermanos (la misma historia: mismas dos primeras letras y cerca en la lista), lo que comparten (Same.ts, WallLife.ts)."""
    try:
        L = places if places is not None else json.loads(PLACES.read_text(encoding="utf-8"))["places"]
    except (OSError, ValueError, KeyError):
        return {}
    at = {f"toon_{q['name']}": i for i, q in enumerate(L)}; used = sorted({b for s in props["scenes"] for b in _bgs(s)} & set(at)); out = {}
    # la luna del cielo es la misma en todo el vídeo: si algún sitio trae la suya, en los demás no sale (Kin.ownsMoon) y su fase depende del primero
    out["luna"] = _digest([any(re.search(r'"(big_|full_)?moon"', json.dumps(L[at[b]].get("props") or [])) or re.search(r"\bno moon\b", str(L[at[b]].get("desc") or ""), re.I) for b in used), props["scenes"][0]["visual"].get("bg")])
    for bg in used:
        i = at[bg]; kin = [[*(q.get(k) for k in ("name", "desc", "indoor", "wall", "floor", "ground", "sky", "windows")), [str(x[0]) for x in q.get("props") or [] if isinstance(x, list) and x]] for q in L[max(0, i - 80):i + 81] if q["name"][:2] == L[i]["name"][:2]]
        out[bg] = _digest([L[i], kin])
    return out


# ------------------------------------------------------------------ qué se dibuja
def wanted(only: str, q: dict, fps: int = FPS) -> bool:
    """¿Está esta toma en lo pedido? `s7`, `s7.2`, `41-46` (segundos) o varios separados por comas."""
    bare = lambda x: re.sub(r"^s0+(?=\d)", "s", x)   # noqa: E731 · «s7» y «s07» son la misma escena (31-12-2026: pedir s7 no dibujaba nada)
    shot = bare(q["shot"])
    for w in map(bare, re.split(r"[,\s]+", only.strip())):
        m = re.fullmatch(r"(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)", w)
        if m and q["a"] / fps < float(m[2]) and (q["b"] + 1) / fps > float(m[1]) or w and not m and (shot == w or shot.split(".")[0] == w):
            return True
    return False


def plan(props: dict, old: dict | None, engine: str, only: str = "", place: dict | None = None) -> list[dict]:
    """Cada toma con `how`: `draw` (dibujar), `keep` (la de antes, `from`) o `look` (mirar si cambia). `old` = {props, takes} de la vez anterior; `place` = huella de cada sitio (`sites`)."""
    P = pieces(props); fps = int(props.get("fps") or FPS); place = place or {}
    if not old or only.strip() == "todo" or old["takes"].get("form") != FORM or old["takes"].get("lock", lock()) != lock() or (old["props"].get("width"), old["props"].get("height"), old["props"].get("fps")) != (props.get("width"), props.get("height"), props.get("fps")):
        return [{**q, "how": "draw", "why": "entero" if only.strip() == "todo" else "la primera vez" if not old else "hecho de otra forma"} for q in P]
    was = pieces(old["props"]); have = {q["key"]: (q["a"], q["b"]) for q in old["takes"]["pieces"]}; key, okey = [scene_key(props, i) for i in range(len(props["scenes"]))], [scene_key(old["props"], i) for i in range(len(old["props"]["scenes"]))]
    ids = {s["id"]: i for i, s in enumerate(old["props"]["scenes"])}; twin = {k: i for i, k in enumerate(okey)}; by = {(q["scene"], q["key"].split(".", 1)[1]): q for q in was}; out = []
    for q in P:
        i = q["scene"]; j = twin.get(key[i], ids.get(props["scenes"][i]["id"])); o = by.get((j, q["key"].split(".", 1)[1])); mine = bool(only.strip()) and wanted(only, q, fps)
        if mine or not o or have.get(o["key"]) != (o["a"], o["b"]) or o["b"] - o["a"] != q["b"] - q["a"] or o["a"] - o["seed"] != q["a"] - q["seed"]:
            out.append({**q, "how": "draw", "why": "pedida" if mine else "nueva o de otro largo"}); continue
        if speech(props, q) != speech(old["props"], o):
            out.append({**q, "how": "draw", "why": "dice otra cosa"}); continue
        same = key[i] == okey[j] and engine == old["takes"].get("engine") and all(place.get(b) == (old["takes"].get("sites") or {}).get(b) for b in {"luna"}.union(*(_bgs(s) for s in [props["scenes"][i], *(x for x in props["scenes"][i + 1:i + 2] if _moves(x))])))
        out.append({**q, "from": o["key"], "was": o["a"], "how": "keep" if same or only.strip() else "look", "why": "igual" if same else "no se ha pedido" if only.strip() else "por mirar"})
    if 0 < sum(q["b"] - q["a"] + 1 for q in out if q["how"] == "look") <= LITTLE * fps:   # mirar cuesta una máquina y un par de minutos más de espera: si es poco, se dibuja y ya está
        out = [{k: v for k, v in q.items() if k not in ("from", "was")} | {"how": "draw", "why": "puede haber cambiado"} if q["how"] == "look" else q for q in out]
    return out


def share(P: list[dict], machines: int, spf: dict | None = None, usual: float = 4.5, start: float = 7.0, least: float = 100.0) -> list[list[str]]:
    """Reparte el trabajo. Lo que hay que dibujar, cada toma a la máquina que menos lleva, de la más larga a la más corta; con poco, pocas máquinas (preparar una cuesta un minuto). Lo que está por mirar,
    salteado: las tomas seguidas suelen cambiar juntas y así las que haya que dibujar caen cada una en una máquina."""
    cost = {q["key"]: start + (q["b"] - q["a"] + 1) * (spf or {}).get(q["key"], usual) for q in P}; D, V = ([q for q in P if q["how"] == h] for h in ("draw", "look"))
    n = max(1, min(machines, max(math.ceil(sum(cost[q["key"]] for q in D) / least), len(V)), len(D) + len(V))); L: list[tuple[float, list[dict]]] = [(0.0, []) for _ in range(n)] if D or V else []
    for q in sorted(D, key=lambda q: -cost[q["key"]]):
        k = min(range(n), key=lambda j: L[j][0]); L[k] = (L[k][0] + cost[q["key"]], [*L[k][1], q])
    for j, q in enumerate(V):
        L[j % n][1].append(q)
    return [[q["key"] for q in sorted(g, key=lambda q: q["a"])] for _, g in L if g]


# ------------------------------------------------------------------ la vez anterior (GitHub)
def _raw(repo: str, path: str, token: str) -> bytes | None:
    q = urllib.request.Request(f"https://api.github.com/repos/{repo}/{path}", headers={"Accept": "application/vnd.github.raw", **({"Authorization": f"Bearer {token}"} if token else {})})
    try:
        with urllib.request.urlopen(q, timeout=60) as r:
            return r.read()
    except (urllib.error.URLError, OSError):
        return None


def previous(ep_id: str, log=None) -> dict | None:
    """{props, takes} del último render de este vídeo, si sus tomas siguen guardadas."""
    repo, token = os.environ.get("GITHUB_REPOSITORY", ""), os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
    if not repo:
        return None
    got = {n: _raw(repo, f"contents/cutaway_out/{ep_id}/{n}.json?ref=renders", token) for n in ("props", "takes")}
    try:
        old = {k: json.loads(v) for k, v in got.items() if v}
        if len(old) < 2:
            return None
        run, name = old["takes"]["run"], old["takes"]["artifact"]; L = json.loads(_raw(repo, f"actions/runs/{run}/artifacts?name={name}&per_page=5", token) or b"{}").get("artifacts") or []
        if any(q.get("name") == name and not q.get("expired") for q in L):
            return old
        if log:
            log.log("takes_gone", run=run, artifact=name)
    except (ValueError, KeyError, TypeError) as exc:
        if log:
            log.log("takes_unreadable", error=f"{type(exc).__name__}: {exc}"[:200])
    return None


def prepare(ep: dict, props: dict, out: Path, log=None, only: str = "", machines: int = 4) -> list[dict]:
    """Al final de `prep`: decide y deja `plan.json` y `parts.json` (las tomas de cada máquina)."""
    old = previous(ep["episode_id"], log) if props.get("total_frames") else None; engine = engine_key(); P = plan(props, old, engine, only, sites(props))
    _write(out, P, props, old, engine, machines, log); return P


def _write(out: Path, P: list[dict], props: dict, old: dict | None, engine: str, machines: int, log=None) -> None:
    spf = {q["key"]: q["spf"] for q in ((old or {}).get("takes") or {}).get("pieces", []) if q.get("spf")}
    (out / "plan.json").write_text(json.dumps({"form": FORM, "engine": engine, "sites": sites(props), "machines": machines, "pieces": P, "old": {k: (old or {}).get("takes", {}).get(k) for k in ("run", "artifact", "commit", "engine")} if old else None}, ensure_ascii=False), encoding="utf-8")
    if old:
        (out / "antes.json").write_text(json.dumps(old["props"], ensure_ascii=False), encoding="utf-8")
    (out / "parts.json").write_text(json.dumps(share(P, machines, spf)), encoding="utf-8")
    if log:
        log.log("takes_plan", **tally(P))


def fresh(out: Path) -> list[list[int]] | None:
    """Los planos enteros que tienen alguna toma nueva, juntos los seguidos ([primer fotograma, último]); `None` si es el vídeo entero."""
    P = json.loads((out / "plan.json").read_text(encoding="utf-8"))["pieces"]
    if all(q["how"] == "draw" for q in P):
        return None
    new = {q["shot"] for q in P if q["how"] == "draw"}; L: list[list[int]] = []
    for q in P:
        if q["shot"] in new:
            if L and L[-1][1] == q["a"] - 1:
                L[-1][1] = q["b"]
            else:
                L.append([q["a"], q["b"]])
    return L


def tally(P: list[dict]) -> dict:
    sec = lambda how: round(sum(q["b"] - q["a"] + 1 for q in P if q["how"] == how) / FPS, 1)
    return {"pieces": len(P), "draw_s": sec("draw"), "keep_s": sec("keep"), "look_s": sec("look"), "draw": [q["key"] for q in P if q["how"] == "draw"][:60]}


# ------------------------------------------------------------------ dibujar
def _chrome() -> dict:
    env = {**os.environ}
    if not any((RENDER / "node_modules" / ".remotion").glob("*/**/chrome-headless-shell")) and Path("/usr/bin/google-chrome").exists():   # el de Remotion, si está (siempre la misma versión); si no, el de la máquina
        env.setdefault("REMOTION_BROWSER_EXECUTABLE", "/usr/bin/google-chrome")
    return env


def photos(props: Path, frames: list[int], dest: Path, *, q: str = Q, scale: str = "1", bundle: Path | None = None, cwd: Path | None = None, timeout: int = 6900, shots_: list | None = None) -> dict:
    """Dibuja esos fotogramas, uno por archivo y sin pérdida (tools/tomas.mjs). Devuelve lo que ha tardado cada uno (ms). `shots_` = los planos ([primero, último]): si empieza a mitad de uno, dibuja antes lo que haga falta."""
    dest.mkdir(parents=True, exist_ok=True); F, runs = sorted(set(frames)), []
    for f in F:
        if runs and runs[-1][1] == f - 1:
            runs[-1][1] = f
        else:
            runs.append([f, f])
    lst = dest / "tramos.json"; lst.write_text(json.dumps({"tramos": runs, "planos": shots_} if shots_ else runs), encoding="utf-8")
    env = {**_chrome(), "TOMAS_Q": q, "TOMAS_SCALE": scale, "TOMAS_FMT": "png", **({"TOMAS_BUNDLE": str(bundle)} if bundle else {})}
    r = subprocess.run(["node", "tools/tomas.mjs", str(Path(props).resolve()), str(lst.resolve()), str(dest.resolve())], cwd=cwd or RENDER, env=env, capture_output=True, text=True, timeout=timeout)
    lost = [f for f in F if not (dest / f"{f:06d}.png").exists()]
    if lost:
        raise RuntimeError(f"faltan {len(lost)} fotogramas ({lost[:5]}…): {r.stderr[-600:]}")
    try:
        return {int(k): v for k, v in json.loads((dest / "tiempos.json").read_text()).items()}
    except (OSError, ValueError):
        return {}


def bundled(dest: Path, src: Path = RENDER) -> Path:
    subprocess.run(["node", "tools/bundleOnce.mjs", str(dest.resolve())], cwd=src, env=_chrome(), check=True, stdout=subprocess.DEVNULL, timeout=900)
    return dest


def encode(folder: Path, a: int, b: int, dest: Path) -> None:
    """De las fotos `a`…`b` a su toma."""
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-start_number", str(a), "-i", str(folder / "%06d.png"), "-frames:v", str(b - a + 1), "-vf", TO_VIDEO, *ENC, "-an", str(dest)], check=True, timeout=1800)


def lanes(todo: list[dict], n: int, least: int = 12) -> list[list[int]]:
    """Los fotogramas de esas tomas en `n` montones seguidos y del mismo largo: cada uno lo dibuja un Chrome."""
    F = [f for q in todo for f in range(q["a"], q["b"] + 1)]; n = max(1, min(n, len(F) // least))
    return [F[round(len(F) * j / n):round(len(F) * (j + 1) / n)] for j in range(n)]


def draw(out: Path, keys: list[str], log=None, bundle: Path | None = None, procs: int | None = None) -> dict:
    """Dibuja y comprime esas tomas en `parts/<toma>.mp4`, con uno o varios Chrome a la vez (varias pestañas en el mismo rompen el WebGL por software). El que empieza a mitad de un plano dibuja antes su
    primer fotograma y el de justo antes: así sale igual que seguido. Las fotos van por tandas: un vídeo entero de una vez no cabe en el disco."""
    t0 = time.time(); P = {q["key"]: q for q in json.loads((out / "plan.json").read_text(encoding="utf-8"))["pieces"]}; todo = [P[k] for k in keys]; d = out / "parts"; d.mkdir(exist_ok=True); tmp = out / "fotos"; shutil.rmtree(tmp, ignore_errors=True)
    own = bundle is None; bundle = bundle or bundled(out / "paquete"); procs = procs or int(os.environ.get("CUTAWAY_PROCS") or CHROMES); redone, spf, n, G = [], {}, 0, [[]]
    for q in todo:
        if G[-1] and sum(x["b"] - x["a"] + 1 for x in G[-1]) + q["b"] - q["a"] + 1 > ROLL:
            G.append([])
        G[-1].append(q)
    for g in G:
        L = lanes(g, procs); S = [list(v) for v in sorted({(q["seed"], q["b"]) for q in g})]; ms: dict[int, int] = {}; n += sum(map(len, L))
        with ThreadPoolExecutor(len(L)) as ex:
            for F, t in zip(L, ex.map(lambda v: photos(out / "props.json", v[1], tmp / f"h{v[0]}", bundle=bundle, shots_=S), enumerate(L))):
                ms.update({f: t.get(f, 0) for f in F})
        for j, F in enumerate(L):
            for f in F:
                (tmp / f"h{j}" / f"{f:06d}.png").replace(tmp / f"{f:06d}.png")
        redone += mend(out / "props.json", tmp, g, bundle, log)
        with ThreadPoolExecutor(2) as ex:
            list(ex.map(lambda q: encode(tmp, q["a"], q["b"], d / f"{q['key']}.mp4"), g))
        for q in g:
            v = sorted(ms.get(f, 0) for f in range(q["a"], q["b"] + 1)); spf[q["key"]] = round(v[len(v) // 2] / 1000 / len(L), 2) if v else 0   # lo que le cuesta a la máquina entera
        shutil.rmtree(tmp, ignore_errors=True)
    if own:
        shutil.rmtree(bundle, ignore_errors=True)
    info = {"spf": spf, "redrawn": redone, "seconds": round(time.time() - t0, 1)}; (d / f"tiempos-{keys[0]}.json").write_text(json.dumps(info), encoding="utf-8")
    if log:
        log.log("takes_drawn", pieces=len(todo), frames=n, seconds=info["seconds"], redrawn=redone)
    return info


def mend(props: Path, folder: Path, todo: list[dict], bundle: Path, log=None) -> list[float]:
    """Fotogramas mal dibujados (repair.py: uno de cada mil sale con un trozo de pared o de suelo mal puesto): el que es distinto de sus dos vecinos se dibuja otra vez y, si ya no sale igual, se queda el nuevo."""
    import cv2
    from . import repair
    bad: dict[int, dict] = {}
    try:
        for q in todo:
            S = [cv2.resize(cv2.imread(str(folder / f"{f:06d}.png")), (repair.W, repair.H), interpolation=cv2.INTER_AREA) for f in range(q["a"], q["b"] + 1)]
            bad.update({q["a"] + t: q for t, _ in repair.suspects(S)})
        if not bad:
            return []
        again = folder / "otra"; photos(props, sorted({f for n, q in bad.items() for f in (q["seed"], n - 1, n)}), again, bundle=bundle, timeout=1800); out = []
        for n in sorted(bad):
            x, y = folder / f"{n:06d}.png", again / f"{n:06d}.png"
            if changed(cv2.imread(str(x)), cv2.imread(str(y)), k=0.25) >= repair.AREA // 2:
                y.replace(x); out.append(round(n / FPS, 2))
        return out
    except Exception as exc:   # noqa: BLE001 — repasar nunca deja un vídeo sin hacer
        if log:
            log.log("mend_failed", error=f"{type(exc).__name__}: {exc}"[:300])
        return []


# ------------------------------------------------------------------ mirar si cambia
def changed(x, y, k: float = 1.0) -> int:
    """Cuántos puntos juntos son distintos entre dos fotos: 0 si se ven iguales. Un borde corrido una fracción de punto no cuenta."""
    import cv2
    import numpy as np
    if k != 1.0:
        x, y = (cv2.resize(v, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) for v in (x, y))
    m = cv2.morphologyEx((cv2.absdiff(x, y).max(2) > JUMP).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); n, _, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    return max((int(st[j][4]) for j in range(1, n)), default=0)


def samples(q: dict) -> list[int]:
    n = q["b"] - q["a"] + 1
    return sorted({*range(0, n, STEP), n - 1})


def before(commit: str, tmp: Path) -> Path:
    """El motor con el que se hizo la vez anterior, empaquetado."""
    top = Path(subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=RENDER, capture_output=True, text=True, check=True).stdout.strip()); inside = RENDER.resolve().relative_to(top.resolve()).as_posix(); tree = tmp / "motor_antes"; tree.mkdir(parents=True, exist_ok=True)
    if subprocess.run(["git", "cat-file", "-e", f"{commit}^{{commit}}"], cwd=top, capture_output=True).returncode:
        subprocess.run(["git", "fetch", "-q", "--depth=1", "origin", commit], cwd=top, check=True, timeout=600)
    pack = tmp / "motor_antes.tar"; subprocess.run(["git", "archive", "-o", str(pack), commit, inside], cwd=top, check=True, timeout=600); shutil.unpack_archive(pack, tree, filter="data"); pack.unlink()
    src = tree / inside; (src / "node_modules").symlink_to((RENDER / "node_modules").resolve(), target_is_directory=True); return bundled(tmp / "paquete_antes", src)


def look(out: Path, T: list[dict], now: Path, log=None) -> dict[str, dict]:
    """Mira en pequeño, con el motor de entonces y con el de ahora, las tomas `T` (las que le han tocado a esta máquina). {toma: {how, why, seen}}. Si no se puede mirar, se dibujan: tarda más, pero sale bien."""
    import cv2
    t0 = time.time(); D = json.loads((out / "plan.json").read_text(encoding="utf-8")); tmp = out / "mirar"; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True); done: dict[str, dict] = {}
    try:
        then = before(D["old"]["commit"], tmp)
        # de los trozos partidos, también el primer fotograma de su plano: es donde se decide el encuadre
        jobs = [(out / "props.json", sorted({f for q in T for f in [q["seed"], *(q["a"] + s for s in samples(q))]}), tmp / "ahora", now), (out / "antes.json", sorted({f for q in T for f in [q["was"] - (q["a"] - q["seed"]), *(q["was"] + s for s in samples(q))]}), tmp / "antes", then)]
        with ThreadPoolExecutor(2) as ex:
            list(ex.map(lambda q: photos(q[0], q[1], q[2], q=LOOK_Q, scale="0.3", bundle=q[3], timeout=3000), jobs))
        for q in T:
            seen = max(changed(cv2.imread(str(tmp / "antes" / f"{q['was'] + s:06d}.png")), cv2.imread(str(tmp / "ahora" / f"{q['a'] + s:06d}.png"))) for s in samples(q))
            done[q["key"]] = {"how": "draw", "why": "se ve distinta", "seen": seen} if seen >= SEEN else {"how": "keep", "why": "se ve igual", "seen": seen}
    except Exception as exc:   # noqa: BLE001
        done = {q["key"]: {"how": "draw", "why": "no se pudo mirar"} for q in T}
        if log:
            log.log("look_failed", error=f"{type(exc).__name__}: {exc}"[:400])
    shutil.rmtree(tmp, ignore_errors=True)
    if log:
        log.log("takes_looked", seconds=round(time.time() - t0, 1), looked=len(T), draw=[k for k, v in done.items() if v["how"] == "draw"])
    return done


def work(out: Path, keys: list[str], log=None) -> dict:
    """Lo de una máquina: mira las suyas que están en duda y dibuja las que haga falta; después, las que tiene que dibujar y, si acaba, las que a otra le queden sin empezar (pool.py).
    Lo que ha visto queda en `parts/mirado-<toma>.json`; `settle` lo pasa al plan."""
    from .pool import Pool
    P = {q["key"]: q for q in json.loads((out / "plan.json").read_text(encoding="utf-8"))["pieces"]}; d = out / "parts"; d.mkdir(exist_ok=True); bundle = bundled(out / "paquete"); doubt = [P[k] for k in keys if P[k]["how"] == "look"]
    seen = look(out, doubt, bundle, log) if doubt else {}
    if seen:
        (d / f"mirado-{keys[0]}.json").write_text(json.dumps(seen, ensure_ascii=False), encoding="utf-8")
    new, mine, info = [k for k in keys if k in seen and seen[k]["how"] == "draw"], [k for k in keys if P[k]["how"] == "draw"], {}
    if new:
        info = draw(out, new, log, bundle)
    G = json.loads((out / "parts.json").read_text(encoding="utf-8")) if (out / "parts.json").exists() else []; others = [L for g in G if g != keys and (L := [k for k in g if P[k]["how"] == "draw"])]
    if mine or others and os.environ.get("GITHUB_RUN_ID"):
        pool, done = Pool(), []
        try:
            while (k := pool.next(mine, others)) is not None:
                group, i = [k], mine.index(k) + 1 if k in mine else len(mine)
                while len(group) < 3 and len(mine) - i > 3 and pool.claim(mine[i]):   # con mucho por delante, de tres en tres: abrir otro Chrome y volver a montar el sitio cuesta unos segundos
                    group.append(mine[i]); i += 1
                info = draw(out, group, log, bundle); done += group
        except RuntimeError as exc:   # sin cola: lo suyo y ya está
            if log:
                log.log("pool_failed", error=str(exc)[:200], done=done)
            if left := [k for k in mine if k not in done]:
                info = draw(out, left, log, bundle)
        if log and (extra := [k for k in done if k not in mine]):
            log.log("takes_helped", pieces=extra)
    shutil.rmtree(bundle, ignore_errors=True); return info


def settle(out: Path) -> list[dict]:
    """Pasa al plan lo que ha visto cada máquina. Lo que nadie llegó a mirar, se dibuja."""
    D = json.loads((out / "plan.json").read_text(encoding="utf-8")); seen: dict[str, dict] = {}
    for f in (out / "parts").glob("mirado-*.json"):
        seen.update(json.loads(f.read_text(encoding="utf-8")))
    for q in D["pieces"]:
        if q["how"] == "look":
            q.update(seen.get(q["key"]) or {"how": "draw", "why": "no se pudo mirar"})
    (out / "plan.json").write_text(json.dumps(D, ensure_ascii=False), encoding="utf-8"); return D["pieces"]


def sheet(pics: list, dest: Path, most: int = 24) -> None:
    """Antes y ahora, uno al lado de otro, de lo que más cambia en cada plano."""
    import cv2
    import numpy as np
    best: dict[str, tuple] = {}
    for q, w in pics:
        if w[0] > best.get(q["shot"], (None, (0,)))[1][0]:
            best[q["shot"]] = (q, w)
    cells = []
    for q, (c, s, x, y) in sorted(best.values(), key=lambda v: v[0]["a"])[:most]:
        pair = np.hstack([x, np.full((x.shape[0], 4, 3), 255, np.uint8), y]); bar = np.zeros((26, pair.shape[1], 3), np.uint8); cv2.putText(bar, f"{q['shot']}  {(q['a'] + s) / FPS:.1f}s  antes | ahora", (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA); cells.append(np.vstack([bar, pair]))
    n = 3 if len(cells) > 2 else len(cells); w, h = cells[0].shape[1] + 8, cells[0].shape[0] + 8; img = np.zeros((h * math.ceil(len(cells) / n), w * n, 3), np.uint8)
    for k, c in enumerate(cells):
        img[(k // n) * h:(k // n) * h + c.shape[0], (k % n) * w:(k % n) * w + c.shape[1]] = c
    cv2.imwrite(str(dest), img, [cv2.IMWRITE_JPEG_QUALITY, 86])


def then_and_now(P: list[dict], old: Path, store: Path, dest: Path) -> bool:
    """El antes y ahora de lo que se ha dibujado otra vez, sacado de las tomas de la vez anterior y de las nuevas: de cada una, el momento en que más cambia. Para enseñarlo sin buscar nada."""
    import cv2
    pics = []
    def read(f: Path) -> list:
        v, L = cv2.VideoCapture(str(f)), []
        while True:
            ok, x = v.read()
            if not ok:
                return L
            L.append(cv2.resize(x, (324, 576), interpolation=cv2.INTER_AREA))
    for q in P:
        a, b = old / f"{q['key']}.mp4", store / f"{q['key']}.mp4"
        if q["how"] != "draw" or not a.exists() or not b.exists():
            continue
        X, Y = read(a), read(b)
        if X and Y:
            w = max(((changed(X[min(len(X) - 1, k)], Y[k]), k) for k in range(0, len(Y), STEP)), default=(0, 0))
            if w[0] >= SEEN:
                pics.append((q, (w[0], w[1], X[min(len(X) - 1, w[1])], Y[w[1]])))
    if pics:
        sheet(pics, dest)
    return bool(pics)


# ------------------------------------------------------------------ unir
def frames_in(video: Path) -> int:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", str(video)], capture_output=True, text=True)
    return int(r.stdout.strip().strip(",") or 0) if r.returncode == 0 else 0


def join(out: Path, dest: Path, log=None) -> dict:
    """Une las tomas en su orden, sin recodificar. La que falte se dibuja aquí: el vídeo sale igual, solo tarda más. Deja en `tomas/` las de este vídeo, para la próxima vez."""
    t0 = time.time(); d, ant = out / "parts", out / "antes"; d.mkdir(exist_ok=True); settle(out); D = json.loads((out / "plan.json").read_text(encoding="utf-8")); P = D["pieces"]
    def file(q: dict) -> Path | None:
        for f in ([ant / f"{q['from']}.mp4"] if q["how"] == "keep" else []) + [d / f"{q['key']}.mp4"]:
            if f.exists() and frames_in(f) == q["b"] - q["a"] + 1:
                return f
        return None
    lost = [q["key"] for q in P if file(q) is None]
    if lost:
        for q in P:
            if q["key"] in lost:
                q["how"] = "draw"
        (out / "plan.json").write_text(json.dumps(D, ensure_ascii=False), encoding="utf-8"); draw(out, lost, log)
    store = out / "tomas"; shutil.rmtree(store, ignore_errors=True); store.mkdir()
    for q in P:
        f = file(q)
        if f is None:
            raise RuntimeError(f"falta la toma {q['key']}")
        shutil.copy2(f, store / f"{q['key']}.mp4")
    try:
        then_and_now(P, ant, store, out / "cambios.jpg") if ant.exists() else None
    except Exception as exc:   # noqa: BLE001 — una hoja para mirar nunca deja un vídeo sin hacer
        if log:
            log.log("sheet_failed", error=f"{type(exc).__name__}: {exc}"[:200])
    lst = store / "lista.txt"; lst.write_text("".join(f"file '{q['key']}.mp4'\n" for q in P), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(dest)], check=True, timeout=600); lst.unlink()
    n, want = frames_in(dest), sum(q["b"] - q["a"] + 1 for q in P)
    if n != want:
        raise RuntimeError(f"la unión tiene {n} fotogramas y tenía que tener {want}")
    spf, redrawn = {}, []
    for f in d.glob("tiempos-*.json"):
        i = json.loads(f.read_text(encoding="utf-8")); spf.update(i.get("spf") or {}); redrawn += i.get("redrawn") or []
    info = {**tally(P), "lost": lost, "seconds": round(time.time() - t0, 1)}
    takes = {"form": FORM, "lock": lock(), "engine": D["engine"], "sites": D.get("sites") or {}, "run": os.environ.get("GITHUB_RUN_ID"), "artifact": f"tomas-{out.name}", "pieces": [{"key": q["key"], "a": q["a"], "b": q["b"], "spf": spf.get(q["key"]), "how": q["how"], "why": q.get("why")} for q in P]}
    if log:
        log.log("takes_joined", **info)
    return {"takes": takes, "redrawn": sorted(redrawn), "tally": info, "new": [[q["a"], q["b"]] for q in P if q["how"] == "draw"]}


def outputs(out: Path) -> str:
    """Para el flujo de GitHub: máquinas que hacen falta y de qué ejecución son las tomas de antes."""
    try:
        D = json.loads((out / "plan.json").read_text(encoding="utf-8")); n = len(json.loads((out / "parts.json").read_text(encoding="utf-8")))
    except (OSError, ValueError):
        return "parts=[]\nold_run="
    return f"parts={json.dumps(list(range(n)))}\nold_run={(D.get('old') or {}).get('run') or ''}"   # también si se dibuja todo: de ahí sale el antes y ahora


def summary(out: Path) -> str:
    try:
        P = json.loads((out / "plan.json").read_text(encoding="utf-8"))["pieces"]
    except (OSError, ValueError):
        return "sin plan de tomas"
    t = tally(P); why: dict[str, list[str]] = {}
    for q in P:
        if q["how"] == "draw" and q["shot"] not in why.setdefault(q.get("why") or "", []):
            why[q["why"]].append(q["shot"])
    whole = t["draw_s"] + t["keep_s"] + t["look_s"]
    return (f"se dibujan **{t['draw_s']} s de {whole:.1f} s**" + (f" (por mirar, {t['look_s']} s)" if t["look_s"] else "") + "".join(f"\n- {k}: {', '.join(v[:30])}{'…' if len(v) > 30 else ''}" for k, v in why.items()))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Qué se dibujaría al rehacer este vídeo"); ap.add_argument("episode", nargs="?"); ap.add_argument("--solo", default=""); ap.add_argument("--mirar", action="store_true", help="resuelve también las que hay que mirar (dibuja en pequeño aquí mismo)")
    ap.add_argument("--out", default=None); ap.add_argument("--salidas", default=None, metavar="CARPETA"); ap.add_argument("--resumen", default=None, metavar="CARPETA"); a = ap.parse_args(argv)
    if a.salidas or a.resumen:
        print(outputs(Path(a.salidas)) if a.salidas else summary(Path(a.resumen))); return 0
    from . import run
    p = Path(a.episode); out = Path(a.out) if a.out else ROOT / "out" / "tomas" / p.stem; run.produce(p.resolve(), out, "auto", False); props = json.loads((out / "props.json").read_text(encoding="utf-8")); P = prepare({"episode_id": p.stem}, props, out, None, a.solo, 16)
    if a.mirar and (T := [q for q in P if q["how"] == "look"]):
        seen = look(out, T, bundled(out / "paquete")); [q.update(seen[q["key"]]) for q in T]
    for q in P:
        print(f"{q['key']:10} {q['a'] / FPS:6.1f}–{(q['b'] + 1) / FPS:5.1f} s  {q['how']:5} {q.get('why', '')}{'  ' + str(q['seen']) if q.get('seen') else ''}")
    print(summary(out)); return 0


if __name__ == "__main__":
    sys.exit(main())
