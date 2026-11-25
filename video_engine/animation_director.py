"""Director de animación: convierte cada escena del storyboard en una secuencia viva y verificable.

Para cada plano decide, con reglas deterministas (nada aleatorio):
- **acciones narrativas** (abrir una rejilla, deslizar un documento, una balsa a la deriva…), sincronizadas con el
  instante en que el narrador dice la palabra que las motiva (marcas por palabra de Whisper);
- **cámara**: fotogramas clave (acercamiento, revelación hacia la acción, panorámica, alejamiento) sin repetir el
  mismo patrón en planos seguidos;
- **ambiente** ligero (lluvia, niebla, agua, sombras de persiana, faros…), coherente con el lugar;
- **eventos de sonido** ligados a cada acción y un fondo ambiental suave.

La salida es `scene["animation"]` con un esquema tipado (ver `sanitize`). Lo que no esté en el catálogo se
descarta; si algo falla, la escena queda sin `animation` y se dibuja como en el motor anterior.

Interruptor: config `animation.enabled` (producción diaria) y variable `ORYNAX_ANIMATION=on|off` (manda sobre la config).
"""
from __future__ import annotations

import json
import os
import re
from pathlib import Path

# Deben coincidir con Living.tsx (lo comprueba un test).
WORLD_ACTIONS = ["actor_idle", "actor_walk", "actor_talk", "actor_phone", "actor_point", "actor_read", "actor_take",   # Actor 2D
                 "actor_stash", "actor_write", "actor_work",
                 "actor_run", "actor_look", "actor_sit", "actor_door", "actor_window", "actor_examine",   # Actor 2D, 2.ª tanda
                 "actor_react", "actor_raise_hands", "actor_crouch", "actor_exchange", "actor_meet", "actor_handshake", "actor_enter_vehicle", "actor_exit_vehicle",
                 "actor_contact_reaction", "actor_offscreen_impact",
                 "insert_printout", "fx_signal",                                                          # inserto y señal (ActorMore.tsx)
                 "figures_cross", "raft_launch", "grate_stuck", "painting_lift", "painting_hide", "figure_walk",   # AV3 (las coloca av3.py, no RULES)
                 "grate_open", "door_open", "raft_drift", "vehicle_pass", "shadow_pass", "flashlight_sweep",
                 "searchlight_sweep", "evidence_highlight", "light_on", "light_off", "clock_spin", "object_drop"]
SCREEN_ACTIONS = ["ink_morph", "document_slide", "letter_unfold", "photo_drop", "newspaper_spin", "map_pin", "connect_line", "date_stamp", "rotary_dial", "cipher_reveal", "evidence_seal"]
AMBIENTS = ["rain", "fog_drift", "smoke", "water_shimmer", "blinds_shadow", "car_lights", "flicker", "embers"]
ACTIONS = WORLD_ACTIONS + SCREEN_ACTIONS

# Sonido de cada acción (sfx.py) y ganancia relativa (dB). Sin sonido adecuado → None (mejor nada que algo falso).
ACTION_SOUND = {
    "grate_open": ("metal_scrape", -4), "door_open": ("door_creak", -5), "raft_drift": ("water_lap", -8),
    "vehicle_pass": ("car_pass", -12), "shadow_pass": ("tension_swell", -10), "flashlight_sweep": ("switch_click", -8),
    "searchlight_sweep": ("low_hum", -14), "evidence_highlight": ("reveal_hit", -7), "light_on": ("switch_click", -6),
    "light_off": ("tension_swell", -9), "clock_spin": ("clock_tick", -9), "object_drop": ("metal_clatter", -6),
    "document_slide": ("paper_slide", -6), "letter_unfold": ("paper_unfold", -6), "photo_drop": ("photo_flick", -7),
    "newspaper_spin": ("paper_whoosh", -7), "map_pin": ("pin", -6), "connect_line": ("string_pull", -9),
    "date_stamp": ("stamp", -5),
    "rotary_dial": ("switch_click", -12), "cipher_reveal": ("paper_slide", -12),
    "evidence_seal": ("paper_slide", -13),
}
AMBIENT_BED = {"clinical":"clinical_room","interview":"room_tone","transport":"station_air",
               "parking":"street_night","warehouse":"warehouse_air","hotel":"hotel_room_tone","rural_exterior": "rural_wind_bed", "rural_interior": "barn_ambience", "prison": "prison_tone", "office": "office_hum", "street": "street_night", "water": "water_bed",
               "rain": "rain_bed", "interior": "room_tone", "exterior": "wind_bed"}

# (acción, palabras clave, prioridad). Orden = preferencia ante empates.
RULES = [
    ("grate_open", ["vent", "ventilator", "grille", "grate", "duct", "dug", "chiseled", "drilled", "widened", "carved", "hole", "openings"], 10),
    ("raft_drift", ["raft", "boat", "paddle", "launched", "floated", "swam", "bay", "water", "shore"], 9),
    ("object_drop", ["tools", "spoon", "drill", "keys", "bag", "sack", "stole", "loot", "cash", "money"], 6),
    ("letter_unfold", ["letter", "note", "ransom", "wrote", "message", "demand"], 9),
    ("document_slide", ["document", "records", "file", "files", "report", "ledger", "statement", "bonds", "paperwork",
                        "indictment", "complaint", "charged", "charges", "court papers", "contract"], 7),
    ("photo_drop", ["photo", "photograph", "picture", "identified", "suspect", "mugshot", "face"], 7),
    ("newspaper_spin", ["newspaper", "headline", "headlines", "press", "reported", "nation", "public"], 6),
    ("map_pin", ["map", "miles", "border", "traveled", "crossed", "flew", "landed"], 5),
    ("connect_line", ["linked", "connected", "traced", "tied", "matched", "clues", "evidence", "pattern", "lead"], 7),
    ("ink_morph", ["revealed", "discovered", "uncovered", "exposed"], 5),
    ("evidence_highlight", ["computer", "monitor", "screen", "display", "clock", "door", "handle", "doorknob", "knob", "latch", "lock", "dial", "keys", "fingerprint", "footprints", "mattock", "tool", "dummy", "head", "pillow", "found", "discovered", "clue", "detail", "proof"], 8),
    ("door_open", ["door", "entered", "broke in", "walked in", "opened", "vault", "inside"], 7),
    ("vehicle_pass", ["car", "truck", "van", "drove", "getaway", "vehicle", "highway", "taxi"], 7),
    ("flashlight_sweep", ["guard", "guards", "flashlight", "count", "checked", "patrol", "searched", "cell", "lantern", "inspected"], 6),
    ("searchlight_sweep", ["searchlight", "tower", "roof", "rooftop", "yard", "fence", "climbed"], 6),
    ("clock_spin", ["minutes", "hours", "midnight", "clock", "time", "deadline", "overnight", "dawn"], 5),
    ("light_on", ["light", "lamp", "switched", "lit", "woke"], 4),
    ("light_off", ["vanished", "disappeared", "never seen", "never found", "gone", "silence", "unsolved"], 8),
]
TENSE = {"dread", "psycho", "mystery", "noir", "cold_case"}
CAM_PATTERNS = ["push", "reveal", "pan_right", "pull", "pan_left", "drift", "hold"]
MAX_PER_VIDEO = 3


