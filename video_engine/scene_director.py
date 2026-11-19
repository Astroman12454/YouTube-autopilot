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
FLOOR_TYPES = ["table", "desk", "counter", "chair", "armchair", "sofa", "bed", "bookshelf", "cabinet", "floor_lamp", "plant",
               "tv_crt", "boxes", "crate", "barrel", "safe", "trash_can", "bench", "streetlamp", "tree", "pine", "bush",
               "fence", "car_sedan", "car_police", "van", "mailbox", "phone_booth", "hydrant", "door", "rock", "tent",
               "boat", "raft", "rug", "coat_rack", "stretcher", "podium"]
TOP_TYPES = ["phone", "typewriter", "desk_lamp", "papers", "cash", "bottle", "computer_crt", "cash_register", "radio",
             "ashtray", "briefcase"]
WALL_TYPES = ["window", "blinds", "frame", "empty_frame", "clock", "wall_shelf", "sign", "poster", "monitors", "mirror",
              "bars", "map_pinned"]
FRONT_OK = {"chair", "armchair", "plant", "rock", "bush", "trash_can", "crate", "boxes", "barrel", "hydrant", "table", "rug"}
WALL_STYLES = ["plain", "paneled", "brick", "stone", "wallpaper", "tiles", "concrete"]
FLOOR_STYLES = ["wood", "tile", "carpet", "concrete", "street", "grass", "sand", "snow", "dirt"]
BACKDROPS = ["city", "suburb", "forest", "hills", "water", "desert", "none"]
LIGHTS = ["lamp", "overhead", "window", "neon", "moon", "sun", "police", "tv"]
POSES = ["stand", "sit", "point", "phone"]
CAMERAS = ["dolly_in", "close_up", "pan_left", "pan_right", "wide", "static"]

STYLE_GUIDE = """You are the art director of an illustrated true-crime Shorts channel (flat 2D ink illustration,
muted period palette, dramatic light, no gore, no real logos, no readable text, no faces in detail).
For EACH scene below, design the place where the narrated sentence happens, using ONLY these building blocks.
Be specific to the era and the story (a 1971 airport, a 1990 museum, a 2005 suburban kitchen...). Use 7–11 items
per scene: interiors need at least 2 wall items and at least 2 large pieces of furniture; exteriors need a backdrop
(never 'none') and at least 3 objects (vehicles, trees, fences, lamps...). Keep every item between x 0.12 and 0.88,
put large pieces left and right of centre (x≈0.2 and x≈0.8) so the centre stays free for characters, and use 'front'
for 0–1 items that frame the shot. Prefer scale 1.0–1.4 for main pieces so the frame feels full. Hex colours must fit the era and mood. Never depict violence, weapons in use or bodies. Do not add religious symbols, flags or police cars unless the sentence is about them.

Allowed values:
- kind: interior | exterior;  time: day | dusk | night;  weather: clear | rain | snow | fog
- wall.style (interior): {walls};  floor.style: {floors};  backdrop (exterior): {backdrops}
- light.type: {lights}  (light.x 0–1 = where the light comes from)
- floor items (layer back|mid|front): {floor_types}
- tabletop items (layer mid, placed on the nearest table/desk/counter automatically): {top_types}
- wall items (layer wall, y 0 top–1 bottom, interiors only): {wall_types}
- characters: only cast_ids listed for the case; pose: {poses}; x from -1.6 (left) to 1.6 (right); z from -0.5 (far) to 0.6 (near);
  optional walk_to [x, z]. Leave 'figures' empty if nobody should be visible. Non-convicted people and witnesses stay as they are in the cast.
- camera: {cameras}

Return ONLY JSON: {{"scenes": [{{"scene_id": "...", "camera": "...", "spec": {{"kind": "...", "time": "...", "weather": "...",
"wall": {{"style": "...", "color": "#rrggbb"}}, "floor": {{"style": "...", "color": "#rrggbb"}}, "backdrop": "...",
"light": {{"type": "...", "x": 0.5}}, "items": [{{"type": "...", "layer": "...", "x": 0.3, "y": 0.4, "scale": 1.0, "color": "#rrggbb", "flip": false}}]}},
"figures": [{{"cast_id": "...", "x": 0.0, "z": 0.2, "pose": "stand", "walk_to": null}}]}}]}}
""".format(walls=", ".join(WALL_STYLES), floors=", ".join(FLOOR_STYLES), backdrops=", ".join(BACKDROPS),
           lights=", ".join(LIGHTS), floor_types=", ".join(FLOOR_TYPES), top_types=", ".join(TOP_TYPES),
           wall_types=", ".join(WALL_TYPES), poses=", ".join(POSES), cameras=", ".join(CAMERAS))

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _clamp(v, lo, hi, default):
    try:
        return max(lo, min(hi, float(v)))
    except (TypeError, ValueError):
        return default


