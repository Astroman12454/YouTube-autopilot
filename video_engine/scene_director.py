"""Director visual automático: el propio sistema diseña cada lugar a partir del guion.

Para cada escena de reconstrucción, un modelo de texto de Gemini (cupo gratuito, UNA llamada por vídeo)
lee la frase narrada, el prompt visual, el caso y la época, y devuelve una escena compuesta:
tipo de lugar, paredes/suelo/fondo, luz, clima y piezas colocadas (muebles, vehículos, objetos, árboles…),
además de dónde están los personajes y qué hacen. El compositor (render3d/src/Composer.tsx) la dibuja
con el estilo del canal. Así ningún lugar depende de habitaciones prefabricadas.

Si no hay clave, se agota el cupo o la respuesta no es válida, el motor vuelve a los escenarios base
(scene_catalog.preflight) sin fallar.
"""
from __future__ import annotations

import json
import re
import urllib.error
import urllib.request

# Debe coincidir con las claves de FLOOR, TOP y WALL de Composer.tsx (lo comprueba un test).
FLOOR_TYPES = ["train_carriage", "city_bus", "luggage_trolley", "warehouse_rack", "hotel_luggage_cart", "hospital_bed", "privacy_screen", "filing_cabinet", "interview_table", "kitchen_sink", "waiting_seats", "table", "desk", "counter", "chair", "armchair", "sofa", "bed", "bookshelf", "cabinet", "floor_lamp", "plant",
               "tv_crt", "boxes", "crate", "barrel", "safe", "trash_can", "bench", "streetlamp", "tree", "hollow_tree", "pine", "bush", "stylized_red_stain",
               "fence", "car_sedan", "car_police", "van", "mailbox", "phone_booth", "early_public_call_box", "hydrant", "door", "rock", "tent",
               "boat", "raft", "rug", "coat_rack", "stretcher", "podium", "dummy_bed", "raincoat_raft", "ladder", "shredder",
               "file_boxes", "camera_tripod", "marquee", "vault_door", "farmhouse", "rustic_table", "stool",
               "rustic_chest", "hay_bale", "oil_lantern", "farm_mattock", "mud_tracks", "old_latch",
               "wood_cabin", "period_shopfront", "horse_cart", "gas_streetlamp", "church_pew", "cinema_seats", "diner_booth",
               "rail_tracks", "evidence_marker", "chess_table", "garage_workbench"]
TOP_TYPES = ["microscope", "document_tray", "phone", "typewriter", "desk_lamp", "papers", "cash", "bottle", "computer_crt", "cash_register", "radio",
             "ashtray", "briefcase", "spoon_tools", "dummy_head", "ledger", "headphones", "magnifier", "ransom_note",
             "sealed_envelope", "written_message_envelope", "period_diary", "cipher_sheet", "ticket_stub", "fingerprint_kit", "evidence_bag", "police_notebook"]
WALL_TYPES = ["window", "blinds", "frame", "empty_frame", "clock", "wall_shelf", "sign", "graffiti", "poster", "monitors", "mirror",
              "bars", "map_pinned", "vent_grille", "ticker_board", "two_way_mirror", "wanted_poster",
              "barn_beam", "barn_crossbeam", "shutter_window", "garage_shutter", "theater_marquee"]
FRONT_OK = {"chair", "armchair", "plant", "rock", "bush", "trash_can", "crate", "boxes", "barrel", "hydrant", "table", "rug",
            "raincoat_raft", "file_boxes", "shredder"}
WALL_STYLES = ["plain", "paneled", "brick", "stone", "wallpaper", "tiles", "concrete", "wood", "plaster"]
FLOOR_STYLES = ["wood", "tile", "carpet", "concrete", "street", "grass", "sand", "snow", "dirt"]
BACKDROPS = ["city", "suburb", "forest", "hills", "water", "desert", "none"]
LIGHTS = ["lamp", "overhead", "window", "neon", "moon", "sun", "police", "tv", "blinds", "spot"]
SHADOWS = ["soft", "hard"]
DENSITIES = ["low", "medium", "high"]
# tope de piezas por densidad (spec visual ORYNAX §5): ritmo denso → limpio → denso, nunca todo lleno
DENSITY_ITEMS = {"low": 6, "medium": 9, "high": 12}