def enabled(cfg: dict) -> bool:
    env = os.environ.get("ORYNAX_ANIMATION", "").lower()
    if env in ("off", "0", "false", "v1"):
        return False
    if env in ("on", "1", "true", "v2"):
        return True
    return bool((cfg.get("animation") or {}).get("enabled", False))


def _norm(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower())


def _cue_time(keyword: str, words: list, dur: float, lead: float) -> float | None:
    """Instante (s, relativo al plano) en que se dice la palabra clave; None si no aparece."""
    # A phrase must match in full; "car" must not activate "car accident"
    # when the narration mentions a different car earlier.
    target = [_norm(w) for w in keyword.split() if _norm(w)]
    observed = [(float(t), _norm(w)) for t,w in words if _norm(w)]
    if not target:
        return None
    for i, (t, token) in enumerate(observed):
        if len(target) == 1:
            matched = token == target[0] or re.fullmatch(re.escape(target[0]) + r"(s|es|ed|d|ing)", token)
        else:
            matched = [w for _,w in observed[i:i+len(target)]] == target
        if matched:
            return round(min(max(lead+t-.08,.25),max(dur-.9,.3)),2)
    return None


def _place_of(scene: dict) -> str:
    st = scene.get("staging") or {}
    recipe = st.get("recipe_id")
    by_recipe = {"hospital_room":"clinical","hospital_waiting_room":"clinical","clinical_lab":"clinical",
                 "interview_room":"interview","records_office":"office","railway_platform":"transport",
                 "bus_stop":"transport","parking_area":"parking","warehouse_interior":"warehouse",
                 "hotel_lobby":"hotel","hotel_room":"hotel","domestic_kitchen":"interior"}
    if recipe in by_recipe:
        return by_recipe[recipe]
    if st.get("rural_set"):
        return "rural_exterior" if (st.get("spec") or {}).get("kind") == "exterior" else "rural_interior"
    s = (st.get("setting") or "") + " " + " ".join(
        (st.get("brief") or {}).get(k, "") if isinstance((st.get("brief") or {}).get(k, ""), str) else ""
        for k in ("location_type", "primary_subject")) + " " + (scene.get("visual_prompt") or "")
    s = s.lower() + " " + (scene.get("_text") or "").lower()
    indoor = re.search(r"\b(workshop|cell|room|corridor|interior|office|hallway)\b", s)
    if re.search(r"\b(shore|bay|river|water|raft|sea|lake|waves)\b", s) and not indoor:
        return "water"
    if re.search(r"\b(prison|cell|cells|jail|alcatraz|penitentiary|guards?)\b", s):
        return "prison"
    if any(k in s for k in ("office", "records", "bureau", "lab", "desk", "newsroom", "court")):
        return "office"
    if any(k in s for k in ("street", "road", "city", "alley", "depot", "car")):
        return "street"
    spec = st.get("spec") or {}
    if spec.get("kind") == "exterior":
        return "exterior"
    return "interior"


def _ambient(scene: dict, place: str, mood: str, idx: int) -> list[str]:
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    out = []
    weather = spec.get("weather") or ""
    vp = (scene.get("visual_prompt") or "").lower()
    if weather == "rain" or re.search(r"\b(rain|rainy|raining|storm)\b", vp):
        out.append("rain")
    if weather == "fog" or re.search(r"\b(fog|foggy|mist|haze)\b", vp):
        out.append("fog_drift")
    if place == "water":
        out.append("water_shimmer")
    if any(i.get("type") == "blinds" for i in spec.get("items", [])) or "blinds" in (scene.get("visual_prompt") or "").lower():
        out.append("blinds_shadow")
    if place == "street" and (spec.get("time") == "night" or "night" in (scene.get("visual_prompt") or "").lower()):
        out.append("car_lights")
    if place == "prison" and mood in TENSE and idx % 2 == 0:   # parpadeo solo en planos alternos: no como muletilla
        out.append("flicker")
    if any(i.get("type") == "ashtray" for i in spec.get("items", [])):
        out.append("smoke")
    seen, res = set(), []
    for a in out:
        if a not in seen:
            seen.add(a)
            res.append(a)
    return res[:2]


def _target(action: str, scene: dict) -> tuple[float, float]:
    """Dónde ocurre la acción en el encuadre (x, y normalizados)."""
    st = scene.get("staging") or {}
    items = (st.get("spec") or {}).get("items", [])
    want = {"grate_open": ("vent_grate",), "evidence_highlight": ("bed", "table", "desk", "safe", "farm_mattock", "mud_tracks", "old_latch"),
            "door_open": ("door",), "clock_spin": ("clock",)}.get(action, ())
    for it in items:
        if it.get("type") in want:
            y = 0.22 + 0.5 * it.get("y", 0.45) if it.get("layer") == "wall" else {"back": 0.66, "mid": 0.7, "front": 0.82}.get(it.get("layer"), 0.7)
            return round(it.get("x", 0.5), 2), round(y, 2)
    defaults = {"grate_open": (0.5, 0.64), "evidence_highlight": (0.5, 0.66), "door_open": (0.8, 0.72),
                "clock_spin": (0.78, 0.24), "raft_drift": (0.2, 0.8), "object_drop": (0.42, 0.8),
                "vehicle_pass": (0.5, 0.78), "flashlight_sweep": (0.32, 0.62), "searchlight_sweep": (0.86, 0.16),
                "map_pin": (0.5, 0.55), "photo_drop": (0.72, 0.3)}
    return defaults.get(action, (0.5, 0.6))



