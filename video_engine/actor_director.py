"""Director de actores 2D: decide decorado, acción del personaje, encuadre y sonido a partir de la frase narrada.

Funciona en dos momentos del generador:
1. `assign_sets(sb)` — ANTES del director visual: si un plano de reconstrucción no fija decorado y la historia encaja
   con un decorado detallado de su época (Sets2D.tsx), lo fija y lo bloquea (`spec_locked`) para que no se sustituya
   por una composición genérica.
2. `direct_scene(scene, anim, dur, words, lead)` — dentro de AV3: sustituye las acciones genéricas por una acción con
   personaje (ActorActions.tsx), encuadra la cámara hacia lo que importa y coloca los sonidos en los instantes en
   que ocurren (pasos, tapa, trazos de pluma), con las mismas fórmulas que el render.

Reglas genéricas por significado y época, no por episodio. Solo personajes `figure_with_traits` o `generic_figure`
(las siluetas obligatorias por rol editorial no se convierten en personajes con rostro).
"""
from __future__ import annotations

import math
import re

W, H = 1080, 1920
# Debe coincidir con SET_ANCHORS de render3d/src/Sets2D.tsx (lo comprueba un test).
SET_ANCHORS = {"louvre_salon": {"painting": [0.62, 0.5], "floor": 0.815}, "louvre_service_corridor": {"floor": 0.8},
               "louvre_exit": {"door": [0.84, 0.56], "floor": 0.81},
               "paris_room_1911": {"trunk": [0.63, 0.81], "desk": [0.24, 0.81], "floor": 0.81}}
ACTOR_ACTIONS = ["actor_walk", "painting_remove", "trunk_hide", "actor_write"]
ERA = (1890, 1930)            # decorados de época disponibles
STRIDE = 2 * 2 * 278 * math.sin(math.radians(22))   # igual que ActorActions.tsx

R = {
    "painting": re.compile(r"\b(painting|portrait|canvas|masterpiece|mona lisa|artwork|frame)\b"),
    "remove": re.compile(r"\b(remov\w*|stole|steal\w*|took|take[sn]?|lift\w*|unhook\w*|took down)\b"),
    "exit": re.compile(r"\b(walked out|walk(?:ed|s)? out|left the|exited|slipped out|escaped|walked)\b"),
    "carry": re.compile(r"\b(wrapped|hid|hidden|conceal\w*|under his|carried|smock|clothes|coat)\b"),
    "corridor": re.compile(r"\b(corridors?|halls?|hallways?|passages?|knew the)\b"),
    "keep": re.compile(r"\b(kept|keep|hid|hidden|stored|conceal\w*|stashed)\b"),
    "home": re.compile(r"\b(room|apartment|flat|home|lodging|trunk|bed)\b"),
    "write": re.compile(r"\b(contacted|wrote|writes|letter|dealer|offered|sent)\b"),
    "museum": re.compile(r"\b(louvre|museum|gallery|galleries)\b"),
}


def _year(sb: dict) -> int | None:
    m = re.match(r"(\d{4})", str((sb.get("case") or {}).get("event_date") or ""))
    return int(m.group(1)) if m else None


def _actor_cast(sb: dict) -> dict | None:
    for c in sb.get("cast", []):
        if c.get("representation") in ("figure_with_traits", "generic_figure"):
            return c
    return None


def _text(sb: dict, sc: dict) -> str:
    seg = " ".join(g["text"] for g in (sb.get("narration") or {}).get("segments", []) if g.get("scene_id") == sc.get("scene_id"))
    return " ".join([seg, sc.get("character_action") or "", sc.get("visual_prompt") or "",
                     (sc.get("environment") or {}).get("location") or ""]).lower()


