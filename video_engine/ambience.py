"""Animación ambiental independiente: elige qué efectos vivos lleva cada plano 2D y dónde (render3d/src/Ambience2D.tsx).

Decide por escenario (geometría real del decorado: ventanas, lámparas, haces de luz, agua, carretera), época,
iluminación, mood y narración. Reglas:
  - solo efectos con sentido: la lluvia de un interior cae en la VENTANA, el polvo flota en el HAZ de luz, la
    interferencia vive en la PANTALLA… Si no se conoce la región de algo (p. ej. dónde está la tele), no se inventa;
  - nada de anacronismos: sin faros antes de 1910, sin televisores antes de 1940, fluorescentes solo desde 1950;
  - poco y bien: como mucho 3 efectos por plano y un solo fenómeno meteorológico;
  - no duplica lo que la escena ya trae (`animation.ambient` del director de animación).
`select(scene, mood)` devuelve la lista de efectos con depth/intensity/speed/dir/region (normalizados 0–1).
"""
from __future__ import annotations

import re

MAX_FX = 3
FLOOR = 1390 / 1920

# Geometría de cada decorado (regiones [x, y, w, h] normalizadas, medidas en tools/asset_factory/backgrounds.py y Scene2D).
P = {
    # biblioteca ORYNAX
    "lib:interrogation_room": {"kind": "in", "lamp": [0.27, 0.17, 0.46, 0.6], "tense": True},
    "lib:police_office_classic": {"kind": "in", "window": [0.083, 0.19, 0.278, 0.198], "lamp": [0.12, 0.15, 0.32, 0.55]},
    "lib:police_office_modern": {"kind": "in", "window": [0.056, 0.25, 0.24, 0.167], "fluo": True},
    "lib:detective_office": {"kind": "in", "window": [0.074, 0.198, 0.315, 0.24], "noir": True, "beam": [0.07, 0.22, 0.72, 0.47]},
    "lib:prison_cell": {"kind": "in", "beam": [0.6, 0.0, 0.35, 0.72], "fluo": True},
    "lib:prison_corridor_tiers": {"kind": "in", "beam": [0.27, 0.0, 0.46, 0.75], "fluo": True},
    "lib:prison_yard": {"kind": "out", "day": True, "sky": [0, 0, 1, 0.47]},
    "lib:living_room": {"kind": "in", "window": [0.352, 0.219, 0.296, 0.198], "home": True},
    "lib:kitchen": {"kind": "in", "window": [0.667, 0.198, 0.259, 0.167], "home": True},
    "lib:bedroom_motel": {"kind": "in", "window": [0.519, 0.219, 0.278, 0.1875], "home": True, "neon": True},
    "lib:basement": {"kind": "in", "lamp": [0.45, 0.13, 0.4, 0.6]},
    "lib:bank_lobby": {"kind": "in", "beam": [0.05, 0.15, 0.9, 0.55]},
    "lib:museum_hall": {"kind": "in", "beam": [0.13, 0.135, 0.25, 0.33]},
    "lib:courtroom_hall": {"kind": "in", "beam": [0.2, 0.2, 0.6, 0.5]},
    "lib:archive_room": {"kind": "in", "lamp": [0.3, 0.13, 0.4, 0.6]},
    "lib:forensic_lab": {"kind": "in", "fluo": True, "lamp": [0.1, 0.0, 0.8, 0.6]},
    "lib:newsroom_office": {"kind": "in", "window": [0.056, 0.177, 0.27, 0.1875]},
    "lib:executive_office": {"kind": "in", "window": [0.037, 0.135, 0.926, 0.396]},
    "lib:street_rain_night": {"kind": "out", "rain": True, "traffic": True, "lamp": [0.6, 0.3, 0.4, 0.55], "road": [0, 0.7, 1, 0.12]},
    "lib:alley_night": {"kind": "out", "lamp": [0.12, 0.37, 0.32, 0.41], "smoke": [0.6, 0.4, 0.2, 0.32]},
    "lib:train_station": {"kind": "out", "smoke": [0.3, 0.12, 0.4, 0.38], "beam": [0.1, 0.17, 0.8, 0.5]},
    "lib:harbor_dock": {"kind": "out", "water": [0, 0.51, 1, 0.27], "fog": [0, 0.35, 1, 0.3]},
    "lib:forest_clearing": {"kind": "out", "foliage": [0, 0.69, 1, 0.08], "fog": [0, 0.35, 1, 0.42]},
    "lib:highway_night": {"kind": "out", "road": [0, 0.47, 1, 0.12]},
    "lib:rooftop_night": {"kind": "out", "fog": [0, 0.3, 1, 0.45]},
    "lib:warehouse": {"kind": "in", "beam": [0.33, 0.31, 0.34, 0.5]},
    "lib:control_room_1970s": {"kind": "in", "window": [0.667, 0.219, 0.278, 0.219], "fluo": True, "beam": [0.1, 0.15, 0.8, 0.5]},
    "lib:radio_observatory_night": {"kind": "out", "foliage": [0, 0.86, 1, 0.035], "fog": [0, 0.56, 1, 0.2]},
    "lib:airplane_cabin": {"kind": "in", "beam": [0.3, 0.3, 0.4, 0.4]},
    "lib:science_lab": {"kind": "in", "fluo": True, "beam": [0.1, 0.4, 0.8, 0.3]},
    # decorados clásicos de Scene2D
    "interior_night": {"kind": "in", "window": [0.556, 0.1875, 0.352, 0.25], "lamp": [0.64, 0.42, 0.34, 0.3]},
    "investigation_office_1980": {"kind": "in", "window": [0.556, 0.1875, 0.352, 0.25], "lamp": [0.64, 0.42, 0.34, 0.3], "fluo": True},
    "insert": {"kind": "in", "beam": [0.1, 0.1, 0.8, 0.6]},
    "gallery_interior": {"kind": "in", "beam": [0.42, 0.22, 0.4, 0.5]},
    "service_corridor": {"kind": "in", "lamp": [0.2, 0.0, 0.6, 0.6]},
    "building_exit": {"kind": "out", "fog": [0, 0.6, 1, 0.2]},
    "period_room": {"kind": "in", "beam": [0.2, 0.2, 0.6, 0.5]},
    "house_interior": {"kind": "in", "window": [0.519, 0.1875, 0.333, 0.24], "home": True},
    "street_night": {"kind": "out", "road": [0, 0.74, 1, 0.1], "fog": [0, 0.6, 1, 0.18], "traffic": True},
    "riverbank_1980": {"kind": "out", "day": True, "foliage": [0, 0.36, 1, 0.04]},
    "nursery_exterior_1932": {"kind": "out", "foliage": [0, 0.67, 1, 0.06], "fog": [0, 0.45, 1, 0.3]},
    "gas_station_1934": {"kind": "out", "road": [0, 0.74, 1, 0.1], "fog": [0, 0.6, 1, 0.18]},
    "runway_dusk": {"kind": "out", "fog": [0, 0.5, 1, 0.25]},
    "sky_night": {"kind": "out"},
    "car_night": {"kind": "in", "road": [0, 0.2, 1, 0.3]},
    "prison_corridor": {"kind": "in", "beam": [0.25, 0.0, 0.5, 0.72], "fluo": True},
    "museum_gallery_night": {"kind": "in", "beam": [0.1, 0.1, 0.8, 0.6]},
    "security_desk_night": {"kind": "in", "fluo": True, "beam": [0.1, 0.1, 0.8, 0.6]},
    "newsroom": {"kind": "in", "fluo": True, "beam": [0.1, 0.1, 0.8, 0.6]},
    "police_station": {"kind": "in", "fluo": True, "beam": [0.1, 0.1, 0.8, 0.6]},
    "courtroom": {"kind": "in", "beam": [0.2, 0.15, 0.6, 0.55]},
    "aircraft_cabin_1971": {"kind": "in", "beam": [0.3, 0.3, 0.4, 0.4]},
    "shop_day": {"kind": "in", "day": True, "beam": [0.1, 0.15, 0.8, 0.55]},
    "pharmacy_1982": {"kind": "in", "fluo": True, "beam": [0.1, 0.15, 0.8, 0.55]},
    "ticket_counter_1971": {"kind": "in", "fluo": True, "beam": [0.1, 0.15, 0.8, 0.55]},
}
ALREADY = {"rain": "rain", "fog_drift": "fog", "smoke": "smoke", "water_shimmer": "water", "car_lights": "car_lights",
           "flicker": "flicker", "blinds_shadow": "shadow"}