# Screen-space object highlighting must use the SAME geometry convention as
# Composer.tsx (1080x1920, GEN_GROUND=1390, wall placement, layer scale).
# Never circle a fixed fallback coordinate: that is how unrelated objects got
# highlighted several centimetres away from the intended evidence.
_HIGHLIGHT_TERMS = {
    "computer": ("computer_crt", "tv_crt"),
    "monitor": ("computer_crt", "tv_crt"),
    "screen": ("computer_crt", "tv_crt"),
    "display": ("computer_crt", "tv_crt"),
    "fingerprint": ("fingerprint", "fingerprint_card"),
    "footprints": ("mud_tracks", "footprints"),
    "tool": ("farm_mattock", "toolbox", "tools"),
    "mattock": ("farm_mattock",),
    "pillow": ("pillow", "bed"),
    "head": ("dummy_head", "head", "dummy_bed"),
    "dummy": ("dummy_head", "dummy_bed"),
    "bed": ("bed", "dummy_bed"),
    "door": ("door", "vault_door"),
    "clock": ("clock",),
    "keys": ("keys",),
    "handle": ("door", "safe"), "doorknob": ("door",),
    "knob": ("door",), "latch": ("old_latch",),
    "lock": ("old_latch",), "dial": ("safe", "vault_door"),
}
# Actual silhouette heights (local drawing units), not the furniture floor.
# These are intentionally conservative: a big object can have a larger ring,
# but its center must not drift away from the painted shape.
_HIGHLIGHT_HEIGHT = {
    "table": 150, "desk": 160, "counter": 225, "safe": 260,
    "bed": 210, "dummy_bed": 240, "sofa": 220, "chair": 200,
    "computer_crt": 180, "computer": 220, "monitor": 220, "tv_crt": 360,
    "farm_mattock": 125, "mud_tracks": 35, "old_latch": 130,
    "door": 520, "vault_door": 560, "clock": 140,
    "fingerprint": 130, "fingerprint_card": 130, "dummy_head": 150,
}
_HIGHLIGHT_WIDTH = {
    "table": 340, "desk": 400, "counter": 600, "safe": 240,
    "bed": 600, "dummy_bed": 400, "sofa": 520,
    "computer_crt": 220, "computer": 220, "monitor": 220, "tv_crt": 260,
    "farm_mattock": 160, "mud_tracks": 180, "old_latch": 220,
    "door": 220, "vault_door": 520, "clock": 140,
    "fingerprint": 130, "fingerprint_card": 130, "dummy_head": 150,
}
from .prop_support import SURFACES as _HIGHLIGHT_GEOMETRY, LAYERS as _HIGHLIGHT_LAYER
_HIGHLIGHT_SUPPORTS = {name: height for name, (height, _) in _HIGHLIGHT_GEOMETRY.items()}

# Component-local landmarks measured directly from the Composer.tsx SVGs.
# Each entry is local (x, y, ring radius) before wall/floor scale and camera.
# Unknown details are never guessed: use the whole-object highlight instead.
_HIGHLIGHT_PARTS = {
    "computer_crt": {"screen": (0, -104, 88)},
    "tv_crt": {"screen": (-9, -255, 115)},
    "door": {"handle": (70, -260, 30)},
    "old_latch": {"latch": (75, -88, 32)},
    "safe": {"dial": (0, -130, 50), "handle": (69, -120, 29)},
    "vault_door": {"dial": (0, -280, 80)},
    "clock": {"hands": (0, 0, 48)},
}
_HIGHLIGHT_PART_WORDS = {
    "screen": "screen", "display": "screen",
    "handle": "handle", "doorknob": "handle", "knob": "handle",
    "latch": "latch", "lock": "latch",
    "dial": "dial", "hands": "hands",
}




def _highlight_target(scene: dict, keyword: str) -> dict | None:
    """Resolve a highlight to one real staged object, never a guessed location.

    Explicit staging.highlight_target can select a type or a zero-based item
    index. Otherwise only concrete keywords identify object types; generic
    cues like 'found'/'clue' are not sufficient to guess which prop was found.
    """
    staging = scene.get("staging") or {}
    spec = staging.get("spec") or {}
    items = spec.get("items") or []
    if not isinstance(items, list):
        return None
    preferred = staging.get("highlight_target")
    # An evidence ring is a semantic editorial assertion, not generic decoration.
    # No explicit staged target -> no ring, even when an incidental word like
    # "door" or "tool" occurs in the voiceover. This blocks irrelevant fences.
    if preferred is None:
        return None
    part_name = staging.get("highlight_part")
    if part_name is None:
        part_name = _HIGHLIGHT_PART_WORDS.get(str(keyword).strip().lower())
    if part_name is not None and not isinstance(part_name, str):
        return None
    part_name = part_name.strip().lower() if isinstance(part_name, str) else ""
    if part_name and part_name not in ("screen", "handle", "latch", "dial", "hands"):
        return None
    selected = None
    if type(preferred) is int and 0 <= preferred < len(items):
        selected = items[preferred]
    else:
        name = str(preferred).strip().lower() if isinstance(preferred, str) else ""
        key = str(keyword).strip().lower()
        types = (name,) if name else _HIGHLIGHT_TERMS.get(key, (key,))
        # Generic mention must not trigger a random object highlight.
        if not name and key not in _HIGHLIGHT_TERMS:
            return None
        selected = next((it for it in items if isinstance(it, dict)
                         and str(it.get("type", "")).lower() in types), None)
    if not isinstance(selected, dict):
        return None
    # A target must be explicitly authored AND supported by the scene's
    # evidence claim. An auto-selected object cannot become a forensic fact.
    basis = scene.get("evidence_basis") or {}
    if not (basis.get("claim_ids") or staging.get("highlight_claim_id")):
        return None
    try:
        x = float(selected["x"])
        scale = max(0.5, min(1.8, float(selected.get("scale") or 1)))
    except (KeyError, TypeError, ValueError):
        return None
    if not 0 <= x <= 1:
        return None
    typ = str(selected.get("type") or "")
    layer = selected.get("layer")
    if layer == "wall":
        try:
            wall_y = max(0.0, min(1.0, float(selected.get("y", 0.45))))
        except (TypeError, ValueError):
            return None
        # Composer places wall primitives centered at y=420+y*(1390-900).
        cx, cy, size = x * 1080, 420 + wall_y * 490, 1.2 * scale
    elif layer in _HIGHLIGHT_LAYER:
        floor, layer_scale = _HIGHLIGHT_LAYER[layer]
        size = layer_scale * scale
        lift = 0
        if typ in ("computer_crt", "monitor", "computer", "laptop", "clock", "fingerprint_card"):
            hosts = [i for i in items if isinstance(i, dict)
                     and i is not selected and i.get("layer") == layer
                     and i.get("type") in _HIGHLIGHT_SUPPORTS
                     and isinstance(i.get("x"), (int, float))]
            valid = []
            for host in hosts:
                host_scale = layer_scale * max(.5, min(1.8, float(host.get("scale") or 1)))
                distance = abs(float(host["x"]) - x) * 1080
                height, half = _HIGHLIGHT_GEOMETRY[host["type"]]
                if distance <= half * host_scale - 12:
                    valid.append((distance, height * host_scale))
            if valid:
                lift = min(valid)[1]
        cx, cy = x * 1080, floor - lift - .5 * _HIGHLIGHT_HEIGHT.get(typ, 160) * size
    else:
        return None
    # Exact SVG landmark for selected object part; preserve geometry through
    # the object's own scaling and its camera layer. Never approximate a part.
    geometry = _HIGHLIGHT_PARTS.get(typ, {}).get(part_name) if part_name else None
    if part_name and geometry is None:
        return None
    if geometry:
        dx, dy, part_radius = geometry
        flip = -1 if selected.get("flip") and layer != "wall" else 1
        cx += dx * size * flip
        # Wall props are drawn around their center, unlike floor props whose
        # origin is their base. For component details use the true local origin.
        if layer == "wall":
            cy += dy * size
        else:
            cy = floor - lift + dy * size
        radius = max(28, min(210, part_radius * size))
    else:
        radius = max(70, min(440, .57 * max(
            _HIGHLIGHT_WIDTH.get(typ, 200) * size,
            _HIGHLIGHT_HEIGHT.get(typ, 160) * size)))
    if not (0 <= cx <= 1080 and 0 <= cy <= 1920):
        return None
    return {"x": round(cx / 1080, 4), "y": round(cy / 1920, 4),
            "radius": round(min(radius, 175)), "target_type": typ, "target_layer": layer,
            "evidence_verified": True,
            **({"target_part": part_name} if part_name else {})}