def choose_set(sb: dict, sc: dict) -> str | None:
    """Decorado detallado para el plano, o None si ninguno encaja (época y significado)."""
    y = _year(sb)
    if y is None or not (ERA[0] <= y <= ERA[1]) or not _actor_cast(sb):
        return None
    seg = " ".join(g["text"] for g in (sb.get("narration") or {}).get("segments", []) if g.get("scene_id") == sc.get("scene_id")).lower()
    full = _text(sb, sc)
    if R["painting"].search(seg) and R["remove"].search(seg) and R["museum"].search(full):
        return "louvre_salon"
    if R["exit"].search(seg) and R["museum"].search(full + " " + str(sb.get("case"))):
        return "louvre_exit"
    if R["corridor"].search(seg):
        return "louvre_service_corridor"
    if (R["keep"].search(seg) and R["home"].search(full)) or (R["write"].search(seg) and not R["museum"].search(seg)):
        return "paris_room_1911"
    return None


def assign_sets(sb: dict) -> list[str]:
    """Fija decorados detallados antes del director visual. Devuelve notas para el manifest."""
    notes = []
    for sc in sb.get("scenes", []):
        if sc.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
            continue
        st = sc.setdefault("staging", {})
        if st.get("setting") and st["setting"] not in SET_ANCHORS:
            continue           # el guion ya eligió otro decorado: manda el guion
        name = st.get("setting") or choose_set(sb, sc)
        if not name:
            continue
        st["setting"] = name
        st["spec_locked"] = True
        notes.append(f"{sc['scene_id']}: decorado detallado '{name}'")
    return notes


def _cue(words: list, pattern: re.Pattern, lead: float, dur: float, default: float) -> float:
    for t, w in words:
        if pattern.search(str(w).lower()):
            return round(min(max(lead + t - 0.1, 0.1), dur - 1.0), 2)
    return round(default, 2)


def _cam(dur: float, z0: float, z1: float, fx: float, fy: float, t_push: float) -> list[dict]:
    """Encuadre: arranca más abierto (situación) y empuja hacia el punto de interés cuando ocurre la acción."""
    ox, oy = (fx - 0.5) * W * 0.5, (fy - 0.55) * H * 0.42
    return [{"t": 0, "zoom": z0, "x": round(ox * 0.3, 1), "y": round(oy * 0.3, 1)},
            {"t": round(min(max(t_push, 0.4), dur - 0.4), 2), "zoom": round((z0 + z1) / 2, 3), "x": round(ox * 0.7, 1), "y": round(oy * 0.7, 1), "ease": "inOut"},
            {"t": round(dur, 2), "zoom": z1, "x": round(ox, 1), "y": round(oy, 1), "ease": "inOut"}]


def _steps(at: float, period: float, dur: float, gain: float, end: float | None = None) -> list[dict]:
    """Pisadas: contacto del pie cercano (φ=0) y del lejano (φ=0,5)."""
    out, k, stop = [], 0, (end if end is not None else dur) - 0.05
    while at + k * period / 2 < stop:
        out.append({"sound": "footstep_gravel", "at": round(at + k * period / 2, 3), "gain_db": gain - (2 if k % 2 else 0),
                    "pan": 0.45 if k % 2 else 0.55, "av3": True})
        k += 1
    return out


