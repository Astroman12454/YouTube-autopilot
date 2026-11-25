"""ORYNAX: reusable non-graphic set recipes for the 20 murder-case shortlist.

These are deliberately *illustrative* background compositions and equipment,
not reconstructions of the exact murder location. No suspects, bodies, weapons,
blood, original document text, fingerprints, location pins or crime evidence
are added from a case title. Editors must supply claim-backed details.
"""
from __future__ import annotations

from copy import deepcopy
import json
from pathlib import Path

PACK_PATH = Path(__file__).with_name("murder_stories_20.json")


def it(kind: str, layer: str, x: float, scale: float = 1.0, y: float | None = None):
    d = {"type": kind, "layer": layer, "x": x, "scale": scale}
    if y is not None:
        d["y"] = y
    return d


def room(items, *, wall="plain", floor="wood", when="day", fixture="window",
         fixture_x=.22, tone="#76675b"):
    result = {
        "kind": "interior", "time": when, "weather": "clear", "density": "medium",
        "wall": {"style": wall, "color": tone},
        "floor": {"style": floor, "color": "#58483c" if floor == "wood" else "#505255"},
        "backdrop": "none",
        "light": {"type": fixture, "x": fixture_x, "shadow": "soft", "haze": False},
        "items": list(items),
    }
    if fixture == "window" and not any(p["type"] in ("window", "shutter_window", "blinds") for p in items):
        result["items"].append(it("shutter_window", "wall", fixture_x, .65, .25))
    return result


def outside(items, *, when="night", backdrop="suburb", ground="street", tone="#34383b",
            lighting=None, light_x=.75):
    return {
        "kind": "exterior", "time": when, "weather": "clear", "density": "medium",
        "floor": {"style": ground, "color": tone}, "backdrop": backdrop,
        "light": {"type": lighting or ("moon" if when == "night" else "sun"),
                  "x": light_x, "shadow": "soft", "haze": False},
        "items": list(items),
    }