def _camera(pattern: str, dur: float, focus: tuple[float, float] | None, cue: float | None, hook: bool) -> list[dict]:
    W, H = 1080, 1920
    # A quiet or context-only shot is allowed to remain quiet. Do not add
    # unmotivated push/tilt just to satisfy a motion quota.
    if pattern == "hold" and not hook:
        return [{"t": 0, "zoom": 1.06, "x": 0, "y": 0},
                {"t": dur, "zoom": 1.06, "x": 0, "y": 0, "ease": "linear"}]
    if pattern == "push" and focus and not hook:
        # Pan a little toward a VERIFIED physical item; Remotion uses
        # camera-center coordinates, so positive x follows a right-side item.
        fx = (focus[0] - .5) * W * .48
        fy = (focus[1] - .55) * H * .40
        return [{"t": 0, "zoom": 1.08, "x": 0, "y": 0},
                {"t": dur, "zoom": 1.25, "x": fx, "y": fy, "ease": "inOut"}]
    if hook:
        # The first shot should be immediately readable, not a blind 1.32x
        # crop + an additional Remotion punch. Use only a moderate reveal when
        # the physical subject is known; hold more context when it is not.
        fx = (focus[0] - .5) * W * .32 if focus else 0
        fy = (focus[1] - .55) * H * .25 if focus else 0
        start_zoom = 1.22 if focus else 1.12
        return [{"t": 0, "zoom": start_zoom, "x": fx, "y": fy},
                {"t": min(1.2, dur * .35), "zoom": 1.08, "x": 0, "y": 0, "ease": "out"},
                {"t": dur, "zoom": 1.18 if focus else 1.1,
                 "x": fx * .6, "y": fy * .6, "ease": "inOut"}]
    if pattern == "reveal" and focus and cue is not None:
        fx, fy = (focus[0] - 0.5) * W * 0.55, (focus[1] - 0.55) * H * 0.45
        t0 = max(0.0, cue - 0.25)
        return [{"t": 0, "zoom": 1.06, "x": 0, "y": 0}, {"t": t0, "zoom": 1.1, "x": fx * 0.2, "y": fy * 0.2},
                {"t": min(dur, t0 + 0.9), "zoom": 1.36, "x": fx, "y": fy, "ease": "inOut"},
                {"t": dur, "zoom": 1.42, "x": fx, "y": fy, "ease": "linear"}]
    if pattern in ("pan_right", "pan_left"):
        s = 1 if pattern == "pan_right" else -1
        return [{"t": 0, "zoom": 1.2, "x": -70 * s, "y": 0}, {"t": dur, "zoom": 1.22, "x": 70 * s, "y": -10, "ease": "inOut"}]
    if pattern == "pull":
        return [{"t": 0, "zoom": 1.3, "x": 0, "y": -30}, {"t": dur, "zoom": 1.08, "x": 0, "y": 0, "ease": "out"}]
    if pattern == "drift":
        return [{"t": 0, "zoom": 1.12, "x": 30, "y": 20}, {"t": dur, "zoom": 1.18, "x": -30, "y": -20, "ease": "inOut"}]
    return [{"t": 0, "zoom": 1.05, "x": 0, "y": 0}, {"t": dur, "zoom": 1.2, "x": 0, "y": -20, "ease": "inOut"}]


def _safe_camera_keys(keys: list[dict], dur: float) -> list[dict]:
    """Protect subjects from edge-clipping without exposing empty canvas.

    Mirrors the virtual camera's pan bounds in Living.tsx (1080x1920).
    Restricts authored travel to 70% of that budget so actors/props near
    the scene margins retain some visual breathing room.
    """
    if not keys:
        return []
    result: list[dict] = []
    for key in keys:
        zoom = min(1.6, max(1.02, float(key["zoom"])))
        t = round(min(max(float(key["t"]), 0.0), max(dur, 0.0)), 2)
        max_x = ((zoom - 1) * 1080 / (2 * zoom)) * 0.7
        max_y = ((zoom - 1) * 1920 / (2 * zoom)) * 0.7
        safe = {**key, "t": t, "zoom": round(zoom, 3),
                "x": round(max(-max_x, min(max_x, float(key.get("x", 0)))), 1),
                "y": round(max(-max_y, min(max_y, float(key.get("y", 0)))), 1)}
        if result and t <= result[-1]["t"]:
            # The later key wins; zero-duration easing causes visual jumps.
            result[-1] = safe
        else:
            result.append(safe)
    return result