W = {
    "rain": r"\b(rain\w*|storm\w*|downpour|drizzl\w*|thunder\w*|wet)\b",
    "storm": r"\b(storm\w*|thunder\w*|lightning|tempest)\b",
    "snow": r"\b(snow\w*|blizzard|winter|freez\w*|icy|sleet)\b",
    "fog": r"\b(fog\w*|mist\w*|haze|hazy|dawn|swamp|marsh)\b",
    "smoke": r"\b(smok\w*|cigar\w*|fire|burn\w*|steam\w*|ash|chimney|locomotive)\b",
    "tv": r"\b(tv|television|broadcast\w*|screen|static|interference|channel|transmission)\b",
    "car": r"\b(cars?|drove|drive|driving|highway|road|traffic|headlights?|taxi|truck|getaway)\b",
    "wind": r"\b(wind\w*|breeze|draft|open window|gust\w*)\b",
    "watch": r"\b(watch\w*|stalk\w*|follow\w*|outside|someone was there|footsteps)\b",
    "night": r"\b(night|midnight|dark|evening|late)\b",
    # que haya una lámpara no motiva un parpadeo; sí que la luz falle
    "power": r"\b(flicker\w*|blackout|power (?:cut|failure|outage)|outage|lights? (?:went|go|going) out|short[- ]circuit|buzz\w*|sputter\w*)\b",
}
W = {k: re.compile(v) for k, v in W.items()}