RECIPE_SPECS = {
    "railway_platform": outside([it("train_carriage", "back", .51, .85),
                                 it("bench", "mid", .17, .50),
                                 it("luggage_trolley", "mid", .82, .55)],
                                when="day", backdrop="city", ground="concrete", tone="#777b7c"),
    "bus_stop": outside([it("city_bus", "back", .51, .82),
                          it("bench", "mid", .20, .50),
                          it("streetlamp", "back", .93, .55)],
                         when="day", backdrop="city", ground="street"),
    "parking_area": outside([it("car_sedan", "back", .72, .62),
                              it("streetlamp", "back", .13, .72),
                              it("tree", "back", .04, .54)],
                             when="day", backdrop="city", ground="street"),
    "warehouse_interior": room([it("warehouse_rack", "back", .17, .73),
                                 it("warehouse_rack", "back", .81, .73),
                                 it("crate", "mid", .15, .61),
                                 it("window", "wall", .52, .65, .22)],
                                wall="brick", floor="concrete", fixture="window", fixture_x=.52, tone="#797773"),
    "hotel_lobby": room([it("counter", "back", .70, .65),
                          it("hotel_luggage_cart", "mid", .15, .62),
                          it("window", "wall", .23, .66, .26),
                          it("clock", "wall", .72, .54, .18)],
                         wall="paneled", floor="tile", fixture="window", fixture_x=.23, tone="#91877b"),
    "hotel_room": room([it("bed", "back", .73, .64),
                         it("armchair", "mid", .16, .56),
                         it("window", "wall", .72, .67, .25),
                         it("mirror", "wall", .20, .52, .32)],
                        wall="wallpaper", floor="carpet", fixture="window", fixture_x=.72, tone="#9a9186"),
    # Illustrative locations, not factual inventories or exact crime scenes.
    "hospital_room": room([it("hospital_bed", "mid", .70, .72),
                           it("privacy_screen", "back", .19, .64),
                           it("window", "wall", .22, .63, .29),
                           it("clock", "wall", .83, .5, .20)],
                          wall="plain", floor="tile", fixture="window", fixture_x=.22, tone="#9da4a5"),
    "hospital_waiting_room": room([it("waiting_seats", "back", .24, .63),
                                   it("door", "back", .80, .65),
                                   it("window", "wall", .25, .66, .27),
                                   it("clock", "wall", .76, .52, .15)],
                                  wall="plain", floor="tile", fixture="window", fixture_x=.25, tone="#969fa3"),
    "interview_room": room([it("interview_table", "mid", .60, .64),
                            it("chair", "back", .18, .64),
                            it("two_way_mirror", "wall", .72, .55, .34),
                            it("clock", "wall", .25, .5, .12)],
                           wall="concrete", floor="tile", fixture="overhead", fixture_x=.60, tone="#747c80"),
    # Illustrative mid-century university library, not an exact floor plan.
    "university_library_stacks": room([it("bookshelf","back",.17,.95),
                                       it("bookshelf","back",.50,.95),
                                       it("bookshelf","back",.83,.95),
                                       it("window","wall",.48,.64,.23)],
                                      wall="plain",floor="wood",fixture="window",fixture_x=.48,tone="#77756e"),
    "university_library_reading_room": room([it("desk","mid",.55,.76),
                                             it("chair","mid",.55,.65),
                                             it("bookshelf","back",.17,.91),
                                             it("bookshelf","back",.83,.91),
                                             it("clock","wall",.50,.55,.15),
                                             it("period_diary","mid",.55,.60)],
                                            wall="paneled",floor="wood",fixture="ambient",tone="#878078"),
    "records_office": room([it("filing_cabinet", "back", .12, .85),
                            it("desk", "mid", .56, .70),
                            it("document_tray", "mid", .56, .60),
                            it("window", "wall", .78, .64, .28)],
                           wall="plain", fixture="window", fixture_x=.78, tone="#858988"),
    "clinical_lab": room([it("interview_table", "mid", .62, .76),
                          it("microscope", "mid", .62, .72),
                          it("filing_cabinet", "back", .16, .73),
                          it("window", "wall", .22, .63, .28)],
                         wall="tiles", floor="tile", fixture="window", fixture_x=.22, tone="#929b9c"),
    "domestic_kitchen": room([it("kitchen_sink", "back", .73, .83),
                              it("rustic_table", "mid", .31, .65),
                              it("window", "wall", .73, .63, .32),
                              it("clock", "wall", .23, .50, .20)],
                             wall="plaster", floor="tile", fixture="window", fixture_x=.73, tone="#9b978b"),
    "rural_farmhouse": outside([it("farmhouse", "back", .51, 1.15),
                                it("fence", "mid", .19, .62), it("tree", "back", .9, .67)],
                               backdrop="hills", ground="dirt", when="night"),
    # Safe fallback-only, generic non-evidentiary staging for rural stories
    # when no visual director API is available. Never insert bodies, suspects,
    # tools, alleged prints or an exact reconstruction of a murder location.
    "country_yard": outside([it("fence", "mid", .18, .82),
                              it("tree", "back", .83, .85),
                              it("rock", "front", .64, .46)],
                             backdrop="hills", ground="dirt", when="day",
                             tone="#6d6a60", lighting="sun"),
    "barn_loft": room([it("barn_beam", "wall", .18, .75, .30),
                        it("barn_crossbeam", "wall", .73, .9, .24),
                        it("hay_bale", "mid", .31, .93),
                        it("hay_bale", "mid", .80, .66)],
                       wall="wood", when="day", floor="wood",
                       fixture="window", fixture_x=.22, tone="#796959"),
    # Generic illustrative interiors for suspense; only use when the
    # episode's factual or explicitly hypothetical context supports them.
    "fiction_conversation_room": room([it("armchair","back",.17,.72),
                                          it("window","wall",.72,.67,.25),
                                          it("clock","wall",.22,.50,.15)],
                                         wall="paneled",floor="wood",fixture="window",fixture_x=.72),
    "fiction_interview": room([it("interview_table","back",.51,.64),
                                  it("two_way_mirror","wall",.70,.55,.34),
                                  it("clock","wall",.23,.50,.15)],
                                 wall="concrete",floor="tile",fixture="ambient",tone="#747c80"),
    "fiction_empty_chair": room([it("chair","back",.66,.64),
                                    it("window","wall",.70,.64,.25),
                                    it("clock","wall",.24,.50,.18)],
                                   wall="paneled",floor="wood",when="night",fixture="window",fixture_x=.70),
    "domestic_hallway": room([it("door","back",.70,.90),
                               it("mirror","wall",.20,.58,.31),
                               it("clock","wall",.44,.52,.19)],
                              wall="paneled",floor="wood",when="night",
                              fixture="ambient",tone="#716c67"),
    "quiet_sitting_room": room([it("armchair","back",.18,.80),
                                 it("door","back",.82,.90),
                                 it("window","wall",.50,.75,.27),
                                 it("clock","wall",.22,.52,.15)],
                                wall="wallpaper",floor="wood",when="night",
                                fixture="window",fixture_x=.50,tone="#78716b"),
    "period_bedroom": room([it("bed", "mid", .62, .73), it("rustic_chest", "back", .12, .64),
                            it("shutter_window", "wall", .22, .7, .29),
                            it("oil_lantern", "back", .85, .5)],
                           wall="plaster", when="night", fixture="window", fixture_x=.22),
    "historic_street": outside([it("gas_streetlamp", "back", .19, .75),
                                it("period_shopfront", "back", .73, .8),
                                it("fence", "mid", .17, .4)],
                               when="night", backdrop="suburb", lighting="lamp", light_x=.19),
    # An illustrative early 1930s UK public telephone kiosk (K1-era
    # vocabulary). No claim about exact kiosk model at any crime scene.
    "early_call_box_street": outside([
        it("early_public_call_box", "mid", .54, .88),
        it("gas_streetlamp", "back", .13, .65),
        it("period_shopfront", "back", .87, .49)],
        when="night", backdrop="suburb", lighting="lamp", light_x=.13),
    "gaslit_street": outside([it("gas_streetlamp", "back", .18, 1.05),
                              it("period_shopfront", "back", .74, .79),
                              it("fence", "mid", .44, .36)],
                             when="night", backdrop="suburb", lighting="lamp", light_x=.18),
    "midcentury_street": outside([it("car_sedan", "mid", .67, .72),
                                  it("streetlamp", "back", .14, .75),
                                  it("fence", "mid", .25, .44)],
                                 when="night", backdrop="city"),
    "night_road": outside([it("car_sedan", "mid", .55, .76), it("tree", "back", .06, .75),
                            it("rock", "front", .86, .46)],
                           when="night", backdrop="hills", ground="street"),
    "country_road": outside([it("horse_cart", "mid", .56, .75),
                              it("fence", "back", .19, .45), it("tree", "back", .88, .73)],
                             when="day", backdrop="hills", ground="dirt", tone="#786e5d"),
    "hollow_woodland": outside([it("hollow_tree", "mid", .76, 1.24),
                                  it("tree", "back", .12, .88), it("bush", "back", .40, .60)],
                                 when="day", backdrop="forest", ground="dirt", tone="#605845"),
    "graffiti_wall": room([{**it("graffiti", "wall", .50, 1.16, .45), "text": "Who put Bella\ndown the wych elm?"},
                           it("bench", "back", .13, .60), it("crate", "back", .91, .50)],
                          wall="brick", floor="concrete", fixture="ambient", tone="#61554c"),
    "woodland_group_path": outside([it("tree", "back", .15, .78),
                                      it("pine", "back", .82, .72),
                                      it("bush", "back", .53, .51)],
                                     when="day", backdrop="forest", ground="dirt", tone="#605845"),
    "forest_path": outside([it("pine", "back", .14, .77),
                             it("pine", "back", .85, .72), it("rock", "mid", .46, .52)],
                            when="day", backdrop="forest", ground="dirt"),
    "lake_campsite": outside([it("tent", "mid", .53, .74), it("pine", "back", .1, .66),
                               it("rock", "mid", .83, .42)],
                              when="day", backdrop="water", ground="grass"),
    "orchard_exterior": outside([it("tree", "back", .24, .68),
                                 it("tree", "back", .83, .73),
                                 it("fence", "mid", .51, .43)],
                                when="day", backdrop="hills", ground="grass"),
    "cabin_exterior": outside([it("wood_cabin", "back", .52, 1.06),
                               it("pine", "back", .05, .78), it("fence", "mid", .84, .51)],
                              when="night", backdrop="forest", ground="dirt"),
    "cabin_interior": room([it("rustic_table", "mid", .55, .78), it("stool", "back", .14, .56),
                            it("shutter_window", "wall", .27, .77, .26),
                            it("oil_lantern", "back", .83, .5)],
                           wall="wood", when="night", fixture="window", fixture_x=.27),
    "victorian_exterior": outside([it("farmhouse", "back", .52, 1.01),
                                   it("fence", "mid", .2, .52), it("gas_streetlamp", "back", .91, .65)],
                                  when="day", backdrop="suburb", ground="street"),
    "suburban_exterior": outside([it("door", "back", .54, .75),
                                  it("tree", "back", .13, .7), it("fence", "mid", .78, .45)],
                                 when="day", backdrop="suburb", ground="grass"),
    "suburban_home": room([it("sofa", "back", .19, .68), it("desk", "mid", .63, .75),
                           it("phone", "mid", .63, .65), it("window", "wall", .21, .64, .27)],
                          when="day", wall="plain", fixture="window", fixture_x=.21),
    "period_parlor": room([it("rustic_table", "mid", .59, .83),
                           it("armchair", "back", .15, .62),
                           it("shutter_window", "wall", .28, .68, .32)],
                          wall="wallpaper", when="day", fixture="window", fixture_x=.28),
    "police_archive": room([it("desk", "mid", .57, .82),
                            it("papers", "mid", .57, .72),
                            it("file_boxes", "back", .11, .6),
                            it("bookshelf", "back", .89, .57),
                            it("window", "wall", .24, .63, .29)],
                           wall="plain", floor="wood", fixture="window", fixture_x=.24),
    "forensic_lab": room([it("desk", "mid", .54, .85),
                          it("fingerprint_kit", "mid", .52, .56),
                          it("evidence_bag", "mid", .64, .56),
                          it("file_boxes", "back", .12, .64),
                          it("window", "wall", .21, .65, .29)],
                         wall="tiles", floor="tile", fixture="window", fixture_x=.21),
    "newspaper_office": room([it("desk", "mid", .55, .85),
                              it("typewriter", "mid", .56, .75),
                              it("bookshelf", "back", .12, .63),
                              it("window", "wall", .22, .68, .28)],
                             wall="plain", fixture="window", fixture_x=.22),
    "map_room": room([it("desk", "mid", .57, .78),
                      it("police_notebook", "mid", .58, .7),
                      it("map_pinned", "wall", .46, .74, .31),
                      it("window", "wall", .14, .56, .28)],
                     wall="paneled", fixture="window", fixture_x=.14),
    "telephone_desk": room([it("desk", "mid", .55, .85),
                            it("phone", "mid", .55, .8),
                            it("window", "wall", .22, .67, .27)],
                           wall="wallpaper", fixture="window", fixture_x=.22),
    "chess_club": room([it("chess_table", "mid", .53, .77),
                        it("chair", "back", .15, .65), it("chair", "back", .85, .65),
                        it("window", "wall", .21, .62, .29)],
                       wall="paneled", fixture="window", fixture_x=.21),
    "chess_message": room([
        it("chess_table", "mid", .53, .77),
        it("written_message_envelope", "mid", .53, .60),
        it("chair", "back", .15, .65),
        it("window", "wall", .21, .62, .29)],
        wall="paneled", fixture="window", fixture_x=.21),
    "diary_desk": room([
        it("desk", "mid", .55, .89),
        it("period_diary", "mid", .55, .55),
        it("window", "wall", .22, .65, .28),
        it("bookshelf", "back", .88, .45)],
        wall="paneled", fixture="window", fixture_x=.22),
    "letter_desk": room([it("desk", "mid", .56, .86),
                         it("sealed_envelope", "mid", .56, .74),
                         it("window", "wall", .2, .65, .28)],
                        wall="paneled", fixture="window", fixture_x=.2),
    "cipher_desk": room([it("desk", "mid", .53, .89),
                         it("cipher_sheet", "mid", .52, .72),
                         it("window", "wall", .22, .64, .3)],
                        wall="plain", fixture="window", fixture_x=.22),
    "courtroom": room([it("podium", "mid", .62, .77),
                       it("bench", "back", .17, .61),
                       it("window", "wall", .25, .7, .28)],
                      wall="paneled", fixture="window", fixture_x=.25),
    "church_interior": room([it("church_pew", "mid", .56, .84),
                             it("church_pew", "back", .16, .55),
                             it("window", "wall", .24, .72, .25)],
                            wall="stone", fixture="window", fixture_x=.24),
    "period_shop": room([it("counter", "mid", .61, .72),
                         it("cash_register", "mid", .61, .7),
                         it("window", "wall", .26, .7, .29)],
                        wall="wood", fixture="window", fixture_x=.26),
    "diner_interior": room([it("diner_booth", "back", .19, .66),
                            it("counter", "mid", .67, .85),
                            it("cash_register", "mid", .67, .69),
                            it("window", "wall", .24, .65, .28)],
                           wall="tiles", floor="tile", fixture="window", fixture_x=.24),
    "cinema_interior": room([it("cinema_seats", "back", .53, .87),
                             it("poster", "wall", .18, .6, .29),
                             it("door", "back", .86, .54)],
                            wall="paneled", floor="carpet", fixture="overhead", fixture_x=.52, when="night"),
    "theater_exterior": outside([it("marquee", "back", .57, .85),
                                 it("streetlamp", "back", .12, .58),
                                 it("fence", "mid", .89, .33)],
                                when="night", backdrop="city"),
    "garage_interior": room([it("garage_shutter", "wall", .51, .9, .48),
                             it("garage_workbench", "mid", .15, .62),
                             it("car_sedan", "back", .76, .58)],
                            wall="brick", floor="concrete", fixture="overhead", fixture_x=.5),
    "rail_yard": outside([it("rail_tracks", "mid", .54, .86),
                          it("streetlamp", "back", .13, .62),
                          it("file_boxes", "back", .83, .5)],
                         when="day", backdrop="city", ground="dirt"),
}

