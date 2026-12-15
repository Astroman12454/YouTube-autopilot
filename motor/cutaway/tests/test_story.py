"""Historias originales para probar el validador sin datos de ningún canal."""
import pytest

from cutaway.engine import story
from cutaway.engine.validate import _humor_rules


def episode(fmt, *lines):
    return {"format": "humor", "exp": {"format": fmt}, "captions_style": "karaoke",
            "scenes": [{"narration": line} for line in lines]}


@pytest.mark.parametrize("fmt", ["spiral", "pov_paranoia"])
def test_changing_only_dates_and_numbers_is_not_escalation(fmt):
    ep = episode(fmt, "You wait for the DMV.",
                 "Day one. You wait.", "Day 2. You wait!", "Wednesday. YOU wait.",
                 "Thursday. You wait.", "Finally, you wait.", "How long would you wait?")
    assert any("plano" in e for e in story.story_errors(ep))


def test_turns_can_share_scenes_and_return_to_the_hook():
    ep = episode("spiral", "Your tip jar elbows you.",
                 "A quarter buys a chair. The dollars start a union.",
                 "Your elbow owes dues. Orlando names a street after your change.",
                 "Your tip jar elbows you.")
    assert story.story_errors(ep) == []
    ep["scenes"][-1]["narration"] = "Like and subscribe!"
    assert any("cierre" in e for e in story.story_errors(ep))


def test_only_the_last_question_must_avoid_two_choices():
    ep = episode("story", "Coffee or water?", "The mug drinks you.", "What would you order?")
    assert story.story_errors(ep) == []
    ep["scenes"][-1]["narration"] = "Pick a team. Mug OR human?"
    errors = []
    _humor_rules(ep, errors)
    assert any("dos opciones" in e for e in errors)


def test_prompt_uses_channel_focus_and_real_upgrade(monkeypatch, tmp_path):
    import datetime
    from cutaway.engine import testlane as t
    monkeypatch.setattr(t, "EP_DIR", tmp_path)
    monkeypatch.setattr(t, "channel", lambda: {"humor": {"narrator": "prueba"}})
    ep = {"exp": {"format": "spiral", "upgrade": "cam_sfx"}}
    text = t.build_prompt(datetime.datetime(2026, 12, 19), ep, idea={"cold_open": "CART RACE"})
    assert "CART RACE" in text and "ESPIRAL" in text and "Prueba" in text and "sin insert" in text
    t.autofix(ep, {})
    assert ep["upgrades"] == ["cam_sfx"]
    ep["exp"]["upgrade"] = "none"
    t.autofix(ep, {})
    assert ep["upgrades"] == []
