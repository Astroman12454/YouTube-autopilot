"""Camera-only regressions: no narration, assets, or render required."""
from video_engine.camera_intent import actor_bounds, fit_actor_camera


def _walk(x=.25, x2=.75):
    return {"type": "actor_walk", "at": 0, "dur": 3, "x": x,
            "x2": x2, "y": 1390/1920, "scale": .85}


def test_walk_camera_keeps_both_endpoints_inside_portrait():
    anim = {"actions": [_walk()], "camera": [{"t": 0, "zoom": 1.5},
            {"t": 3, "zoom": 1.65}]}
    result = fit_actor_camera(anim, 3, hook=True)
    l, top, r, bottom = actor_bounds(anim["actions"])
    assert result["actions"] == anim["actions"]
    assert anim["camera"][0]["zoom"] == 1.5
    for k in result["camera"]:
        assert k["zoom"] < 1.5
        z = (1+(k["zoom"]-1)*1.25+.02)*1.055
        assert 540+z*(l-540-k["x"]) >= 67.8
        assert 540+z*(r-540-k["x"]) <= 1012.2
        assert 1056+z*(top-1056-k["y"]) >= 179.8
        assert 1056+z*(bottom-1056-k["y"]) <= 1650.2


def test_writer_bounds_use_rendered_position_and_tabletop():
    writer = {"type": "actor_write", "x": .7, "ox": .55,
              "y": .75, "scale": .9}
    l, _, r, _ = actor_bounds([writer])
    assert l <= .55*1080-250*.9-145*.9
    assert r >= .55*1080+220


def test_no_camera_override_for_evidence_or_deliberate_exit():
    for actions in ([], [{"type": "evidence_highlight", "x": .4}],
                    [dict(_walk(), exit=True)]):
        anim = {"actions": actions, "camera": [{"t": 0, "zoom": 1.5}]}
        assert fit_actor_camera(anim, 3) is anim


def test_two_actors_use_shared_full_shot_envelope():
    actions = [{"type": "actor_idle", "x": x, "y": .74, "scale": .85}
               for x in (.24, .76)]
    result = fit_actor_camera({"actions": actions}, 3)
    assert result["actions"] == actions
    assert len(result["camera"]) == 2
    assert all(abs(k["x"]) < 1e-6 for k in result["camera"])
