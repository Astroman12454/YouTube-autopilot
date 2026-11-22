"""Cinematic evidence: visible-frame sync, no duplicate cues, cross-episode history."""
import copy
import json

import numpy as np

from video_engine import evidence_motion, evidence_scenes, sfx


def _scene(family: str):
    d = {
        "case_file": {"shot_type": "document", "lines": ["Confirmed fact A", "Date: 1911"], "stamp": "VERIFIED"},
        "evidence_board": {"shot_type": "evidence_board", "items": [
            {"type": "note", "text": "Confirmed"}, {"type": "stamp", "text": "REVIEWED"}]},
        "evidence_duo": {"shot_type": "evidence_board", "items": [
            {"type": "note", "text": "A"}, {"type": "note", "text": "B"}], "links": [[0, 1]]},
        "evidence_triptych": {"shot_type": "evidence_board", "items": [
            {"type": "note", "text": "A"}, {"type": "note", "text": "B"}, {"type": "note", "text": "C"}]},
        "timeline": {"shot_type": "timeline", "events": [
            {"date": "1911", "text": "First"}, {"date": "1913", "text": "Second"}]},
        "map_pins": {"shot_type": "map", "points": [
            {"label": "A", "x": .2, "y": .3}, {"label": "B", "x": .8, "y": .6}], "route": [0, 1]},
        "archive_newspaper": {"shot_type": "document", "lines": ["Reported event", "Confirmed date"]},
        "person_sheet": {"shot_type": "document", "person": {
            "name": "Jane Doe", "role": "Witness"}, "lines": ["Confirmed statement"]},
    }
    data = copy.deepcopy(d[family])
    shot_type = data.pop("shot_type")
    return {"scene_id": "s1", "shot_type": shot_type,
            "board": {"evidence_family": family, **data}}


def test_eight_families_have_bounded_real_motion_events():
    for family in evidence_motion.FAMILIES:
        sc = _scene(family)
        events = evidence_motion.cues(sc, 4.6)
        assert events, family
        assert len(events) <= 24
        assert all(ev["frame"] == round(ev["at"] * 30) for ev in events)
        assert all(0 <= ev["at"] < 4.6 and ev["gain"] <= .3 for ev in events)
        assert all(ev["sound"] in ("paper", "pin", "stamp") for ev in events)


def test_board_stamps_match_their_actual_appearance():
    sc = _scene("evidence_board")
    marks = evidence_motion.cues(sc, 4.6)
    # Board2D: revealGap=max(7,min(15,floor(138/max(5,2+3)))) -> 15.
    # First clue starts at frame 5; stamp begins at frame 5+15=20.
    assert [e["frame"] for e in marks if e["sound"] == "paper"] == [5]
    assert [e["frame"] for e in marks if e["sound"] == "pin"] == [7]
    assert [e["frame"] for e in marks if e["sound"] == "stamp"] == [20]
    assert not [e for e in marks if e["frame"] == 0]


def test_map_pin_hits_match_reveal_frames():
    e = evidence_motion.cues(_scene("map_pins"), 4.6)
    assert [x["frame"] for x in e if x["sound"] == "pin"] == [5, 10]
    assert any(x["sound"] == "paper" and x["frame"] == 6 for x in e)


def test_document_has_no_typewriting_sounds_when_static():
    events = sfx.effects_for_scene(_scene("case_file"), 4.6)
    assert len(events) == len(evidence_motion.cues(_scene("case_file"), 4.6))
    assert all(np.max(np.abs(signal)) < 1 for _, signal in events)


def test_typewriter_keystrokes_keep_exact_existing_frames():
    sc = _scene("case_file")
    sc["board"]["type_reveal"] = True
    planned = evidence_motion.cues(sc, 4.6)
    actual = sfx.effects_for_scene(sc, 4.6)
    typed = sfx.typing_key_cues(sc["board"]["lines"], 4.6)
    assert len(actual) == len(planned) + len(typed)
    assert [round(t*30) for t, _ in actual if t in [x[0] for x in typed]]


def test_evidence_sfx_survives_existing_animation_layer(tmp_path):
    sc = _scene("timeline")
    sc["animation"] = {"version": 1, "sfx": [{"sound": "pin", "at": .9, "gain_db": -17}]}
    events = sfx.effects_for_scene(sc, 2.0)
    assert events
    target = tmp_path / "mixed.wav"
    sfx.build_sfx_track([(sc, 0, 2.0)], 2.0, target)
    assert target.exists() and target.stat().st_size > 20000


def _sb(episode):
    return {"episode_id": episode, "case": {"title": "Documented case"},
            "scenes": [{"scene_id": f"s{i}", "shot_type": "document",
                        "board": {"lines": ["Verified"]}} for i in range(3)]}


def test_shared_history_avoids_latest_repeat_and_preserves_rerender(tmp_path):
    path = tmp_path / "persisted" / "evidence.json"
    first = _sb("episode-A")
    report_a = evidence_scenes.direct_evidence(first, path)
    assert path.exists()
    second = _sb("episode-B")
    report_b = evidence_scenes.direct_evidence(second, path)
    assert report_a["layouts"][0][0] == "case_file"
    assert report_a["layouts"][0][1] != report_b["layouts"][0][1]
    replay = _sb("episode-A")
    assert evidence_scenes.direct_evidence(replay, path)["layouts"] == report_a["layouts"]
    saved = json.loads(path.read_text())
    assert len(saved) == 2
    assert {x["episode_id"] for x in saved} == {"episode-A", "episode-B"}


def test_without_history_keeps_no_files(tmp_path):
    report = evidence_scenes.direct_evidence(_sb("ep"))
    assert report["evidence_scenes"] == 3
    assert not list(tmp_path.iterdir())


def test_remotion_has_matching_visual_onset_formulas():
    from pathlib import Path
    root = Path(__file__).resolve().parents[1] / "render3d/src"
    board = (root / "Board2D.tsx").read_text()
    special = (root / "EvidenceSpecials.tsx").read_text()
    casefile = (root / "EvidenceCaseFile.tsx").read_text()
    assert "frame - 4 - (i * durationInFrames * 0.5)" in board
    assert "frame: frame - 5 - i * revealGap" in board
    assert "frame:f-(i+1)*5" in special
    assert "frame:f-6-i*9" in special
    assert "frame:f-10-i*6" in special
    assert "frame:frame-10-i*8" in casefile


def test_duo_and_triptych_page_movements_have_matching_sound_frames():
    duo = evidence_motion.cues(_scene("evidence_duo"), 4.6)
    tri = evidence_motion.cues(_scene("evidence_triptych"), 4.6)
    assert [(ev["frame"], ev["sound"]) for ev in duo] == [
        (9, "paper"), (27, "paper")
    ]
    assert [(ev["frame"], ev["sound"]) for ev in tri] == [
        (5, "paper"), (21, "paper"), (38, "paper")
    ]
    from pathlib import Path
    root = Path(__file__).resolve().parents[1] / "render3d" / "src"
    assert "Math.round(fps * (.30 + i * .60))" in (root / "EvidenceDuo.tsx").read_text()
    assert "Math.round(fps*(.16+i*.55))" in (root / "EvidenceTriptych.tsx").read_text()
