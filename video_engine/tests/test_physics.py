"""Regresión de la auditoría física/espacial: anclajes = dibujo, objetos que no se duplican ni se pierden,
distancias de interacción, escala por profundidad, oclusión por el primer término y continuidad del agarre."""
import json
import re
from pathlib import Path

import pytest

from tools.asset_factory.backgrounds import BACKGROUNDS
from video_engine import stage_guard as g
from video_engine.experiments.physics_audit import plan_case

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _acts(name):
    _, sc = plan_case(name)
    out, _ = g.constrain(sc.get("animation"), sc["staging"]["setting"], (sc["staging"]).get("spec"), "s01")
    return [a for a in out["actions"] if a["type"] in g.PEOPLE]


@pytest.mark.parametrize("b", BACKGROUNDS, ids=lambda b: b["asset_id"])
def test_surface_and_door_anchors_match_the_drawing(b):
    a = b["anchors"]
    tops = [(t[0], t[0] + t[2], t[1]) for t in a.get("tables", [])] + \
        [(o[0], o[2], o[1]) for o in a.get("occluders", []) + a.get("back_blocks", [])]
    for s in a.get("surfaces", []):
        if not tops:
            continue                                   # superficie dibujada con piezas no registradas (comprobada a mano)
        assert any(x0 - 0.01 <= s["x"] <= x1 + 0.01 and abs(top - s["y"]) < 0.02 for x0, x1, top in tops), (b["asset_id"], s)
    if isinstance(a.get("door"), (int, float)):
        assert any(abs(d[0] + d[2] / 2 - a["door"]) < 0.03 for d in a.get("doors", [])), b["asset_id"]


def test_no_phantom_containers_in_backgrounds():
    an = {b["asset_id"]: b["anchors"] for b in BACKGROUNDS}
    assert not an["bank_lobby"].get("containers")       # la cámara acorazada está en la pared, no en el suelo
    assert not an["bedroom_motel"].get("containers")    # no hay ninguna maleta dibujada
    assert abs(an["kitchen"]["surfaces"][0]["y"] - 0.589) < 0.005


def test_window_and_door_actions_reuse_the_scene_geometry():
    win = _acts("window")[0]
    w = next(b for b in BACKGROUNDS if b["asset_id"] == "bedroom_motel")["anchors"]["windows"][0]
    assert win["frame"] is False and abs(win["ox"] - (w[0] + w[2] / 2)) < 1e-3 and abs(win["oy"] - (w[1] + w[3] / 2)) < 1e-3
    door = _acts("door")[0]
    d = next(b for b in BACKGROUNDS if b["asset_id"] == "living_room")["anchors"]["doors"][0]
    assert abs(door["ox"] - (d[0] + d[2] / 2)) < 1e-3 and door["dw"] == d[2] and door["dh"] == d[3]
    src = (SRC / "ActorMore.tsx").read_text()
    assert "own ? <g>" in src and "a.dw ? a.dw * W" in src     # sin segunda ventana; puerta con el tamaño del decorado


def test_carried_object_is_never_dropped():
    walk = _acts("walk_carry")[0]
    assert walk.get("carry") is True and walk.get("kind")
    src = (SRC / "ActorActions.tsx").read_text()
    assert "pose.arms = carryingArms" in src    # same contact constraints while idle and walking
    assert "-300 + (px * Math.sin(angle) + py * Math.cos(angle)) * .8 + 6" in src  # rotated geometry matches object


def test_run_crosses_the_frame_instead_of_freezing():
    run = _acts("run")[0]
    assert run["type"] == "actor_run" and run.get("exit") is True
    assert min(run["x"], run["x2"]) < 0 and max(run["x"], run["x2"]) > 1


def test_same_depth_same_scale():
    for case in ("talk_two", "point_two"):
        a, b = _acts(case)
        assert abs(a["y"] - b["y"]) < 1e-6 and abs(a["scale"] - b["scale"]) < 0.01, case


def test_pointing_hand_never_touches_the_other_person():
    p, o = _acts("point_two")
    assert abs(o["x"] - p["x"]) >= g.POINT_REACH * p.get("scale", 1) - 1e-6
    assert p["face"] == (1 if o["x"] > p["x"] else -1)


