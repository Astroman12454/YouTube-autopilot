"""ORYNAX target-aware quality scoring preserves independent human approval."""
from video_engine.qa_score import scorecard


def manifest(duration, target):
    return {
        "video": {"duration_s": duration}, "target_duration_s": target,
        "retention": {"score": 100, "findings": [], "target_s": [25, 35]},
        "storyboard_lint": [],
        "visual_progression": {"score": 100, "blocking": [],
                               "review": [], "longest_identical_run": 1},
        "qa": {"checks": []},
    }


def test_45_second_true_crime_episode_is_not_penalized_for_its_target():
    narrative = scorecard(manifest(45, 45))["levels"]["2_narrative"]
    assert narrative["score"] == 100
    assert narrative["passed"] is True
    assert not any("duración real" in x for x in narrative["issues"])


def test_episode_much_longer_than_its_own_target_is_penalized():
    narrative = scorecard(manifest(45, 30))["levels"]["2_narrative"]
    assert narrative["score"] == 90
    assert any("duración real" in x for x in narrative["issues"])


def test_three_identical_scenes_block_progression_without_autopublish():
    m=manifest(45,45)
    m["visual_progression"]={"score": 45, "blocking": [
        {"code":"VSEQ_TRIPLICATE", "detail":"Three identical scenes"}],
        "review":[], "longest_identical_run":3}
    card=scorecard(m)
    narr=card["levels"]["2_narrative"]
    assert narr["passed"] is False
    assert narr["score"] == 45
    assert narr["episode_visual_progression"]["longest_identical_run"] == 3
    assert card["levels"]["4_editorial_approval"]["status"] == "PENDING_HUMAN"
