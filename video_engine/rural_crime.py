"""Period-accurate rural mystery staging for ORYNAX (non-graphic reconstructions).

Explicit locations drive the set; a vague mention of a farm in narration does
not turn every shot into a farmhouse. The director never adds unsupported
evidence (footprints, weapons, blood or suspects) to a factual scene.
"""
from __future__ import annotations

import re

RURAL_TERMS = re.compile(r"\b(farmhouse|farmstead|farm yard|farmyard|barn|stable|granary|hayloft|rural|farm kitchen|farm bedroom|farm shed|outbuilding|dirt path|forest edge|rustic|country house|hinterkaifeck|villisca)\b", re.I)
RURAL_YEAR_MAX = 1940

# Explicit props are composited from the parametric catalog. No scene adds an
# evidentiary item on its own: it must be selected by the storyboard.
EVIDENCE = {
    "footprints": "mud_tracks", "shoe prints": "mud_tracks",
    "lantern": "oil_lantern", "oil lamp": "oil_lantern",
    "mattock": "farm_mattock", "farm tool": "farm_mattock",
    "axe": "farm_mattock", "hay": "hay_bale", "hay bale": "hay_bale",
    "old lock": "old_latch", "lock": "old_latch",
}
SETS = {
    "farmhouse_exterior_night": {
        "kind": "exterior", "backdrop": "hills", "weather": "fog",
        "floor": {"style": "dirt", "color": "#55493a"},
        "light": {"type": "moon", "x": 0.73, "color": "#c1ced2", "shadow": "soft"},
        "items": [
            {"type": "farmhouse", "layer": "back", "x": 0.52, "scale": 1.2, "color": "#64503d"},
            {"type": "fence", "layer": "mid", "x": 0.17, "scale": 0.65},
            {"type": "pine", "layer": "back", "x": 0.03, "scale": 0.8},
            {"type": "tree", "layer": "front", "x": 0.96, "scale": 0.78},
        ],
    },
    "barn_interior": {
        "kind": "interior", "wall": {"style": "wood", "color": "#78604a"},
        "floor": {"style": "wood", "color": "#5d4636"},
        "light": {"type": "lamp", "x": 0.3, "color": "#ffc477", "shadow": "hard", "haze": True},
        "items": [
            {"type": "barn_beam", "layer": "wall", "x": 0.24, "y": 0.47, "scale": 1.6},
            {"type": "barn_beam", "layer": "wall", "x": 0.81, "y": 0.47, "scale": 1.5},
            {"type": "barn_crossbeam", "layer": "wall", "x": 0.52, "y": 0.19, "scale": 1.2},
            {"type": "shutter_window", "layer": "wall", "x": 0.49, "y": 0.30, "scale": 0.64},
            {"type": "hay_bale", "layer": "back", "x": 0.82, "scale": 0.8},
            {"type": "barrel", "layer": "back", "x": 0.11, "scale": 0.7},
            {"type": "oil_lantern", "layer": "mid", "x": 0.25, "scale": 0.56},
        ],
    },
    "rural_bedroom_period": {
        "kind": "interior", "wall": {"style": "plaster", "color": "#82725c"},
        "floor": {"style": "wood", "color": "#4f3e2e"},
        "light": {"type": "lamp", "x": 0.72, "color": "#eac18d", "shadow": "hard"},
        "items": [
            {"type": "shutter_window", "layer": "wall", "x": 0.28, "y": 0.36, "scale": 0.95},
            {"type": "bed", "layer": "back", "x": 0.63, "scale": 0.82},
            {"type": "rustic_chest", "layer": "back", "x": 0.13, "scale": 0.7},
        ],
    },
    "rustic_kitchen_period": {
        "kind": "interior", "wall": {"style": "plaster", "color": "#7b6c56"},
        "floor": {"style": "wood", "color": "#554231"},
        "light": {"type": "lamp", "x": 0.3, "color": "#eebf7d", "shadow": "hard"},
        "items": [
            {"type": "shutter_window", "layer": "wall", "x": 0.7, "y": 0.33},
            {"type": "barn_crossbeam", "layer": "wall", "x": 0.45, "y": 0.07, "scale": 1.0},
            {"type": "rustic_table", "layer": "back", "x": 0.43, "scale": 1.22},
            {"type": "stool", "layer": "back", "x": 0.13, "scale": 0.8},
            {"type": "oil_lantern", "layer": "back", "x": 0.76, "scale": 0.6},
        ],
    },
    "rural_yard": {
        "kind": "exterior", "backdrop": "hills", "floor": {"style": "dirt", "color": "#554938"},
        "light": {"type": "moon", "x": 0.72, "color": "#bcc7d7", "shadow": "soft"},
        "items": [
            {"type": "farmhouse", "layer": "back", "x": 0.86, "scale": 0.68},
            {"type": "fence", "layer": "mid", "x": 0.34, "scale": 0.7},
            {"type": "tree", "layer": "back", "x": 0.10, "scale": 0.86},
        ],
    },
    "rural_shed": {
        "kind": "interior", "wall": {"style": "wood", "color": "#554033"},
        "floor": {"style": "wood", "color": "#433329"},
        "light": {"type": "lamp", "x": 0.76, "color": "#dec28d", "shadow": "hard"},
        "items": [
            {"type": "barn_beam", "layer": "wall", "x": 0.18, "y": 0.47},
            {"type": "rustic_chest", "layer": "back", "x": 0.68, "scale": 0.9},
            {"type": "hay_bale", "layer": "back", "x": 0.11, "scale": 0.6},
        ],
    },
}