def _follow_actor_camera(anim: dict, dur: float, hook: bool = False) -> dict:
    """Follow on-screen walking without inventing an actor trajectory.

    Only tracked, bounded walks are eligible. ActorActions.tsx advances
    scroll-enabled actors linearly from x to x2; free-running and exiting
    actors are intentionally excluded because their positions differ.
    """
    if hook or dur < 1.5 or anim.get("pattern") == "actor_ensemble":
        return anim
    candidates = [a for a in anim.get("actions", []) if isinstance(a, dict)
                  and ((a.get("type") == "actor_walk" and a.get("scroll") is True)
                       or a.get("type") == "figure_walk")
                  and not a.get("exit") and a.get("x2") is not None]
    if not candidates:
        return anim
    actor = candidates[0]
    try:
        start = float(actor.get("x", 0.5))
        end = float(actor["x2"])
        at = max(0.0, float(actor.get("at", 0.0)))
        travel = max(0.1, float(actor.get("dur", dur - at)))
    except (TypeError, ValueError):
        return anim
    if not (0.08 <= start <= 0.92 and 0.08 <= end <= 0.92):
        return anim
    # ~6% of a 1080px frame is already a clear on-screen actor move.
    # Exclude micro-shuffles but do not leave a deliberately choreographed
    # short walk orphaned from its camera.
    if abs(end - start) < 0.06:
        return anim
    stop = min(dur, at + travel)
    if stop <= at + 0.3:
        return anim
    zoom = 1.16
    # Camera coordinate matches the existing reveal focus convention;
    # follow only 18% of the actor's lateral travel to retain context.
    x0 = (start - 0.5) * 1080 * 0.18
    x1 = (end - 0.5) * 1080 * 0.18
    if actor["type"] == "figure_walk":
        # Rig.tsx uses Easing.inOut(Easing.sin); sample its trajectory,
        # rather than linearly following a non-linear actor.
        from math import cos, pi
        steps = [0.0, 0.25, 0.5, 0.75, 1.0]
        keys = [{"t": at + (stop - at) * p, "zoom": zoom,
                 "x": x0 + (x1 - x0) * (1 - cos(pi * min(1.0, (stop - at) * p / travel))) / 2,
                 "y": -16, "ease": "linear"} for p in steps]
        if at > 0:
            keys.insert(0, {"t": 0.0, "zoom": zoom, "x": x0, "y": -16, "ease": "linear"})
    else:
        keys = [{"t": 0.0, "zoom": zoom, "x": x0, "y": -16},
                {"t": at, "zoom": zoom, "x": x0, "y": -16, "ease": "linear"},
                {"t": stop, "zoom": zoom, "x": x1, "y": -16, "ease": "linear"},
                {"t": dur, "zoom": zoom, "x": x1, "y": -16, "ease": "linear"}]
    result = dict(anim)
    result["camera"] = _safe_camera_keys(keys, dur)
    result["pattern"] = "follow_actor"
    return result


def select_camera_pattern(scene: dict, narration: str, world: dict | None,
                          previous: str | None, index: int, mood: str) -> str:
    """Select a camera intention without random motion or consecutive repeats.

    Story evidence wins over generic cycling, but a repeated intention falls back
    to a quieter alternative. Existing Remotion camera schemas remain unchanged.
    """
    from .camera_intent import subject_focus
    if world and previous != "reveal" and len(((scene.get("staging") or {}).get("figures") or [])) < 2:
        return "reveal"
    visual_focus = subject_focus(scene)
    voice = narration.lower()
    visual = str(scene.get("visual_prompt") or "").lower()
    combined = voice + " " + visual
    after = ("vanished", "missing", "disappeared", "never returned",
             "aftermath", "unsolved", "unknown")
    location = ("landscape", "city", "street", "island", "building",
                "arrived", "approached", "entered", "location", "shore")
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    # Cast-driven scenes retain breathing room. Following an actually
    # animated walk is handled after actor-direction, not inferred here.
    if len(st.get("figures") or []) >= 2:
        preference = ("pull", "drift", "hold")
    elif any(term in combined for term in after):
        preference = ("pull", "hold", "drift")
    elif visual_focus:
        preference = ("push", "drift", "hold")
    elif spec.get("kind") == "exterior" and any(term in combined for term in location):
        preference = ("pan_right", "pan_left", "hold")
    else:
        # No grounded screen target: do not magnify an arbitrary wall,
        # random prop or empty portion of the image. Mood is not evidence.
        preference = ("drift", "hold", "pull")
    available = [p for p in preference if p != previous]
    if available:
        return available[0]
    fallback = [p for p in CAM_PATTERNS if p != previous and p != "reveal"]
    return fallback[index % len(fallback)]


