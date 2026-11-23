"""Measured cut continuity enters the visible quality score, not human approval."""
from video_engine.qa_score import scorecard


def test_observed_cut_flash_reduces_visual_score_and_keeps_human_gate():
    m={"qa":{"checks":[]},"storyboard_lint":[],
       "retention":{"score":100,"findings":[]},"visual_progression":{"score":100},
       "visual_gate":{"passed":False, "frame_qa":{}},
       "qa_live":{"cuts":{"measured":True,"passed":False,
         "blocking":[{"code":"CUT_EXPOSURE_JUMP","detail":"Linked scene brightness jump"}],
         "review":[]}}}
    report=scorecard(m)
    visual=report["levels"]["3_visual_automatic"]
    assert visual["passed"] is False
    assert visual["score"] <= 80
    assert any("CUT_EXPOSURE_JUMP" in i for i in visual["issues"])
    assert report["levels"]["4_editorial_approval"]["status"]=="PENDING_HUMAN"
    assert report["levels"]["5_publication_authorization"]["status"]=="NOT_AUTHORIZED"
