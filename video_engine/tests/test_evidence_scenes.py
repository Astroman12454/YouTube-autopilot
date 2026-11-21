"""Evidence layouts must be grounded, varied, legible and deterministic."""
import copy
import json
from pathlib import Path

from video_engine import animation_director, evidence_scenes
from video_engine.providers.render3d import build_props
from video_engine.providers.base import VideoJob

REPO = Path(__file__).resolve().parents[2]


def test_fact_counts_are_not_padded_to_three():
    for n in (1, 2, 3, 4, 5, 6, 7):
        scene = {"scene_id": "s01", "shot_type": "evidence_board",
                 "board": {"items": [{"type": "note", "text": f"Verified fact {i}"} for i in range(n)]}}
        sb = {"case": {"title": "Test case"}, "scenes": [scene]}
        evidence_scenes.direct_evidence(sb)
        board = scene["board"]
        assert len(board["items"]) == n
        assert board["evidence_family"] == ("case_file" if n <= 2 else "evidence_board")
        if n >= 3:
            assert len(board["layout_positions"]) == n


def test_no_fabricated_facts_or_photographs():
    case = {"case": {"title": "Evidence"}
            ,"scenes": [{"scene_id": "s01", "shot_type": "document",
                         "board": {"title": "CASE", "lines": ["Paris", "1911"]}},
                        {"scene_id": "s02", "shot_type": "evidence_board",
                         "board": {"items": [{"type": "note", "text": "Documented clue"}]}},
                        {"scene_id": "s03", "shot_type": "timeline",
                         "board": {"events": [{"date": "1911", "text": "Reported"}]}}]}
    before = [copy.deepcopy(s["board"]) for s in case["scenes"]]
    evidence_scenes.direct_evidence(case)
    for old, scene in zip(before, case["scenes"]):
        board = scene["board"]
        for key in ("title", "lines", "items", "events", "links"):
            assert board.get(key) == old.get(key)
        assert board["evidence_family"] in evidence_scenes.FAMILIES


def test_layouts_have_nonoverlapping_bounding_boxes_at_every_density():
    for count in range(1, 8):
        for variant in range(3):
            slots = evidence_scenes._positions(count, variant)
            assert len(slots) == count
            width, height = (280, 270) if count > 4 else (400, 330)
            for i, (x, y) in enumerate(slots):
                assert 70 <= x <= 800 and 380 <= y <= 1650
                for x2, y2 in slots[i + 1:]:
                    assert abs(x - x2) >= width or abs(y - y2) >= height


def test_layout_is_repeatable_but_adjacent_scenes_rotate():
    scenes = [{"scene_id": f"s{i}", "shot_type": "document",
               "board": {"lines": ["Name", "Date"]}} for i in range(5)]
    sb = {"case": {"title": "No repeats"}, "scenes": scenes}
    evidence_scenes.direct_evidence(sb)
    choices = [s["board"]["layout_variant"] for s in scenes]
    assert all(a != b for a, b in zip(choices, choices[1:]))
    assert choices == [s["board"]["layout_variant"] for s in
                       evidence_scenes_copy(sb)["scenes"]]


def evidence_scenes_copy(sb):
    cloned = copy.deepcopy(sb)
    evidence_scenes.direct_evidence(cloned)
    return cloned


def test_real_storyboards_preserve_all_original_clues():
    files = sorted((REPO / "storyboards").glob("*.json"))
    verified = 0
    for path in files:
        sb = json.loads(path.read_text(encoding="utf-8"))
        target = [s for s in sb.get("scenes", []) if s.get("shot_type") in
                  ("evidence_board", "document", "timeline") and isinstance(s.get("board"), dict)]
        snapshot = [copy.deepcopy(s["board"]) for s in target]
        evidence_scenes.direct_evidence(sb)
        for old, scene in zip(snapshot, target):
            for key in ("items", "lines", "events", "links", "title", "stamp"):
                assert old.get(key) == scene["board"].get(key), (path, scene.get("scene_id"))
            verified += 1
    assert verified >= 10


def test_real_board_props_reach_remotion():
    board = {"title": "CASE", "items": [{"type": "note", "text": "One"}]}
    scene = {"scene_id": "s1", "shot_type": "evidence_board", "board": board}
    evidence_scenes.direct_evidence({"case": {"title": "T"}, "scenes": [scene]})
    comp, props = build_props(VideoJob(scene_id="s1", prompt="", duration_s=4,
                                       extra={"scene": scene}))
    assert comp == "Board2D"
    assert props["evidence_family"] == "case_file"
    assert props["layout_variant"] in (0, 1, 2)


def test_animation_director_applies_evidence_planner():
    board = {"title": "CASE FACTS", "items": [{"type": "note", "text": "One"},
                                            {"type": "note", "text": "Two"},
                                            {"type": "note", "text": "Three"},
                                            {"type": "note", "text": "Four"}]}
    sb = {"case": {"title": "Valid"}, "scenes": [
        {"scene_id": "s1", "shot_type": "evidence_board", "board": board}]}
    out, _ = animation_director.direct(sb, {"s1": 4.0}, {"s1": []}, "mystery", av3_on=False)
    planned = out["scenes"][0]["board"]
    assert planned["evidence_family"] == "evidence_board"
    assert len(planned["layout_positions"]) == 4


def test_stamp_keeps_its_own_layout_slot_instead_of_overlapping_notes():
    render_src = (REPO / "video_engine/render3d/src/Board2D.tsx").read_text()
    assert 'left: Math.min(x, 380)' not in render_src
    assert 'left: x, maxWidth: compact ? 270 : 395' in render_src