def plan_scene(scene: dict, words: list, dur: float, lead: float, mood: str, idx: int, used: dict,
               prev: list[str], prev_cam: str | None) -> dict:
    text = " ".join(w for _, w in words) or (scene.get("_text") or "")
    low = " " + text.lower() + " "
    shot = scene.get("shot_type", "reconstruction_3d")
    place = _place_of(scene)
    hook = bool(scene.get("_hook"))
    # 1) candidatos por palabra clave, con el instante en que se dicen
    cands = []
    for action, kws, prio in RULES:
        # A keyword is not a spatial connection. NarrativeEvidence owns
        # sourced relations; never draw a generic red diagonal over a set.
        if action == "connect_line":
            continue
        # Words like "inside" or "entered" do not prove a doorway exists.
        # In a composed set only animate a real authored door; never fabricate
        # a floating door over trees, caves, vehicles or other objects.
        if action == "door_open" and (scene.get("staging") or {}).get("setting") == "generated":
            if not any(i.get("type") == "door" for i in ((scene.get("staging") or {}).get("spec") or {}).get("items", [])):
                continue
        if action == "ink_morph":
            # A verb like 'discovered' does not authorize a shapeless
            # blob to grow inside a crime reconstruction. The ink morph
            # remains available only as an explicitly authored/approved
            # storyboard animation with a meaningful visual target.
            continue
        hits = [kw for kw in kws if re.search(r"\b" + re.escape(kw) + r"(s|es|ed|d|ing)?\b", low)]
        if not hits:
            continue
        if action == "evidence_highlight":
            # A generic verb such as "found" must not displace a concrete
            # object named later in the line. Only supported staged targets
            # can acquire a circle; no object, no misleading annotation.
            hits = [kw for kw in hits if _highlight_target(scene, kw) is not None]
            if not hits:
                continue
        timed = [(c, kw) for kw in hits if (c := _cue_time(kw, words, dur, lead)) is not None]
        cue, kw = min(timed) if timed else (round(min(dur * 0.35, dur - 0.9), 2), hits[0])   # la primera vez que se nombra
        score = prio + min(len(hits) - 1, 2) - (4 if action in prev else 0) - (3 * used.get(action, 0))
        if used.get(action, 0) >= MAX_PER_VIDEO:
            score -= 100
        if action in ("raft_drift",) and place not in ("water", "exterior"):
            score -= 6
        if action == "searchlight_sweep" and place not in ("prison", "exterior", "street"):
            score -= 5
        cands.append((score, action, cue, kw))
    cands.sort(key=lambda c: -c[0])
    actions = []
    # A murder-case insert must be expressly mapped to a verified scene claim.
    # Generic words ("letter", "call", "evidence") must NEVER invent a
    # historical telephone, coded note, or forensic collection.
    st = scene.get("staging") or {}
    requested = st.get("visual_action")
    claim_ids = set((scene.get("evidence_basis") or {}).get("claim_ids") or [])
    if (isinstance(requested, dict)
            and requested.get("type") in {"rotary_dial", "cipher_reveal", "evidence_seal"}
            and requested.get("source_checked") is True
            and requested.get("claim_id") in claim_ids
            and isinstance(requested.get("trigger"), str)
            and requested.get("trigger")):
        trigger = requested["trigger"].strip().lower()
        when = _cue_time(trigger, words, dur, lead)
        if when is not None:
            actions.append({"type": requested["type"], "at": when,
                            "x": 0.58, "y": 0.46, "intensity": "low",
                            "why": trigger[:24]})
    for score, action, cue, kw in cands:
        if score < 1 or len(actions) >= 2:
            continue
        if actions and abs(actions[0]["at"] - cue) < 0.9:   # dos acciones a la vez se pisan: la segunda, después
            cue = round(min(actions[0]["at"] + 1.2, dur - 0.6), 2)
        highlight = _highlight_target(scene, kw) if action == "evidence_highlight" else None
        if action == "evidence_highlight" and highlight is None:
            # No trustworthy object geometry => no inaccurate circle.
            continue
        x, y = (highlight["x"], highlight["y"]) if highlight else _target(action, scene)
        a = {"type": action, "at": cue, "x": x, "y": y, "intensity": "medium", "why": kw}
        if highlight:
            a["radius"] = highlight["radius"]
            a["target_type"] = highlight["target_type"]
            a["evidence_verified"] = True
            a["target_layer"] = highlight["target_layer"]
            if highlight.get("target_part"):
                a["target_part"] = highlight["target_part"]
        if action == "object_drop":
            a["kind"] = "cash" if kw in ("cash", "money", "loot") else "bag" if kw in ("bag", "sack") else "keys" if kw == "keys" else "tools"
        if action == "vehicle_pass":
            a["kind"] = "right" if idx % 2 else "left"
            a["dur"] = 2.6
        if action == "raft_drift":
            a["dur"] = max(2.5, dur - cue)
        actions.append(a)
    # 2) fecha o lugar ya respaldados por el guion (rótulo inferior) → sello, si la frase lo menciona
    lt = scene.get("lower_third")
    yr_m = re.search(r"\b(1[89]\d\d|20\d\d)\b", text)
    if lt and len(actions) < 2 and yr_m and re.search(r"\b(1[89]\d\d|20\d\d)\b", lt):
        yr = yr_m.group(1)
        actions.append({"type": "date_stamp", "at": _cue_time(yr, words, dur, lead) or 0.5, "text": lt.split("·")[-1].strip(),
                        "intensity": "medium", "why": "date"})
    # 2b) presentación de personas (varios nombres propios) → ficha/foto que cae, sin rostro
    names = re.findall(r"(?<!^)(?<![.!?] )\b[A-Z][a-z]{2,}\b", text)
    if shot == "reconstruction_3d" and not actions and len(set(names)) >= 2 and used.get("photo_drop", 0) < 2 and "photo_drop" not in prev:
        actions.append({"type": "photo_drop", "at": _cue_time(names[0].lower(), words, dur, lead) or 0.6, "x": 0.72, "y": 0.3,
                        "intensity": "low", "why": "names"})
    # 3) Quiet plans stay quiet. Never inject a generic humanoid silhouette
    # merely to fill pacing: it has no physical source or correct occlusion.
    for a in actions:
        used[a["type"]] = used.get(a["type"], 0) + 1
    # 4) cámara: revelación hacia la acción principal si está en el mundo; si no, patrón que no repite el anterior
    world = next((a for a in actions if a["type"] in WORLD_ACTIONS and a["type"] not in ("light_on", "light_off", "shadow_pass")), None)
    from .camera_intent import subject_focus
    physical_subject = subject_focus(scene)
    pattern = select_camera_pattern(scene, text, world, prev_cam, idx, mood)
    focus = ((world["x"], world["y"]) if world and pattern == "reveal"
             else (physical_subject["x"], physical_subject["y"]) if physical_subject else None)
    camera = _safe_camera_keys(
        _camera(pattern, dur, focus, world["at"] if world and pattern == "reveal" else None, hook), dur)
    # 5) sonido
    sfx = []
    for a in actions:
        snd = ACTION_SOUND.get(a["type"])
        if snd:
            sfx.append({"sound": snd[0], "at": a["at"], "gain_db": snd[1]})
    anim = {"version": 1, "camera": camera if shot == "reconstruction_3d" else [],
            "actions": actions if shot == "reconstruction_3d" else [],
            "ambient": _ambient(scene, place, mood, idx) if shot == "reconstruction_3d" else [],
            "sfx": sfx if shot == "reconstruction_3d" else [], "bed": AMBIENT_BED.get(place) if shot == "reconstruction_3d" else None,
            "pattern": pattern if shot == "reconstruction_3d" else "board", "place": place}
    return anim


def sanitize(anim: dict, dur: float) -> dict | None:
    """Esquema tipado: solo acciones/ambientes del catálogo, tiempos dentro del plano y textos cortos."""
    if not isinstance(anim, dict):
        return None
    out = {"version": 1, "camera": [], "actions": [], "ambient": [], "sfx": [], "bed": anim.get("bed"),
           "pattern": anim.get("pattern"), "place": anim.get("place")}
    for k in (anim.get("camera") or [])[:6]:
        try:
            out["camera"].append({"t": round(min(max(float(k["t"]), 0), dur), 2), "zoom": round(min(max(float(k["zoom"]), 1.02), 1.6), 3),
                                  "x": round(float(k.get("x", 0)), 1), "y": round(float(k.get("y", 0)), 1),
                                  **({"ease": k["ease"]} if k.get("ease") in ("in", "out", "inOut", "linear") else {})})
        except (KeyError, TypeError, ValueError):
            continue
    from . import kit3d
    allowed=set(ACTIONS)|({"actor_place"} if kit3d.enabled() else set())
    for a in (anim.get("actions") or [])[:3]:
        if not isinstance(a, dict) or a.get("type") not in allowed:
            continue
        b = {"type": a["type"], "at": round(min(max(float(a.get("at", 0.5)), 0), max(dur - 0.3, 0)), 2)}
        for f in ("dur", "x", "y", "x2", "y2", "ox", "oy", "scale", "reveal", "period", "amp", "radius"):
            if a.get(f) is not None:
                b[f] = round(float(a[f]), 3)
        for f in ("kind", "intensity", "why", "target_type"):
            if a.get(f):
                b[f] = str(a[f])[:24]
        if a["type"] == "evidence_highlight" and a.get("target_layer") in ("wall", "back", "mid", "front"):
            b["target_layer"] = a["target_layer"]
        if a["type"] == "evidence_highlight" and a.get("target_part") in ("screen", "handle", "latch", "dial", "hands", "hand"):
            b["target_part"] = a["target_part"]
        if a.get("text"):
            b["text"] = str(a["text"])[:16]
        if a.get("mark"):                       # dato real del caso que el documento muestra legible (p. ej. «6EQUJ5»)
            b["mark"] = str(a["mark"])[:12]
        if a.get("seed") is not None:
            b["seed"] = int(a["seed"])
        # An explicitly specified action reference allows a highlight to
        # follow a moving actor; never infer which person the story means.
        if (a["type"] == "evidence_highlight"
                and type(a.get("follow_action")) is int
                and 0 <= a["follow_action"] < 3):
            b["follow_action"] = a["follow_action"]
        # Explicit same-shot actor_take -> actor_walk continuity reference.
        # The renderer also requires the referenced pickup to be complete.
        if (a["type"] == "actor_walk" and a.get("carry") is True
                and type(a.get("handoff_from")) is int
                and 0 <= a["handoff_from"] < len(out["actions"])
                and out["actions"][a["handoff_from"]]["type"] == "actor_take"):
            b["handoff_from"] = a["handoff_from"]
            b["carry"] = True
        out["actions"].append(b)
    if anim.get("pixi_fx") in ("rain", "dust"):
        out["pixi_fx"] = anim["pixi_fx"]
    out["camera"] = _safe_camera_keys(out["camera"], dur)
    out["ambient"] = [x for x in (anim.get("ambient") or []) if x in AMBIENTS][:2]
    out["sfx"] = [s for s in (anim.get("sfx") or []) if isinstance(s, dict) and s.get("sound")][:4]
    return out



