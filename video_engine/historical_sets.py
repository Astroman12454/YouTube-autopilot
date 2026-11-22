"""Step 7: period/location-aware safeguards for the generated illustrated sets.

The scene brief is an artistic proposal, not a historical source. Never infer
case evidence from an archetype; only apply structural/material defaults and
remove clearly incompatible visual filler. Authored, locked scenes are handled
upstream and are not rewritten.
"""
from __future__ import annotations

from copy import deepcopy
import re

# Only renderer-supported styles, backgrounds and props may appear here.
# Rules deliberately describe plausible *visual treatments*, not case facts.
PLACES = (
    ("farm", r"\b(farm|farmhouse|barn|rural|stable|homestead)\b",
     {"wall": "stone", "floor": "wood", "ground": "dirt", "backdrop": "hills"}),
    ("prison", r"\b(prison|cell|cellblock|jail|penitentiary|alcatraz)\b",
     {"wall": "concrete", "floor": "concrete", "ground": "concrete", "backdrop": "city"}),
    ("museum", r"\b(museum|gallery|louvre|exhibition)\b",
     {"wall": "paneled", "floor": "wood", "ground": "street", "backdrop": "city"}),
    ("court", r"\b(court|courtroom|tribunal|judge's chamber)\b",
     {"wall": "paneled", "floor": "wood", "ground": "street", "backdrop": "city"}),
    ("airport", r"\b(airport|airfield|terminal|runway|ticket.counter)\b",
     {"wall": "plain", "floor": "tile", "ground": "concrete", "backdrop": "city"}),
    ("newsroom", r"\b(newsroom|press.room|newspaper.office)\b",
     {"wall": "plain", "floor": "tile", "ground": "street", "backdrop": "city"}),
    ("police", r"\b(police.station|precinct|interrogation.room|detective.office)\b",
     {"wall": "plain", "floor": "tile", "ground": "street", "backdrop": "city"}),
    ("waterfront", r"\b(riverbank|waterfront|river.shore|lakeshore|harbor)\b",
     {"wall": "plain", "floor": "wood", "ground": "grass", "backdrop": "water"}),
    ("street", r"\b(street|alley|avenue|road|highway)\b",
     {"wall": "brick", "floor": "tile", "ground": "street", "backdrop": "city"}),
    ("domestic", r"\b(house|home|apartment|bedroom|living.room|kitchen)\b",
     {"wall": "wallpaper", "floor": "wood", "ground": "grass", "backdrop": "suburb"}),
    ("shop", r"\b(shop|store|pharmacy|diner|market)\b",
     {"wall": "tiles", "floor": "tile", "ground": "street", "backdrop": "city"}),
)

# Do not infer a criminal act, victim, weapon or uniquely identifiable
# piece of evidence from these dictionaries.
DISCORDANT = {
    "farm": {"vault_door", "marquee", "ticker_board"},
    "prison": {"hay_bale", "farmhouse", "farm_mattock"},
    "museum": {"hay_bale", "farmhouse", "farm_mattock"},
    "court": {"hay_bale", "farmhouse", "farm_mattock"},
    "airport": {"hay_bale", "farmhouse", "barn_beam"},
    "newsroom": {"hay_bale", "farmhouse"},
    "waterfront": {"vault_door", "ticker_board"},
}
WALL_ITEMS = {"window", "blinds", "shutter_window", "frame", "empty_frame",
              "clock", "wall_shelf", "sign", "poster", "monitors", "mirror",
              "bars", "map_pinned", "vent_grille", "ticker_board", "two_way_mirror",
              "wanted_poster", "barn_beam", "barn_crossbeam"}
TOP_ITEMS = {"phone", "typewriter", "desk_lamp", "papers", "cash", "bottle",
             "computer_crt", "cash_register", "radio", "ashtray", "briefcase",
             "spoon_tools", "dummy_head", "ledger", "headphones", "magnifier",
             "ransom_note"}


def _year(value) -> int | None:
    m = re.search(r"(?<!\d)(1[89]\d{2}|20\d{2})(?!\d)", str(value or ""))
    return int(m.group(1)) if m else None


def place_of(brief: dict | None, setting: str | None) -> str | None:
    """A scene location, not the overall crime title, determines its set."""
    brief = brief or {}
    # Authored staging takes priority over an AI-proposed location.
    for phrase in (setting, brief.get("location_type")):
        value = str(phrase or "").lower().replace("_", " ")
        for name, expression, _ in PLACES:
            if re.search(expression, value):
                return name
    return None