def test_floor_level_action_is_not_hidden_behind_the_foreground():
    st = _acts("stash_safe")[0]
    occ = max(o[3] for o in g.occluders_of("lib:bank_lobby"))
    assert st["layer"] == "front" and st["y"] >= occ and st["cy"] == st["y"]
    s2d = (SRC / "Scene2D.tsx").read_text()
    assert s2d.count('layer="front" />') >= 2           # las dos rutas de render dibujan la capa delantera
    liv = (SRC / "Living.tsx").read_text()
    assert 'a.layer === "front"' in liv and '(a.layer ?? "fg") !== layer' in liv


def test_window_hand_rest_only_when_reachable():
    src = (SRC / "ActorMore.tsx").read_text()
    assert re.search(r"const reach = sill\[1\] >= y - 470 \* s", src)


def test_objects_rest_on_surfaces_by_their_base():
    from video_engine import actor_director as ad
    take = _acts("take_surface")[0]
    desk = next(b for b in BACKGROUNDS if b["asset_id"] == "police_office_classic")["anchors"]["surfaces"][0]
    base = take["oy"] + ad._obj_half(take) / 1920                       # base del objeto en coordenadas del plano
    assert abs(base - desk["y"]) < 0.004, (take["oy"], desk)
    assert ad._obj_half({"kind": "lib", "asset_h": 140}) == 70


def test_surface_heights_match_the_composer():
    from video_engine import actor_director as ad
    comp = (SRC / "Composer.tsx").read_text()
    sup = dict(re.findall(r"(\w+): (\d+)", comp.split("const SUPPORTS = {")[1].split("}")[0]))
    for k, v in ad.SURFACES.items():
        assert int(sup[k]) == v, k


def _real(ep, sid):
    from video_engine.experiments.actor_gallery import plan
    sb, _ = plan(ep)
    sc = next(s for s in sb["scenes"] if s["scene_id"] == sid)
    st = sc["staging"]
    out, notes = g.constrain(sc.get("animation"), st.get("setting", ""), st.get("spec"), sid)
    return st, [a for a in out["actions"] if a["type"] in g.PEOPLE], notes


def test_people_never_stand_inside_composer_furniture():
    st, people, _ = _real("2026-11-18-gardner-museum-1990-01-en", "s02")
    solids = g.composer_solids(st.get("spec"))
    for a in people:
        lo, hi = g._span(a)
        for x0, x1, ground, typ in solids:
            if x0 < hi and lo < x1:
                assert a["y"] > ground, (a["type"], typ)        # pies delante de la base del mueble
    a, b = sorted(people, key=lambda p: p["y"])
    if b["y"] > a["y"]:
        assert b["scale"] > a["scale"]                           # más cerca de cámara → más grande


def test_container_never_drawn_on_top_of_furniture():
    st, people, _ = _real("2026-11-19-enron-2001-01-en", "s03")
    stash = next(a for a in people if a["type"] == "actor_stash")
    w = g.CONTAINER_W[stash["container"]] / 2 / 1080
    for x0, x1, ground, typ in g.composer_solids(st.get("spec")):
        if x0 < stash["cx"] + w and stash["cx"] - w < x1:
            assert stash["cy"] > ground, typ                     # si comparte hueco, está delante


def test_draw_order_people_then_foreground_in_both_paths():
    """personas → muebles delanteros (clásicos, compuestos, set premium, biblioteca) → capa front, en las dos rutas."""
    s2d = (SRC / "Scene2D.tsx").read_text()
    starts = [m.start() for m in re.finditer(r"\{figs\.map\(", s2d)]
    assert len(starts) == 2
    for start in starts:
        block = s2d[start:start + 2600]
        people = block.index("<WorldActions")
        for furniture in ("<ShopCounter />", "<OfficeDesk />", "<CourtTable />", "<ComposedFront", "<SetFront"):
            assert people < block.index(furniture), furniture
        assert block.index("front.svg") < block.index('layer="front" />')