LOCATION_RULES = (
    (r"\b(barn|hayloft|stable|granary)\b", "barn_interior"),
    (r"\b(shed|outbuilding|workshop|storage)\b", "rural_shed"),
    (r"\b(bedroom|sleeping room|bedchamber)\b", "rural_bedroom_period"),
    (r"\b(kitchen|dining room)\b", "rustic_kitchen_period"),
    (r"\b(yard|path|field|forest edge|approach|farm road)\b", "rural_yard"),
    (r"\b(farmhouse|farmstead|farm|house|home|rustic room|hinterkaifeck)\b", "farmhouse_exterior_night"),
)


def resolve(sb: dict, scene: dict) -> str | None:
    location = str((scene.get("environment") or {}).get("location") or "").lower().replace("_", " ")
    prompt = str(scene.get("visual_prompt") or "").lower()
    case = str((sb.get("case") or {}).get("case_id") or "").lower()
    year = int(str((sb.get("case") or {}).get("event_date") or "1900")[:4] or 1900)
    if year > RURAL_YEAR_MAX or year < 1800:
        return None
    # Explicit non-rural location wins over a rural keyword in a historical case prompt.
    has_location = bool(location and location not in ("generated", "unspecified", "unknown"))
    if has_location and not RURAL_TERMS.search(location):
        return None
    if not has_location and not RURAL_TERMS.search(prompt):
        return None
    # Location, not chronology or narrative keywords, determines the room.
    for pattern, key in LOCATION_RULES:
        if re.search(pattern, location):
            return key
    return "farmhouse_exterior_night"


def _extra_items(scene: dict) -> list[dict]:
    # Only add an object explicitly named by the art director.
    prompt = str(scene.get("visual_prompt") or "").lower()
    result = []
    for phrase, kind in EVIDENCE.items():
        if phrase in prompt and kind not in {x["type"] for x in result}:
            is_focus = kind in {"farm_mattock", "mud_tracks"}
            result.append({"type": kind, "layer": "mid" if is_focus else "back",
                           "x": 0.47 if is_focus else 0.72, "scale": 1.1 if is_focus else 0.7})
    return result[:2]


def apply(sb: dict, scene: dict) -> str | None:
    st = scene.setdefault("staging", {})
    if st.get("spec_locked") or (st.get("setting") and st["setting"] != "generated"):
        return None
    key = resolve(sb, scene)
    if not key:
        return None
    import copy
    spec = copy.deepcopy(SETS[key])
    time = str((scene.get("environment") or {}).get("time") or "night").lower()
    spec["time"] = "day" if "day" in time else "dusk" if "dusk" in time else "night"
    if spec["time"] == "day":
        spec.pop("light", None)
        spec.pop("weather", None)
    spec["items"].extend(_extra_items(scene))
    st.update({"setting": "generated", "spec": spec, "spec_locked": True, "rural_set": key})
    return key
