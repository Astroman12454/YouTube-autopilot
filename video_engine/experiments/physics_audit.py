"""Auditoría física/espacial: cada acción del Actor 2D generada por el pipeline REAL (decorado → director de animación →
AV3 → director de actores → guardián de escena), renderizada en 6 instantes repartidos por toda la animación.

Uso: python -m video_engine.experiments.physics_audit <salida_dir> [caso ...]
Salida: <salida>/<caso>.png (fila de 6 fotogramas) y <salida>/audit.png; <salida>/plans.json con las acciones.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from .. import actor_director as ad
from .. import animation_director as anim
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props
from ..scene_catalog import preflight

DUR = 4.6
TIMES = (0.3, 1.1, 1.9, 2.7, 3.5, 4.3)
CASES = {   # caso → (decorado, frase, reparto extra)
    "take_wall": ("gallery_interior", "He stole the painting from the wall.", []),
    "painting_lift_rig": ("gallery_interior", "The painting was lifted from the wall.", []),
    "painting_hide_rig": ("period_room", "The painting was hidden in a trunk.", []),
    "take_surface": ("lib:police_office_classic", "She grabbed the cash from the desk.", []),
    "take_transition": ("lib:police_office_classic", "She grabbed the cash from the desk.", []),
    "walk_finish": ("service_corridor", "He carried the painting through the corridor.", []),
    "stash_trunk": ("period_room", "He hid the cash in a trunk in his room.", []),
    "stash_safe": ("lib:bank_lobby", "He locked the cash in the safe.", []),
    "write_desk": ("lib:detective_office", "He wrote a ransom note at the desk.", []),
    "walk_carry": ("service_corridor", "He walked out carrying the painting wrapped under his coat.", []),
    "run": ("lib:street_rain_night", "He ran down the street.", []),
    "phone": ("lib:living_room", "He called the police.", []),
    "read": ("lib:kitchen", "He read the newspaper headline.", []),
    "work_dig": ("lib:basement", "He dug a tunnel under the floor.", []),
    "examine": ("lib:archive_room", "He examined the documents.", []),
    "window": ("lib:bedroom_motel", "He looked out the window at the street.", []),
    "sit": ("lib:interrogation_room", "He sat down at the table.", []),
    "door": ("lib:living_room", "He opened the door and stepped inside.", []),
    "generated_noir_light": ("period_room", "A detective searched the dark office.", []),
    "generated_contact_depth": ("period_room", "The investigator crossed a furnished shadowy office.", []),
    "generated_architecture_parallax": ("period_room", "A slow tracking shot reveals the old detective office.", []),
    "talk_two": ("lib:interrogation_room", "Detectives questioned John Roe for hours.", ["det"]),
    "point_two": ("lib:police_office_classic", "The witness identified John Roe.", ["wit"]),
}
CAST = {"main": {"cast_id": "main", "name": "John Roe", "role": "suspect", "representation": "generic_figure", "visual_description": "1950s man in a jacket"},
        "det": {"cast_id": "det", "name": "Detective Moss", "role": "detective", "representation": "generic_figure", "visual_description": "1950s detective"},
        "wit": {"cast_id": "wit", "name": "Ann Lee", "role": "witness", "representation": "generic_figure", "visual_description": "1950s woman witness"}}


def plan_case(name: str) -> tuple[dict, dict]:
    setting, text, extra = CASES[name]
    figs = [{"cast_id": "main"}] + [{"cast_id": c, "start": [1.2, 0]} for c in extra]
    sb = {"episode_id": f"audit-{name}", "case": {"title": "Audit 1955", "event_date": "1955-01-01"}, "persons": [],
          "cast": [CAST["main"]] + [CAST[c] for c in extra], "style": {"render_style": "illustrated_2d"},
          "narration": {"segments": [{"scene_id": "s01", "text": text}]},
          "scenes": [{"scene_id": "s01", "order": 1, "shot_type": "reconstruction_3d", "duration_s": DUR, "visual_prompt": text,
                      "environment": {"location": text, "lighting": "dramatic"},
                      "staging": {"setting": setting, "props": [], "figures": figs}}]}
    ad.assign_sets(sb)
    sb, _, _ = preflight(sb)
    sc = sb["scenes"][0]
    sc["staging"]["setting"] = setting                 # el caso fija el decorado (preflight no lo cambia)
    sc["_text"] = text
    words = {"s01": [[0.3 * i, w] for i, w in enumerate(text.split())]}
    sb, _ = anim.direct(sb, {"s01": DUR}, words, "dread", av3_on=True)
    if name in ("generated_noir_light", "generated_contact_depth", "generated_architecture_parallax"):
        sc = sb["scenes"][0]
        sc["staging"]["setting"] = "generated"
        sc["staging"]["spec"] = {
            "kind": "interior", "time": "night",
            "wall": {"style": "plain", "color": "#383b45"},
            "floor": {"style": "wood", "color": "#45372f"},
            "light": {"type": "spot", "x": 0.32, "color": "#e2b779", "shadow": "hard"},
            "items": [{"type": "desk", "layer": "back", "x": .64},
                      {"type": "table", "layer": "front", "x": .84}],
        }
        if name in ("generated_contact_depth", "generated_architecture_parallax"):
            sc["staging"]["spec"]["light"]["x"] = .2
            sc["staging"]["spec"]["items"] = [
                {"type": "bookshelf", "layer": "back", "x": .77},
                {"type": "desk", "layer": "mid", "x": .55},
                {"type": "crate", "layer": "front", "x": .15},
            ]
        if name == "generated_architecture_parallax":
            sc["staging"]["camera"] = "pan_right"
            sc["staging"]["spec"]["time"] = "day"
            sc["staging"]["spec"]["light"]["shadow"] = "soft"
            sc["staging"]["spec"]["wall"]["color"] = "#a49b8a"
        sc["staging"]["figures"] = []
        sc["animation"] = {
            "version": 1, "av3": True, "camera": [], "ambient": [], "sfx": [],
            "actions": [{"type": "actor_idle", "at": .1, "dur": 4.2,
                         "x": .38, "y": .74, "scale": 1, "seed": 4}]}
    if name == "walk_finish":
        # Check the end-state pose AFTER scroll reaches its destination.
        # A direct rig replacement must not leave the original storyboard
        # figure behind as a duplicate actor in the QA filmstrip.
        sb["scenes"][0]["staging"]["figures"] = []
        sb["scenes"][0]["animation"] = {
            "version": 1, "camera": [], "ambient": [], "sfx": [],
            "actions": [{"type": "actor_walk", "at": .3, "dur": 2.1,
                         "x": .25, "x2": .69, "y": .75, "scroll": True,
                         "period": 1.05, "carry": True, "kind": "painting",
                         "scale": .85, "look": "worker_smock"}]}
    if name in ("painting_lift_rig", "painting_hide_rig"):
        # Direct rig regression: actor_director may choose actor_take in normal
        # stories, so this explicitly tests the painting_lift compositor too.
        sc = sb["scenes"][0]
        sc["staging"]["figures"] = []  # no second static actor in direct-rig QA
        sc["animation"] = {"version": 1, "camera": [], "ambient": [], "sfx": [],
                           "actions": [{"type": "painting_lift" if name == "painting_lift_rig" else "painting_hide",
                                        "at": .35, "dur": 3.2,
                                        "x": .58 if name == "painting_lift_rig" else .56,
                                        "y": .57 if name == "painting_lift_rig" else .79}]}
    return sb, sb["scenes"][0]


def main(out: Path, names: list[str]) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    rows, plans = [], {}
    for name in names:
        sb, sc = plan_case(name)
        comp, props = build_props(VideoJob(scene_id=name, prompt="", duration_s=DUR,
                                           extra={"scene": sc, "cast": sb["cast"], "mood": "dread", "render_style": "illustrated_2d"}))
        props["ambience"] = []                            # la auditoría mira personajes y objetos, sin ambiente
        props["hook"] = False                             # sin titular de gancho tapando la escena
        plans[name] = {"actions": [{k: v for k, v in a.items() if k != "look"} for a in (props.get("animation") or {}).get("actions", [])],
                       "notes": props.get("stage_notes")}
        pp = out / f"{name}.json"
        pp.write_text(json.dumps(props), encoding="utf-8")
        frames = []
        # For the transition test, sample the two sides of the old pose
        # boundary (u=.20) rather than only widely-spaced editorial frames.
        sample_times = (.5, .9, 1.09, 1.14, 1.8, 3.8) if name == "take_transition" else (
            (.3, .75, 1.05, 1.45, 2.15, 3.3) if name == "door" else TIMES
        )
        for t in sample_times:
            png = out / f"{name}_{t}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", "--scale=0.25"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            frames.append(png)
        row = out / f"{name}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(f)] for f in frames), []),
                        "-filter_complex", f"hstack=inputs={len(frames)}", str(row)], check=True)
        rows.append(row)
    (out / "plans.json").write_text(json.dumps(plans, indent=1, default=str), encoding="utf-8")
    if len(rows) > 1:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(r)] for r in rows), []),
                        "-filter_complex", f"vstack=inputs={len(rows)}", str(out / "audit.png")], check=True)
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), sys.argv[2:] or list(CASES)))