# Luz por tónica (spec visual ORYNAX §9.2): tipo de luz, color, dureza de sombra, bruma y sesgo de paleta.
# Se usa cuando el director no concreta la luz; el color de la tónica también tiñe la escena.
MOOD_LIGHT = {
    "dread":      {"type": "lamp",     "color": "#d98a4a", "shadow": "hard", "haze": False, "tint": "#5a3a24"},
    "pursuit":    {"type": "spot",     "color": "#cfe2ff", "shadow": "hard", "haze": False, "tint": "#22384f"},
    "mystery":    {"type": "moon",     "color": "#a9c8d8", "shadow": "soft", "haze": True,  "tint": "#2c4450"},
    "noir":       {"type": "blinds",   "color": "#ffd9a0", "shadow": "hard", "haze": True,  "tint": "#3a2c1e"},
    "dark_trap":  {"type": "neon",     "color": "#5fd8ff", "shadow": "hard", "haze": False, "tint": "#1e1838"},
    "heist":      {"type": "overhead", "color": "#e8c878", "shadow": "hard", "haze": False, "tint": "#2e3a30"},
    "courtroom":  {"type": "window",   "color": "#ffe1b0", "shadow": "soft", "haze": False, "tint": "#5a4430"},
    "cold_case":  {"type": "window",   "color": "#d6dde6", "shadow": "soft", "haze": True,  "tint": "#45505c"},
    "psycho":     {"type": "spot",     "color": "#d8f0a0", "shadow": "hard", "haze": False, "tint": "#2c3420"},
    "conspiracy": {"type": "lamp",     "color": "#b8e0c8", "shadow": "hard", "haze": False, "tint": "#1e3430"},
}
POSES = ["stand", "sit", "point", "phone"]
CAMERAS = ["dolly_in", "close_up", "pan_left", "pan_right", "wide", "static"]