# An episode-local continuity cue is safer than carrying anonymous props across
# arbitrary scenes. The exact cast ID and explicit narration govern ownership.
# Episode-local object continuity. A cutaway is a gap, not a transfer:
# possession survives at most two intervening non-actor shots and only
# becomes visible again when the next reconstruction confirms carrying it.
_CARRY_FORWARD = re.compile(
    r"\b(?:carr(?:y|ies|ied|ying)|transport(?:ed|ing|s)?|"
    r"smuggl(?:ed|ing|es)?|left with|walk(?:ed|s|ing)? with|"
    r"fled with|escap(?:ed|ing|es)? with|depart(?:ed|ing)? with)\b"
)
_PROP_PRONOUN = re.compile(
    r"\b(?:it|them|the\s+(?:object|item|evidence|painting|picture|"
    r"documents?|papers?|briefcase|bag|money|cash))\b"
)
_PROP_RELEASE = re.compile(
    r"\b(?:dropp?ed|discard(?:ed)?|abandon(?:ed)?|left behind|"
    r"handed over|gave away|put down|set down|hid|hidden|"
    r"stashed|stored|locked away|buried|surrendered)\b"
)
_COSTUME_CHANGE = re.compile(
    r"\b(?:chang(?:e|ed|ing) clothes|disguis(?:e|ed|ing)|"
    r"put on (?:a |his |her |the )?(?:coat|uniform|jacket)|"
    r"took off (?:his |her |the )?(?:coat|uniform|jacket))\b"
)
_MAX_CUTAWAYS = 2


def _age_possessions(possessions: dict[str, dict], visible_cast: set[str]) -> list[str]:
    """Expire custody per *owner*, not per global count of empty frames.

    Someone else appearing in an unrelated shot does not refresh this actor's
    custody. A physically present original actor resets only their own gap.
    Objects are never created from an unseen transfer.
    """
    expired = []
    for cid, item in list(possessions.items()):
        if cid in visible_cast:
            item["unseen"] = 0
        else:
            item["unseen"] = int(item.get("unseen", 0)) + 1
            if item["unseen"] > _MAX_CUTAWAYS:
                expired.append(cid)
                del possessions[cid]
    return expired


def _visible_cast_ids(scene: dict, anim: dict | None) -> set[str]:
    """Only actual identified bodies count, never a narrator's mention."""
    # AV3 may replace legacy staging silhouettes with its animated cast.
    # Hidden legacy figures cannot refresh custody for an unseen character.
    figures = ([] if (anim or {}).get("replace_figures") else
               ((scene.get("staging") or {}).get("figures") or []))
    actions = (anim or {}).get("actions") or []
    return {
        a["cast_id"] for a in [*figures, *actions]
        if isinstance(a, dict) and isinstance(a.get("cast_id"), str)
        and a["cast_id"]
    }


def _continue_actor_prop(scene: dict, anim: dict, previous: dict | None, narration: str) -> bool:
    """Render confirmed carryover after a brief cutaway, for the exact cast."""
    if not previous or scene.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
        return False
    if _PROP_RELEASE.search(narration):
        return False
    if not _CARRY_FORWARD.search(narration) or not _PROP_PRONOUN.search(narration):
        return False
    from . import actor_director
    mentioned = actor_director._kind(narration, actor_director.OBJ)
    if mentioned and mentioned != previous["kind"]:
        return False
    actions = anim.get("actions") or []
    walks = [a for a in actions if a.get("type") == "actor_walk"
             and a.get("cast_id") == previous["cast_id"]]
    if len(walks) != 1 or any(a.get("type") in ("actor_take", "actor_stash")
                               and a.get("cast_id") == previous["cast_id"]
                               for a in actions):
        return False
    walk = walks[0]
    if walk.get("carry") and walk.get("kind") not in (None, "bundle", previous["kind"]):
        return False
    if previous["kind"] == "lib" and not previous.get("asset_file"):
        return False
    walk.update(carry=True, kind=previous["kind"], portrait=previous.get("portrait"),
                **{k: previous[k] for k in ("asset_file", "asset_w", "asset_h")
                   if previous.get(k) is not None})
    if not _COSTUME_CHANGE.search(narration) and previous.get("look") is not None:
        walk["look"] = previous["look"]
    walk["continuity_prop"] = True
    return True


def _scene_possession_events(anim: dict, duration: float) -> list[tuple[str, dict | None]]:
    """Completed takes/walks establish custody; stashes revoke it by cast ID.

    An unrelated empty-handed gesture isn't proof of a dropped item.
    """
    actions = anim.get("actions") or []
    events = []
    relevant = sorted((a for a in actions if a.get("type") in
                       ("actor_take", "actor_stash", "actor_walk")),
                      key=lambda a: float(a.get("at", 0)))
    for a in relevant:
        cast_id = a.get("cast_id")
        if not isinstance(cast_id, str) or not cast_id:
            continue
        if a["type"] == "actor_stash":
            events.append((cast_id, None))
        elif a["type"] == "actor_take":
            if not a.get("kind") or float(a.get("at", 0)) + float(a.get("dur", 4)) > duration + .03:
                continue
            events.append((cast_id, a))
        elif a.get("carry") and a.get("kind"):
            events.append((cast_id, a))
    return events


