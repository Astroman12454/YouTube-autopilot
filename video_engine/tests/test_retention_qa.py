"""Retención (guion, selección de historias), tarjeta QA por niveles y reglas de reparto del Actor 2D."""
import json
from pathlib import Path

from video_engine import actor_director as ad
from video_engine import qa_score, retention

REPO = Path(__file__).resolve().parents[2]
WOW = REPO / "storyboards" / "2026-11-21-wow-signal-1977-01-en.json"


def _sb(texts, cast=None):
    return {"narration": {"segments": [{"scene_id": f"s{i + 1:02d}", "text": t} for i, t in enumerate(texts)]}, "cast": cast or []}


def test_script_report_flags_slow_long_hook_and_cliches():
    r = retention.script_report(_sb(["In the year 1911, in the city of Paris, a very famous painting was quietly stolen from the museum.",
                                     "This shocking truth changed everything."] * 6))
    codes = {f["code"] for f in r["findings"]}
    assert {"R01", "R02", "R03", "R05", "R09"} <= codes
    assert r["score"] < 60


def test_script_report_good_script_scores_high():
    sb = json.loads(WOW.read_text(encoding="utf-8"))
    r = retention.script_report(sb)
    assert 25 <= r["est_s"] <= 37
    assert r["score"] >= 70
    assert not [f for f in r["findings"] if f["code"] in ("R03", "R04", "R06", "R07", "R09")]


def test_story_score_prefers_feasible_stories():
    good = retention.story_score("A radio signal from space vanished and was never heard again; only a printout remains", 1)
    bad = retention.story_score("Gang shootout and car chase through a crowd after a museum painting heist", 6)
    assert good["score"] > bad["score"] and good["fit"] == "alto" and bad["fit"] == "bajo"


def test_scorecard_levels_never_self_approve():
    m = {"qa": {"checks": [{"name": "duration", "passed": True}]}, "video": {"duration_s": 33},
         "qa_live": {"audio": {"true_peak_dbtp": -0.2, "integrated_lufs": -15, "clipping": True},
                     "motion": {"scenes": {"s01": {"mean_change": 1.0, "longest_static_s": 3.0}}},
                     "cv": {"scenes": {"s01": {"local_motion_pct": 2.0, "jumps_s": [], "judder": 0.01, "sharpness": 900}}}},
         "visual_gate": {"passed": True, "frame_qa": {"per_scene": {"s01": {"empty_frames": 0}}}}, "storyboard_lint": [], "warnings": []}
    sc = qa_score.scorecard(m)
    lv = sc["levels"]
    assert not lv["1_technical"]["passed"]                       # saturación
    assert sc["scenes"]["s01"]["score"] < 70 and not lv["3_visual_automatic"]["passed"]
    assert lv["4_editorial_approval"]["status"] == "PENDING_HUMAN"
    assert lv["5_publication_authorization"]["status"] == "NOT_AUTHORIZED"


def test_new_verbs_map_to_verified_actions():
    assert ad.choose_verb("Days later, he examined the computer printout.") == "examine"
    assert ad.choose_verb("She looked out the window at the street.") == "window"
    assert ad.choose_verb("He sat down at the console.") == "sit"
    assert ad.choose_verb("He knocked and opened the door.") == "door"
    for a in ("actor_run", "actor_look", "actor_sit", "actor_door", "actor_window", "actor_examine"):
        assert a in ad.ACTOR_ACTIONS


def test_wow_plan_one_person_forced_actions_and_locked_inserts():
    from video_engine.tests.test_actor2d import _plan
    plans, rep = _plan(json.loads(WOW.read_text(encoding="utf-8")))
    assert not rep.get("av3_errors")
    got = {sid: [a["type"] for a in p.get("actions", [])] for sid, p in plans.items()}
    assert got["s01"] == ["fx_signal"] and got["s04"] == ["insert_printout"] and got["s08"] == ["fx_signal"]
    assert got["s02"] == ["actor_window"] and got["s03"] == ["actor_examine"] and got["s05"] == ["actor_look"]
    assert got["s06"] == ["actor_sit"] and got["s09"] == ["actor_walk"]
    assert plans["s04"]["actions"][0]["mark"] == "6EQUJ5"            # el dato real sobrevive al saneado
    for sid, p in plans.items():                                       # una persona por plano
        assert sum(1 for a in p.get("actions", []) if a["type"].startswith("actor_")) <= 1, sid


def test_interrogation_has_no_face_to_face_pair():
    sb = {"cast": [{"cast_id": "det", "name": "Detective Moss", "role": "detective"}, {"cast_id": "sus", "name": "John Roe", "role": "suspect"},
                   {"cast_id": "w", "name": "Ann Lee", "role": "witness"}],
          "persons": [], "narration": {"segments": [{"scene_id": "s1", "text": "Detectives questioned John Roe for hours."}]},
          "scenes": [{"scene_id": "s1", "shot_type": "reconstruction_3d", "staging": {"setting": "interior_night",
                      "figures": [{"cast_id": "det"}, {"cast_id": "sus"}, {"cast_id": "w"}]}}]}
    out = ad.direct_scene(sb, sb["scenes"][0], {"actions": [], "camera": []}, 4.0, [])
    people = [a for a in out["actions"] if a["type"].startswith("actor_")]
    assert len(people) <= ad.MAX_PEOPLE
    if len(people) == 2:
        a, b = people
        a_faces_b = (a.get("face", 1) == 1) == (b["x"] > a["x"])
        b_faces_a = (b.get("face", 1) == 1) == (a["x"] > b["x"])
        assert not (a_faces_b and b_faces_a)


def test_learning_ledger_rejects_invented_data(tmp_path):
    import pytest
    from video_engine import learning
    p = tmp_path / "l.json"
    p.write_text(json.dumps({"observations": []}), encoding="utf-8")
    with pytest.raises(ValueError):
        learning.record("ep", "tiktok", 48, {"views": 10}, "export", path=p)          # ventana no estándar
    with pytest.raises(ValueError):
        learning.record("ep", "tiktok", 24, {"views": 10}, "", path=p)                # sin fuente
    learning.record("ep", "tiktok", 24, {"views": 900, "avg_watch_s": 3.9}, "export TikTok", {"duration_s": 39}, path=p)
    s = learning.summary(json.loads(p.read_text()))
    assert s["tiktok@24h"]["n"] == 1 and "insuficiente" in s["tiktok@24h"]["conclusion"]
    assert s["tiktok@24h"]["mean_watch_ratio"] == 0.1