STYLE_GUIDE = """You are the art director of an illustrated true-crime Shorts channel (flat 2D ink illustration,
muted period palette, dramatic light, no gore, no real logos, no readable text, no faces in detail).
For EACH scene below, design the place where the narrated sentence happens, using ONLY these building blocks.
Be specific to the era and the story (a 1971 airport, a 1990 museum, a 2005 suburban kitchen...).
Every frame must say WHERE, WHEN, WHAT is happening and WHY it belongs to THIS case; a viewer must read it in
under one second. Detail is never decoration: each item must signal the period, the place, a profession, the
crime type or the mood (no random plants, lamps or bookshelves). Give every historical scene at least 3 era cues.
First write a short "brief" for the scene, then build it.

DENSITY gives the episode rhythm: "low" (4–6 items: a strong object or dramatic moment), "medium" (default, 7–9
items: one key subject, 4–7 supporting props), "high" (10–12 items, sparingly: offices, vaults, newsrooms, city
streets). Never two "high" scenes in a row; alternate person / object / location scenes.

LIGHT is the main tool to tell scenes apart. The episode mood is "{{mood}}": {{mood_hint}}. Choose a light type,
a light colour (hex), shadow "soft" or "hard" and haze true/false for each scene, varied but within that mood.
Keep one continuity anchor across the episode (a palette bias and 1–2 recurring props).
Use train_carriage and city_bus as stationary contextual illustrations; do not request their boarding or driving animation.
Every bright window/lamplight/neon/television/police flash must match an actual present window or light-emitting prop at its x-position; otherwise use natural day/moon ambient light. Never choose a spotlight just because the mood is mysterious. No invented rays, police sirens or decorative lamps.


Use the number of items that matches the density:
interiors need at least 2 wall items and at least 2 large pieces of furniture; exteriors need a backdrop
(never 'none') and at least 3 objects (vehicles, trees, fences, lamps...). Keep every item between x 0.12 and 0.88,
put large pieces left and right of centre (x≈0.2 and x≈0.8) so the centre stays free for characters, and use 'front'
for 0–1 items that frame the shot. Prefer scale 1.0–1.4 for main pieces so the frame feels full. Hex colours must fit the era and mood. Never depict violence, weapons in use or bodies. Do not add religious symbols, flags or police cars unless the sentence is about them.

Allowed values:
- kind: interior | exterior;  time: day | dusk | night;  weather: clear | rain | snow | fog
- wall.style (interior): {walls};  floor.style: {floors};  backdrop (exterior): {backdrops}
- light.type: {lights}  (light.x 0–1 = where the light comes from; blinds = slatted window light, spot = hard cone)
- light.shadow: soft | hard;  light.haze: true | false;  tint: palette bias hex for the scene;  density: low | medium | high
- floor items (layer back|mid|front): {floor_types}
- tabletop items (layer mid, placed on the nearest table/desk/counter automatically): {top_types}
- wall items (layer wall, y 0 top–1 bottom, interiors only): {wall_types}
- characters: only cast_ids listed for the case; pose: {poses}; x from -1.6 (left) to 1.6 (right); z from -0.5 (far) to 0.6 (near);
  optional walk_to [x, z]. Leave 'figures' empty if nobody should be visible. Non-convicted people and witnesses stay as they are in the cast.
- camera: {cameras}

Return ONLY JSON: {{"episode": {{"palette_bias": "#rrggbb", "recurring_props": ["..."], "continuity_anchors": ["..."]}},
"scenes": [{{"scene_id": "...", "camera": "...",
"brief": {{"era": "1931", "location_type": "...", "time_of_day": "...", "weather": "...", "primary_subject": "...",
"key_props": ["..."], "forbidden_props": ["..."], "framing": "...", "lighting_setup": "...", "palette_hint": "...",
"density": "medium", "historical_cues": ["...", "...", "..."], "continuity_anchors": ["..."]}},
"spec": {{"kind": "...", "time": "...", "weather": "...", "density": "medium", "tint": "#rrggbb",
"wall": {{"style": "...", "color": "#rrggbb"}}, "floor": {{"style": "...", "color": "#rrggbb"}}, "backdrop": "...",
"light": {{"type": "...", "x": 0.5, "color": "#rrggbb", "shadow": "hard", "haze": false}}, "items": [{{"type": "...", "layer": "...", "x": 0.3, "y": 0.4, "scale": 1.0, "color": "#rrggbb", "flip": false}}]}},
"figures": [{{"cast_id": "...", "x": 0.0, "z": 0.2, "pose": "stand", "walk_to": null}}]}}]}}
""".format(walls=", ".join(WALL_STYLES), floors=", ".join(FLOOR_STYLES), backdrops=", ".join(BACKDROPS),
           lights=", ".join(LIGHTS), floor_types=", ".join(FLOOR_TYPES), top_types=", ".join(TOP_TYPES),
           wall_types=", ".join(WALL_TYPES), poses=", ".join(POSES), cameras=", ".join(CAMERAS))

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")

MOOD_HINTS = {
    "dread": "low key, strong shadows, dirty amber and red-brown accents, dark backgrounds",
    "pursuit": "crisp contrast, cool palette, strong directional light, urgency",
    "mystery": "moonlight, haze or fog, muted cyan-grey, partial concealment, soft shadows",
    "noir": "hard contrast, warm practical lamps against deep blacks, window-blind shadows, desaturated warm palette",
    "dark_trap": "modern urban dark palette with a subtle neon or cool accent",
    "heist": "night urban light, muted gold, green and grey, wealth against threat",
    "courtroom": "restrained, official, warm neutral interiors, clean readable composition",
    "cold_case": "subdued, slightly desaturated, reflective, archival memory feel",
    "psycho": "harsh uneven shadows, uncomfortable framing, sickly accents",
    "conspiracy": "secretive interiors, desk lamps, maps and documents, cool-to-neutral intelligence tone",
}
BRIEF_TEXT = ["era", "location_type", "time_of_day", "weather", "primary_subject", "framing", "lighting_setup", "palette_hint"]
BRIEF_LISTS = ["key_props", "forbidden_props", "historical_cues", "continuity_anchors"]


