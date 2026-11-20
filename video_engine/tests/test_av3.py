"""Pruebas de AV3: interruptor, catálogo sincronizado con el render, coherencia narrativa, sincronía del sonido y QA OpenCV."""
import json
import re
from pathlib import Path

import pytest

from video_engine import animation_director as ad
from video_engine import av3

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src"
REPO = Path(__file__).resolve().parents[2]


def _alcatraz():
    sb = json.loads((REPO / "storyboards" / "2026-11-19-alcatraz-escape-1962-03-en.json").read_text(encoding="utf-8"))
    for sc in sb["scenes"]:
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sc["scene_id"])
    words = {sc["scene_id"]: [[0.3 * i, w] for i, w in enumerate(sc["_text"].split())] for sc in sb["scenes"]}
    return sb, {sc["scene_id"]: 4.0 for sc in sb["scenes"]}, words


def test_av3_switch(monkeypatch):
    monkeypatch.delenv("ORYNAX_AV3", raising=False)
    assert av3.enabled({"animation": {"av3": False}}) is False
    assert av3.enabled({}) is False                                   # apagado por defecto
    monkeypatch.setenv("ORYNAX_AV3", "on")
    assert av3.enabled({"animation": {"av3": False}}) is True
    monkeypatch.setenv("ORYNAX_AV3", "off")
    assert av3.enabled({"animation": {"av3": True}}) is False


def test_av3_off_leaves_v2_plan_untouched(monkeypatch):
    monkeypatch.delenv("ORYNAX_AV3", raising=False)
    sb, durs, words = _alcatraz()
    out, _ = ad.direct(json.loads(json.dumps(sb)), durs, words, "mystery", av3_on=False)
    for sc in out["scenes"]:
        a = sc.get("animation") or {}
        assert "av3" not in a and "atmos" not in a
        assert not any(x["type"] in av3.RIG_ACTIONS for x in a.get("actions", []))


def test_av3_catalog_matches_render():
    atm = (SRC / "Atmos.tsx").read_text()
    listed = re.search(r"export const ATMOS_TYPES = \[([^\]]*)\]", atm).group(1)
    assert set(re.findall(r'"([a-z_]+)"', listed)) == set(av3.ATMOS)
    rig = (SRC / "Rig.tsx").read_text()
    body = rig.split("export const RIG_WORLD")[1].split("\n};")[0]
    acts = (SRC / "ActorActions.tsx").read_text().split("export const ACTOR_WORLD")[1]
    rendered = set(re.findall(r"^  ([a-z_]+): \(", body, re.M)) | set(re.findall(r"^  ([a-z_]+): \(", acts, re.M))
    assert rendered == set(av3.RIG_ACTIONS)
    assert set(av3.RIG_ACTIONS) <= set(ad.WORLD_ACTIONS)


def test_av3_alcatraz_coherence_and_sync():
    sb, durs, words = _alcatraz()
    out, rep = ad.direct(sb, durs, words, "mystery", av3_on=True)
    assert not rep.get("av3_errors")
    sc = {s["scene_id"]: s["animation"] for s in out["scenes"] if s.get("animation")}
    # s08: «his ventilator opening was not ready» → la rejilla NO se abre, sobre la rejilla real de la pared
    s08 = sc["s08"]
    g = next(a for a in s08["actions"] if a["type"] == "grate_stuck")
    assert not any(a["type"] == "grate_open" for a in s08["actions"])
    assert g["layer"] == "bg" and abs(g["y"] - (420 + 0.75 * 490) / 1920) < 1e-3 and "vent_grille" in s08["hide_items"]
    rattles = [e["at"] for e in s08["sfx"] if e["sound"] == "grate_rattle"]
    assert rattles and all(abs(((t - g["at"]) / g["period"]) - round((t - g["at"]) / g["period"])) < 1e-3 for t in rattles)
    # s09: una sola balsa (la estática se oculta) y cada palada suena cuando la pala entra en el agua
    s09 = sc["s09"]
    r = next(a for a in s09["actions"] if a["type"] == "raft_launch")
    assert "raincoat_raft" in s09["hide_items"] and r["count"] == 3
    for e in (e for e in s09["sfx"] if e["sound"] == "paddle_splash"):
        ok = any(abs(((e["at"] - r["at"]) / r["period"] + i * 0.12) - round((e["at"] - r["at"]) / r["period"] + i * 0.12)) < 1e-3 for i in range(3))
        assert ok and r["at"] <= e["at"] < durs["s09"]
    assert {x["type"] for x in s09["atmos"]} >= {"water_surface", "fog_bank"}
    # s07: el reflector sale de una torre (no de la luna) y las siluetas cruzan articuladas
    s07 = sc["s07"]
    beam = next(x for x in s07["atmos"] if x["type"] == "volumetric_beam")
    assert beam.get("tower") and not any(a["type"] == "searchlight_sweep" for a in s07["actions"])
    assert any(a["type"] == "figures_cross" for a in s07["actions"]) and s07["replace_figures"]
    assert all(len(s["animation"].get("sfx", [])) <= av3.MAX_SFX for s in out["scenes"] if s.get("animation"))