def direct_scene(sb: dict, sc: dict, anim: dict, dur: float, words: list, lead: float = 0.12) -> dict | None:
    """Plan de acción con personaje para un plano con decorado detallado; None si no aplica."""
    setting = (sc.get("staging") or {}).get("setting")
    if setting not in SET_ANCHORS or not _actor_cast(sb):
        return None
    seg = " ".join(g["text"] for g in (sb.get("narration") or {}).get("segments", []) if g.get("scene_id") == sc.get("scene_id")).lower()
    museum = setting.startswith("louvre")
    look = "worker_smock" if museum else "worker_home"
    act: dict
    sfx: list[dict] = []
    if setting == "louvre_salon":
        at = min(_cue(words, R["remove"], lead, dur, 0.4), 0.6)
        d = round(max(3.2, dur - at - 0.2), 2)
        act = {"type": "painting_remove", "at": at, "dur": d, "scale": 1.1, "look": look, "why": "painting removal"}
        px, py = SET_ANCHORS["louvre_salon"]["painting"]
        camera = _cam(dur, 1.08, 1.34, px - 0.1, py + 0.08, at + d * 0.32)
        sfx += _steps(at, 0.8, dur, -16, end=at + d * 0.2)
        sfx.append({"sound": "metal_scrape", "at": round(at + d * 0.36, 2), "gain_db": -16, "av3": True})   # marco que sale de los ganchos
        sfx.append({"sound": "paper_slide", "at": round(at + d * 0.55, 2), "gain_db": -12, "av3": True})
    elif setting == "louvre_service_corridor":
        period = 1.05
        act = {"type": "actor_walk", "at": 0.1, "x": 0.28, "x2": 0.52, "y": SET_ANCHORS[setting]["floor"] - 0.005, "dur": round(dur, 2),
               "scale": 1.05, "period": period, "scroll": True, "expr": "focused", "glance": round(dur * 0.62, 2), "look": look, "why": "walks the corridors"}
        camera = [{"t": 0, "zoom": 1.22, "x": -40, "y": 60}, {"t": round(dur, 2), "zoom": 1.26, "x": 10, "y": 60, "ease": "inOut"}]
        sfx += _steps(0.1, period, dur, -14)
    elif setting == "louvre_exit":
        period, amp = 1.15, 0.62
        carry = bool(R["carry"].search(seg))
        act = {"type": "actor_walk", "at": 0.1, "x": 0.1, "x2": 0.9, "y": SET_ANCHORS[setting]["floor"], "dur": round(dur, 2), "scale": 0.98,
               "period": period, "amp": amp, "carry": carry, "expr": "nervous", "glance": round(dur * 0.45, 2), "look": look, "why": "walks out"}
        dx, dy = SET_ANCHORS[setting]["door"]
        camera = _cam(dur, 1.12, 1.24, 0.45, 0.66, dur * 0.5)
        sfx += _steps(0.1, period, dur, -15)
    elif R["write"].search(seg):
        at = 0.25
        act = {"type": "actor_write", "at": at, "dur": round(dur - 0.2, 2), "scale": 1.0, "look": look, "why": "writes to the dealer"}
        dx, dy = SET_ANCHORS[setting]["desk"]
        camera = _cam(dur, 1.14, 1.42, dx + 0.02, dy - 0.2, dur * 0.4)
        t = at
        while t < at + (dur - 0.2) * 0.82 - 0.3:
            sfx.append({"sound": "paper_slide", "at": round(t, 2), "gain_db": -20, "av3": True})   # trazo de pluma por renglón
            t += 1.4
    else:
        at = 0.2
        d = round(max(3.4, dur - 0.3), 2)
        act = {"type": "trunk_hide", "at": at, "dur": d, "scale": 1.0, "look": look, "why": "hides it in a trunk"}
        tx, ty = SET_ANCHORS[setting]["trunk"]
        camera = _cam(dur, 1.1, 1.3, tx - 0.12, ty - 0.12, at + d * 0.3)
        sfx.append({"sound": "door_creak", "at": round(at + d * 0.12, 2), "gain_db": -12, "av3": True})   # tapa que se abre
        sfx.append({"sound": "paper_slide", "at": round(at + d * 0.45, 2), "gain_db": -12, "av3": True})
        sfx.append({"sound": "stamp", "at": round(at + d * 0.84, 2), "gain_db": -12, "av3": True})        # tapa que cae
    out = dict(anim)
    out["actions"] = [act]
    out["camera"] = camera
    out["replace_figures"] = True
    out["ambient"] = [a for a in out.get("ambient", []) if a not in ("flicker", "fog_drift", "car_lights")]
    out["sfx"] = [e for e in out.get("sfx", []) if e.get("av3") and e.get("sound") not in ("footstep_gravel",)] + sorted(sfx, key=lambda e: e["at"])
    out["pattern"] = "actor"
    return out