def sanitize_brief(brief) -> dict:
    """Ficha de dirección de la escena (spec visual §14). Solo texto corto; no se dibuja, guía la ilustración."""
    if not isinstance(brief, dict):
        return {}
    out = {}
    for k in BRIEF_TEXT:
        v = brief.get(k)
        if isinstance(v, (str, int, float)) and str(v).strip():
            out[k] = str(v).strip()[:120]
    for k in BRIEF_LISTS:
        v = brief.get(k)
        if isinstance(v, list):
            vals = [str(x).strip()[:60] for x in v if isinstance(x, (str, int, float)) and str(x).strip()]
            if vals:
                out[k] = vals[:6]
    if brief.get("density") in DENSITIES:
        out["density"] = brief["density"]
    return out


def apply_rhythm(specs: list[dict]) -> list[str]:
    """Nunca dos escenas densas seguidas, y si todas tienen la misma densidad, se alterna (spec §5)."""
    notes = []
    for a, b in zip(specs, specs[1:]):
        if a.get("density") == "high" and b.get("density") == "high":
            b["density"] = "medium"
            b["items"] = b["items"][:DENSITY_ITEMS["medium"]]
            notes.append("ritmo: dos escenas densas seguidas → la segunda pasa a media")
    if len(specs) >= 4 and len({s.get("density") for s in specs}) == 1:
        for i, sp in enumerate(specs):
            if i % 3 == 2:
                sp["density"] = "low"
                keep = [it for it in sp["items"] if it["layer"] != "front"][:DENSITY_ITEMS["low"]]
                sp["items"] = keep
        notes.append("ritmo: todas las escenas con la misma densidad → una de cada tres pasa a baja")
    return notes


def _clamp(v, lo, hi, default):
    try:
        return max(lo, min(hi, float(v)))
    except (TypeError, ValueError):
        return default


def sanitize_spec(spec: dict, mood: str | None = None, forbidden: list[str] | None = None) -> dict | None:
    """Deja solo valores que el compositor sabe dibujar. Devuelve None si la escena quedaría vacía.
    `mood` completa la luz que falte (MOOD_LIGHT); `forbidden` quita piezas que la ficha prohíbe."""
    if not isinstance(spec, dict):
        return None
    banned = {str(f).strip().lower().replace(" ", "_") for f in (forbidden or [])}
    kind = spec.get("kind") if spec.get("kind") in ("interior", "exterior") else "interior"
    out = {"kind": kind,
           "time": spec.get("time") if spec.get("time") in ("day", "dusk", "night") else "night",
           "weather": spec.get("weather") if spec.get("weather") in ("clear", "rain", "snow", "fog") else "clear",
           "items": []}
    for key, styles in (("wall", WALL_STYLES), ("floor", FLOOR_STYLES)):
        v = spec.get(key) or {}
        if isinstance(v, dict) and v.get("style") in styles:
            out[key] = {"style": v["style"], "color": v.get("color") if HEX.match(str(v.get("color", ""))) else "#6e6658"}
    out["backdrop"] = spec.get("backdrop") if spec.get("backdrop") in BACKDROPS else ("city" if kind == "exterior" else "none")
    li = spec.get("light") or {}
    if isinstance(li, dict) and li.get("type") in LIGHTS:
        out["light"] = {"type": li["type"], "x": _clamp(li.get("x"), 0, 1, 0.5)}
        if HEX.match(str(li.get("color", ""))):
            out["light"]["color"] = li["color"]
        if li.get("shadow") in SHADOWS:
            out["light"]["shadow"] = li["shadow"]
        if isinstance(li.get("haze"), bool):
            out["light"]["haze"] = li["haze"]
    density = spec.get("density") if spec.get("density") in DENSITIES else "medium"
    out["density"] = density
    if HEX.match(str(spec.get("tint", ""))):
        out["tint"] = spec["tint"]
    for it in (spec.get("items") or [])[:DENSITY_ITEMS[density]]:
        if not isinstance(it, dict):
            continue
        t, layer = it.get("type"), it.get("layer")
        if t in banned:
            continue
        if t in WALL_TYPES:
            if kind == "exterior":
                continue
            layer = "wall"
        elif t in TOP_TYPES:
            layer = "mid"
        elif t in FLOOR_TYPES:
            layer = layer if layer in ("back", "mid", "front") else "mid"
            if layer == "front" and t not in FRONT_OK:
                layer = "mid"   # en primer plano solo objetos bajos: lo grande taparía la escena
        else:
            continue
        item = {"type": t, "layer": layer, "x": _clamp(it.get("x"), 0, 1, 0.5), "scale": _clamp(it.get("scale"), 0.5, 1.8, 1.0),
                "flip": bool(it.get("flip"))}
        if t == "graffiti":
            inscription = it.get("text")
            if not isinstance(inscription, str) or not inscription.strip():
                continue
            item["text"] = "\n".join(line[:42] for line in inscription.strip().splitlines()[:4])
        if layer == "wall":
            item["y"] = _clamp(it.get("y"), 0, 1, 0.45)
        if HEX.match(str(it.get("color", ""))):
            item["color"] = it["color"]
        out["items"].append(item)
    if sum(1 for i in out["items"] if i["layer"] != "front") < 2:
        return None
    return mood_light(enrich(out), mood)