def _year(scene: dict, text: str) -> int | None:
    era = (scene.get("animation") or {}).get("set_era")
    if isinstance(era, int):
        return era
    m = re.findall(r"\b(1[6-9]\d\d|20[0-4]\d)\b", text)
    return int(m[0]) if m else None


def _fx(t: str, region=None, depth="back", intensity=0.6, speed=1.0, dir=None, **kw) -> dict:
    d = {"type": t, "depth": depth, "intensity": round(intensity, 2), "speed": speed}
    if region:
        d["region"] = [round(v, 3) for v in region]
    if dir is not None:
        d["dir"] = dir
    d.update(kw)
    return d


COMPOSER_LAYER = {"back": (1384, 1.0), "mid": (1440, 1.25), "front": (1770, 1.6)}     # Composer.tsx LAYER


def tv_region(spec: dict | None) -> list[float] | None:
    """Pantalla del televisor que dibuja el compositor (Composer.tsx, tv_crt: pantalla en x −104…86, y −338…−172)."""
    for it in ((spec or {}).get("items") or []):
        if isinstance(it, dict) and it.get("type") == "tv_crt" and it.get("x") is not None:
            ly, ls = COMPOSER_LAYER.get(it.get("layer") or "back", COMPOSER_LAYER["back"])
            s = ls * max(0.5, min(1.8, float(it.get("scale") or 1)))
            x = max(0.0, min(1.0, float(it["x"]))) * 1080
            left = x + (-86 if it.get("flip") else -104) * s
            return [left / 1080, (ly - 338 * s) / 1920, 190 * s / 1080, 166 * s / 1920]
    return None


