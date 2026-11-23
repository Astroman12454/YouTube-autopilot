"""Aesthetic scene QA should never spend minutes repeating an intact clip."""
from unittest.mock import patch

from video_engine.quality_check import check_clip


def _inspect(black, frozen=0, duration=5):
    metadata={"streams":[{"codec_type":"video","codec_name":"h264"}],
              "format":{"duration":str(duration)}}
    with patch("video_engine.quality_check.probe", return_value=metadata), \
         patch("video_engine.quality_check.black_seconds", return_value=black), \
         patch("video_engine.quality_check.frozen_seconds", return_value=frozen):
        return check_clip("existing.mp4", planned_s=duration)


def test_two_seconds_of_dark_illustrated_fade_is_review_not_reason_to_rerender():
    report=_inspect(2.03)
    assert report["passed"],report
    assert any(x["name"]=="not_black" for x in report["review"])
    assert any(x["name"]=="not_fully_blank" and x["passed"] for x in report["checks"])


def test_a_still_painting_or_static_suspense_frame_is_review_not_total_failure():
    report=_inspect(0,frozen=4)
    assert report["passed"]
    assert any(x["name"]=="has_motion" for x in report["review"])


def test_ninety_percent_blank_video_cannot_be_delivered_as_real_scene():
    report=_inspect(4.7)
    assert not report["passed"]
    assert any(x["name"]=="not_fully_blank" and not x["passed"] for x in report["checks"])


def test_truncated_movie_is_a_real_blocker():
    report=_inspect(0,duration=2)
    assert not report["passed"]
    assert any(x["name"]=="duration" and not x["passed"] for x in report["checks"])


def test_healthy_scene_remains_successful_with_no_review_warning():
    report=_inspect(0,frozen=0)
    assert report["passed"] and report["review"]==[]
