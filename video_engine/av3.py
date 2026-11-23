"""AV3 · Mejora audiovisual sobre las escenas vivas (v2): atmósfera WebGL, figuras articuladas y sonido por evento.

Se aplica DESPUÉS de `animation_director.plan_scene` + `sanitize` y solo si está activado
(`config animation.av3: true` o `ORYNAX_AV3=on`; `ORYNAX_AV3=off` manda). Si algo falla, la escena se queda con el
plan v2 intacto. Reglas deterministas y genéricas (por tipo de lugar y vocabulario del guion), no por caso:

- **Atmósfera** (`animation.atmos`, render en `render3d/src/Atmos.tsx`): agua con oleaje y reflejo de luna en
  escenarios con agua; bancos de niebla con volumen; luces lejanas; haz volumétrico de reflector desde una torre
  (sustituye a `searchlight_sweep`, cuyo origen caía sobre la luna); bombilla que oscila en interiores de prisión
  tensos; luz de ventana con polvo; bruma cercana; lluvia con profundidad.
- **Coherencia narrativa**: si la frase dice que la apertura NO estaba lista / alguien se quedó atrás, la rejilla
  no se abre (`grate_stuck`); la rejilla animada se coloca exactamente sobre la de la pared y en su misma capa de
  paralaje (en v2 caía ~350 px más abajo y se duplicaba); la balsa animada sustituye a la estática (en v2 había dos).
- **Personajes**: figuras del escenario que «cruzan/trepan/huyen» pasan a ser siluetas articuladas que caminan
  agachadas (`figures_cross`); «launched a raft» → balsa con remeros que se aleja hacia la niebla (`raft_launch`).
- **Sonido**: cada pisada, palada o tirón genera su efecto en el instante exacto en que ocurre en la imagen
  (misma fórmula de fase que Rig.tsx). Los eventos llevan `av3: true`.
"""
from __future__ import annotations

import os
import re

W, H, GROUND = 1080, 1920, 1390
WATER_TOP, WATER_BOTTOM = (GROUND - 360) / H, GROUND / H
MOON_X = 860 / W

ATMOS = ["water_surface", "fog_bank", "city_lights", "volumetric_beam", "swing_light", "dust_motes", "near_mist",
         "rain_depth", "window_shafts"]
RIG_ACTIONS = ["figures_cross", "raft_launch", "grate_stuck", "painting_lift", "painting_hide", "figure_walk",
               "actor_idle", "actor_walk", "actor_talk", "actor_phone", "actor_point", "actor_read", "actor_take", "actor_stash",
               "actor_write", "actor_work"]
NEGATION = re.compile(r"\b(not ready|wasn'?t ready|was not|stayed behind|left behind|failed|couldn'?t|could not|unable|never opened)\b")
MOVE_VERBS = re.compile(r"\b(climb|climbed|crossed|crept|crawled|ran|fled|escaped|walked|sneaked|snuck|moved)\b")
NUM = {"two": 2, "three": 3, "four": 4, "both": 2}
MAX_SFX = 48  # Hasta ~16 trazos de pluma + impactos y ambiente, sin cortar el plano


def enabled(cfg: dict) -> bool:
    env = os.environ.get("ORYNAX_AV3", "").lower()
    if env in ("off", "0", "false"):
        return False
    if env in ("on", "1", "true"):
        return True
    return bool((cfg.get("animation") or {}).get("av3", False))


def _items(scene: dict) -> list[dict]:
    return ((scene.get("staging") or {}).get("spec") or {}).get("items", []) or []


def _wall_pos(it: dict) -> tuple[float, float, float]:
    """Posición real (normalizada) y escala de una pieza de pared, igual que Composer.ComposedBack."""
    y = 420 + max(0.0, min(1.0, it.get("y", 0.45))) * (GROUND - 900)
    return round(it.get("x", 0.5), 3), round(y / H, 4), round(1.2 * max(0.5, min(1.8, it.get("scale", 1))), 3)


def _cycle_times(at: float, period: float, dur: float, phase: float = 0.0, start_k: int = 0, limit: float | None = None) -> list[float]:
    """Instantes en que la fase ((t-at)/period + phase) cruza un entero: pisada / palada / tirón."""
    out, k = [], start_k
    end = limit if limit is not None else dur
    while True:
        tt = at + (k - phase) * period
        if tt > end - 0.05:
            break
        if tt >= max(at, 0.0):
            out.append(round(tt, 3))
        k += 1
    return out


