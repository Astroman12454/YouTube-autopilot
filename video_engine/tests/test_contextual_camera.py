"""Step 4: scene-grounded camera intent without arbitrary zoom/cuts."""
from pathlib import Path
from video_engine.camera_intent import subject_focus
from video_engine.animation_director import (
    _camera, _safe_camera_keys, select_camera_pattern, plan_scene,
)
from video_engine.scene_catalog import preflight

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _scene(typ="farmhouse", x=.72, layer="back", primary=None):
    item={"type":typ,"layer":layer,"x":x,"scale":1.0}
    return {"scene_id":"s4","shot_type":"reconstruction_3d",
            "staging":{"setting":"generated","brief":{"primary_subject":primary or typ.replace("_"," ")},
                       "spec":{"kind":"exterior","items":[item]}}}


def test_farmhouse_focus_uses_real_floor_and_layer():
    scene=_scene()
    target=subject_focus(scene)
    assert target is not None
    assert target["type"]=="farmhouse" and target["source"]=="authored_primary_subject"
    assert abs(target["x"]-.72)<.0001
    assert .40 < target["y"] < .70


def test_unverified_or_ambiguous_objects_cannot_become_closeups():
    scene=_scene(primary="unrelated archival finding")
    assert subject_focus(scene) is None
    assert select_camera_pattern(scene, "They found a letter",None,None,0,"mystery") == "drift"
    scene2=_scene()
    scene2["staging"]["spec"]["items"].append({"type":"farmhouse","layer":"mid","x":.4})
    assert subject_focus(scene2) is None


def test_no_floating_tabletop_camera_target_without_support():
    scene=_scene("radio", .5, "mid")
    assert subject_focus(scene) is None
    scene["staging"]["spec"]["items"].append({"type":"desk","layer":"mid","x":.5,"scale":1})
    assert subject_focus(scene) is not None


def test_subject_closeup_moves_toward_real_screen_object_safely():
    sc=_scene()
    target=subject_focus(sc)
    assert select_camera_pattern(sc,"A farmhouse stood isolated",None,None,0,"mystery")=="push"
    keys=_safe_camera_keys(_camera("push",4.,(target["x"],target["y"]),None,False),4)
    assert keys[-1]["zoom"]>keys[0]["zoom"]
    assert keys[-1]["x"]>0
    px=target["x"]*1080
    on_screen_x=540+keys[-1]["zoom"]*(px-540-keys[-1]["x"])
    assert 140<on_screen_x<940  # retain breathing room in portrait framing


def test_group_stays_wide_even_when_a_single_prop_is_visible():
    sc=_scene()
    sc["staging"]["figures"]=[{"cast_id":"a"},{"cast_id":"b"}]
    assert select_camera_pattern(sc,"The farmhouse was discovered",None,None,0,"dread") == "pull"


def test_group_reconstruction_wont_cut_to_action_closeup():
    sc=_scene()
    sc["staging"]["figures"]=[{"cast_id":"a"},{"cast_id":"b"}]
    action={"type":"door_open","at":1.1,"x":.7,"y":.6}
    assert select_camera_pattern(sc,"They opened a door",action,None,0,"dread") == "pull"


def test_empty_suspense_shot_gets_no_forced_push():
    sc=_scene(primary="evidence not on screen")
    anim=plan_scene(sc,[(.1,"A"),(.3,"strange"),(.7,"farm")],4.,.1,"dread",2,{},[],None)
    assert anim["pattern"]=="drift"
    assert anim["camera"]


def test_hook_does_not_start_with_oversized_closeup_on_unknown_target():
    calm=_safe_camera_keys(_camera("drift",4,None,None,True),4)
    grounded=_safe_camera_keys(_camera("push",4,(.68,.55),None,True),4)
    assert calm[0]["zoom"]<=1.12
    assert grounded[0]["zoom"]<=1.22
    assert grounded[0]["x"]>0
    source=(SRC/"Scene2D.tsx").read_text()
    assert "const kick = ck ? (props.hook ? 0.055 : 0.025)" in source


def test_preflight_respects_authored_repeated_camera_movement():
    sb={"scenes":[
        {"scene_id":"s1","staging":{"setting":"shop_day","camera":"pan_left"}},
        {"scene_id":"s2","staging":{"setting":"shop_day","camera":"pan_left"}},
    ]}
    result,notes,warnings=preflight(sb)
    assert [s["staging"]["camera"] for s in result["scenes"]]==["pan_left","pan_left"]
    assert not any("variedad de planos" in n for n in notes)
