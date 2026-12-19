"""Transiciones del humor entre escenas (Luis, 19-12-2026: «meter transiciones chulas, que no sea un corte y ya está, que sigan el
dinamismo»). El render (Episode.tsx, `TransitionFx`) anima a la vez la escena que sale y la que entra:

- whippan: barrido rápido con desenfoque y líneas de velocidad, en la dirección en que se movía el protagonista.
- punch: zoom de golpe hacia dentro de la escena que sale y la nueva se asienta desde cerca (impactos, caídas, sustos).
- spin: giro con zoom (saltos de tiempo: «you wake up», «three days later», «on Thursday»).
- swipe: franjas de colores en diagonal que barren la pantalla (cambio de sitio: de dentro a fuera o al revés).
- glitch: cortes de imagen, colores separados y ruido (fiesta, borrachera, zaza, tormenta, algo que «se rompe»).
- iris: círculo que se cierra sobre el protagonista y se abre en la nueva (final o giro gordo, como en los dibujos clásicos).
- smash: corte de impacto con destello blanco y golpe de cámara (el gag que irrumpe, `reveal`).
- blink: párpados que se cierran y se abren (despertarse, desmayarse, quedarse dormido, soñar).
- whipv: barrido vertical (saltos, volar, subir o caer de lo alto: tejado, cielo, ascensor, cohete).
- star: estrella que crece desde el protagonista (celebrar, ganar, hacerse famoso o rico, bodas y premios).
Van centradas en el corte: la mitad antes del cambio de escena (con la nueva quieta en su primer fotograma) y la mitad después.

`auto` (o nada) en `visual.transition` → el motor elige con estas reglas sin repetir la anterior. `cut` sigue existiendo para el corte
seco a propósito, pero desde el 19-12-2026 en el humor solo se respeta con `"hard_cut": true` en la escena (la norma ya no es el corte).
"""
from __future__ import annotations

import re

HUMOR = ("whippan", "punch", "spin", "swipe", "glitch", "iris", "smash", "blink", "whipv", "star")
FRAMES = {"whippan": 10, "punch": 10, "spin": 12, "swipe": 12, "glitch": 9, "iris": 16, "smash": 8, "blink": 14, "whipv": 10, "star": 14}


def pre(kind: str) -> int:
    """Fotogramas de la transición ANTES del corte (va centrada: el movimiento empuja el corte)."""
    return 0 if kind == "smash" else FRAMES.get(kind, 0) // 2   # el impacto cae justo en el corte
FROM = "2026-12-19"

TIME_JUMP = re.compile(r"\b(wake(s)? up|woke up|later|next (day|morning|week|year)|years?|tomorrow|morning|tonight|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|"
                       r"(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|hours? later|days? later|by (noon|midnight|dawn)|in \d{4})\b")
SLEEP = re.compile(r"\b(wake(s)? up|woke up|pass(es)? out|passed out|black(s)? out|blacked out|fall(s)? asleep|fell asleep|dream(s|ing|ed)?|blink|nap|coma)\b")
VERTICAL = re.compile(r"\b(jump(s|ed)?|fly|flies|flew|launch(es|ed)?|rocket|roof|sky|elevator|upstairs|downstairs|space|orbit|parachute|bungee)\b")
WIN = re.compile(r"\b(win(s)?|won|champion|famous|rich|millionaire|billionaire|celebrat(e|es|ed|ing)|crown(ed)?|king|queen|president|viral|legend)\b")
CHAOS = re.compile(r"\b(zaza|cooked|hammered|wasted|drunk|beers?|shots?|party|rave|club|glitch|crash(es|ed)?|explode(s|d)?|breaks?|broke|short-circuit)\b")


def _hero(b: dict) -> dict:
    g = b.get("graphic")
    for x in (g if isinstance(g, list) else [g] if isinstance(g, dict) else []):
        if isinstance(x, dict) and x.get("type") == "mascot":
            return x
    return {}