def _count(text: str, default: int) -> int:
    for w, n in NUM.items():
        if re.search(rf"\b{w}\b", text):
            return n
    return default


def enhance(scene: dict, anim: dict, dur: float, mood: str, idx: int, sb: dict | None = None, words: list | None = None,
            lead: float = 0.12) -> dict:
    """Devuelve una copia de `anim` (ya saneada por v2) con la capa AV3."""
    a = {**anim, "av3": True, "actions": [dict(x) for x in anim.get("actions", [])], "sfx": list(anim.get("sfx", []))}
    text = (scene.get("_text") or "").lower()
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    items = _items(scene)
    place = a.get("place") or "interior"
    night = spec.get("time") == "night"
    exterior = spec.get("kind") == "exterior"
    light = spec.get("light") or {}
    atmos: list[dict] = []
    hide: set[str] = set()
    sfx: list[dict] = []

    # ---------- atmósfera por lugar
    has_water = spec.get("backdrop") == "water" or place == "water"
    if has_water and exterior:
        atmos.append({"type": "water_surface", "top": round(WATER_TOP, 4), "bottom": round(WATER_BOTTOM, 4),
                      "x": MOON_X if light.get("type") == "moon" else 0.5, "color": light.get("color") or "#a9c8d8"})
        if night:
            atmos.append({"type": "city_lights", "y": round(WATER_TOP, 4)})
    if exterior and (spec.get("weather") == "fog" or light.get("haze")):
        atmos.append({"type": "fog_bank", "y": round(WATER_TOP + 0.01, 4) if has_water else 0.62, "width": 0.07,
                      "strength": 0.75 if spec.get("weather") == "fog" else 0.5})
        atmos.append({"type": "near_mist", "strength": 0.6 if spec.get("weather") == "fog" else 0.35})
    if spec.get("weather") == "rain":
        atmos.append({"type": "rain_depth", "strength": 0.8})
    light_acts = {"flashlight_sweep", "light_on", "light_off", "evidence_highlight"}
    has_light_act = any(x["type"] in light_acts for x in a["actions"])
    # la bombilla oscilante oscurece los bordes: no se suma a otra acción que ya oscurece (si no, plano casi negro)
    if not exterior and place == "prison" and not has_light_act and light.get("type") in ("overhead", "lamp") and mood in ("dread", "mystery", "noir", "psycho"):
        atmos.append({"type": "swing_light", "x": round(light.get("x", 0.5), 3), "y": 0.17, "sweep": 9, "speed": 1.6,
                      "color": light.get("color") or "#f3dca8", "strength": 0.55})
        atmos.append({"type": "dust_motes", "strength": 0.8})
    if not exterior and any(i.get("type") in ("window", "blinds") for i in items):
        win = next(i for i in items if i.get("type") in ("window", "blinds"))
        atmos.append({"type": "window_shafts", "x": round(win.get("x", 0.3), 3), "angle": -28, "strength": 0.8})
        if not any(e["type"] == "dust_motes" for e in atmos):
            atmos.append({"type": "dust_motes", "strength": 0.7})

    # ---------- acciones: sustituciones coherentes
    out_actions = []
    for act in a["actions"]:
        t = act["type"]
        if t == "searchlight_sweep":
            # reflector con volumen desde una torre visible (no desde la luna); empieza al decirse la palabra
            atmos.append({"type": "volumetric_beam", "x": 0.84, "y": 0.42, "angle": -38, "sweep": 30, "speed": 0.9,
                          "width": 11, "at": act["at"], "tower": True, "strength": 1.3})
            sfx.append({"sound": "searchlight_on", "at": act["at"], "gain_db": -9, "av3": True})
            continue
        if t == "grate_open":
            grate = next((i for i in items if i.get("type") == "vent_grille" and i.get("layer") == "wall"), None)
            if grate:
                gx, gy, gs = _wall_pos(grate)
                act.update({"x": gx, "y": gy, "layer": "bg"})
                hide.add("vent_grille")
                if NEGATION.search(text):
                    period = 0.75
                    figs = st.get("figures") or []
                    act = {"type": "grate_stuck", "at": act["at"], "x": gx, "y": gy, "scale": gs, "period": period,
                           "x2": 0.07 if gx < 0.5 else -0.07, "layer": "bg", "why": "not ready", "fig_scale": 1.0}
                    if len(figs) == 1:
                        a["replace_figures"] = True
                    for tt in _cycle_times(act["at"], period, dur)[:6]:
                        sfx.append({"sound": "grate_rattle", "at": tt, "gain_db": -9, "av3": True})
                    a["sfx"] = [s for s in a["sfx"] if s.get("sound") != "metal_scrape"]
        if t == "raft_drift" and has_water:
            raft = next((i for i in items if i.get("type") == "raincoat_raft"), None)
            # A generic mention of "water" or "shore" must NEVER invent a
            # raft full of escapees. Only an actually rendered raft together
            # with an explicit historical boat-launching action can produce
            # the AV3 raft_launch rig. The shoreline's animated water remains
            # available independently as ambience.
            has_launch_claim = bool(re.search(
                r"\b(?:launched?|launching|paddled?|rowing|rowed|set\s+(?:the\s+)?raft\s+afloat)\b",
                text, re.I))
            if not raft or not has_launch_claim:
                continue
            hide.add("raincoat_raft")
            x0 = round(raft.get("x", 0.35) if raft else 0.35, 3)
            x0 = min(max(x0 - 0.15, 0.25), 0.45)
            n = _count(text, 3) if re.search(r"\b(escapees|men|they|three|brothers)\b", text) else 2
            period = 1.1
            act = {"type": "raft_launch", "at": act["at"], "x": x0, "y": 0.69, "x2": x0 + 0.24, "y2": 0.585,
                   "scale": 0.42, "dur": round(max(2.4, dur - act["at"] + 0.6), 2), "count": n, "period": period,
                   "why": act.get("why", "raft")}
            a["sfx"] = [s for s in a["sfx"] if s.get("sound") != "water_lap"]
            sfx.append({"sound": "water_push", "at": act["at"], "gain_db": -10, "av3": True})
            for i in range(n):
                for tt in _cycle_times(act["at"], period, dur, phase=i * 0.12):
                    sfx.append({"sound": "paddle_splash", "at": tt, "gain_db": -11 - 2 * i, "pan": round(0.35 + 0.15 * i, 2), "av3": True})
        out_actions.append(act)

    # ---------- acciones 2D con interacción objeto-personaje
    # El plano de reconstrucción contiene elementos SVG animados, no una tarjeta documental
    # ni un simple movimiento de cámara. Reglas reutilizables por semántica, no por episodio.
    visual = (scene.get("visual_prompt") or "").lower()
    action_text = (scene.get("character_action") or "").lower()
    semantic = " ".join((text, visual, action_text))
    new_action = None
    if re.search(r"\b(painting|portrait|canvas)\b", semantic) and re.search(
            r"\b(remov(?:e|ed|ing)|lift(?:s|ed|ing)?|unhang|tak(?:e|en|ing) down)\b", semantic):
        new_action = {"type": "painting_lift", "at": round(min(0.45, dur * 0.14), 2),
                      "dur": round(max(1.3, min(dur - 0.7, 3.0)), 2),
                      "x": 0.58, "y": 0.57, "layer": "fg", "why": "painted object removal"}
    elif re.search(r"\b(painting|portrait|canvas)\b", semantic) and re.search(
            r"\b(hide|hides|hiding|hid|conceal|conceals|concealing|store|stores|stored)\b", action_text):
        # No tratar "painting concealed under clothing" como la acción de esconder:
        # si está saliendo del museo, el movimiento principal es caminar.
        if re.search(r"\b(walk|walks|walked|walking|exit|exits|exited)\b", action_text):
            new_action = None
        else:
            new_action = {"type": "painting_hide", "at": round(min(0.4, dur * 0.14), 2),
                      "dur": round(max(1.3, min(dur - 0.7, 2.8)), 2),
                          "x": 0.56, "y": 0.79, "layer": "fg", "why": "conceal painted object"}
    elif re.search(r"\b(walk(?:s|ed|ing)?|enter(?:s|ed|ing)?|exited|walked out)\b", semantic) and re.search(
            r"\b(worker|person|thief|suspect|figure|man|woman)\b", semantic):
        new_action = {"type": "figure_walk", "at": 0.15,
                      "dur": round(max(1.2, dur - 0.4), 2),
                      "x": 0.13, "x2": 0.82, "y": 0.79,
                      "period": 0.7, "scale": 0.78, "layer": "fg", "why": "character locomotion"}
    # A verified, authored actor rig supersedes generic text heuristics.
    # Otherwise an incidental word ('person walking') can add an unrelated
    # figure_walk and actor_director will preserve that generic rig instead
    # of executing the investigator's plotted, sourced trajectory.
    if (st.get("actor_action") or {}).get("type") and new_action is not None:
        new_action = None
    if new_action is not None:
        # El objeto y su intérprete constituyen una sola acción coherente. Evitar superponer
        # una sombra genérica, una ficha documental o un objeto cayendo a su misma posición.
        out_actions = [x for x in out_actions if x["type"] not in
                       ("shadow_pass", "object_drop", "photo_drop", "evidence_highlight")]
        out_actions.insert(0, new_action)
        a["sfx"] = [x for x in a["sfx"] if x.get("sound") not in
                    ("metal_clatter", "reveal_hit", "photo_flick")]
        a["narrative_action_2d"] = new_action["type"]

    # ---------- personajes del escenario que se desplazan → siluetas articuladas cruzando
    figs = st.get("figures") or []
    if (exterior and len(figs) >= 2 and MOVE_VERBS.search(text)
            and not a.get("replace_figures")
            and not (st.get("actor_action") or {}).get("type")):
        period = 0.62
        n = min(len(figs), 4)
        act = {"type": "figures_cross", "at": 0.15, "x": 0.5, "x2": 0.84, "y": 0.735, "dur": round(dur + 0.4, 2),
               "count": n, "gap": 0.17, "period": period, "scale": 0.72, "layer": "fg", "why": "move verb"}
        out_actions.append(act)
        a["replace_figures"] = True
        for i in range(min(n, 2)):   # dos figuras audibles bastan: más pisadas saturan bajo la voz
            for tt in _cycle_times(act["at"], period / 2, dur, phase=i * 0.37 * 2):
                sfx.append({"sound": "footstep_gravel", "at": tt, "gain_db": -15 - 3 * i, "pan": round(0.3 + 0.2 * i, 2), "av3": True})

    # ---------- ambiente sonoro AV3: sirena de niebla lejana en la bahía (una vez)
    if has_water and night and exterior and idx % 2 == 1:
        sfx.append({"sound": "foghorn", "at": 0.3, "gain_db": -19, "av3": True})

    a["actions"] = out_actions[:3]
    # la cámara «reveal» se planificó hacia la posición v2 de la acción; si AV3 la ha recolocado, se reencuadra
    if a.get("pattern") == "reveal":
        from .animation_director import _camera
        focus = next((x for x in a["actions"] if x["type"] in ("grate_open", "grate_stuck") and x.get("layer") == "bg"), None)
        if focus and focus.get("x") is not None and focus.get("y") is not None:
            a["camera"] = [{**k, "t": round(min(max(float(k["t"]), 0), dur), 2)} for k in
                           _camera("reveal", dur, (focus["x"], focus["y"]), focus["at"], bool(scene.get("_hook")))]
            a["camera"] = [{**k, "x": round(k.get("x", 0), 1), "y": round(k.get("y", 0), 1)} for k in a["camera"]]
    if scene.get("pixi_fx") in ("rain", "dust"):
        a["pixi_fx"] = scene["pixi_fx"]
    a["atmos"] = sanitize_atmos(atmos)
    a["hide_items"] = sorted(hide)
    # la niebla SVG v2 queda por debajo de la volumétrica: se retira para no duplicar; el resto del ambiente v2 se mantiene
    if any(e["type"] == "fog_bank" for e in a["atmos"]):
        a["ambient"] = [x for x in a.get("ambient", []) if x not in ("fog_drift", "water_shimmer")]
    if any(e["type"] == "water_surface" for e in a["atmos"]):
        a["ambient"] = [x for x in a.get("ambient", []) if x != "water_shimmer"]
    a["sfx"] = (a["sfx"] + sorted(sfx, key=lambda s: s["at"]))[:MAX_SFX]
    # Actor 2D: en decorados detallados, la acción con personaje (rostro, IK, objeto) sustituye a las genéricas
    if sb is not None:
        from . import actor_director
        planned = actor_director.direct_scene(sb, scene, a, dur, words or [], lead)
        if planned is not None:
            planned["sfx"] = planned["sfx"][:MAX_SFX]
            return planned
    return a


def sanitize_atmos(atmos: list) -> list[dict]:
    out = []
    for e in atmos[:6]:
        if not isinstance(e, dict) or e.get("type") not in ATMOS:
            continue
        b = {"type": e["type"]}
        for k in ("at", "x", "y", "top", "bottom", "angle", "sweep", "speed", "width", "strength"):
            if e.get(k) is not None:
                b[k] = round(float(e[k]), 4)
        if isinstance(e.get("color"), str) and re.fullmatch(r"#[0-9a-fA-F]{6}", e["color"]):
            b["color"] = e["color"]
        if e.get("tower"):
            b["tower"] = True
        out.append(b)
    return out