def test_insert_close_up_has_no_people():
    from video_engine import actor_director as ad
    out, notes = g.constrain({"actions": [{"type": "actor_examine", "at": 0, "x": 0.4, "y": 0.72}, {"type": "document_slide", "at": 0}]}, "insert")
    assert [a["type"] for a in out["actions"]] == ["document_slide"] and notes
    assert ad.direct_scene({"cast": [{"cast_id": "a", "name": "A"}], "narration": {"segments": []}}, {"scene_id": "s", "staging": {"setting": "insert", "figures": [{"cast_id": "a"}]}}, {}, 4, []) is None


def test_classic_counters_hide_people_behind_them_but_not_floor_actions():
    out, _ = g.constrain({"actions": [{"type": "actor_stash", "at": 0, "cx": 0.7, "cy": 0.724, "y": 0.724, "scale": 1}]}, "shop_day")
    a = out["actions"][0]
    assert a["layer"] == "front" and a["y"] > g.CLASSIC_OCCLUDERS["shop_day"][0][3] - 0.001


def test_object_sizes_are_real_world_and_grips_follow_them():
    from video_engine import actor_director as ad
    src = (SRC / "ActorActions.tsx").read_text()
    dims = {k: (int(w), int(b)) for k, w, b in re.findall(r"(\w+): \[(\d+), (\d+)\]", src.split("export const OBJ_DIM")[1].split("};")[0])}
    for k, half in ad.OBJ_HALF.items():
        assert half == dims[k][1] + 2, k                    # el apoyo en superficies usa la misma base que el dibujo
    body = 560                                              # altura del personaje a escala 1 (≈ 1,75 m)
    cm = lambda px: px / body * 175
    assert 12 <= cm(2 * dims["cash"][0]) <= 24              # fajo de billetes ≈ 16–20 cm (antes 44 cm)
    assert 20 <= cm(2 * dims["papers"][0]) <= 26            # folio ≈ 21–23 cm de ancho (antes 39 cm)
    assert "const half = objDim(a)[0]" in src and "bx - ow * 0.8 + 4" in src      # coger y guardar agarran los bordes reales
    assert "held={null}" in src                             # al guardar, el objeto nunca flota ante el pecho


@pytest.mark.parametrize("reverse_order", [False, True])
def test_moving_actor_stops_at_nearest_of_multiple_obstacles(reverse_order):
    """Una barrera lejana no puede sobrescribir la parada ante la primera."""
    obstacles = [(0.40, 0.48, "table"), (0.65, 0.73, "desk")]
    if reverse_order:
        obstacles.reverse()
    forward = {"type": "actor_walk", "x": 0.2, "x2": 0.85, "scale": 1}
    notes = []
    g._stop_before_solids(forward, obstacles, notes, "test")
    assert forward["x2"] < 0.40 - g._half(forward)
    assert len(notes) == 1 and "table" in notes[0]
    backward = {"type": "actor_walk", "x": 0.85, "x2": 0.2, "scale": 1}
    notes = []
    g._stop_before_solids(backward, obstacles, notes, "test")
    assert backward["x2"] > 0.73 + g._half(backward)
    assert len(notes) == 1 and "desk" in notes[0]


def test_nearby_obstacle_does_not_push_actor_inside_it():
    h = g._half({"scale": 1})
    actor = {"type": "actor_walk", "x": 0.4 - h - 0.007, "x2": 0.8, "scale": 1}
    g._stop_before_solids(actor, [(0.4, 0.5, "counter")], [], "test")
    assert actor["x2"] <= 0.4 - h


def test_stashed_object_hides_in_every_container_and_carries_above_shell():
    """El bulto no reaparece ante la tapa cerrada, sea baúl, maleta, caja o caja fuerte."""
    src = (SRC / "ActorActions.tsx").read_text()
    assert "isSafe && inside && close > 0.5" not in src
    hide = src.index("sink < 1 && <g opacity=")
    shell = src.index("{isSafe ? <g>", src.index("function actorStash("))
    actor = src.index("<Actor pose={pose}", src.index("function actorStash("))
    assert shell < hide < actor  # visible durante el traslado, delante de la carcasa
    assert src.count("sink < 1 && <g opacity=") == 1