# The visual-motif set never implies an exact recovered crime-scene evidence item.
SYMBOLIC_ONLY = {"cipher_sheet", "fingerprint_kit", "evidence_bag", "map_pinned",
                 "sealed_envelope", "police_notebook", "evidence_marker"}


def recipe_spec(recipe: str) -> dict:
    if recipe not in RECIPE_SPECS:
        raise KeyError(f"Unknown ORYNAX illustrated set recipe: {recipe}")
    return deepcopy(RECIPE_SPECS[recipe])


def case_library() -> dict:
    return json.loads(PACK_PATH.read_text(encoding="utf-8"))


def case_by_id(case_id: str) -> dict:
    for record in case_library()["cases"]:
        if record["id"] == case_id:
            return deepcopy(record)
    raise KeyError(f"No shortlisted murder case: {case_id}")


def report_readiness() -> dict:
    """Check every case/shot against existing real Composer catalogs."""
    from .scene_director import FLOOR_TYPES, TOP_TYPES, WALL_TYPES, sanitize_spec
    from .prop_support import support_plan
    from .light_consistency import audit as audit_light
    from .physical_layout import audit_scene
    all_assets = set(FLOOR_TYPES) | set(TOP_TYPES) | set(WALL_TYPES)
    problems = []
    case_count = 0
    beat_count = 0
    recipes_seen = set()
    data = case_library()
    for case in data["cases"]:
        case_count += 1
        for beat in case["visual_beats"]:
            beat_count += 1
            name = beat["recipe"]
            recipes_seen.add(name)
            if name not in RECIPE_SPECS:
                problems.append({"case": case["id"], "recipe": name, "code": "MISSING_RECIPE"})
                continue
            raw = recipe_spec(name)
            unknown = [p["type"] for p in raw["items"] if p["type"] not in all_assets]
            if unknown:
                problems.append({"case": case["id"], "recipe": name, "code": "UNRENDERABLE_PROPS", "props": unknown})
            # keep high-fidelity set content rather than accepting silent
            # substitutions to generic rooms.
            cleaned = sanitize_spec(raw, None)
            if cleaned is None:
                problems.append({"case": case["id"], "recipe": name, "code": "EMPTY_COMPOSITION"})
                continue
            old_types = [p["type"] for p in raw["items"]]
            new_types = [p["type"] for p in cleaned["items"]]
            # sanitize_spec may add unrelated generic filler; set recipes are
            # locked when used in story_builder, so only *lost* pieces matter.
            from collections import Counter
            if Counter(old_types) - Counter(new_types):
                problems.append({"case": case["id"], "recipe": name, "code": "DROPPED_SCENERY",
                                 "old": old_types, "new": new_types})
            fixed, corrections = support_plan(cleaned)
            if any(c["code"] in ("missing_support", "unsupported", "invalid_depth") for c in corrections):
                problems.append({"case": case["id"], "recipe": name, "code": "UNSUPPORTED_EQUIPMENT",
                                 "details": corrections})
            _, light = audit_light(fixed, {}, repair=False)
            if light["unresolved"]:
                problems.append({"case": case["id"], "recipe": name, "code": "UNMOTIVATED_LIGHT",
                                 "details": light["unresolved"]})
            sc = {"scene_id": name, "staging": {"setting": "generated", "spec": fixed}}
            findings = audit_scene(sc)
            if any(f["code"] == "PHYS_SUPPORT" for f in findings):
                problems.append({"case": case["id"], "recipe": name, "code": "PHYSICAL_FLOAT",
                                 "details": findings})
    return {"case_count": case_count, "beat_count": beat_count,
            "unique_recipes": len(recipes_seen), "issues": problems,
            "ready_to_script": len(problems) == 0,
            "ready_to_publish": False,
            "requires_editorial_sources_and_video_review": True}


def main() -> None:
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--case")
    args = ap.parse_args()
    result = case_by_id(args.case) if args.case else report_readiness()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if args.check and not result.get("ready_to_script"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
