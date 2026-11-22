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
        assert board["evidence_family"] == ("case_file" if n <= 2 else "evidence_triptych" if n == 3 else "evidence_board")
        if n >= 4:
            assert len(board["layout_positions"]) == n


def test_three_sourced_unconnected_clues_get_distinct_triptych():
    scene = {"scene_id": "c01", "shot_type": "evidence_board", "board": {
        "title": "CASE FILE",
        "items": [{"type": "document", "text": "Recorded fact A"},
                  {"type": "note", "text": "Recorded fact B"},
                  {"type": "note", "text": "Recorded fact C"}]}}
    original = copy.deepcopy(scene["board"]["items"])
    evidence_scenes.direct_evidence({"case": {"title": "Case"}, "scenes": [scene]})
    assert scene["board"]["evidence_family"] == "evidence_triptych"
    assert scene["board"]["items"] == original
    assert "links" not in scene["board"]


def test_legacy_index_links_are_preserved_without_implying_a_real_connection():
    items = [{"type": "note", "text": str(i)} for i in range(3)]
    scene = {"shot_type": "evidence_board", "board": {
        "items": items, "links": [[0, 2]]}}
    evidence_scenes.direct_evidence({"scenes": [scene]})
    # Three genuine facts may be presented without any unsourced red string.
    # The source-backed narrative v2 module is the only way to show a link.
    assert scene["board"]["evidence_family"] == "evidence_triptych"
    assert scene["board"]["links"] == [[0, 2]]


def test_invalid_legacy_self_link_cannot_select_connected_layout():
    scene = {"shot_type": "evidence_board", "board": {
        "items": [{"type": "note", "text": "A"}, {"type": "note", "text": "B"}],
        "links": [[0, 0]]}}
    evidence_scenes.direct_evidence({"scenes": [scene]})
    assert scene["board"]["evidence_family"] == "case_file"


def test_routes_require_author_supplied_indices_not_faux_connections():
    source = (REPO / "video_engine/render3d/src/EvidenceSpecials.tsx").read_text()
    board = (REPO / "video_engine/render3d/src/Board2D.tsx").read_text()
    assert "const route=(p.route??[])" in source
    assert "const route = (props.route ?? [])" in board
    assert "p.route??pts.map" not in source
    assert "props.route : pts.map" not in board


def test_triptych_renderer_has_mobile_composition_and_no_fake_connections():
    src = (REPO / "video_engine/render3d/src/EvidenceTriptych.tsx").read_text()
    board = (REPO / "video_engine/render3d/src/Board2D.tsx").read_text()
    assert "export const EvidenceTriptych" in src
    assert "CASE DETAIL" in src
    assert "NO INFERRED LINKS" in src
    assert "props.evidence_family === \"evidence_triptych\"" in board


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


def test_map_family_uses_only_supplied_geography():
    board = {"title": "ILLUSTRATIVE ROUTE", "points": [
        {"label": "Island", "x": .2, "y": .4}, {"label": "Shore", "x": .75, "y": .8}],
        "route": [0, 1]}
    sb = {"episode_id": "route-case-A", "case": {"title": "Escape"},
          "scenes": [{"scene_id": "m1", "shot_type": "map", "board": board}]}
    evidence_scenes.direct_evidence(sb)
    assert board["evidence_family"] == "map_pins"
    assert board["route"] == [0, 1] and len(board["points"]) == 2


def test_archival_style_requires_explicit_document_context():
    news = {"scene_id": "n1", "shot_type": "document",
            "visual_prompt": "A newspaper case summary animated in vintage typography",
            "board": {"title": "ARCHIVE", "lines": ["Verified historic event"]}}
    ordinary = {"scene_id": "n2", "shot_type": "document",
                "visual_prompt": "Historical case document", "board": {"lines": ["Historic fact"]}}
    sb = {"case": {"title": "Archive"}, "scenes": [news, ordinary]}
    evidence_scenes.direct_evidence(sb)
    assert news["board"]["evidence_family"] == "archive_newspaper"
    assert ordinary["board"]["evidence_family"] == "case_file"
    assert news["board"]["lines"] == ["Verified historic event"]


def test_person_sheet_requires_explicit_named_identity_no_fake_mugshot():
    named = {"scene_id": "p1", "shot_type": "document", "board": {
        "person": {"name": "Jane Doe", "role": "Witness"}, "lines": ["Dated statement"]}}
    unnamed = {"scene_id": "p2", "shot_type": "document", "board": {"lines": ["Witness account"]}}
    sb = {"case": {"title": "Identity"}, "scenes": [named, unnamed]}
    evidence_scenes.direct_evidence(sb)
    assert named["board"]["evidence_family"] == "person_sheet"
    assert unnamed["board"]["evidence_family"] == "case_file"
    assert named["board"]["person"]["role"] == "Witness"


def test_episode_specific_layout_stays_deterministic():
    def plan(episode):
        sb = {"episode_id": episode, "case": {"title": "Shared case"}, "scenes": [
            {"scene_id": f"d{i}", "shot_type": "document", "board": {"lines": ["Confirmed"]}}
            for i in range(6)]}
        evidence_scenes.direct_evidence(sb)
        return [(s["board"]["layout_variant"], s["board"]["layout_seed"]) for s in sb["scenes"]]
    assert plan("episode-1") == plan("episode-1")
    assert plan("episode-1") != plan("episode-2")


def test_specials_have_prominent_authenticity_disclaimers():
    src = (REPO / "video_engine/render3d/src/EvidenceSpecials.tsx").read_text()
    assert "NOT TO SCALE" in src
    assert "NOT ORIGINAL PRESS" in src
    assert "NO SYNTHETIC MUGSHOT" in src


def test_newspaper_uses_large_text_not_tiny_two_column_body():
    src = (REPO / "video_engine/render3d/src/EvidenceSpecials.tsx").read_text()
    assert 'gridTemplateColumns:v===2?"1fr":"1fr 1fr"' not in src
    assert 'fontSize:i===0?clamp(' in src
    assert 'overflowWrap:"anywhere"' in src


def test_mobile_case_hero_prefers_documented_date_without_rewriting_facts():
    scene = {"scene_id": "hero", "shot_type": "document",
             "board": {"lines": ["Paris, France", "Museum", "August 21, 1911"]}}
    original = copy.deepcopy(scene["board"]["lines"])
    evidence_scenes.direct_evidence({"scenes": [scene], "case": {"title": "Museum"}})
    assert scene["board"]["hero_index"] == 2
    assert scene["board"]["lines"] == original


def test_explicit_hero_choice_is_preserved_and_bounds_checked():
    for chosen, expected in [(1, 1), (99, 2), (-2, 0)]:
        scene = {"scene_id": "hero", "shot_type": "document",
                 "board": {"hero_index": chosen,
                           "lines": ["A", "1911", "1913"]}}
        evidence_scenes.direct_evidence({"scenes": [scene]})
        assert scene["board"]["hero_index"] == expected


def test_mobile_hero_is_stable_across_rerenders():
    def build():
        return {"episode_id": "hero-repeat",
                "scenes": [{"scene_id": "s1", "shot_type": "document",
                            "board": {"lines": ["Who", "June 1962", "Where"]}}]}
    one, two = build(), build()
    evidence_scenes.direct_evidence(one)
    evidence_scenes.direct_evidence(two)
    assert one["scenes"][0]["board"]["hero_index"] == 1
    assert one["scenes"][0]["board"]["hero_index"] == two["scenes"][0]["board"]["hero_index"]