def _lum(hex_: str) -> float:
    n = int(hex_[1:], 16)
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255


def _lift(hex_: str, target: float) -> str:
    k = target / max(_lum(hex_), 0.01)
    n = int(hex_[1:], 16)
    return "#" + "".join(f"{min(255, round(((n >> sh) & 255) * k + 12)):02x}" for sh in (16, 8, 0))


def readable(spec: dict) -> dict:
    """Legibilidad primero (spec §4.1): paredes casi negras se aclaran, la sombra dura no se apila sobre un
    fondo ya oscuro y los focos apuntan a la zona del sujeto, no al borde."""
    for key in ("wall", "floor"):
        v = spec.get(key)
        if isinstance(v, dict) and HEX.match(str(v.get("color", ""))) and _lum(v["color"]) < 0.12:
            v["color"] = _lift(v["color"], 0.16)
    li = spec.get("light") or {}
    wall = (spec.get("wall") or {}).get("color", "")
    if li.get("shadow") == "hard" and spec.get("kind") == "interior" and HEX.match(str(wall)) and _lum(wall) < 0.25:
        li["shadow"] = "soft"
    if li.get("type") in ("spot", "overhead"):
        li["x"] = round(max(0.3, min(0.7, li.get("x", 0.5))), 3)
    return spec


def mood_light(spec: dict, mood: str | None) -> dict:
    """Completa la luz con la tónica del episodio sin pisar lo que el director haya decidido."""
    m = MOOD_LIGHT.get(mood or "")
    if not m:
        return readable(spec)
    li = spec.setdefault("light", {"type": "ambient", "x": .5})
    if li.get("type") == "ambient":
        # Color grade can establish dread without fabricating a spotlight.
        li["shadow"], li["haze"] = "soft", False
    else:
        if li.get("type") not in ("moon", "neon", "tv", "police") or li.get("type") == m["type"]:
            li.setdefault("color", m["color"])   # luna, neón, tele y sirena conservan su color propio
        li.setdefault("shadow", m["shadow"])
        li.setdefault("haze", m["haze"] or spec.get("weather") == "fog")
    spec.setdefault("tint", m["tint"])
    return readable(spec)