def audit(spec: dict, brief: dict | None = None, *, scene_id: str = "?",
          setting: str | None = None, event_date=None) -> tuple[dict, dict]:
    """Apply only high-confidence changes; return an auditable scene report.

    Never mutate the caller's spec. Conflicts about the actual event or location
    are reported for review, not silently fabricated.
    """
    out = deepcopy(spec)
    brief = brief or {}
    location = place_of(brief, setting)
    dated_year = _year(event_date)
    claimed_year = _year(brief.get("era"))
    year = dated_year or claimed_year
    report = {"scene_id": scene_id, "location": location, "year": year,
              "changes": [], "warnings": []}

    if dated_year and claimed_year and dated_year != claimed_year:
        report["warnings"].append({
            "code": "era_conflict", "severity": "high",
            "detail": f"Scene brief says {claimed_year}; case date says {dated_year}. Verify flashback before release."
        })

    if not location:
        report["warnings"].append({
            "code": "unverified_location", "severity": "low",
            "detail": "No scene-specific location identified; leave authored geometry unchanged."
        })
    else:
        rule = next(props for name, _, props in PLACES if name == location)
        if out.get("kind") == "interior":
            for part, style in (("wall", rule["wall"]), ("floor", rule["floor"])):
                if not isinstance(out.get(part), dict):
                    out[part] = {"style": style, "color": "#6e6658"}
                    report["changes"].append({"code": "period_material_default", "part": part,
                                              "style": style})
            # These contrasts are semantically wrong, unlike a legitimate
            # alternative architectural style for a real historical building.
            if location == "prison" and (out.get("wall") or {}).get("style") == "wallpaper":
                out["wall"]["style"] = "concrete"
                report["changes"].append({"code": "material_contradiction", "part": "wall",
                                          "style": "concrete"})
            if location == "farm" and year and year <= 1945:
                protected = {str(x).lower().strip().replace(" ", "_")
                             for x in brief.get("key_props", [])}
                for it in out.get("items", []):
                    if it.get("type") == "cabinet" and "cabinet" not in protected:
                        it["type"] = "rustic_chest"
                        report["changes"].append({"code": "period_furniture", "from": "cabinet",
                                                  "to": "rustic_chest"})
        elif out.get("kind") == "exterior":
            if not isinstance(out.get("floor"), dict):
                out["floor"] = {"style": rule["ground"], "color": "#6e6658"}
                report["changes"].append({"code": "period_material_default", "part": "floor",
                                          "style": rule["ground"]})
            if out.get("backdrop") in (None, "none"):
                out["backdrop"] = rule["backdrop"]
                report["changes"].append({"code": "location_backdrop_default",
                                          "backdrop": rule["backdrop"]})

        protected_words = " ".join(str(x).lower() for x in brief.get("key_props", []))
        for it in list(out.get("items") or []):
            typ = it.get("type", "")
            if typ in DISCORDANT.get(location, set()):
                if typ in protected_words:
                    report["warnings"].append({
                        "code": "story_prop_location_conflict", "severity": "high", "prop": typ,
                        "detail": "Key story prop conflicts with the set; preserve and review."
                    })
                else:
                    out["items"].remove(it)
                    report["changes"].append({"code": "out_of_place_filler", "removed": typ})

    # TV sets depicted as commonplace objects in 19th / early-20th-century
    # reconstructions are a high-confidence anachronism. Other technology
    # restrictions are handled by visual_kits. No bans based on the mood.
    if year is not None and year < 1928:
        for it in list(out.get("items") or []):
            if it.get("type") == "tv_crt":
                out["items"].remove(it)
                report["changes"].append({"code": "anachronism", "removed": "tv_crt",
                                          "year": year})

    # Important: do not inject additional evidence props to meet a density
    # target. A sparse truthful scene is better than a misleading full one.
    return out, report


def episode_qa(reports: list[dict], specs: list[dict]) -> list[dict]:
    """Flag cut-and-paste scenery across different documented locations."""
    warnings = []
    previous = None
    for report, spec in zip(reports, specs):
        items = spec.get("items") or []
        signature = (spec.get("kind"), (spec.get("wall") or {}).get("style"),
                     (spec.get("floor") or {}).get("style"), spec.get("backdrop"),
                     frozenset(it.get("type") for it in items if it.get("type") not in
                               {"papers", "clock", "frame", "window"}))
        if previous:
            prev_report, prev_sig = previous
            if (prev_report.get("location") and report.get("location")
                    and prev_report["location"] != report["location"]
                    and signature == prev_sig):
                warnings.append({
                    "scene_id": report["scene_id"],
                    "code": "different_places_same_set", "severity": "medium",
                    "previous_scene": prev_report["scene_id"],
                    "detail": "Distinct documented locations have identical set geometry."
                })
        previous = report, signature
    return warnings
