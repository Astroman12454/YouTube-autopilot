"""Step 3 — evidence reveal quality without inventing dossier content."""
import copy
from pathlib import Path

from video_engine import evidence_scenes

REPO = Path(__file__).resolve().parents[2]


def _case(links, episode="investigation"):
    board = {
        "title": "POLICE INVESTIGATION",
        "items": [
            {"type": "document", "text": "100+ inquiries"},
            {"type": "note", "text": "No culprit identified"},
        ],
        "links": links,
    }
    return {"episode_id": episode, "case": {"title": "Hinterkaifeck"},
            "scenes": [{"scene_id": "s07", "shot_type": "evidence_board",
                        "board": board}]}


def test_legacy_numeric_link_cannot_trigger_unsupported_relationship():
    sb = _case([[0, 1]])
    original = copy.deepcopy(sb["scenes"][0]["board"])
    evidence_scenes.direct_evidence(sb)
    b = sb["scenes"][0]["board"]
    assert b["evidence_family"] == "case_file"
    # Preserve historic storyboard data, but never infer a genuine connection
    # from raw display indices. Verified v2 relations have separate claim IDs.
    for name in ("title", "items", "links"):
        assert b[name] == original[name]
    assert b["hero_index"] in (0, 1)


def test_no_invented_link_for_two_unrelated_real_facts():
    sb = _case([])
    evidence_scenes.direct_evidence(sb)
    assert sb["scenes"][0]["board"]["evidence_family"] == "case_file"


def test_bad_link_cannot_create_visual_relationship():
    for links in ([[0, 2]], [[0, 0]], [[-1, 1]], [[True, 1]], ["nonsense"], [5]):
        sb = _case(links)
        evidence_scenes.direct_evidence(sb)
        assert sb["scenes"][0]["board"]["evidence_family"] == "case_file", links


def test_two_clue_layout_repeatable_without_history_or_paid_model():
    a = _case([[0, 1]])
    b = _case([[0, 1]])
    evidence_scenes.direct_evidence(a)
    evidence_scenes.direct_evidence(b)
    assert a == b


def test_renderer_uses_authored_text_and_only_authored_connection():
    duo = (REPO / "video_engine/render3d/src/EvidenceDuo.tsx").read_text()
    board = (REPO / "video_engine/render3d/src/Board2D.tsx").read_text()
    assert 'props.evidence_family === "evidence_duo"' in board
    assert 'String(it.text ?? "")' in duo
    assert "props.links ?? []" in duo
    assert "linked && progress > 0" in duo
    assert "ILLUSTRATED RECONSTRUCTION" in duo
    assert "CASE RECORD" in duo
    assert "translateY" in duo