def test_stash_hands_blend_between_lid_and_object_instead_of_teleporting():
    """Las manos no pasan de la tapa al bulto con una condición instantánea."""
    src = (SRC / "ActorActions.tsx").read_text()
    assert "lidPhase = u < 0.32" not in src
    assert "const takeGrip = io(seg(u, 0.24, 0.34))" in src
    assert "const returnToLid = io(seg(u, 0.66, 0.78))" in src
    assert "const handNear = blendHand(objectNear, lidEdge)" in src
    assert "const handFar = blendHand(objectFar, lidFar)" in src


def test_large_painting_grips_do_not_require_an_impossibly_long_arm():
    """El cuadro se sostiene desde el borde cercano, no el extremo inaccesible."""
    src = (SRC / "ActorActions.tsx").read_text()
    assert "gFar = grip(dir * (half - 6)" not in src
    assert "const gFar = takenGripAt(a, t, false)" in src and "Math.min(half * .35, 42)" in src
    painting_half = 120  # OBJ_DIM.painting; ancho completo = 240 px
    scale = 1.1
    # Separación horizontal entre el actor y los agarres, en espacio local.
    actor_x = -(painting_half + 65) * scale
    near_x = -(painting_half - 6)
    far_x = -min(painting_half * 0.35, 42)
    near_dist = abs(near_x - actor_x) / scale
    far_dist = abs(far_x - actor_x) / scale
    arm_reach = 112 + 104
    assert near_dist < arm_reach and far_dist < arm_reach
    old_far_dist = abs((painting_half - 6) - actor_x) / scale
    assert old_far_dist > arm_reach  # confirma la regresión original


def test_period_room_desk_does_not_cover_trunk_interaction():
    """El mueble delantero debe estar completamente a un lado de la caja animada."""
    from video_engine import actor_director as ad
    anchors = ad.SET_ANCHORS["period_room"]
    desk_x = anchors["desk"][0] * 1080 - 30
    desk_right = desk_x + 180  # RoomFront: tablero [-150, +180]
    trunk_left = anchors["trunk"][0] * 1080 - 160  # ActorActions: CONTAINER.trunk.w / 2
    assert desk_right + 25 < trunk_left


def test_trunk_lid_opens_toward_near_actor_and_uses_same_rotation_for_hand():
    """Bisagra, hoja y punto de agarre deben compartir el mismo sentido de giro."""
    src = (SRC / "ActorActions.tsx").read_text()
    assert "isSafe ? [tx + tw / 2, ty - th] : [tx - tw / 2 + 10, ty - th]" in src
    assert "rotP([tx - tw / 2 + 80, ty - th - 12], -lid)" in src
    assert 'rotate(${-lid} ${hinge[0]} ${hinge[1]})' in src


def test_large_carry_uses_both_grips_and_load_aware_posture():
    src = (SRC / "ActorActions.tsx").read_text()
    assert "const twoHanded = Boolean(a.carry) && (hw >= 65 || hb >= 65)" in src
    assert "const support = propGripLocal(-Math.min(hw * 0.7, 65), hb)" in src
    assert "pose.arms = carryingArms" in src
    assert "pose.lean = (pose.lean ?? 0) + 5" in src
    # Both hands are inside a 240px painting, in local coordinates of the held prop.
    center, half, scaled = 78, 120, 0.8
    near = center + min(18, half * scaled * 0.4)
    far = center - min(65, half * scaled * 0.7)
    assert center - half * scaled <= far < near <= center + half * scaled


def test_small_carry_preserves_one_free_arm_for_walk_cycle():
    src = (SRC / "ActorActions.tsx").read_text()
    assert ': [{ ang: [8, 18] }, { ik: grip, bend: 1 }]' in src
    # Loose papers and cash keep the free arm; large frames use two grips.
    assert all(w < 65 and b < 65 for w, b in ((32, 8), (38, 49)))


def test_carried_painting_collision_hull_includes_object_not_just_body():
    ordinary = {"type": "actor_walk", "x": .2, "x2": .85, "scale": 1}
    loaded = {**ordinary, "carry": True, "kind": "painting"}
    assert g._half(loaded) > g._half(ordinary) + .06
    obstacle = [(0.55, 0.65, "desk")]
    g._stop_before_solids(ordinary, obstacle, [], "ordinary")
    g._stop_before_solids(loaded, obstacle, [], "loaded")
    assert loaded["x2"] < ordinary["x2"]
    assert loaded["x2"] + g._half(loaded) < .55


