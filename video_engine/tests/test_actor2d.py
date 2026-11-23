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
    more = (SRC / "ActorMore.tsx").read_text().split("export const ACTOR_MORE")[1]
    found = set(re.findall(r"^  ([a-z_]+): \(", acts, re.M)) | {k for k in re.findall(r"^  ([a-z_]+): \(", more, re.M) if k.startswith("actor_")}
    assert found == set(ad.ACTOR_ACTIONS)
    assert set(ad.ACTOR_ACTIONS) <= set(anim.WORLD_ACTIONS)


def test_mona_lisa_gets_one_coherent_action_per_scene():
    plans, rep = _plan(json.loads(ML.read_text(encoding="utf-8")))
    assert not rep.get("av3_errors")
    got = {sid: [a["type"] for a in p.get("actions", [])] for sid, p in plans.items()}
    assert got["s02"] == ["actor_walk"] and got["s03"] == ["actor_take"] and got["s04"] == ["actor_walk"]
    assert got["s07"] == ["actor_stash"] and got["s08"] == ["actor_write"]
    s03 = plans["s03"]["actions"][0]
    assert s03["kind"] == "painting" and s03["src"] == "wall" and s03["portrait"] == "gioconda"
    s04 = plans["s04"]["actions"][0]
    assert s04["carry"] is True and s04["expr"] == "nervous"          # «wrapped the painting … walked out»
    assert s03["look"] == plans["s07"]["actions"][0]["look"]           # mismo personaje, mismo aspecto en todo el vídeo
    for sid in ("s02", "s03", "s04", "s07", "s08"):
        assert plans[sid]["replace_figures"] and len(plans[sid]["camera"]) >= 2


def test_footsteps_match_gait_formula():
    plans, _ = _plan(json.loads(ML.read_text(encoding="utf-8")))
    a = plans["s02"]["actions"][0]
    steps = [e["at"] for e in plans["s02"]["sfx"] if e["sound"] == "footstep_stone"]
    # Scroll-walk uses travelled metres / actual stride, not the older
    # fixed period of an in-place walk (same equation as synced_audio.py).
    from video_engine.synced_audio import WALK_STRIDE, W
    period = float(a["period"])
    if a.get("scroll"):
        distance = abs(float(a["x2"]) - float(a["x"])) * W
        period = max(.01, float(a["dur"]) * WALK_STRIDE *
                     max(.1, float(a.get("scale", .95))) *
                     max(.35, float(a.get("amp", 1))) / max(distance, .001))
    assert steps and all(
        abs((t - a["at"]) / (period / 2) - round((t - a["at"]) / (period / 2))) < 1e-3
        for t in steps
    )


def test_silhouettes_stay_silhouettes_and_costumes_follow_era_and_role():
    from video_engine import costume
    sb = json.loads(ML.read_text(encoding="utf-8"))
    sb["cast"][0]["representation"] = "silhouette"                    # silueta obligatoria → actúa, pero sin rasgos
    plans, _ = _plan(sb)
    assert plans["s03"]["actions"][0]["look"]["silhouette"] is True
    cop = {"cast_id": "officer_1", "representation": "generic_figure", "visual_description": "Police officer"}
    assert costume.look_for({"case": {"event_date": "1934-07-22"}}, cop)["hat"] == "police"
    det = {"cast_id": "agent", "representation": "generic_figure", "visual_description": "FBI agent"}
    assert costume.look_for({"case": {"event_date": "1934-07-22"}}, det)["hat"] == "fedora"
    assert costume.look_for({"case": {"event_date": "1999-03-26"}}, det)["hat"] == "none"
    woman = {"cast_id": "w", "representation": "generic_figure", "visual_description": "Young woman", "traits": {"presentation": "female"}}
    assert costume.look_for({"case": {"event_date": "1925"}}, woman)["skirt"] is True


def test_every_storyboard_plans_without_errors_and_people_act():
    import glob
    acted = 0
    for f in sorted(glob.glob(str(REPO / "storyboards" / "*.json"))):
        sb = json.loads(Path(f).read_text(encoding="utf-8"))
        if "scenes" not in sb or "narration" not in sb:
            continue
        plans, rep = _plan(sb)
        assert not rep.get("av3_errors"), (f, rep.get("av3_errors"))
        acted += sum(1 for p in plans.values() for a in p.get("actions", []) if a["type"] in ad.ACTOR_ACTIONS)
    assert acted >= 40


def test_no_actor_overlay_on_ai_illustrations(tmp_path):
    from video_engine.providers import render3d as r3
    from video_engine.providers.base import VideoJob
    img = tmp_path / "x.png"
    img.write_bytes(b"\x89PNG\r\n")
    anim_ = {"version": 1, "actions": [{"type": "actor_walk", "at": 0}, {"type": "map_pin", "at": 1}]}
    comp, props = r3.build_props(VideoJob(scene_id="s1", prompt="", duration_s=4, extra={"scene": {"_image": str(img), "animation": anim_}}))
    assert comp == "Still2D" and [a["type"] for a in props["animation"]["actions"]] == ["map_pin"]


