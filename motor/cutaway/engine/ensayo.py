"""ENSAYO: el vídeo entero medido SIN dibujarlo (C-75, C-76; 26-12-2026). Medio minuto por vídeo, antes de gastar el render.

`render/tools/ensayo.mjs` pasa cada fotograma por la página y, en vez de dibujar, anota la cámara (posición, giro y objetivo), dónde cae cada cara y qué parte
de un cuerpo está metida en un mueble. Aquí se lee eso y sale, con su segundo y su frase:
  · cámara: % de fotogramas quietos, tramo quieto más largo, saltos que nadie pidió, horizonte torcido y objetivo demasiado cerrado o abierto;
  · cuerpos: qué parte de quién está dentro de qué mueble, cuántos centímetros y cuánto dura;
  · caras: quien habla con la cara fuera del cuadro o cortada por el borde;
  · lo que sale o entra de golpe a mitad de un plano (un vecino que desaparece, un mueble que parpadea);
  · lo que la frase nombra, está en el sitio y no llega a verse en todo el plano;
  · letreros que se cortan por los lados.
La idea de medir la cámara antes de renderizar es de `WinkLore/cartoon-shorts-kit` (MIT); el código es propio.

Uso: python3 -m cutaway.engine.ensayo <guion.json | props.json> [medidas.jsonl]     (con las medidas ya hechas no repite el ensayo)
Con un guion saca antes sus planos, sin dibujar ni gastar voz: es lo más barato que hay para ver, antes de lanzarlo, si algo está mal colocado.
"""
from __future__ import annotations

import functools
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

RENDER = Path(__file__).resolve().parents[1] / "render"
W, H, FPS = 1080, 1920, 30
STILL_PX = 0.12        # menos de esto entre dos fotogramas: la cámara está parada
JUMP_PX = 70.0         # más de esto de golpe, con la cámara tranquila antes y después: un salto
ROLL_DEG = 1.2         # horizonte torcido
FOV = (7.0, 80.0)      # objetivo efectivo (con el encuadre ya aplicado), en grados de alto
TEXT_EVERY = 6         # cada cuántos fotogramas se miran los letreros (BODY_EVERY de Ensayo.ts)
TILTED = {"dutch", "impact", "shake", "whip", "spin", "tumble"}   # movimientos que tuercen la cámara a propósito


