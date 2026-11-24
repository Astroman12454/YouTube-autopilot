"""Private still-frame audit of the exact procedural Julia reconstruction path.

No video, audio synthesis, paid providers or publishing. Two samples per
shot; the extra synthetic pair deliberately includes legacy figures so the
Scene2D replacement fix is exercised. The report is for review, not approval.
"""
from __future__ import annotations
import copy
import json
from pathlib import Path
import subprocess
import sys

from ..animation_director import direct
from ..murder_case_sets import recipe_spec
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props


def main(out: Path):
    out = out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    root = Path(__file__).resolve().parents[2]
    sb = json.loads((root / "storyboards/2026-11-24-julia-wallace-audio-led-preflight-en.json").read_text())
    words, durations = {}, {}
    for scene in sb["scenes"]:
        sid = scene["scene_id"]
        text = next((s["text"] for s in sb["narration"]["segments"] if s["scene_id"] == sid), "")
        scene["_text"] = text
        words[sid] = [[round(i * .24, 3), w] for i, w in enumerate(text.split())]
        durations[sid] = scene["duration_s"]
        st = scene.get("staging") or {}
        if st.get("recipe_id"):
            st["spec"] = recipe_spec(st["recipe_id"])
    sb, report = direct(sb, durations, words, "mystery", av3_on=False)
    scenes = {s["scene_id"]: s for s in sb["scenes"]}
    shots = [(sid, scenes[sid], sb["cast"]) for sid in ("s06", "s07", "s09", "s11", "s13")]
    pair = copy.deepcopy(scenes["s07"])
    pair["scene_id"] = "pair"
    pair["duration_s"] = 4
    pair["staging"]["spec"] = {"kind": "exterior", "time": "night", "backdrop": "suburb",
        "floor": {"style": "street", "color": "#34383b"}, "light": {"type": "ambient", "x": .5},
        "items": []}
    second = dict(sb["cast"][0], cast_id="audit_second")
    cast = [sb["cast"][0], second]
    pair["staging"]["figures"] = [{"cast_id": c["cast_id"], "start": [0, .1]} for c in cast]
    pair["animation"] = {"version": 1, "camera": [{"t": 0, "zoom": 1.45}, {"t": 4, "zoom": 1.5}],
        "actions": [{"type": "actor_walk", "cast_id": cast[0]["cast_id"], "at": 0, "dur": 2,
                     "x": .22, "x2": .40, "y": .76, "scale": .8, "scroll": True},
                    {"type": "actor_walk", "cast_id": cast[1]["cast_id"], "at": 0, "dur": 2,
                     "x": .82, "x2": .25, "y": .76, "scale": .8, "scroll": True}]}
    shots.append(("pair", pair, cast))
    results = []
    errors = []
    for label, scene, cast in shots:
        duration = float(scene["duration_s"])
        comp, props = build_props(VideoJob(scene_id=label, prompt="", duration_s=duration,
            extra={"scene": scene, "cast": cast, "mood": "mystery", "render_style": "illustrated_2d"}))
        props["hook"] = False
        path = out / f"{label}.json"
        path.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        entry = {"scene": label, "composition": comp, "frames": [], "stage_notes": props.get("stage_notes", [])}
        results.append(entry)
        for suffix, fraction in (("early", .20), ("late", .78)):
            frame = min(int(duration * 30) - 1, round(duration * 30 * fraction))
            png = out / f"{label}_{suffix}.png"
            try:
                subprocess.run(["npx", "remotion", "still", "src/index.ts", comp, str(png),
                                f"--props={path}", f"--frame={frame}", "--scale=0.35",
                                "--log=error", "--gl=swangle"], cwd=RENDER_DIR, check=True, timeout=90)
                if not png.is_file() or png.stat().st_size == 0:
                    raise RuntimeError("No PNG produced")
                entry["frames"].append({"file": png.name, "frame": frame})
            except (OSError, subprocess.SubprocessError, RuntimeError) as exc:
                errors.append(f"{label}_{suffix}: {exc}")
        print(label, entry["frames"], flush=True)
    (out / "audit.json").write_text(json.dumps({"shots": results, "errors": errors,
        "director_errors": report.get("actor2d_errors", {}), "publication_authorized": False,
        "visual_review_required": True}, indent=2), encoding="utf-8")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
