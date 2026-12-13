"""Ritmo de planos (Luis, 2-12-2026): «los mismos errores se cometen muchas veces; que no vuelva a pasar».

Norma del estudio de 19 Shorts virales: composición nueva cada ≤2,2 s. El 3D salió con planos de 4–8 s porque cada escena
era un único plano. Estas pruebas fallan si el plan de planos, el renderizador o los controles dejan de cumplirla.
"""
import json
import random
import re
from pathlib import Path

from cutaway.engine import shots, timeline
from cutaway.engine.run import narration_text
from cutaway.engine.validate import words
from cutaway.tests.refdata import mayday_only  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
SPEC = json.loads((ROOT / "cutaway" / "spec.json").read_text(encoding="utf-8"))


def test_plan_never_exceeds_rule_random():
    rnd = random.Random(7)
    for _ in range(500):
        dur = rnd.uniform(1.5, 16)
        beats = [0.0] + sorted(rnd.uniform(0, dur) for _ in range(rnd.randint(0, 6)))
        plan = shots.plan(beats, dur, rnd.randint(0, 9))
        assert plan[0]["at"] == 0
        assert shots.longest(plan, dur) <= shots.RULE_MAX_S + 1e-9
        ks = [p["k"] for p in plan]
        assert all(a != b for a, b in zip(ks, ks[1:]))


def test_plan_cuts_on_every_beat():
    plan = shots.plan([0, 1.2, 3.0, 4.1], 6.0, 0)
    ats = [p["at"] for p in plan]
    for b in (1.2, 3.0, 4.1):
        assert b in ats


@mayday_only
def test_every_3d_episode_gets_a_valid_shot_plan():
    eps = [p for p in (ROOT / "episodes").glob("*.json") if not p.name.startswith("_")]
    eps += [ROOT / "cutaway" / "tests" / "fixtures" / "inv_demo_mh370.json"]
    n = 0
    for p in eps:
        ep = json.loads(p.read_text(encoding="utf-8"))
        if ep.get("style") != "investigation":
            continue
        ws = words(narration_text(ep))
        tl = timeline.build(ep, timeline.proportional(ws, len(ws) / 3.0), 30)
        assert shots.check_props({"scenes": tl["scenes"]}) == [], p.name
        n += 1
    assert n >= 3


def test_renderer_obeys_the_plan_and_every_set_has_close_ups():
    inv3d = "\n".join((SRC / f).read_text(encoding="utf-8") for f in ("Inv3D.tsx", "InvAir.ts", "InvCommon.ts", "InvSea.ts", "InvLand.ts", "InvCity.ts"))
    assert "cameraPose(cur, cam, p.t, p.dur, shots)" in inv3d
    assert "shots={v.shots}" in (SRC / "InvScene.tsx").read_text(encoding="utf-8")
    data = {sp["id"] for f in (SRC / "scenarios").glob("*.json") for sp in __import__("json").loads(f.read_text(encoding="utf-8"))}
    for s in SPEC["inv_sets"]:
        if s in data:   # escenarios desde datos: sus detalles los comprueba test_locations
            continue
        fn = "build" + "".join(x.capitalize() for x in s.split("_"))
        if s == "atc":
            fn = "buildAtc"
        body = inv3d[inv3d.index(f"function {fn}("):]
        body = body[: body.index("\nfunction ", 10)] if "\nfunction " in body[10:] else body
        m = re.search(r"details: \[(.*?)\] as Det\[\]", body, re.S)
        assert m and m.group(1).count("[") >= 2, f"{s}: necesita al menos 2 encuadres de detalle"


def test_qa_blocks_slow_rhythm():
    qa = (ROOT / "cutaway" / "engine" / "qa.py").read_text(encoding="utf-8")
    assert "cambio de composición" in qa and "problems if blocking" in qa
    mq = (ROOT / "cutaway" / "engine" / "motion_qa.py").read_text(encoding="utf-8")
    assert 'TARGETS_INFO if style == "infographic" else TARGETS)' in mq   # el 3D se mide como el corte transversal
    run = (ROOT / "cutaway" / "engine" / "run.py").read_text(encoding="utf-8")
    assert "check_props(props, FPS)" in run