def spec_profile(spec: dict | None) -> dict:
    """Geometría de un decorado del compositor (Composer.tsx) a partir de su spec: ventana, lámparas, farolas,
    vegetación, coches y monitores, con las mismas fórmulas de colocación que el render."""
    spec = spec or {}
    prof: dict = {"kind": "out" if spec.get("kind") == "exterior" else "in"}
    if spec.get("time") == "day":
        prof["day"] = True
    for it in spec.get("items") or []:
        if not isinstance(it, dict) or it.get("x") is None:
            continue
        t, x = it.get("type"), max(0.0, min(1.0, float(it["x"])))
        sc = max(0.5, min(1.8, float(it.get("scale") or 1)))
        if it.get("layer") == "wall":
            y = (420 + max(0.0, min(1.0, float(it.get("y", 0.45)))) * 490) / 1920
            s = 1.2 * sc
            if t in ("window", "blinds") and "window" not in prof:
                prof["window"] = [x - 180 * s / 1080, y - 220 * s / 1920, 360 * s / 1080, 440 * s / 1920]
            elif t == "monitors" and "tv" not in prof:
                prof["tv"] = [x - 230 * s / 1080, y - 180 * s / 1920, 460 * s / 1080, 360 * s / 1920]
            continue
        ly, ls = COMPOSER_LAYER.get(it.get("layer") or "back", COMPOSER_LAYER["back"])
        s = ls * sc
        if t in ("floor_lamp", "streetlamp", "desk_lamp") and "lamp" not in prof:
            head = {"floor_lamp": 600, "streetlamp": 770, "desk_lamp": 300}[t] * s
            prof["lamp"] = [x - 0.2, (ly - head) / 1920 - 0.03, 0.4, min(0.5, head / 1920 + 0.08)]
        elif t in ("tree", "pine", "bush", "plant") and prof["kind"] == "out":
            prof["foliage"] = [0, ly / 1920 - 0.06, 1, 0.06]
        elif t in ("car_sedan", "car_police", "van"):
            prof["road"] = [0, ly / 1920 - 0.1, 1, 0.1]
    if prof["kind"] == "out":
        prof["fog"] = [0, 0.55, 1, 0.22]
    elif prof.get("window") and "beam" not in prof and prof.get("day"):      # de noche la ventana no proyecta un haz
        w = prof["window"]
        prof["beam"] = [max(0, w[0] - 0.05), w[1], min(1, w[2] + 0.3), min(0.75 - w[1], 0.55)]
    return prof