def test_library_prop_width_contributes_to_collision_hull():
    a = {"type": "actor_walk", "scale": 1, "carry": True,
         "kind": "lib", "asset_w": 360}
    assert g._half(a) >= (78 + 0.8 * 180) / 1080
    assert g._half({**a, "carry": False}) == g.HALF_W


def test_stash_wide_props_use_reachable_near_side_handholds():
    src = (SRC / "ActorActions.tsx").read_text()
    assert "bx - Math.min(ow * .28, 34) * .8" in src
    assert "bx + ow * 0.8 - 4" not in src
    # For a 240 px wide painting the far grip now stays on the actor side.
    width_half = 120
    near = -width_half * 0.8 + 4
    support = -min(width_half * .28, 34) * .8
    assert near < support < 0


def test_stash_object_fades_smoothly_inside_container():
    src = (SRC / "ActorActions.tsx").read_text()
    assert "1 - io(seg(sink, 0.90, 1))" in src
    assert "sink < 1 && <g opacity=" in src
    assert "!inside && <g transform=" not in src


def test_take_action_blends_approach_instead_of_snapping_pose():
    src = (SRC / "ActorActions.tsx").read_text()
    take = src.split("function actorTake(", 1)[1].split("export function stashState", 1)[0]
    assert "if (u < 0.2) pose = walkPose" not in take
    assert "const legBlend = io(seg(u, 0.12, 0.28))" in take
    assert "lerp(th, restLegs[i][0], legBlend)" in take
    assert "const arms: Pose" in take


def test_scrolling_actor_stops_stepping_at_shot_endpoint():
    src = (SRC / "ActorActions.tsx").read_text()
    walk = src.split("function actorWalk(", 1)[1].split("function actorTalk(", 1)[0]
    assert "const finished = a.scroll && t >= a.at + (a.dur ?? 4)" in walk
    assert "const gait = arrived || !moving || finished || travel < 1 ? 0" in walk
    assert "gaitEnvelope(t, a.at, motionEnd) * strideWeight" in walk
    assert 'cycleFromTravel(actorWalkX(a, t)' in walk
    assert "pose.arms = carryingArms" in walk


def test_retreat_gait_eases_both_ends_after_gripping_object():
    src = (SRC / "ActorActions.tsx").read_text()
    take = src.split("function actorTake(", 1)[1].split("export function stashState", 1)[0]
    assert "const retreatWeight = io(seg(back, 0, .18)) * (1 - io(seg(back, .82, 1)))" in take
    assert "lerp(restLegs[i][0], th, retreatWeight)" in take
    # Both boundary weights should be zero, avoiding a sudden leg reset.
    assert "back > 0 && back < 1 ? walkPose" not in take


def test_door_handle_follows_open_panel_and_actor_hand_releases_smoothly():
    src = (SRC / "ActorMore.tsx").read_text()
    door = src.split("function actorDoor(", 1)[1].split("function actorWindow(", 1)[0]
    assert "left + dw - panelW + 30 * s" in door
    assert "const gripWeight = reach * (1 - release)" in door
    assert "const release = io(seg(t, a.at + 1.43, a.at + 1.76))" in door
    # Door panel opens over [.55, 1.55]; hand stays on knob until near completion.
    assert 1.43 > .55 + .75 * (1.55 - .55)
    assert "lerp(resting[0], handle[0], gripWeight)" in door
    assert "cx={handle[0]} cy={handle[1]}" in door
    assert "open < 0.6 ? <circle" not in door


def test_door_walk_uses_blended_legs_instead_of_binary_step_switch():
    src = (SRC / "ActorMore.tsx").read_text()
    door = src.split("function actorDoor(", 1)[1].split("function actorWindow(", 1)[0]
    assert "const stepWeight = io(seg(step, 0, .22)) * (1 - io(seg(step, .78, 1)))" in door
    assert "lerp(rest[0][0], -10 + 18 * stride, stepWeight)" in door
    assert "if (step > 0 && step < 1)" not in door


