"""Very cheap visual proof BEFORE a full Remotion video run.

Renders one REAL composited still per storyboard shot, plus two for the
climactic closing shot. Helps catch black stages, missing props or camera
misframing without rendering hundreds of seconds of video frames.
Does not replace motion/audio QA and never publishes anything.
"""
from __future__ import annotations
import argparse
import copy
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np

from .providers.base import VideoJob
from .providers.render3d import build_props, RENDER_DIR
from .validate import load_storyboard


def render_stills(sb: dict, out: Path, *, owner_preview: bool = False) -> dict:
    # The previous stills used *undirected* storyboard data, so a staged
    # last-scene blackout could be invisible to the proof and only discovered
    # after a 40-minute render. Use the same deterministic animation director
    # and AV3 choreography as the actual renderer BEFORE taking stills.
    from .animation_director import direct
    sb = copy.deepcopy(sb)
    durations = {sc["scene_id"]: sc["duration_s"] for sc in sb.get("scenes", [])}
    words = {}
    mood = "dread"
    if owner_preview:
        from .production_readiness import run as prepare
        from .preproduction_pacing import benchmark
        from .shot_pacing import action_time_floor
        pacing = benchmark(sb)
        sb, _ = prepare(sb)
        mood = "mystery"
        safe = {row["scene_id"]: row["safety_duration_s"]
                for row in pacing.get("scenes", [])}
        for sc in sb["scenes"]:
            sid = sc["scene_id"]
            text = " ".join(seg["text"] for seg in sb["narration"]["segments"]
                            if seg["scene_id"] == sid)
            sc["_text"] = text
            words[sid] = [[round(i * .24, 3), w] for i, w in enumerate(text.split())]
            durations[sid] = max(float(safe.get(sid, sc["duration_s"])),
                                 action_time_floor(sc, len(text.split()) * .24, text))
            sc["duration_s"] = durations[sid]
    sb, directed_report = direct(sb, durations, words, mood, av3_on=not owner_preview)
    out.mkdir(parents=True, exist_ok=True)
    entries, pictures, errors = [], [], []
    delivered_cast = {}
    for scene in sorted(sb.get("scenes") or [], key=lambda x: x["order"]):
        sid = scene["scene_id"]
        duration = float(scene["duration_s"])
        job = VideoJob(scene_id=sid, prompt="", duration_s=duration,
                       extra={"scene": scene, "cast": sb.get("cast") or [],
                              "render_style": (sb.get("style") or {}).get("render_style", "stylized_3d"),
                              "mood": mood})
        comp, props = build_props(job)
        if owner_preview:
            required = set((scene.get("visual_requirements") or {}).get("cast_ids") or [])
            animation = props.get("animation") or {}
            ids = {a.get("cast_id") for a in animation.get("actions", [])
                   if a.get("cast_id")}
            ids.update(a.get("partner_cast_id") for a in animation.get("actions", [])
                       if a.get("partner_cast_id"))
            if not animation.get("replace_figures"):
                ids.update(f.get("id") for f in props.get("figures", []) if f.get("id"))
            delivered_cast[sid] = sorted(ids)
            print(f"[owner-preview] {sid}: required={sorted(required)} delivered={sorted(ids)}", flush=True)
            if len(required) >= 3 and not required <= ids:
                errors.append(f"{sid}: ensemble members missing in final render props: {sorted(required-ids)}")
        params = out / f"{sid}.json"
        params.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        stamps = [("middle", .5)]
        if owner_preview or sid == sorted(sb["scenes"], key=lambda x: x["order"])[-1]["scene_id"]:
            stamps += [("start", .12), ("end", .83)]
        for label, frac in stamps:
            frame = max(0, min(int(duration * 30)-1, round(duration * 30 * frac)))
            image_file = out / f"{sid}_{label}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp,
                   str(image_file), f"--props={params}",
                   f"--frame={frame}", "--scale=0.35" if owner_preview else "--scale=0.25", "--log=error"]
            if (props.get("animation") or {}).get("atmos") or comp == "Scene3D":
                cmd += ["--gl=swangle"]
            try:
                subprocess.run(cmd, cwd=RENDER_DIR, check=True, capture_output=True,
                               text=True, timeout=125)
                image = cv2.imread(str(image_file))
                if image is None:
                    raise RuntimeError("Remotion produced an unreadable still")
                luma = float(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).mean())
                entries.append({"scene_id": sid, "frame": label, "at_s": round(frame/30,2),
                                "file": image_file.name, "mean_luma_255": round(luma,1),
                                "dark_scene_review": luma < 24})
                if label == "middle":
                    tile = cv2.resize(image, (270, 480))
                    cv2.putText(tile, sid, (14,32), cv2.FONT_HERSHEY_SIMPLEX, .9,
                                (255,255,255), 2, cv2.LINE_AA)
                    pictures.append(tile)
            except (OSError, RuntimeError, subprocess.SubprocessError) as e:
                errors.append(f"{sid}:{label}: {str(e)[:200]}")
                break
    if len(pictures) == len(sb.get("scenes") or []) and pictures:
        rows = (len(pictures) + 2) // 3
        sheet = np.zeros((rows*480, 3*270, 3), dtype=np.uint8)
        for idx, picture in enumerate(pictures):
            y, x = divmod(idx, 3)
            sheet[y*480:(y+1)*480, x*270:(x+1)*270] = picture
        cv2.imwrite(str(out / "VISUAL_STORYBOARD_CONTACT_SHEET.jpg"), sheet,
                    [cv2.IMWRITE_JPEG_QUALITY, 86])
    # Reject a proven visual drop-out at the last scene BEFORE paying to
    # render hundreds of frames. A uniformly low-key nighttime shot is NOT
    # the same as a clearly visible mid-shot that turns pitch black at end.
    last = max(sb["scenes"], key=lambda x: x["order"])["scene_id"]
    middle = next((e for e in entries if e["scene_id"] == last and e["frame"] == "middle"), None)
    ending = next((e for e in entries if e["scene_id"] == last and e["frame"] == "end"), None)
    blackout = bool(middle and ending and ending["mean_luma_255"] < 16
                    and middle["mean_luma_255"] - ending["mean_luma_255"] > 25)
    if blackout:
        errors.append(f"{last}: ending drops to a near-black image while the preceding frame is visible. Correct scene timing/lighting before full render.")
    report = {"version": 2, "purpose": "ANIMATED_SCENE_VISUAL_PROOF_NOT_A_FULL_RENDER",
              "animation_directed": True,
              "images": entries, "errors": errors,
              "last_scene_blackout": blackout,
              "ready_to_proceed": not errors and len(pictures) == len(sb["scenes"]),
              "final_video_produced": False, "publication_authorized": False,
              "warning": "Real directed scene stills; movement, audio and full render require separate QA."}
    if owner_preview:
        report["purpose"] = "PRIVATE_OWNER_SCENE_REVIEW"
        report["owner_approved"] = False
        report["delivered_cast"] = delivered_cast
        report["timing"] = "estimated before neural narration"
        report["scene_narration"] = {sc["scene_id"]: sc.get("_text", "") for sc in sb["scenes"]}
    (out / "visual_draft_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("storyboard")
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--owner-preview", action="store_true")
    args = parser.parse_args()
    result = render_stills(load_storyboard(args.storyboard), Path(args.output_dir), owner_preview=args.owner_preview)
    print(json.dumps({"ready": result["ready_to_proceed"],
                      "errors": result["errors"],
                      "samples": len(result["images"])}))
    return 0 if result["ready_to_proceed"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