def _axes(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def _shift(a: dict, b: dict, depth: float = 6.0) -> float:
    """Cuántos píxeles se mueve lo que hay a la distancia del personaje entre dos fotogramas (media de cinco puntos del cuadro)."""
    Ra, Rb = _axes(a["q"]), _axes(b["q"]); pa, pb = np.array(a["p"]), np.array(b["p"]); ea, eb = a["e"], b["e"]; tot = []
    for u, v in ((0, 0), (-.6, -.6), (.6, -.6), (-.6, .6), (.6, .6)):
        cam = np.array([(u + ea[2]) * depth / ea[0], (v + ea[3]) * depth / ea[1], -depth])
        r = Rb.T @ (Ra @ cam + pa - pb)
        if r[2] > -.05:
            return 9999.0
        tot.append(np.hypot((eb[0] * r[0] / -r[2] - eb[2] - u) * W / 2, (eb[1] * r[1] / -r[2] - eb[3] - v) * H / 2))
    return float(np.mean(tot))


def beats_of(props: dict) -> list[tuple[int, int, str, dict]]:
    out = []
    for s in props["scenes"]:
        B = (s.get("visual") or {}).get("beats") or []
        for i, b in enumerate(B):
            a = s["start"] + round(b["at"] * FPS); z = s["start"] + (round(B[i + 1]["at"] * FPS) if i + 1 < len(B) else s["frames"])
            out.append((a, z, str(b.get("on") or ""), b))
    return out


@functools.lru_cache(maxsize=1)
def _planos() -> dict[str, list[float]]:
    """Sitio → segundos en los que su cámara puesta a mano salta dentro del plano (`"cuts"` de la pieza `plano`, NORMAS §31)."""
    out = {}
    for p in json.loads((RENDER / "src" / "kit_places.json").read_text(encoding="utf-8"))["places"]:
        t = [c.get("t") for q in p.get("props") or [] if q and q[0] == "plano" and len(q) > 4 for c in (q[4] or {}).get("cuts") or []]
        if t:
            out["toon_" + str(p["name"])] = [float(x) for x in t if isinstance(x, (int, float))]
    return out


def cuts_of(props: dict) -> set[int]:
    """Fotogramas donde el guion corta a propósito: los planos de relleno, los cambios de quien habla y los saltos de una cámara puesta a mano."""
    out = set()
    for s in props["scenes"]:
        v = s.get("visual") or {}
        out |= {s["start"] + round(q["at"] * FPS) for q in v.get("shots") or []} | {int(t["from"]) for t in s.get("turns") or []}
        out |= {s["start"] + round((b["at"] + t) * FPS) for b in v.get("beats") or [] if b.get("insert") == "plano" for t in _planos().get(str(b.get("bg")), [])}
    return out


def camera(rows: list[dict], cuts: set[int] | None = None) -> dict:
    by: dict[str, list[dict]] = {}
    for r in rows:
        by.setdefault(r["id"], []).append(r)
    seen = {r["f"]: r for r in rows}; still = dead = run = 0; run_at = best_at = 0; best = 0; jumps, rolls, lens = [], [], []; prev = None; moves = []
    for f in sorted(seen):
        r = seen[f]; same = prev is not None and prev["f"] == f - 1 and prev["id"] == r["id"] and prev["i"] == r["i"] and r["bt"] > prev["bt"]
        if same and prev.get("k") != r.get("k"):   # la cámara puesta a mano corta en una palabra (`cuts` con `t: "m0"`): lo pide el guion
            same = False
        px = _shift(prev, r) if same else None; moves.append((f, px, r)); prev = r
        if px is not None and px < STILL_PX:
            still += 1
            if run == 0:
                run_at = f
            run += 1
            if run > best:
                best, best_at = run, run_at
        else:
            run = 0
        R = _axes(r["q"]); up = R[:, 1]; right = R[:, 0]; roll = float(np.degrees(np.arctan2(right[1], max(1e-6, np.hypot(right[0], right[2])))))
        if abs(roll) > ROLL_DEG and r.get("m") not in TILTED and abs(up[1]) > .3:
            rolls.append((f, round(roll, 1), r.get("m")))
        fov = float(np.degrees(2 * np.arctan(1 / r["e"][1])))
        if not FOV[0] <= fov <= FOV[1]:
            lens.append((f, round(fov, 1)))
    for i, (f, px, r) in enumerate(moves):
        if px is None or px < JUMP_PX or any(f + d in (cuts or ()) for d in (-1, 0, 1)):
            continue
        near = [q for _, q, _ in moves[max(0, i - 3):i] + moves[i + 1:i + 4] if q is not None]
        if near and px > 4 * max(near):
            jumps.append((f, round(px), r.get("m")))
    known = [q for _, q, _ in moves if q is not None]
    return {"frames": len(seen), "still_pct": round(100 * still / max(1, len(known)), 1), "longest_still_s": round(best / FPS, 2), "longest_still_at": best_at, "jumps": jumps, "rolls": rolls, "lens": lens, "median_px": round(float(np.median(known)), 2) if known else 0}


def bodies(rows: list[dict], beats) -> list[dict]:
    acc: dict[tuple, dict] = {}
    for r in rows:
        for who, pose, part, piece, deep, shape, at in r["hits"]:
            b = next((i for i, (a, z, *_ ) in enumerate(beats) if a <= r["f"] < z), -1); k = (b, who, part, piece)
            q = acc.setdefault(k, {"f": r["f"], "who": who, "pose": pose, "part": part, "piece": piece, "cm": 0.0, "n": 0, "at": at, "shape": shape, "beat": b}); q["n"] += 1
            if deep * 100 > q["cm"]:
                q.update(cm=round(deep * 100, 1), at=at, worst=r["f"])
    return sorted(acc.values(), key=lambda q: (q["f"], -q["cm"]))


def faces(rows: list[dict]) -> list[tuple[int, int, str, str]]:
    """Caras que se salen o se cortan, por los lados o por arriba, más de 0,3 s seguidos: (desde, fotogramas, quién, qué)."""
    out: list = []; run: dict[str, list] = {}
    for r in rows:
        now = {}
        for who, pose, h in r["who"]:
            if h and abs(h[0]) > 1:
                now[who] = "fuera"
            elif h and abs(h[0]) + .62 * h[2] > 1:
                now[who] = "cortada"
            elif h and h[1] < 1 and h[1] + 1.02 * h[2] * W / H > 1:   # la coronilla o el casco, fuera por arriba (1-1-2027: «so you put in steel», con medio casco fuera todo el plano)
                now[who] = "cortada por arriba"
        for who in set(run) | set(now):
            if who in now and who in run and run[who][2] == now[who] and r["f"] - run[who][1] <= 2:
                run[who][1] = r["f"]
            else:
                if who in run:
                    a, z, w = run.pop(who)
                    if z - a >= 9:
                        out.append((a, z - a + 1, who, w))
                if who in now:
                    run[who] = [r["f"], r["f"], now[who]]
    out += [(a, z - a + 1, who, w) for who, (a, z, w) in run.items() if z - a >= 9]
    return sorted(out)


PEOPLE = {"actor", "person", "mascot", "seated", "crowd", "animal"}


def veils(rows: list[dict], least: float = 0.6) -> list[tuple[int, int, str, str, bool]]:
    """Lo que se queda delante de una boca: (desde, fotogramas, plano, qué, ¿la del protagonista?). Un letrero suelto, desde medio segundo y de quien sea; al protagonista en grande, cualquier cosa del
    sitio desde un segundo (la vela de la tarta mientras el chiste era su sonrisa). Ni lo suyo ni la gente: taparse la boca es un gesto y en un grupo unos tapan a otros. (27-12-2026, «Called in sick».)"""
    out, run = [], {}
    for r in [q for q in rows if q["f"] % 6 == 0]:
        for who, px, _, mouth, w, own, *sign in r.get("cara") or []:
            flat, him, what = bool(sign and sign[0]), who in {"hero", "earl", "rocco"} and px >= 180, w.split("» ")[-1]
            if px < 110 or mouth < least or own or not (flat or him and what.split(" ")[-1] not in PEOPLE and not what.endswith("Geometry")):
                continue
            k = (r["id"], what, him)
            if k in run and r["f"] - run[k][1] <= 12:
                run[k][1] = r["f"]
            else:
                if k in run:
                    out.append((*run[k][:2], *k, run[k][2]))
                run[k] = [r["f"], r["f"], flat]
    out += [(*v[:2], *k, v[2]) for k, v in run.items()]
    return sorted((a, z - a + 6, i, w, him) for a, z, i, w, him, flat in out if z - a >= (6 if flat else 24))


def unseen(rows: list[dict], beats, least: float = 0.35) -> list[tuple[int, str, str, float, str]]:
    """Frases que nombran algo del sitio que no llega a verse en todo el plano (26-12-2026, «you pass a cow» con la vaca cortada por el borde): (fotograma, qué, frase, cuánto se vio, qué clase de cosa es)."""
    out = []
    for a, z, _, b in beats:
        R = [r for r in rows if a <= r["f"] < z and r.get("nom")]
        if not R or any(r["i"] for r in R):      # con un plano de detalle dentro, lo que se enseña es eso
            continue
        best: dict = {}; sort = {}
        for r in R:
            for kind, seen, cls in r["nom"]:
                best[kind] = max(best.get(kind, 0.0), seen); sort[kind] = cls
        k = max(best, key=lambda q: best[q])
        if best[k] < least:
            out.append((a, k, " ".join(str(b.get(q) or "") for q in ("head", "hi")).strip(), best[k], sort[k]))
    return out


def pops(rows: list[dict]) -> list[tuple[int, str, str]]:
    """Lo que sale o entra de golpe a mitad de un plano: (fotograma, qué, cuánto lleva el plano)."""
    return [(r["f"], q, f"{r['bt']:.2f} s de plano") for r in rows for q in r.get("pop", []) if r["bt"] > 0.05]


def texts(rows: list[dict], beats, least: float = 0.04) -> list[tuple[int, str, int, float]]:
    """Letreros que se cortan por los lados (27-12-2026: «SURPRISE!» se leía «URPRIS»): (primer fotograma, texto, tanto por ciento fuera en el peor momento, segundos cortado). Menos de 0,4 s no se llega a ver."""
    out = []
    for a, z, _, _b in beats:
        acc: dict[str, list] = {}
        for r in rows:
            if a <= r["f"] < z:
                for t, cut in r.get("txt") or []:
                    if cut >= least:
                        q = acc.setdefault(t, [r["f"], 0.0, 0]); q[1] = max(q[1], cut); q[2] += 1
        out += [(f, t, round(100 * c), round(n * TEXT_EVERY / FPS, 1)) for t, (f, c, n) in acc.items() if n * TEXT_EVERY >= 0.4 * FPS]
    return sorted(out)


def rehearse(props: Path, out: Path, spans: list | None = None) -> list[dict]:
    """El vídeo entero o, si solo se han vuelto a dibujar unos planos, esos (`spans`: [primer fotograma, último], planos enteros; 29-12-2026)."""
    p = subprocess.run(["node", "tools/ensayo.mjs", str(props), str(out), *([",".join(f"{a}-{b + 1}" for a, b in spans)] if spans else [])], cwd=RENDER, env={**os.environ}, capture_output=True, text=True, timeout=600)
    if p.returncode != 0 or not out.exists():
        why = next((m.group(0) for m in re.finditer(r"^.*(?:Error|error)\b.*$", p.stderr, re.M)), "")   # el motivo va al principio y la pila de llamadas lo empujaba fuera (27-12-2026)
        raise RuntimeError(f"{why}\n{p.stderr[:1500]}")
    return load(out)


INTO = {"cabeza": "la cabeza", "tronco": "el cuerpo", "piernas": "las piernas", "otro": "el cuerpo del de al lado", "mesa": "la mesa"}


def arms(rows: list[dict], least: float = 0.025) -> list[tuple[int, int, str, str, str, float]]:
    """Brazos metidos en su dueño (28-12-2026, Luis: «los brazos siguen atravesando el personaje, eso es muy falso»): (desde, veces, quién, qué brazo, dónde, cm), lo peor delante. Con `Clear.ts` no debería salir ninguno."""
    acc: dict[tuple, list] = {}
    for r in rows:
        for who, _, side, where, what, deep in r.get("arms") or []:
            if deep >= least:
                q = acc.setdefault((who, side, where), [r["f"], 0, 0.0]); q[1] += 1; q[2] = max(q[2], deep)
    return sorted(((f, n, *k, round(100 * d, 1)) for k, (f, n, d) in acc.items()), key=lambda q: -q[5])


AIR_EVERY = 12         # cada cuántos fotogramas se mira si algo flota (= Ensayo.ts)


def loose(rows: list[dict]) -> dict:
    """Lo que no toca lo que debería (29-12-2026): cuerpos en el aire con los pies a la vista, manos que no llegan a lo que llevan y dos superficies en el mismo sitio, que parpadean. (fotograma, quién, qué, medida)."""
    out: dict[str, list] = {"air": [], "hold": [], "flick": [], "poke": [], "cabeza": []}   # poke: la mano que asoma por la chapa de un coche o por una pared; cabeza: algo macizo que le pasa por dentro de la cabeza (2-1-2027)
    for kind, least in (("air", 2), ("hold", 2), ("flick", 1), ("poke", 2), ("cabeza", 1)):
        acc: dict[tuple, list] = {}
        for r in rows:
            for a, b, v in r.get(kind) or []:
                q = acc.setdefault((r["id"], str(a).split("#")[0], b), [r["f"], 0, 0.0]); q[1] += 1; q[2] = max(q[2], v)
        out[kind] = sorted((f, a, b, v) for (_, a, b), (f, n, v) in acc.items() if n >= least)
    return out


def held(rows: list[dict], least: float = 0.04) -> list[tuple[int, int, str, str, str, float]]:
    """Lo que alguien lleva en la mano (o le cae encima) metido en una persona, en la mesa o en el suelo (29-12-2026): (desde, veces, quién, qué, dónde, cm), lo peor delante. Con `Things.ts` no debería salir ninguno."""
    acc: dict[tuple, list] = {}
    for r in rows:
        for who, what, where, deep in r.get("cosas") or []:
            if deep >= least:
                q = acc.setdefault((who, what, where), [r["f"], 0, 0.0]); q[1] += 1; q[2] = max(q[2], deep)
    return sorted(((f, n, *k, round(100 * d, 1)) for k, (f, n, d) in acc.items()), key=lambda q: -q[5])


def sunk(rows: list[dict], least: float = 0.08) -> list[tuple[int, int, str, str, float]]:
    """Sentados a los que su asiento les corta por la cintura (29-12-2026, Luis, de los cinco pescando en el muelle: «ahí hay muchos que atraviesan»): (desde, veces, quién, pieza, cm). Con `SitFit.ts` no debería salir ninguno."""
    acc: dict[tuple, list] = {}
    for r in rows:
        for who, what, deep in r.get("hundidos") or []:
            if deep >= least:
                q = acc.setdefault((who, what), [r["f"], 0, 0.0]); q[1] += 1; q[2] = max(q[2], deep)
    return sorted(((f, n, *k, round(100 * d, 1)) for k, (f, n, d) in acc.items()), key=lambda q: -q[4])


def waists(rows: list[dict]) -> list[tuple[int, int, str]]:
    """A quién sin piernas (`"legs": false`) se le ve la cintura cortada, porque nada la tapa (31-12-2026, el preso de la litera de arriba): (desde, veces, quién)."""
    acc: dict[str, list] = {}
    for r in rows:
        for who in r.get("cortados") or []:
            acc.setdefault(f"{who}|{r['id'].split('|')[0]}", [r["f"], 0])[1] += 1
        for who in r.get("antes") or []:   # nada más entrar el plano, con una vez basta: el coche en el que va todavía no ha llegado (2-1-2027)
            q = acc.setdefault(f"{who}|{r['id'].split('|')[0]}", [r["f"], 0]); q[1] += 2
    return sorted((f, n, k.split("|")[0]) for k, (f, n) in acc.items() if n > 1)


def masked(rows: list[dict]) -> list[tuple[int, str, float]]:
    """Letreros que se leerían enteros si no tuvieran a alguien o algo delante casi todo el plano (1-1-2027: el «30» de «MORTGAGE · 30 YEARS», detrás de la coleta de la niña en el plano del remate): (fotograma, letras, cuánto se lee 0–1)."""
    out: dict[tuple, tuple] = {}
    for r in rows:
        for h in r.get("how") or []:
            m = re.match(r"letrero tapado «(.+)» ([0-9.]+)$", str(h))
            if m:
                out.setdefault((r["id"], m[1]), (r["f"], m[1], float(m[2])))
    return sorted(out.values())


def load(path: Path) -> list[dict]:
    return [json.loads(x) for x in Path(path).read_text(encoding="utf-8").splitlines() if x.strip()]


def report(props: dict, rows: list[dict]) -> dict:
    B = beats_of(props); return {"camera": camera(rows, cuts_of(props)), "bodies": bodies(rows, B), "faces": faces(rows), "pops": pops(rows), "unseen": unseen(rows, B), "texts": texts(rows, B), "veils": veils(rows), "arms": arms(rows), "held": held(rows), "sunk": sunk(rows), "waists": waists(rows), "masked": masked(rows), "loose": loose(rows)}


def warnings(props: dict, r: dict) -> list[str]:
    """Lo que se cuenta en el control de calidad: pocas líneas y con su segundo."""
    B = beats_of(props); say = lambda f: next((f" «{on}»" for a, z, on, _ in B if a <= f < z and on), ""); out = []
    out += [f"ensayo: la cámara salta {px} px en {f / FPS:.1f} s{say(f)}" for f, px, _ in r["camera"]["jumps"][:4]]
    if r["camera"]["rolls"]:
        f, d, _ = r["camera"]["rolls"][0]; out.append(f"ensayo: horizonte torcido {d}° en {f / FPS:.1f} s{say(f)}")
    out += [f"ensayo: {q['part']} de {q['who']} dentro de {q['piece']} ({q['cm']:.0f} cm) en {q['f'] / FPS:.1f} s{say(q['f'])}" for q in sorted(r["bodies"], key=lambda q: -q["cm"])[:4] if q["n"] > 1]
    out += [f"ensayo: a {who} se le mete el brazo {side} en {INTO.get(where, where)} ({cm:.0f} cm) en {f / FPS:.1f} s{say(f)}" for f, n, who, side, where, cm in r.get("arms", [])[:3] if n > 1]
    out += [f"ensayo: a {who}, {what} se le mete en {where} ({cm:.0f} cm) en {f / FPS:.1f} s{say(f)}" for f, n, who, what, where, cm in r.get("held", [])[:3] if n > 1]
    out += [f"ensayo: a {who} el asiento le corta por la cintura ({cm:.0f} cm) en {f / FPS:.1f} s{say(f)}" for f, n, who, _, cm in r.get("sunk", [])[:3]]
    out += [f"ensayo: a {who} se le ve la cintura cortada, sin piernas, en {f / FPS:.1f} s{say(f)}: quítale el \"legs\": false y siéntalo" for f, _, who in r.get("waists", [])[:3]]
    L = r.get("loose") or {}
    out += [f"ensayo: {who} flota a {100 * v:.0f} cm del suelo en {f / FPS:.1f} s{say(f)}" for f, who, _, v in L.get("air", [])[:3]]
    out += [f"ensayo: a {who} no le llega la mano a {what} ({100 * v:.0f} cm) en {f / FPS:.1f} s{say(f)}" for f, who, what, v in L.get("hold", [])[:3]]
    out += [f"ensayo: una mano de {who} sale por {what} ({100 * v:.0f} cm) en {f / FPS:.1f} s{say(f)}" for f, who, what, v in L.get("poke", [])[:3]]
    out += [f"ensayo: a {who} se le mete la cabeza en {what} en {f / FPS:.1f} s{say(f)}" for f, who, what, v in L.get("cabeza", [])[:3]]
    out += [f"ensayo: {a} y {b} están en el mismo sitio y pueden parpadear en {f / FPS:.1f} s{say(f)}" for f, a, b, v in L.get("flick", [])[:2] if v >= 2]
    out += [f"ensayo: {who}, con la cara {w} {n / FPS:.1f} s desde {f / FPS:.1f} s{say(f)}" for f, n, who, w in r["faces"][:3] if w == "cortada"]
    out += [f"ensayo: «{w}» le tapa la boca {'al protagonista' if him else 'a alguien'} {n / FPS:.1f} s, desde {f / FPS:.1f} s{say(f)}" for f, n, _, w, him in sorted(r.get("veils", []), key=lambda q: -q[1])[:3]]
    out += [f"ensayo: algo {'entra' if q[0] == '+' else 'sale'} de golpe ({q[1:].split('@')[0]}) en {f / FPS:.1f} s{say(f)}" for f, q, _ in r["pops"][:4]]
    out += [f"ensayo: el letrero «{t}» se corta por el borde ({cut} %) en {f / FPS:.1f} s{say(f)}" for f, t, cut, _ in sorted(r["texts"], key=lambda q: -q[2])[:3]]
    out += [f"ensayo: dice «{t.lower()}» y {k} no se ve en {f / FPS:.1f} s" for f, k, t, _, cls in r["unseen"] if cls in {"animal", "car", "vehicle", "person", "mascot"}][:4]   # de un mueble que no sale, la frase suele hablar de otra cosa («the judge says» y su estrado)
    return out


def check(props_path: Path, dest: Path, log=None, spans: list | None = None) -> list[str]:
    """Para la producción: ensaya, guarda el resumen y devuelve los avisos. Pase lo que pase, el vídeo sigue."""
    import time
    t0 = time.time(); raw = Path(dest).with_suffix(".jsonl")
    try:
        props = json.loads(Path(props_path).read_text(encoding="utf-8")); r = report(props, rehearse(Path(props_path).resolve(), raw.resolve(), *([spans] if spans is not None else []))); w = warnings(props, r)
        Path(dest).write_text(json.dumps({**r, "warnings": w}, ensure_ascii=False, indent=1), encoding="utf-8")
        if log:
            log.log("rehearsal", seconds=round(time.time() - t0, 1), jumps=len(r["camera"]["jumps"]), bodies=len(r["bodies"]), pops=len(r["pops"]), still_pct=r["camera"]["still_pct"])
        return w
    except Exception as err:  # noqa: BLE001 — medir nunca para un vídeo
        if log:
            log.log("rehearsal_failed", error=f"{type(err).__name__}: {err}"[:300])
        return []
    finally:
        raw.unlink(missing_ok=True)


def props_for(path: Path) -> Path:
    """Los planos de un guion (con su voz, si ya está hecha; si no, con los tiempos estimados). Un `props.json` se devuelve tal cual."""
    if "total_frames" in json.loads(Path(path).read_text(encoding="utf-8")):
        return Path(path)
    import tempfile
    from . import run
    out = Path(tempfile.mkdtemp(prefix="ensayo-")); run.produce(Path(path).resolve(), out, "silence", False)
    return out / "props.json"


def main(argv=None) -> int:
    a = list(argv or sys.argv[1:]); a[0] = str(props_for(Path(a[0]))); props = json.loads(Path(a[0]).read_text(encoding="utf-8"))
    rows = load(Path(a[1])) if len(a) > 1 and Path(a[1]).exists() else rehearse(Path(a[0]).resolve(), Path(a[1] if len(a) > 1 else str(a[0]) + ".ensayo.jsonl").resolve())
    B = beats_of(props); r = report(props, rows); c = r["camera"]; say = lambda f: next((f"«{on}»" for x, z, on, _ in B if x <= f < z), "")
    print(f"CÁMARA · {c['frames']} fotogramas · quieta el {c['still_pct']} % (lo más largo, {c['longest_still_s']} s en {c['longest_still_at'] / FPS:.1f} s) · se mueve {c['median_px']} px por fotograma")
    for name, L in (("salto", c["jumps"]), ("torcida", c["rolls"]), ("objetivo", c["lens"])):
        last = -99
        for q in L:
            if q[0] - last > 8:
                print(f"  {name} en {q[0] / FPS:.2f} s ({q[0]}): {q[1:]} {say(q[0])}")
            last = q[0]
    print(f"CUERPOS · {len(r['bodies'])} contactos")
    for q in r["bodies"]:
        print(f"  {q['f'] / FPS:.1f} s ({q.get('worst', q['f'])}) {q['who']} [{q['pose']}] {q['part']} dentro de {q['piece']} ({q['shape']}) {q['cm']} cm ×{q['n']} en {q['at']} {say(q['f'])}")
    print(f"CARAS · {len(r['faces'])}")
    for f, n, who, w in r["faces"]:
        print(f"  {f / FPS:.1f} s ({f}) {who} {w} {n / FPS:.1f} s {say(f)}")
    print(f"SALE O ENTRA DE GOLPE · {len(r['pops'])}")
    for f, q, w in r["pops"]:
        print(f"  {f / FPS:.1f} s ({f}) {q} a los {w} {say(f)}")
    print(f"SE NOMBRA Y NO SE VE · {len(r['unseen'])}")
    for f, k, t, v, _ in r["unseen"]:
        print(f"  {f / FPS:.1f} s ({f}) {k}: {v:.2f} «{t}»")
    for k, name in (("air", "EN EL AIRE"), ("hold", "MANOS QUE NO LLEGAN"), ("poke", "MANOS QUE ASOMAN"), ("cabeza", "CABEZAS METIDAS EN ALGO"), ("flick", "PUEDE PARPADEAR")):
        print(f"{name} · {len(r['loose'][k])}")
        for f, a, b, v in r["loose"][k]:
            print(f"  {f / FPS:.1f} s ({f}) {a} · {b}: {v} {say(f)}")
    print(f"CINTURA CORTADA · {len(r['waists'])}")
    for f, n, who in r["waists"]:
        print(f"  {f / FPS:.1f} s ({f}) {who} {say(f)}")
    print(f"LETREROS CORTADOS · {len(r['texts'])}")
    for f, t, cut, s in r["texts"]:
        print(f"  {f / FPS:.1f} s ({f}) «{t}»: {cut} % fuera, {s} s {say(f)}")
    print(f"LETREROS TAPADOS · {len(r['masked'])}")
    for f, t, v in r["masked"]:
        print(f"  {f / FPS:.1f} s ({f}) «{t}»: se lee {v:.2f} {say(f)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