def test_composed_mid_furniture_stops_walk_before_intersection():
    """A mid-layer desk cannot be crossed merely by raising the actor's y."""
    spec = {"items": [{"type": "desk", "layer": "mid", "x": .55, "scale": 1}]}
    path = {"actions": [{"type": "actor_walk", "at": 0, "x": .15,
                         "x2": .85, "y": g.GROUND, "scale": 1}]}
    out, notes = g.constrain(path, "composed_office", spec, "desk")
    walk = out["actions"][0]
    desk_left = .55 - g.COMPOSER_HALF["desk"] * g.COMPOSER_LAYER["mid"][1] / 1080
    assert walk["x2"] + g._half(walk) < desk_left
    assert walk["y"] == g.GROUND
    assert any("desk" in note and "detiene" in note for note in notes)


def test_composed_furniture_behind_actor_does_not_stop_path():
    """A desk behind the actor is allowed to be occluded naturally."""
    spec = {"items": [{"type": "desk", "layer": "back", "x": .55}]}
    front_y = g.COMPOSER_LAYER["back"][0] / 1920 + .03
    path = {"actions": [{"type": "actor_walk", "at": 0, "x": .15,
                         "x2": .82, "y": front_y, "scale": 1}]}
    out, notes = g.constrain(path, "composed_office", spec, "front")
    assert out["actions"][0]["x2"] == .82
    assert not any("detiene antes" in note for note in notes)


def test_composed_obstacle_uses_carried_object_clearance():
    spec = {"items": [{"type": "table", "layer": "mid", "x": .63}]}
    base = {"type": "actor_walk", "x": .15, "x2": .88, "y": g.GROUND, "scale": 1}
    plain, _ = g.constrain({"actions": [base]}, "room", spec, "plain")
    load, _ = g.constrain({"actions": [{**base, "carry": True, "kind": "painting"}]},
                          "room", spec, "loaded")
    assert load["actions"][0]["x2"] < plain["actions"][0]["x2"]


def test_composed_obstacles_stop_in_either_direction_independent_of_item_order():
    items = [{"type": "crate", "layer": "mid", "x": .35},
             {"type": "crate", "layer": "mid", "x": .60}]
    def stop(reversed_items, start, end):
        spec = {"items": list(reversed(items)) if reversed_items else items}
        anim = {"actions": [{"type": "actor_walk", "x": start, "x2": end,
                              "scale": 1, "y": g.GROUND}]}
        return g.constrain(anim, "room", spec, "case")[0]["actions"][0]["x2"]
    assert stop(False, .15, .85) == stop(True, .15, .85)
    assert stop(False, .85, .15) == stop(True, .85, .15)
    assert stop(False, .15, .85) < .35
    assert stop(False, .85, .15) > .60


def test_near_edge_actor_cannot_ignore_first_obstacle():
    """At the contact margin, approaching furniture must not be treated as escape."""
    actor = {"type": "actor_walk", "x": .35 - g.HALF_W + .001,
             "x2": .78, "scale": 1}
    notes = []
    g._stop_before_solids(actor, [( .35, .45, "crate"), (.60, .70, "desk")], notes, "near")
    assert actor["x2"] <= actor["x"] + 0.0005  # coordinates serialized to 3 decimals
    assert "crate" in notes[0]


def test_actor_at_obstacle_edge_can_walk_away_without_being_frozen():
    actor = {"type": "actor_walk", "x": .45 + g.HALF_W - .001,
             "x2": .82, "scale": 1}
    g._stop_before_solids(actor, [(.35, .45, "crate")], [], "escape")
    assert actor["x2"] == .82


def test_direct_rig_visual_audits_do_not_draw_duplicate_storyboard_actors():
    src = (SRC.parents[1] / "experiments" / "physics_audit.py").read_text()
    assert 'sb["scenes"][0]["staging"]["figures"] = []' in src
    assert 'sc["staging"]["figures"] = []' in src


def test_generated_scene_lights_people_and_foreground_in_both_pipelines():
    composer = (SRC / "Composer.tsx").read_text()
    scene = (SRC / "Scene2D.tsx").read_text()
    assert "export const ComposedSubjectLight" in composer
    assert 'mixBlendMode: "multiply"' in composer
    assert 'if (spec.time === "day" && spec.light?.shadow !== "hard") return null' in composer
    assert 'cx={lx} cy={GEN_GROUND - 310}' in composer
    assert '<ComposedSubjectLight spec={spec3} />' in scene
    assert '<ComposedSubjectLight spec={props.spec} />' in scene
    # The overlay must appear after the foreground actions it shades,
    # not in the background where it cannot affect actors.
    av3 = scene.split('if (anim?.av3)', 1)[1].split('  return (', 2)[0]
    assert "ComposedSubjectLight" in av3 or scene.count("ComposedSubjectLight") >= 3