def enrich(spec: dict) -> dict:
    """Garantiza un encuadre lleno aunque el modelo se quede corto (determinista, sin llamadas)."""
    items = spec["items"]
    for it in items:  # nada pegado al borde: con el zoom de cámara se cortaría
        it["x"] = round(max(0.12, min(0.88, it["x"])), 3)
    night = spec["time"] == "night"
    if spec["kind"] == "interior":
        walls = [i for i in items if i["layer"] == "wall"]
        free = [x for x in (0.22, 0.78, 0.5) if all(abs(x - w["x"]) > 0.22 for w in walls)]
        adds = ["window", "frame", "clock"]
        while len(walls) < 2 and free:
            add = {"type": adds[len(walls) % 3], "layer": "wall", "x": free.pop(0), "y": 0.35, "scale": 1.0, "flip": False}
            items.append(add)
            walls.append(add)
        if not any(i["type"] in ("table", "desk", "counter", "sofa", "bed", "cabinet", "bookshelf") for i in items):
            items.append({"type": "cabinet", "layer": "back", "x": 0.15, "scale": 1.0, "flip": False})
        # Choose a light that can be traced to a real drawn fixture;
        # mood alone is not permission to invent an off-screen lamp.
        if "light" not in spec:
            fixture = next((it for it in items if it["type"] in ("floor_lamp", "desk_lamp", "oil_lantern")), None)
            window = next((it for it in items if it["layer"] == "wall"
                           and it["type"] in ("window", "shutter_window", "blinds")), None)
            source = fixture or window
            spec["light"] = {"type": ("lamp" if fixture else "window" if window else "ambient"),
                              "x": source["x"] if source else .5, "shadow": "soft", "haze": False}
    else:
        if spec.get("backdrop") in (None, "none"):
            spec["backdrop"] = "city" if any(i["type"] in ("car_sedan", "car_police", "van", "streetlamp", "hydrant",
                                                             "phone_booth", "mailbox") for i in items) else "forest"
        if sum(1 for i in items if i["layer"] in ("back", "mid")) < 3:
            items.append({"type": "streetlamp" if spec["backdrop"] in ("city", "suburb") else "pine",
                          "layer": "back", "x": 0.85, "scale": 1.0, "flip": False})
            items.append({"type": "bush" if spec["backdrop"] != "city" else "trash_can",
                          "layer": "back", "x": 0.18, "scale": 1.0, "flip": False})
        # The visible sky is a physically grounded source on exterior sets.
        # A practical lamp is used only when it actually appears in the scene.
        spec.setdefault("light", {"type": "moon" if night else "sun", "x": .8,
                                  "shadow": "soft", "haze": False})
    return spec


def sanitize_figures(figs, cast_ids: set[str]) -> list[dict]:
    out = []
    for f in (figs or [])[:4]:
        if not isinstance(f, dict) or f.get("cast_id") not in cast_ids:
            continue
        g = {"cast_id": f["cast_id"], "start": [_clamp(f.get("x"), -1.6, 1.6, 0.0), _clamp(f.get("z"), -0.5, 0.6, 0.2)]}
        if f.get("pose") in POSES:
            g["pose"] = f["pose"]
        w = f.get("walk_to")
        if isinstance(w, list) and len(w) == 2:
            g["path"] = [g["start"], [_clamp(w[0], -1.6, 1.6, 0.0), _clamp(w[1], -0.5, 0.6, 0.2)]]
        out.append(g)
    return out


def keeps_own_set(scene: dict) -> bool:
    """Escenas que el director visual NO recompone: decorado fijado (spec_locked), insertos y escenas con props del caso."""
    st = scene.get("staging") or {}
    return bool(st.get("spec_locked") or st.get("setting") == "insert" or st.get("props"))


def episode_mood(sb: dict) -> str:
    try:
        from .music import pick_mood
        return pick_mood(sb)
    except Exception:  # noqa: BLE001 — la música no debe tumbar al director
        return (sb.get("style") or {}).get("music") or "dread"


def build_prompt(sb: dict) -> str:
    case = sb.get("case") or {}
    mood = episode_mood(sb)
    cast = [{"cast_id": c.get("cast_id"), "role": c.get("role") or c.get("display_name"), "representation": c.get("representation")}
            for c in sb.get("cast", [])]
    segs = {}
    for g in (sb.get("narration") or {}).get("segments", []):
        segs.setdefault(g.get("scene_id"), []).append(g.get("text", ""))
    scenes = []
    for s in sb.get("scenes", []):
        if s.get("shot_type", "reconstruction_3d") != "reconstruction_3d" or keeps_own_set(s):
            continue
        scenes.append({"scene_id": s["scene_id"], "narration": " ".join(segs.get(s["scene_id"], [])),
                       "visual_prompt": s.get("visual_prompt", "")[:400],
                       "suggested_place": (s.get("staging") or {}).get("setting"),
                       "lower_third": s.get("lower_third")})
    ctx = {"case_title": case.get("title"), "place": case.get("jurisdiction"), "date": case.get("event_date"),
           "cast": cast, "scenes": scenes}
    from .visual_kits import kits_prompt
    guide = STYLE_GUIDE.replace("{mood}", mood).replace("{mood_hint}", MOOD_HINTS.get(mood, MOOD_HINTS["dread"]))
    return guide + "\n" + kits_prompt(sb) + "\n\nCASE AND SCENES:\n" + json.dumps(ctx, ensure_ascii=False)