def sanitize_spec(spec: dict) -> dict | None:
    """Deja solo valores que el compositor sabe dibujar. Devuelve None si la escena quedaría vacía."""
    if not isinstance(spec, dict):
        return None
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
    for it in (spec.get("items") or [])[:12]:
        if not isinstance(it, dict):
            continue
        t, layer = it.get("type"), it.get("layer")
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
        if layer == "wall":
            item["y"] = _clamp(it.get("y"), 0, 1, 0.45)
        if HEX.match(str(it.get("color", ""))):
            item["color"] = it["color"]
        out["items"].append(item)
    if sum(1 for i in out["items"] if i["layer"] != "front") < 2:
        return None
    return enrich(out)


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
        spec.setdefault("light", {"type": "lamp" if night else "window", "x": 0.7})
    else:
        if spec.get("backdrop") in (None, "none"):
            spec["backdrop"] = "city" if any(i["type"] in ("car_sedan", "car_police", "van", "streetlamp", "hydrant",
                                                             "phone_booth", "mailbox") for i in items) else "forest"
        if sum(1 for i in items if i["layer"] in ("back", "mid")) < 3:
            items.append({"type": "streetlamp" if spec["backdrop"] in ("city", "suburb") else "pine",
                          "layer": "back", "x": 0.85, "scale": 1.0, "flip": False})
            items.append({"type": "bush" if spec["backdrop"] != "city" else "trash_can",
                          "layer": "back", "x": 0.18, "scale": 1.0, "flip": False})
        spec.setdefault("light", {"type": "moon" if night else "sun", "x": 0.8})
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


def build_prompt(sb: dict) -> str:
    case = sb.get("case") or {}
    cast = [{"cast_id": c.get("cast_id"), "role": c.get("role") or c.get("display_name"), "representation": c.get("representation")}
            for c in sb.get("cast", [])]
    segs = {}
    for g in (sb.get("narration") or {}).get("segments", []):
        segs.setdefault(g.get("scene_id"), []).append(g.get("text", ""))
    scenes = []
    for s in sb.get("scenes", []):
        if s.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
            continue
        scenes.append({"scene_id": s["scene_id"], "narration": " ".join(segs.get(s["scene_id"], [])),
                       "visual_prompt": s.get("visual_prompt", "")[:400],
                       "suggested_place": (s.get("staging") or {}).get("setting"),
                       "lower_third": s.get("lower_third")})
    ctx = {"case_title": case.get("title"), "place": case.get("jurisdiction"), "date": case.get("event_date"),
           "cast": cast, "scenes": scenes}
    return STYLE_GUIDE + "\n\nCASE AND SCENES:\n" + json.dumps(ctx, ensure_ascii=False)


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
    targets = [s for s in sb.get("scenes", []) if s.get("shot_type", "reconstruction_3d") == "reconstruction_3d"]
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
    by_id = {d.get("scene_id"): d for d in (data.get("scenes") or []) if isinstance(d, dict)}
    cast_ids = {c.get("cast_id") for c in sb.get("cast", [])}
    done = 0
    for s in targets:
        d = by_id.get(s["scene_id"])
        spec = sanitize_spec((d or {}).get("spec"))
        if not spec:
            notes.append(f"{s['scene_id']}: el director no dio una escena válida → escenario base")
            continue
        st = s.setdefault("staging", {})
        st["base_setting"] = st.get("setting")
        st["setting"] = "generated"
        st["spec"] = spec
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
    notes.append(f"director visual ({used}): {done}/{len(targets)} escenas compuestas")
    if log:
        log.log("scene_director", model=used, composed=done, total=len(targets))
    return sb, notes