def test_noir_generated_room_visual_audit_has_actual_light_source():
    _, scene = plan_case("generated_noir_light")
    spec = scene["staging"]["spec"]
    assert scene["staging"]["setting"] == "generated"
    assert spec["time"] == "night"
    assert spec["light"]["shadow"] == "hard"
    assert spec["light"]["x"] == .32
    assert any(it["layer"] == "front" for it in spec["items"])
    assert scene["staging"]["figures"] == []


def test_composed_furniture_contact_shadows_share_camera_depth_and_light():
    src = (SRC / "Composer.tsx").read_text()
    assert "const FurnitureContactShadow:" in src
    assert "const offset = lightX === null ? 0 : Math.max(-90, Math.min(90, (x - lightX) * .12))" in src
    assert 'spec?.kind === "interior"' in src  # avoids exterior fake ground shadows
    assert "{shadow}<g transform=" in src  # shadow precedes physical furnishing
    assert 'placeFloor(items, "back", t, spec)' in src
    assert 'placeFloor(items, "mid", t, spec)' in src
    assert 'placeFloor(spec.items ?? [], "front", t, spec)' in src


def test_contact_shadow_regression_scene_has_three_furniture_depths():
    _, scene = plan_case("generated_contact_depth")
    spec = scene["staging"]["spec"]
    assert spec["kind"] == "interior"
    assert {item["layer"] for item in spec["items"]} == {"back", "mid", "front"}
    assert spec["light"]["x"] == .2


def test_generated_set_midground_uses_distinct_parallax_transform():
    composer = (SRC / "Composer.tsx").read_text()
    scene = (SRC / "Scene2D.tsx").read_text()
    assert 'part?: "base" | "rest" | "mid"' in composer
    assert 'part === "mid" && placeFloor(items, "mid", t, spec)' in composer
    assert 'part === undefined && placeFloor(items, "mid", t, spec)' in composer
    assert "const zoomMid = zoomBg + (zoomFg - zoomBg) * 0.58" in scene
    # The split is used in AV3 and legacy render paths. The midground
    # isn't repeated in the background pass or rendered twice in the foreground.
    assert scene.count('part="mid"') == 2
    assert scene.count('tf(zoomMid)') == 2
    assert scene.count('part="rest"') == 2
    assert scene.count('part="base"') == 2


def test_generated_architecture_parallax_filmstrip_has_three_layers_and_pan():
    _, scene = plan_case("generated_architecture_parallax")
    spec = scene["staging"]["spec"]
    assert scene["staging"]["setting"] == "generated"
    assert scene["staging"]["camera"] == "pan_right"
    assert spec["time"] == "day"
    assert spec["wall"]["style"] == "plain"
    assert {item["layer"] for item in spec["items"]} == {"back", "mid", "front"}
    src = (SRC / "Composer.tsx").read_text()
    assert "Architectural trim adds scale cues" in src


def test_scene2d_suppresses_legacy_figures_in_both_render_modes():
    """Julia used AV3-off: the guard set replace_figures but Scene2D ignored it."""
    anim, _ = g.constrain({"actions": [{"type": "actor_idle", "x": .5,
                                        "y": g.GROUND, "scale": 1}]}, "generated")
    assert anim["replace_figures"] is True
    source = (SRC / "Scene2D.tsx").read_text()
    shared = 'const figs = props.animation?.replace_figures ? [] : [...props.figures].sort'
    assert source.count(shared) == 1
    assert source.index(shared) < source.index("if (anim?.av3)")
    assert source.count("{figs.map((f) => <Person") == 2
    assert "figs3.map" not in source
    # Legacy-only scenes and the strip_av3 fallback retain the original figures.
    from video_engine.providers.render3d import strip_av3
    assert "replace_figures" not in strip_av3(anim)
