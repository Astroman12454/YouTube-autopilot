"""Normas comunes de objetos y tamaños (Luis, 11-12-2026): las mismas cifras en todos los motores."""
import re
from pathlib import Path

from cutaway.engine import world_rules as W

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_toon3d_uses_the_common_numbers_and_blocks_floating_objects():
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    m = re.search(r"PERSON_M = ([\d.]+), MAX_PERSON_FRAC = ([\d.]+)", s)
    assert m and float(m.group(1)) == W.PERSON_M and float(m.group(2)) == W.MAX_PERSON_FRAC
    assert "flotando" in s and "delante del personaje" in s   # el render se para si algo flota o tapa al personaje


def test_2d_mascot_is_capped_and_never_bobs_off_the_ground():
    s = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    assert "const MAX_PX = 1920 / 4" in s and "MAX_PX / MASCOT_H" in s
    assert "4 * Math.sin(t * 2.4)" not in s   # el antiguo balanceo vertical que despegaba los pies
    assert "personOnSet(" in s   # en 3D se coloca con la cámara del escenario


def test_a_3d_toon_video_cannot_mix_flat_sets_or_flat_objects():
    """Luis, 11-12-2026: la habitación y la cuna salían en 2D en un vídeo con escenarios 3D."""
    from cutaway.engine.validate import _toon_rules
    beat = lambda bg, g=None: {"bg": bg, "graphic": g or {"type": "mascot"}}
    ep = {"scenes": [{"visual": {"kind": "info", "bg": "toon_river", "beats": [beat("toon_river")]}},
                     {"visual": {"kind": "info", "bg": "set_nursery", "beats": [beat("set_nursery", {"type": "rocket"})]}}]}
    errs: list = []
    _toon_rules(ep, errs)
    assert any("plano" in e for e in errs) and any("rocket" in e for e in errs)
    ok = {"scenes": [{"visual": {"kind": "info", "bg": "toon_river", "beats": [beat("toon_liftoff")]}}]}
    errs = []
    _toon_rules(ok, errs)
    assert errs == []


def test_humor_motion_targets_accept_the_reference_short():
    """Cortes secos como el Short de referencia de @elrizoloco (Luis, 11-12-2026): medido 4 cortes, composición cada 4,51 s."""
    from cutaway.engine.motion_qa import verdict
    ref = {"any_moving_pct": 60.4, "dead_pct": 39.6, "longest_dead_s": 0.9, "composition_change_s": 4.51, "hard_cuts": 4}
    assert all(ok for *_, ok in verdict(ref, "humor"))
    assert not all(ok for *_, ok in verdict(ref, "cutaway"))   # en los demás estilos sigue la norma de ≤2 cortes secos


def test_earl_size_is_the_one_luis_chose_and_comes_from_the_camera():
    """Luis eligió (11-12-2026) Earl CLASSIC al 33 %: más cerca de la cámara, no más grande que el mundo."""
    s = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    assert f"EARL_SIZE: number | undefined = {W.NARRATOR_FRAC}" in s and 'EARL_LOOK = "classic"' in s
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "fitPerson" in t and "PERSON_M" in t   # se acerca a la cámara manteniendo 1,8 m


def test_earl_boots_are_mirrored_not_deformed():
    """La bota derecha salía rota (punta metida hacia dentro): Luis, 11-12-2026, «¿no ves esa pierna mal?»."""
    s = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    assert "18 + 30 * d" not in s   # la forma antigua que se deformaba con d = -1
    assert "scale(${d},1)" in s      # la bota se refleja entera


def test_orynax_does_not_render_the_reference_character():
    renderer = (SRC / "Toon3D.tsx").read_text()
    assert "buildEarl3D" not in renderer
    assert "Conecta el personaje 3D de ORYNAX" in renderer
