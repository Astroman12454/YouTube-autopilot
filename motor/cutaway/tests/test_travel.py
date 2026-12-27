"""Andar de verdad por el escenario (Luis, 18-12-2026): path del personaje, pasos al ritmo de lo que avanza y cámara que le sigue."""
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _errs(g, bg="toon_kitchen"):
    e: list[str] = []
    validate._path_rules({"scenes": [{"id": "s1", "visual": {"beats": [{"bg": bg, "graphic": g}]}}]}, e)
    return e


def test_path_rules():
    assert _errs({"type": "mascot", "path": [[0.2, 0], [0.7, -3]]}) == []
    assert _errs({"type": "mascot", "path": [[0.2, 0]]})
    assert _errs({"type": "mascot", "path": [[1.4, 0], [0.5, 0]]})
    assert _errs({"type": "mascot", "path": [[0.2, 0], [0.5, 0]]}, bg="paper")
    assert _errs({"type": "mascot", "path": [[0.2, 0], [0.5, 0]], "move": [0.2, 0.5]})


def test_render_wiring():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "export function travelWorld" in ts and "la cámara le sigue" in ts
    assert ts.count("cyc = cycleOf(p, t, run, st)") == 4 and ts.count("gaitLegs(L, R, cyc, ") == 4   # pasos sin patinar en los 4 humanos (pie apoyado, 21-12-2026), cada uno al paso de su ánimo (27-12)
    assert ts.count("(p.heading ??") == 4                                               # mira hacia donde va
    assert "path: g.path" in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")


def test_momentum_fall_and_facing_each_other():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "inercia: corre, resbala al llegar" in ts and "tArrive" in ts
    assert ts.count("(p.turn ??") == 4                                                  # se giran hacia el otro
    assert "turn: faceTurn(w1.X - w2.X" in ts and "turn: faceTurn(w2.X - w1.X" in ts   # se miran, como mucho 3/4 (19-12-2026)


def test_companion_walks_figures_breathe_and_fall_kick():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "const trav2 = person2 && pair && (person2.path || person2.dir)" in ts          # el acompañante también anda
    assert "Golpe de cámara al caer" in ts
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "Nadie quieto del todo" in kit and "o.still" in kit            # la gente de los escenarios respira y mira a otro lado


def test_world_reacts_to_hero():
    """19-12-2026: la gente del sitio (figure y fans) se gira a mirar al protagonista cuando hace algo gordo."""
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "export const CROWD" in kit and kit.count(".crowd = true") >= 2
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "CROWD.on = (big || !!CROWD.act)" in ts and "(u as CrowdUp).crowd" in ts   # 22-12-2026: también con el campo «crowd» del beat
