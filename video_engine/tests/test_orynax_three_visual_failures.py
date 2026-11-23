"""Regression checks for three real-world ORYNAX visual defects.

These checks do not spend rendering/voice credits. Visual review of the next
generated MP4 is still required before certifying the look.
"""
from pathlib import Path
from video_engine import animation_director as director
from video_engine import evidence_scenes


def test_generated_sparse_board_positions_fill_portrait_frame():
    for variant in range(3):
        for count in (1, 2, 3):
            slots = evidence_scenes._positions(count, variant)
            assert len(slots) == count
            if count == 1:
                assert 760 <= slots[0][1] <= 1100
            else:
                assert max(y for _, y in slots) - min(y for _, y in slots) >= 330

BASE = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _scene(target=None, with_claim=True):
    st = {"setting": "generated",
          "spec": {"items": [{"type": "door", "x": 0.5, "layer": "mid"}]}}
    if target is not None:
        st["highlight_target"] = target
    return {"scene_id": "test", "shot_type": "reconstruction_3d",
            "staging": st, "evidence_basis": {"claim_ids": ["c01"] if with_claim else []}}


def test_incidental_narration_cannot_ring_an_arbitrary_prop():
    assert director._highlight_target(_scene(), "door") is None
    words = [(0.3, "The"), (0.7, "door"), (1.0, "was"), (1.3, "closed")]
    planned = director.plan_scene(_scene(), words, 4.3, 0.1, "dread", 1, {}, [], None)
    assert all(x["type"] != "evidence_highlight" for x in planned["actions"])


def test_only_explicit_claim_backed_target_is_highlighted():
    assert director._highlight_target(_scene("door", False), "door") is None
    mark = director._highlight_target(_scene("door"), "door")
    assert mark is not None and mark["target_type"] == "door"
    assert mark["evidence_verified"] is True
    assert mark["radius"] <= 175


def test_old_unverified_rings_are_not_rendered():
    src = (BASE / "Living.tsx").read_text(encoding="utf-8")
    assert "a.evidence_verified !== true" in src
    assert "|| !a.target_type" in src



def test_evidence_highlight_guard_is_executable_not_inside_a_comment():
    """Real user video regression: one literal backslash-n commented out
    the type/verification condition and drew red circles over empty walls."""
    src = (BASE / "Living.tsx").read_text(encoding="utf-8")
    start = src.index("export const EvidenceHighlights:")
    region = src[start:src.index("/** Connect unambiguous pickup", start)]
    lines = region.splitlines()
    condition = 'if (a.type !== "evidence_highlight" || a.evidence_verified !== true || !a.target_type || t < a.at) return [];'
    executable = [idx for idx, line in enumerate(lines) if line.strip() == condition]
    assert len(executable) == 1, (
        "Evidence type/verification guard is missing, commented out or joined "
        "to a preceding comment by a literal backslash-n")
    i = executable[0]
    assert lines[i].lstrip().startswith("if (")
    assert i > 0 and lines[i - 1].lstrip().startswith("//")
    assert r"\n    if (a.type" not in region
    assert region.index(condition) < region.index("trackedHighlight(a, actions, t)")


def test_timeline_mobile_spacing_and_duplicate_fact_caption_suppression():
    """Two documented cards must not overlap, and the sourced takeaway
    must not repeat an identical central card as a second massive caption."""
    src = (BASE / "NarrativeEvidence.tsx").read_text(encoding="utf-8")
    assert 'events.length===3?315:390' in src
    assert 'firstY+i*step' in src
    # Chronology is now a read-first layout: no competing bottom paragraph.
    timeline = src.split('export const TimelineBuild:React.FC<Props>=')[1].split(
        'export const MapRoute:React.FC<Props>=')[0]
    assert '<Caption' not in timeline
    assert 'timelineRevealFrames(durationInFrames, events.length)' in timeline
    assert 'const alreadyVisible = data.nodes.some' in src
    assert 'if (!takeaway || alreadyVisible) return null;' in src
    assert 'left:180,right:80,top:125,fontFamily:mono' in src  # avoid mobile close overlay


def test_sparse_board_uses_vertical_composition_without_fake_documents():
    src = (BASE / "Board2D.tsx").read_text(encoding="utf-8")
    assert "items.length === 2 ? [[115, 625], [570, 1070]]" in src
    assert "items.length <= 3 ? sparsePositions : POS" in src
    assert "items.slice(0, 7).map" in src


def test_mattock_touches_floor_and_has_contact_shadow():
    src = (BASE / "Composer.tsx").read_text(encoding="utf-8")
    segment = src.split("farm_mattock: () =>", 1)[1].split("mud_tracks: () =>", 1)[0]
    assert "M -110 0 L 90 -265" in segment
    assert '<ellipse cx={-110} cy={5}' in segment
    assert "M -110 -20 L" not in segment