def direct(sb: dict, durations: dict[str, float], words_by_scene: dict[str, list], mood: str, lead: float = 0.12,
           av3_on: bool | None = None, evidence_history_path: str | Path | None = None) -> tuple[dict, dict]:
    """Añade `animation` a cada escena. Devuelve (storyboard, informe). `av3_on`: capa AV3 (None = según ORYNAX_AV3)."""
    from . import av3 as av3mod
    from . import evidence_scenes, actor_director
    evidence_scenes.direct_evidence(sb, history_path=evidence_history_path)
    if av3_on is None:
        av3_on = av3mod.enabled({})
    used: dict[str, int] = {}
    prev: list[str] = []
    prev_cam = None
    possessions: dict[str, dict] = {}
    expired_owners: list[dict] = []
    authored_animation_ids = {
        sc.get("scene_id") for sc in sb.get("scenes", [])
        if isinstance(sc.get("animation"), dict) and sc["animation"].get("version")
    }
    report = {"scenes": {}, "actions_total": 0, "repeated": {}}
    for idx, sc in enumerate(sb.get("scenes", [])):
        sid = sc["scene_id"]
        dur = float(durations.get(sid) or sc.get("duration_s") or 4)
        # Si la dirección pide explícitamente letras apareciendo como máquina de escribir,
        # el mismo indicador activa el revelado visual Y las pulsaciones sincronizadas.
        if sc.get("shot_type") == "document" and (sc.get("board") or {}).get("lines"):
            instruction = " ".join((str(sc.get("visual_prompt") or ""),
                                    str(sc.get("character_action") or ""))).lower()
            if re.search(r"\b(?:typewriter typing|words? typ(?:e|es|ing) onto|letters? appear one by one|type-on effect|typed in letter by letter)\b", instruction):
                sc["board"].setdefault("type_reveal", True)
        if isinstance(sc.get("animation"), dict) and sc["animation"].get("version"):   # el storyboard manda
            sc["animation"] = sanitize(sc["animation"], dur)
            if sc.get("shot_type", "reconstruction_3d") == "reconstruction_3d":
                # Never infer custody from manually authored actor actions.
                possessions.clear()
            else:
                for cid in _age_possessions(possessions, set()):
                    expired_owners.append({"scene_id": sid, "cast_id": cid})
            continue
        try:
            anim = plan_scene(sc, words_by_scene.get(sid, []), dur, lead, mood, idx, used, prev, prev_cam)
            sc["animation"] = sanitize(anim, dur)
        except Exception as err:  # noqa: BLE001 — la escena vuelve al motor anterior
            report["scenes"][sid] = {"error": str(err)[:160]}
            possessions.clear()
            continue
        a = sc["animation"]
        prev = [x["type"] for x in a["actions"]]
        prev_cam = a.get("pattern")
        if av3_on and sc.get("shot_type", "reconstruction_3d") == "reconstruction_3d":
            try:   # AV3 sobre el plan v2; si falla, la escena conserva el plan v2
                sc["animation"] = a = av3mod.enhance(sc, a, dur, mood, idx, sb=sb, words=words_by_scene.get(sid, []), lead=lead)
            except Exception as err:  # noqa: BLE001
                report.setdefault("av3_errors", {})[sid] = str(err)[:160]
        # Source-backed 2D actors are required visual content, not an optional
        # AV3 atmospheric effect. Keep them when AV3 is OFF (the private
        # procedural Julia renderer uses that setting). Only accept explicit
        # source-checked cues; never create a generic human for empty shots.
        from .fictional_simulation import action_approved
        verified_action = (sc.get("staging") or {}).get("visual_action") or {}
        if (not av3_on and sc.get("shot_type", "reconstruction_3d") == "reconstruction_3d"
                and isinstance(verified_action, dict)
                and (verified_action.get("source_checked") is True or action_approved(sb,sc))):
            try:
                directed = actor_director.direct_scene(
                    sb, sc, a, dur, words_by_scene.get(sid, []), lead=lead)
                if directed is not None:
                    sc["animation"] = a = directed
            except Exception as err:
                report.setdefault("actor2d_errors", {})[sid] = str(err)[:180]
        if sc.get("shot_type", "reconstruction_3d") == "reconstruction_3d":
            narration = actor_director._seg_text(sb, sc) if av3_on else ""
            if av3_on:
                if _PROP_RELEASE.search(narration):
                    # A release with no reliable identified actor terminates
                    # uncertain custody instead of guessing who dropped what.
                    possessions.clear()
                for cid in _age_possessions(possessions, _visible_cast_ids(sc, a)):
                    expired_owners.append({"scene_id": sid, "cast_id": cid})
                walks = [v for v in (a.get("actions") or []) if v.get("type") == "actor_walk"
                         and isinstance(v.get("cast_id"), str)]
                if len(walks) == 1:
                    previous_prop = possessions.get(walks[0]["cast_id"])
                    if _continue_actor_prop(sc, a, previous_prop, narration):
                        report.setdefault("prop_continuity", []).append(sid)
                for cast_id, event in _scene_possession_events(a, dur):
                    if event is None:
                        possessions.pop(cast_id, None)
                    else:
                        possessions[cast_id] = {k: event[k] for k in
                            ("cast_id", "kind", "portrait", "asset_file", "asset_w",
                             "asset_h", "look") if event.get(k) is not None}
                        possessions[cast_id]["unseen"] = 0
            else:
                possessions.clear()
            a = _follow_actor_camera(a, dur, bool(sc.get("_hook")))
            a["camera"] = _safe_camera_keys(a.get("camera") or [], dur)
            sc["animation"] = a
        else:
            # Board cutaways age each owner's custody independently.
            for cid in _age_possessions(possessions, set()):
                expired_owners.append({"scene_id": sid, "cast_id": cid})
        report["scenes"][sid] = {"pattern": a.get("pattern"), "actions": [f"{x['type']}@{x['at']}s ({x.get('why')})" for x in a["actions"]],
                                 "ambient": a["ambient"], "bed": a.get("bed"),
                                 **({"atmos": [e["type"] for e in a.get("atmos", [])], "av3_sfx": sum(1 for e in a["sfx"] if e.get("av3"))} if a.get("av3") else {})}
        report["actions_total"] += len(a["actions"])
    report["authored_animation_scene_ids"] = sorted(
        x for x in authored_animation_ids if isinstance(x, str))
    report["repeated"] = {k: v for k, v in used.items() if v > 2}
    report["custody_expired"] = expired_owners
    from .shot_continuity import audit_episode
    continuity = audit_episode(sb, authored_animation_ids=authored_animation_ids)
    report["continuity"] = continuity
    return sb, report


def load_words(work_dir: Path) -> dict[str, list]:
    p = Path(work_dir) / "words.json"
    if not p.exists():
        return {}
    from .narration import combine_scene_word_rows
    return {row["scene_id"]: row["words"]
            for row in combine_scene_word_rows(json.loads(p.read_text(encoding="utf-8")))}
