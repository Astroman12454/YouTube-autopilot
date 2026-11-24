"""Local procedural stills, no paid APIs or real-crime reconstruction."""
import json
import subprocess
import sys
from pathlib import Path
from ..providers.base import VideoJob
from ..providers.render3d import build_props, RENDER_DIR

def main(out):
    out = Path(out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    spec = {"kind":"interior","time":"night","wall":{"style":"plain","color":"#85878a"},
            "floor":{"style":"wood","color":"#66686b"},"backdrop":"none",
            "light":{"type":"window","x":.2,"shadow":"soft"},"items":[]}
    scene = {"scene_id":"synthetic","shot_type":"reconstruction_3d",
             "staging":{"setting":"generated","spec":spec,"figures":[],"props":[]}}
    results = []
    for profile, action in [(p,"actor_idle") for p in ("clean","crime_noir","documentary","intense")] + [
            ("crime_noir", a) for a in ("actor_react","actor_raise_hands","actor_crouch")]:
        scene["animation"] = {"version":1,"camera":[{"t":0,"zoom":1.03},{"t":4,"zoom":1.03}],
            "actions":[{"type":action,"at":.5,"dur":1.3,"x":.5,"y":.76,"scale":.92,
                        "look":{"skin":"#fff","hair":"#111","top":"#111","topShade":"#222",
                                "legs":"#111","shoes":"#111","silhouette":True},"cast_id":"synthetic"}]}
        comp, props = build_props(VideoJob(scene_id="synthetic",prompt="",duration_s=4,
            extra={"scene":scene,"cast":[],"render_style":"stickman_2d","stickman_profile":profile}))
        assert comp == "Scene2D" and props["stickman_profile"] == profile
        name = profile + "_" + action
        path = out / (name + ".json")
        path.write_text(json.dumps(props))
        for suffix, frame in (("before",5),("after",55)) if action != "actor_idle" else (("still",55),):
            png = out / (name + "_" + suffix + ".png")
            subprocess.run(["npx","remotion","still","src/index.ts",comp,str(png),
                f"--props={path}",f"--frame={frame}","--scale=0.35","--log=error","--gl=swangle"],
                cwd=RENDER_DIR,check=True,timeout=90)
            assert png.stat().st_size > 0
            results.append(png.name)
    (out / "audit.json").write_text(json.dumps({"frames":results,"paid_generation":False,
             "publication_authorized":False,"visual_review_required":True},indent=2))

if __name__ == "__main__":
    main(sys.argv[1])
