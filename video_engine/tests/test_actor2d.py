"""Actor 2D: catálogo y anclajes sincronizados con el render, decisiones del director y límites editoriales."""
import json
import re
from pathlib import Path

from video_engine import actor_director as ad
from video_engine import animation_director as anim

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src"
REPO = Path(__file__).resolve().parents[2]
ML = REPO / "storyboards" / "2026-11-20-mona-lisa-theft-1911-01-en.json"


def _plan(sb):
    ad.assign_sets(sb)
    for sc in sb["scenes"]:
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sc["scene_id"])
    words = {sc["scene_id"]: [[0.3 * i, w] for i, w in enumerate(sc["_text"].split())] for sc in sb["scenes"]}
    out, rep = anim.direct(sb, {s["scene_id"]: 4.6 for s in sb["scenes"]}, words, "mystery", av3_on=True)
    return {s["scene_id"]: s.get("animation") or {} for s in out["scenes"]}, rep


def test_anchors_and_catalog_match_render():
    src = (SRC / "Sets2D.tsx").read_text()
    anchors = json.loads(re.search(r"export const SET_ANCHORS = (\{.*?\});", src).group(1))
    assert anchors == ad.SET_ANCHORS
    acts = (SRC / "ActorActions.tsx").read_text().split("export const ACTOR_WORLD")[1]
    assert set(re.findall(r"^  ([a-z_]+): \(", acts, re.M)) == set(ad.ACTOR_ACTIONS)
    assert set(ad.ACTOR_ACTIONS) <= set(anim.WORLD_ACTIONS)


def test_mona_lisa_gets_one_coherent_action_per_scene():
    plans, rep = _plan(json.loads(ML.read_text(encoding="utf-8")))
    assert not rep.get("av3_errors")
    got = {sid: [a["type"] for a in p.get("actions", [])] for sid, p in plans.items()}
    assert got["s02"] == ["actor_walk"] and got["s03"] == ["painting_remove"] and got["s04"] == ["actor_walk"]
    assert got["s07"] == ["trunk_hide"] and got["s08"] == ["actor_write"]
    s04 = plans["s04"]["actions"][0]
    assert s04["carry"] is True and s04["expr"] == "nervous"          # «wrapped the painting … walked out»
    assert plans["s03"]["actions"][0]["look"] == "worker_smock" and plans["s07"]["actions"][0]["look"] == "worker_home"
    for sid in ("s02", "s03", "s04", "s07", "s08"):
        assert plans[sid]["replace_figures"] and len(plans[sid]["camera"]) >= 2


def test_footsteps_match_gait_formula():
    plans, _ = _plan(json.loads(ML.read_text(encoding="utf-8")))
    a = plans["s02"]["actions"][0]
    steps = [e["at"] for e in plans["s02"]["sfx"] if e["sound"] == "footstep_gravel"]
    assert steps and all(abs(((t - a["at"]) / (a["period"] / 2)) - round((t - a["at"]) / (a["period"] / 2))) < 1e-3 for t in steps)


def test_era_and_editorial_limits():
    alc = json.loads((REPO / "storyboards" / "2026-11-19-alcatraz-escape-1962-03-en.json").read_text(encoding="utf-8"))
    assert ad.assign_sets(alc) == []                                   # 1962: no hay decorados de esa época
    sb = json.loads(ML.read_text(encoding="utf-8"))
    sb["cast"][0]["representation"] = "silhouette"                    # silueta obligatoria → sin actor con rostro
    assert ad.assign_sets(sb) == []
