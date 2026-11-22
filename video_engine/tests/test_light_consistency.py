"""Step 6: real emitter provenance and consistent lighting across depth layers."""
from pathlib import Path
from video_engine.light_consistency import audit
from video_engine.composition_director import direct
from video_engine.scene_director import enrich, mood_light

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _spec(kind="interior", time="night", items=None, light=None):
    scene={"kind":kind,"time":time,"items":items or []}
    if light is not None:
        scene["light"]=light
    return scene


def _item(kind,x,layer="mid"):
    return {"type":kind,"x":x,"layer":layer,"scale":1}


def test_visible_lamp_is_realigned_with_its_physical_emitter():
    spec=_spec(items=[_item("floor_lamp", .19)],light={"type":"lamp","x":.84,"shadow":"hard"})
    out, qa=audit(spec)
    assert out["light"]["type"]=="lamp"
    assert out["light"]["x"]==.19
    assert out["light"]["shadow"]=="hard"
    assert any(f["code"]=="source_position_mismatch" for f in qa["findings"])
    assert qa["repaired"]==1
    assert spec["light"]["x"]==.84


def test_window_direction_comes_from_wall_window_only():
    s=_spec(items=[_item("window",.73,"wall")],light={"type":"window","x":.25})
    out,qa=audit(s)
    assert out["light"]["x"]==.73
    assert qa["unresolved"]==[]


def test_spurious_lamp_is_suppressed_without_inventing_a_fixture():
    s=_spec(items=[_item("table",.3)],light={"type":"lamp","x":.6,"shadow":"hard","haze":True})
    out,qa=audit(s)
    assert out["light"]["type"]=="ambient"
    assert out["light"]["shadow"]=="soft" and out["light"]["haze"] is False
    assert out["items"]==s["items"]
    assert qa["repaired"]==1


def test_invalid_police_beacon_is_not_cast_over_unrelated_farmland():
    s=_spec("exterior","night",items=[_item("farmhouse",.5,"back")],
            light={"type":"police","x":.4,"shadow":"hard"})
    out,qa=audit(s)
    assert out["light"]["type"]=="ambient"
    assert qa["findings"][0]["code"]=="source_not_visible"


def test_day_and_night_light_nature_is_constrained_by_time():
    day=audit(_spec("exterior","day",light={"type":"moon","x":.4,"shadow":"hard"}))[0]
    night=audit(_spec("exterior","night",light={"type":"sun","x":.4,"shadow":"hard"}))[0]
    assert day["light"]["type"]=="sun" and day["light"]["shadow"]=="soft"
    assert night["light"]["type"]=="moon" and night["light"]["shadow"]=="soft"


def test_interior_direct_sunlight_requires_a_real_window():
    s=_spec(items=[_item("desk", .4)],light={"type":"sun","x":.9,"shadow":"hard"})
    out,_=audit(s)
    assert out["light"]["type"]=="ambient"


def test_missing_light_uses_environmental_or_undirected_fallback():
    exterior=audit(_spec("exterior","night"))[0]
    indoor=audit(_spec("interior","night"))[0]
    assert exterior["light"]=={"type":"moon","x":.5,"shadow":"soft","haze":False}
    assert indoor["light"]=={"type":"ambient","x":.5,"shadow":"soft","haze":False}


def test_authored_offscreen_source_can_be_kept_with_explicit_motivation():
    s=_spec(items=[_item("desk",.3)],light={"type":"spot","x":.65,"shadow":"hard"})
    out,qa=audit(s,{"lighting_setup":"a handheld searchlight scans the desk"})
    assert out["light"]["type"]=="spot" and qa["unresolved"]==[]


def test_generic_tension_does_not_invent_spotlight():
    s=_spec(items=[_item("desk",.3)],light={"type":"spot","x":.65,"shadow":"hard"})
    out,qa=audit(s,{"lighting_setup":"a frightening moment with dramatic music"})
    assert out["light"]["type"]=="ambient"
    assert qa["findings"][0]["code"]=="unmotivated_spotlight"


def test_locked_staging_keeps_author_source_and_flags_problem():
    scene={"scene_id":"s-locked","shot_type":"reconstruction_3d",
           "staging":{"setting":"generated","spec_locked":True,
                      "spec":_spec(items=[_item("table",.5)],
                                   light={"type":"lamp","x":.8,"shadow":"hard"})}}
    out,qa=direct({"scenes":[scene]})
    assert out["scenes"][0]==scene
    assert qa["review"]==["s-locked"]
    assert qa["scenes"][0]["light_errors"]==1


def test_generated_scene_chooses_present_practical_not_mood_only():
    s=_spec(items=[_item("oil_lantern",.24,"mid"),_item("table",.6,"mid")])
    enriched=mood_light(enrich(s),"noir")
    assert enriched["light"]["type"]=="lamp"
    assert enriched["light"]["x"]==.24
    assert any(it["type"]=="oil_lantern" for it in enriched["items"])


def test_renderer_keeps_ambient_neutral_and_single_directional_source():
    src=(SRC/"Composer.tsx").read_text(encoding="utf-8")
    assert 'const L = spec.light ?? { type: "ambient", x: 0.5 }' in src
    assert 'if (L.type === "ambient") return null' in src
    assert 'if (!spec.light || spec.light.type === "ambient") return null' in src
    assert 'const offset = lightX === null ? 0' in src
    assert 'spec?.light && spec.light.type !== "ambient"' in src
    assert '<ComposedSubjectLight spec={spec3} />' in (SRC/"Scene2D.tsx").read_text()