def test_av3_sounds_and_pan():
    import numpy as np
    from video_engine import sound_design as sd
    for k in ("footstep_gravel", "paddle_splash", "water_push", "grate_rattle", "searchlight_on", "foghorn"):
        x = sd.EVENTS[k]()
        assert np.isfinite(x).all() and 0 < np.max(np.abs(x)) <= sd.REF_PEAK + 1e-6
    L, R = sd.render_scene({"sfx": [{"sound": "paddle_splash", "at": 0.5, "gain_db": -6, "pan": 0.0}]}, 2.0)
    assert np.max(np.abs(L)) > 0 and np.max(np.abs(R)) < 1e-9          # panorama fijo respetado


def test_cv_qa_separates_scene_motion_from_camera(tmp_path):
    import subprocess
    import numpy as np
    from video_engine import cv_qa
    if not cv_qa.available():
        pytest.skip("opencv no instalado (dependencia opcional)")
    import cv2
    rng = np.random.default_rng(7)
    tex = cv2.GaussianBlur((rng.uniform(0, 255, (480, 270))).astype(np.uint8), (0, 0), 2)
    frames = []
    for i in range(45):     # a: textura fija con zoom de cámara puro (sin nada que se mueva dentro)
        z = 1 + 0.004 * i
        M = cv2.getRotationMatrix2D((135, 240), 0, z)
        frames.append(cv2.warpAffine(tex, M, (270, 480), borderMode=cv2.BORDER_REFLECT))
    for i in range(45):     # b: textura fija y un objeto que cruza el encuadre
        f = tex.copy()
        cv2.rectangle(f, (10 + 5 * i, 200), (70 + 5 * i, 260), 255, -1)
        frames.append(f)
    v = tmp_path / "v.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "gray", "-s", "270x480", "-r", "15", "-i", "-",
                    "-pix_fmt", "yuv420p", "-crf", "12", str(v)], input=np.stack(frames).tobytes(), check=True)
    r = cv_qa.report(v, [("cam", 0, 3), ("obj", 3, 3)])
    assert r["scenes"]["obj"]["local_motion_pct"] > r["scenes"]["cam"]["local_motion_pct"]
    assert r["scenes"]["cam"]["camera_px_s"] > r["scenes"]["obj"]["camera_px_s"]


def test_av3_render_failure_falls_back_to_v2(monkeypatch, tmp_path):
    from video_engine.providers import render3d as r3
    from video_engine.providers.base import PollResult, VideoJob
    monkeypatch.setattr(r3, "RENDER_DIR", tmp_path)
    (tmp_path / "node_modules").mkdir()
    p = r3.Render3DProvider({"providers": {"render3d": {"durations": [4]}}})
    seen = []

    def fake(name, comp, props):
        seen.append(props["animation"])
        return PollResult(done=True, error="webgl") if props["animation"].get("av3") else PollResult(done=True, video_uri="ok.mp4")
    monkeypatch.setattr(p, "_render", fake)
    anim = {"version": 1, "av3": True, "atmos": [{"type": "water_surface"}], "hide_items": ["raincoat_raft"], "replace_figures": True,
            "actions": [{"type": "raft_launch", "at": 1}, {"type": "map_pin", "at": 1}],
            "sfx": [{"sound": "paddle_splash", "at": 1, "av3": True}, {"sound": "pin", "at": 1}]}
    job = VideoJob(scene_id="s09", prompt="", duration_s=4, extra={"scene": {"staging": {"setting": "generated"}, "animation": anim}})
    op = p.submit(job)
    res = p.poll(op)
    assert res.video_uri == "ok.mp4" and p.av3_fallbacks == ["s09"]
    v2 = seen[-1]
    assert "av3" not in v2 and "atmos" not in v2 and "hide_items" not in v2
    assert [a["type"] for a in v2["actions"]] == ["map_pin"] and [e["sound"] for e in v2["sfx"]] == ["pin"]


def test_av3_reframes_moved_grate_and_avoids_double_darkness():
    sb, durs, words = _alcatraz()
    out, _ = ad.direct(sb, durs, words, "mystery", av3_on=True)
    s04 = next(s for s in out["scenes"] if s["scene_id"] == "s04")["animation"]
    real_y = (420 + 0.75 * 490) / 1920                      # la rejilla dibujada en la pared
    work = next((a for a in s04["actions"] if a["type"] == "actor_work"), None)
    if work:   # «They carved openings»: un preso (silueta) talla junto a la rejilla real
        assert abs(work["oy"] - (real_y + 0.04)) < 0.02 and work["look"].get("silhouette") is True
    else:
        g = next(a for a in s04["actions"] if a["type"] == "grate_open")
        assert g["layer"] == "bg" and s04["pattern"] == "reveal"
        fy = (g["y"] - 0.55) * 1920 * 0.45                  # la cámara encuadra la rejilla real (no el suelo)
        assert abs(s04["camera"][-1]["y"] - fy) < 1.0
    # linterna + bombilla oscilante dejaban el plano casi negro (puerta visual F01)
    assert not any(e["type"] == "swing_light" for e in s04["atmos"])