def _text_models() -> list[str]:
    from .diagnose import list_models
    names = []
    for m in list_models():
        n = m["name"].removeprefix("models/")
        if "generateContent" not in m.get("supportedGenerationMethods", []):
            continue
        if "flash" not in n or any(k in n for k in ("tts", "image", "live", "audio", "embed", "veo", "thinking", "exp")):
            continue
        names.append(n)
    # primero los no-lite (mejor criterio visual), y dentro de cada grupo las versiones más altas
    return sorted(names, key=lambda n: ("lite" in n, [-int(x) for x in re.findall(r"\d+", n)][:2]))


def _call(model: str, prompt: str, key: str) -> str:
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.7, "responseMimeType": "application/json"}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(), method="POST",
        headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.load(resp)
    return data["candidates"][0]["content"]["parts"][0]["text"]


def direct(sb: dict, log=None, models: list[str] | None = None) -> tuple[dict, list[str]]:
    """Devuelve (storyboard con escenas compuestas, notas). Nunca lanza excepciones."""
    import copy
    from .config import secret
    notes: list[str] = []
    sb = copy.deepcopy(sb)
    # escenas con decorado fijado a mano (staging.spec_locked): el guion ya define los objetos clave del caso
    # (p. ej. la balsa de impermeables de Alcatraz) y el director no debe sustituirlos por piezas genéricas
    # También se respetan los insertos y las escenas con props colocados a mano (traje manchado, botella, escalera…):
    # en los renders del 20/11 el director los sustituía por oficinas genéricas y se perdía el objeto de la historia.
    targets = [s for s in sb.get("scenes", []) if s.get("shot_type", "reconstruction_3d") == "reconstruction_3d"
               and not keeps_own_set(s)]
    if not targets:
        return sb, notes
    key = secret("GEMINI_API_KEY", required=False)
    if not key:
        return sb, ["director visual: sin GEMINI_API_KEY → escenarios base"]
    prompt = build_prompt(sb)
    try:
        candidates = models or _text_models()
    except Exception as err:  # noqa: BLE001
        return sb, [f"director visual: no se pudieron listar modelos ({str(err)[:120]}) → escenarios base"]
    raw, used = None, None
    for m in candidates[:4]:
        try:
            raw = _call(m, prompt, key)
            used = m
            break
        except urllib.error.HTTPError as err:
            notes.append(f"director visual: {m} → HTTP {err.code}")
        except Exception as err:  # noqa: BLE001
            notes.append(f"director visual: {m} → {type(err).__name__}")
    if raw is None:
        return sb, notes + ["director visual: sin respuesta → escenarios base"]
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", raw, re.S)
        try:
            data = json.loads(m.group(0)) if m else {}
        except json.JSONDecodeError:
            data = {}
    if not isinstance(data, dict):
        data = {}
    by_id = {d.get("scene_id"): d for d in (data.get("scenes") or []) if isinstance(d, dict)}
    cast_ids = {c.get("cast_id") for c in sb.get("cast", [])}
    mood = episode_mood(sb)
    ep = data.get("episode") if isinstance(data.get("episode"), dict) else {}
    anchors = sanitize_brief({"continuity_anchors": (ep.get("continuity_anchors") or []) + (ep.get("recurring_props") or [])})
    if anchors or HEX.match(str(ep.get("palette_bias", ""))):
        sb.setdefault("style", {})["episode_anchors"] = {**anchors, **({"palette_bias": ep["palette_bias"]}
                                                                      if HEX.match(str(ep.get("palette_bias", ""))) else {})}
    from . import visual_kits as vk
    from . import historical_sets as hs
    historical_reports = []
    historical_specs = []
    catalog = set(FLOOR_TYPES) | set(TOP_TYPES) | set(WALL_TYPES)
    fallbacks: list[dict] = []
    qa_input = []
    done = 0
    composed = []
    for s in targets:
        d = by_id.get(s["scene_id"])
        brief = sanitize_brief((d or {}).get("brief"))
        raw_spec = (d or {}).get("spec")
        if isinstance(raw_spec, dict) and brief.get("density") and raw_spec.get("density") not in DENSITIES:
            raw_spec["density"] = brief["density"]
        spec = sanitize_spec(raw_spec, mood, brief.get("forbidden_props"))
        if spec and isinstance(raw_spec, dict):
            unknown = sorted({str(i.get("type")) for i in raw_spec.get("items") or [] if isinstance(i, dict)
                              and i.get("type") not in catalog})
            for u in unknown[:4]:   # §16: lo que el director pidió y el compositor no sabe dibujar
                fallbacks.append({"scene_id": s["scene_id"], "missing": u, "replacement": None,
                                  "meaning_changed": False, "severity": "low"})
            era = vk.era_of(sb, brief)
            if era:
                fallbacks += vk.remove_anachronisms(s["scene_id"], spec, era[2], era[0])
            fallbacks += vk.category_swaps(s["scene_id"], spec, vk.case_category(sb))
            fallbacks += vk.protect_meaning(s["scene_id"], spec, brief, catalog)
            spec, h_report = hs.audit(
                spec, brief, scene_id=s["scene_id"],
                setting=(s.get("staging") or {}).get("setting"),
                event_date=(sb.get("case") or {}).get("event_date"))
            historical_reports.append(h_report)
            historical_specs.append(spec)
        if not spec:
            notes.append(f"{s['scene_id']}: el director no dio una escena válida → escenario base")
            continue
        st = s.setdefault("staging", {})
        st["base_setting"] = st.get("setting")
        st["setting"] = "generated"
        st["spec"] = spec
        if brief:
            st["brief"] = brief
        composed.append(spec)
        qa_input.append((s["scene_id"], spec, brief, st.get("figures") or []))
        figs = sanitize_figures(d.get("figures"), cast_ids)
        if figs and not st.get("figures"):
            st["figures"] = figs
        elif figs and st.get("figures"):
            # el guion manda en quién aparece; el director solo aporta poses si faltan
            poses = {f["cast_id"]: f.get("pose") for f in figs}
            for f in st["figures"]:
                if not f.get("pose") and poses.get(f.get("cast_id")):
                    f["pose"] = poses[f["cast_id"]]
        if d.get("camera") in CAMERAS and st.get("camera", "dolly_in") == "dolly_in":
            st["camera"] = d["camera"]
        if st.get("camera") == "close_up" and not st.get("figures"):
            st["camera"] = "dolly_in"  # sin personajes, un primer plano encuadraría una pared vacía
        done += 1
    notes.extend(apply_rhythm(composed))
    qa = vk.visual_qa(qa_input)
    historical_qa = hs.episode_qa(historical_reports, historical_specs)
    sb["director_report"] = {"historical": {"scenes": historical_reports, "qa": historical_qa},
                             "category": vk.case_category(sb), "era": (vk.era_of(sb) or [None])[0],
                             "fallbacks": fallbacks, "qa": qa}
    historical_flags = [w for h in historical_reports for w in h["warnings"]]
    high = ([f for f in fallbacks if f["severity"] == "high"]
            + [q for q in qa if q["severity"] == "high"])
    historical_high = [w for w in historical_flags if w["severity"] == "high"]
    for f in high:   # §16: impacto alto → se señala para posible nuevo render
        notes.append(f"⚠ {f['scene_id']}: falta '{f.get('missing')}' sin pieza equivalente — revisar la escena")
    for h in historical_reports:
        for w in h["warnings"]:
            if w["severity"] == "high":
                notes.append(f"⚠ {h['scene_id']}: coherencia histórica — {w['code']}: {w['detail']}")
    if fallbacks or qa or historical_flags or historical_qa:
        notes.append(f"revisión visual: {len(fallbacks)} sustituciones, {len(qa)} avisos de QA, "
                     f"{len(historical_flags) + len(historical_qa)} alertas históricas, "
                     f"{len(high) + len(historical_high)} de impacto alto")
    notes.append(f"director visual ({used}): {done}/{len(targets)} escenas compuestas · tónica {mood}")
    if log:
        log.log("scene_director", model=used, composed=done, total=len(targets))
    return sb, notes