def select(scene: dict, mood: str | None = None) -> list[dict]:
    if scene.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
        return []
    st = scene.get("staging") or {}
    setting = str(st.get("setting") or "")
    prof = (spec_profile(st.get("spec")) if setting == "generated" else P.get(setting)) \
        or {"kind": "out" if re.search(r"street|exterior|road|forest|yard|dock|sky", setting) else "in"}
    env = scene.get("environment") or {}
    text = " ".join([scene.get("_text") or "", scene.get("visual_prompt") or "", str(env.get("location") or ""),
                     str(env.get("lighting") or ""), " ".join(map(str, st.get("props") or []))]).lower()
    story = " ".join([scene.get("_text") or "", scene.get("visual_prompt") or ""]).lower()   # lo que se cuenta/ve
    year = _year(scene, text)
    lighting = str(st.get("lighting") or env.get("lighting") or "").lower()
    day = prof.get("day") or "daylight" in lighting or re.search(r"\b(morning|afternoon|noon|daylight|sunny)\b", text)
    night = not day and (prof.get("kind") == "out" or W["night"].search(text) or lighting in ("dramatic", "lamp", "police_lights", "night"))
    tense = (mood or "").lower() in ("dread", "tense", "suspense", "mystery", "noir") or prof.get("tense") or prof.get("noir")
    k = 0.7 if tense else 0.5
    have = {ALREADY[a] for a in ((scene.get("animation") or {}).get("ambient") or []) if a in ALREADY}
    out: list[dict] = []
    add = lambda f: (f["type"] not in have and f["type"] not in {x["type"] for x in out} and len(out) < MAX_FX) and out.append(f)
    win, lamp, beam = prof.get("window"), prof.get("lamp"), prof.get("beam")
    tv = prof.get("tv") or tv_region(st.get("spec"))
    outdoor = prof.get("kind") == "out"

    # 1) tiempo atmosférico (uno solo): fuera, en todo el cielo; dentro, solo tras la ventana
    weather = "rain" if (W["rain"].search(text) or prof.get("rain")) else "snow" if W["snow"].search(text) else None
    if weather:
        if outdoor:
            add(_fx(weather, None, "back", k + 0.1, 1.0, 100 if weather == "rain" else 95, floor=FLOOR))
            if any(f["type"] == weather for f in out) and len(out) < MAX_FX - 1:      # capa cercana solo si la lejana es nuestra
                out.append(_fx(weather, None, "front", k * 0.6, 1.0, 100 if weather == "rain" else 95))
        elif win:
            add(_fx(weather, win, "back", k, 1.0, 100))                 # fuera: lejana y tenue
            if weather == "rain":
                add(_fx("glass_rain", win, "back", k + 0.2, 1.0))       # en el cristal: gotas y regueros
        if weather == "rain" and W["storm"].search(text) and (win or outdoor):
            add(_fx("lightning", win if not outdoor else (prof.get("sky") or [0, 0, 1, 0.45]), "back", k + 0.1, 1.0))
    # 2) pantalla de TV: solo si el decorado sabe dónde está (nunca se inventa una tele)
    if tv and (W["tv"].search(text) or "tv_crt" in text) and (year is None or year >= 1940):
        add(_fx("tv_static", tv, "back", 0.8))
        add(_fx("tv_glow", tv, "back", 0.7))
    # 3) agua, vegetación y niebla del propio lugar
    if prof.get("water"):
        add(_fx("water", prof["water"], "back", k + 0.1, 1.0))
    if prof.get("foliage"):
        add(_fx("foliage", prof["foliage"], "front" if prof["foliage"][1] > 0.8 else "back", k, 1.0 + (0.6 if W["wind"].search(text) or weather else 0)))
    if prof.get("fog") and (W["fog"].search(text) or (night and tense and outdoor)) and not day:
        add(_fx("fog", prof["fog"], "back", k, 0.8, 0 if sum(map(ord, setting)) % 2 else 180))
    elif W["fog"].search(text) and outdoor:
        add(_fx("fog", [0, 0.45, 1, 0.35], "back", k, 0.8, 0))
    # 4) humo/vapor
    if W["smoke"].search(text) and prof.get("smoke"):
        add(_fx("smoke", prof["smoke"], "back", k, 1.0, 270))
    # 5) coches: faros por la carretera (fuera) o barrido por la ventana (dentro), con época compatible
    if (W["car"].search(text) or prof.get("traffic")) and night and (year is None or year >= (1910 if W["car"].search(text) else 1950)):
        if outdoor and prof.get("road"):
            add(_fx("car_lights", prof["road"], "back", k + 0.1, 1.0, 0 if sum(map(ord, setting)) % 2 else 180, color="road"))
        elif win:
            add(_fx("car_lights", [max(0, win[0] - 0.1), win[1], min(1, win[2] + 0.4), 0.5], "back", k, 1.0, 0))
    # 6) luz de lámpara que parpadea (interiores de noche y con tensión); fluorescente fría desde 1950
    light = lamp or (beam if prof.get("fluo") else None)
    # una lámpara en un interior tenso parpadea si la narración lo motiva o, si no, en uno de cada tres planos
    # (en todos a la vez sería un tic repetido a lo largo del vídeo)
    sid_seed = sum(map(ord, str(scene.get("scene_id") or setting)))
    if not outdoor and light and not day and tense and (W["power"].search(story) or sid_seed % 3 == 0):
        cold = prof.get("fluo") and (year is None or year >= 1950)
        add(_fx("flicker", light, "back", k, 1.0, color="#d8ecff" if cold else "#ffe3a6"))
    elif prof.get("neon") and night:
        add(_fx("flicker", win, "back", 0.5, 0.6, color="#ff6b8a"))
    # 7) ventana: cortina con viento o sombra que pasa (alguien fuera / ramas), solo si la narración lo justifica
    if win and not outdoor:
        if W["wind"].search(text) or (weather and prof.get("home")):
            add(_fx("curtain", win, "back", k, 1.0 + (0.5 if weather else 0)))
        elif W["watch"].search(text) and night:
            # Never invent a humanoid shadow from words like "outside" or
            # "footsteps". The prior passer effect was composited on top of
            # architecture without occlusion or a geometrically valid source.
            # An actual person must be authored as a cast figure with staging.
            pass
        elif night and tense and prof.get("home"):
            add(_fx("shadow", [win[0], win[1], win[2], win[3] * 2.2], "back", 0.5, 0.8, color="branch"))
    # 8) polvo en el haz de luz: el detalle discreto que da vida a un interior quieto
    if not outdoor and (beam or lamp) and not weather:
        add(_fx("dust", beam or lamp, "back", 0.55 if day else 0.45, 0.8))
    for f in out:                                   # semilla por plano: dos escenas nunca repiten el mismo patrón
        f.setdefault("seed", sid_seed % 97)
    return out[:MAX_FX]