def test_object_continuity_and_wrapping():
    plans, _ = _plan(json.loads(ML.read_text(encoding="utf-8")))
    assert plans["s03"]["actions"][0]["portrait"] == "gioconda" == plans["s07"]["actions"][0]["portrait"]
    assert plans["s04"]["actions"][0]["kind"] == "bundle"     # «wrapped the painting in his work clothes»


def test_library_heist_and_interrogation_are_directed_correctly():
    from video_engine.scene_catalog import preflight
    sb = {"case": {"event_date": "1950-01-17"}, "persons": [{"person_id": "p1", "role": "perpetrator"}],
          "cast": [{"cast_id": "robber", "person_id": "p1", "representation": "generic_figure", "visual_description": "masked thief"},
                   {"cast_id": "teller", "representation": "generic_figure", "visual_description": "bank teller, woman"}],
          "narration": {"segments": [{"scene_id": "s1", "text": "He grabbed the diamonds from the counter and ran."},
                                     {"scene_id": "s2", "text": "Detectives questioned the teller for hours."}]},
          "scenes": [{"scene_id": "s1", "shot_type": "reconstruction_3d", "environment": {"location": "bank lobby"}, "visual_prompt": "1950 bank lobby"},
                     {"scene_id": "s2", "shot_type": "reconstruction_3d", "environment": {"location": "interrogation room"}, "visual_prompt": "police interrogation room"}]}
    ad.assign_sets(sb)
    sb, _, _ = preflight(sb)
    plans, _ = _plan(sb)
    s1, s2 = plans["s1"]["actions"], plans["s2"]["actions"]
    assert s1[0]["type"] == "actor_take" and s1[0]["asset_id"] == "jewels" and s1[0]["src"] == "surface"   # «counter» no es «count»
    assert [a["type"] for a in s2] == ["actor_talk", "actor_idle"]                                         # el detective pregunta
    assert s2[0]["look"]["_preset"].startswith("chr_detective") and s2[1]["look"].get("skirt") is True        # a la cajera


def test_sentence_subject_decides_who_acts():
    """El sujeto de la frase actúa: «a witness pointed at him» → señala el testigo; «investigators reviewed…» → un investigador."""
    from video_engine.scene_catalog import preflight
    sb = {"case": {"event_date": "1950-01-17"}, "persons": [{"person_id": "p1", "role": "perpetrator"}],
          "cast": [{"cast_id": "robber", "person_id": "p1", "representation": "generic_figure", "visual_description": "masked thief"}],
          "narration": {"segments": [{"scene_id": "s1", "text": "At trial, a witness pointed at him."},
                                     {"scene_id": "s2", "text": "Years later, investigators reviewed the old case files."}]},
          "scenes": [{"scene_id": "s1", "shot_type": "reconstruction_3d", "environment": {"location": "courtroom"}, "visual_prompt": "courtroom"},
                     {"scene_id": "s2", "shot_type": "reconstruction_3d", "environment": {"location": "archive records room"}, "visual_prompt": "archive"}]}
    ad.assign_sets(sb)
    sb, _, _ = preflight(sb)
    plans, _ = _plan(sb)
    s1, s2 = plans["s1"]["actions"], plans["s2"]["actions"]
    assert s1[0]["type"] == "actor_point" and not s1[0]["look"].get("_preset", "").startswith("chr_thief")
    assert s1[1]["look"]["_preset"].startswith("chr_thief")                                  # el señalado: el acusado
    assert s2[0]["type"] == "actor_read" and s2[0]["look"]["_preset"].startswith("chr_detective")


def test_researched_bodom_walks_survive_active_and_passive_narration():
    # Full requested choreography must survive grammar-based automatic
    # casting and reach real AV3 rig, not just exist in visual_requirements.
    from video_engine.production_contract import verify_delivered_actions
    f = REPO / "storyboards" / "2026-11-23-lake-bodom-1960-01-en.json"
    sb = json.loads(f.read_text(encoding="utf-8"))
    plans, rep = _plan(sb)
    assert not rep.get("av3_errors"), rep.get("av3_errors")
    for sid in ("s02", "s03", "s05", "s06"):
        acts = [a for a in plans[sid].get("actions", [])
                if a.get("type") == "actor_walk"]
        assert acts, (sid, plans[sid], rep.get("scenes", {}).get(sid))
        assert acts[0].get("scroll") is True
        assert acts[0].get("cast_id")
    result = verify_delivered_actions(sb)
    assert not result["ready_for_render"]
    assert {x["code"] for x in result["blocking"]} == {"ASSET_SLOW_WALK"}
    assert {x["scene_id"] for x in result["blocking"]} == {"s02", "s03", "s05", "s06"}
