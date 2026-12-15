from cutaway.engine import review, validate


def test_opening_requires_active_narrator_and_title():
    hero = {"type": "mascot", "look": "3d", "pose": "panic"}
    beat = {"head": "TIP WARS", "graphic": [hero], "cam": "whip"}
    visual = {"kind": "info", "bg": "toon_club", "beats": [beat]}
    ep = {"episode_id": "2026-12-16-demo-01-en", "scenes": [{"visual": visual}]}
    assert not validate._opening_errors(ep)
    for change in ({"graphic": None}, {"head": " "}, {"insert": "sign"},
                   {"graphic": dict(hero, who="secondary")}, {"graphic": dict(hero, pose="stand")}):
        visual["beats"] = [{**beat, **change}]
        assert validate._opening_errors(ep)
    picks = review.frames_for({"scenes": [{"id": "a", "start": 0, "frames": 30, "visual": visual}]})
    assert [f for f, *_ in picks] == [0, 24]