def _indoor(bg: str) -> bool | None:
    try:
        from .validate import kit_indoor
        return kit_indoor(bg)
    except Exception:   # noqa: BLE001 — sin catálogo, no se decide por dentro/fuera
        return None


def pick(prev_vis: dict, cur_vis: dict, narration: str, recent: list[str], i: int, seed: int = 0) -> tuple[str, int]:
    """(transición, dirección ±1) para entrar en la escena `cur` viniendo de `prev`."""
    pb = (prev_vis.get("beats") or [{}])[-1] if prev_vis.get("beats") else {}
    cb = (cur_vis.get("beats") or [{}])[0] if cur_vis.get("beats") else {}
    ph, ch = _hero(pb), _hero(cb)
    text = narration.lower()
    d = 1 if i % 2 else -1
    path = ph.get("path") or []
    if len(path) >= 2:
        d = 1 if path[-1][0] >= path[0][0] else -1
    want: list[str] = []
    if cur_vis.get("reveal") or cb.get("drop"):
        want.append("smash")
    if ph.get("pose") in ("run", "walk") or ch.get("pose") in ("run", "walk") or pb.get("cam") in ("whip", "track"):
        want.append("whippan")
    if ph.get("pose") == "fall" or pb.get("drop") or ph.get("mood") in ("shock", "scared") or ch.get("mood") == "shock":
        want.append("punch")
    if SLEEP.search(text):
        want.append("blink")
    if ph.get("pose") == "jump" or ch.get("pose") == "jump" or VERTICAL.search(text):
        want.append("whipv")
        if ch.get("pose") == "jump" or re.search(r"\b(fall|fell|drop|down)", text):
            d = 1
        else:
            d = -1   # sube: la escena nueva entra desde arriba
    if ch.get("pose") == "cheer" or cb.get("stage", "").split(":")[0] in ("award", "wedding", "graduation", "hired") or WIN.search(text):
        want.append("star")
    if TIME_JUMP.search(text):
        want.append("spin")
    if CHAOS.search(text) or cb.get("lights") == "party" or cb.get("weather") == "storm":
        want.append("glitch")
    a, b = _indoor(str(prev_vis.get("bg", ""))), _indoor(str(cur_vis.get("bg", "")))
    if a is not None and b is not None and a != b:
        want.append("swipe")
    rota = ["whippan", "punch", "swipe", "smash", "spin", "whipv", "glitch", "swipe", "star", "punch"]
    for t in want + rota[(i * 2 + seed) % len(rota):] + rota:
        if t not in recent:
            return t, d
    return "whippan", d


def choose(ep: dict, scenes: list[dict]) -> None:
    """Pone `transition` y `tr_dir` a cada escena del humor (en los props del render), salvo la primera y las de corte seco pedido."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < FROM:
        return
    src = {s["id"]: s for s in ep.get("scenes") or []}
    recent: list[str] = []
    seed = sum(map(ord, str(ep.get("episode_id", ""))))
    n = len(scenes)
    for i in range(1, n):
        cur, prev = scenes[i]["visual"] or {}, scenes[i - 1]["visual"] or {}
        sc = src.get(scenes[i]["id"], {})
        tr = cur.get("transition")
        if tr == "cut" and sc.get("hard_cut"):
            recent = (recent + ["cut"])[-2:]
            continue
        if tr in HUMOR:
            cur["tr_dir"] = cur.get("tr_dir") or (1 if i % 2 else -1)
            recent = (recent + [tr])[-2:]
            continue
        t, d = pick(prev, cur, str(sc.get("narration", "")), recent, i, seed)
        if i == n - 1 and t not in ("smash", "punch", "star", "blink") and not cur.get("reveal"):
            t = "iris"   # el remate final entra como en los dibujos clásicos
        cur["transition"], cur["tr_dir"] = t, d
        recent = (recent + [t])[-2:]
