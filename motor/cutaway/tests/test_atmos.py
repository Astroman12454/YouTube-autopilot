"""Clima y hora del día en el humor 3D (18-12-2026): campos `weather` y `time_of_day` del beat."""
import re
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _errs(**b):
    e: list[str] = []
    validate._atmos_rules({"scenes": [{"id": "s1", "visual": {"beats": [b]}}]}, e)
    return e


def test_atmos_rules():
    assert _errs(bg="toon_suburb", weather="rain") == []
    assert _errs(bg="toon_tailgate", weather="wind", time_of_day="sunset") == []
    assert _errs(bg="toon_living", time_of_day="night") == []          # interior de noche: sí
    assert "interior" in _errs(bg="toon_living", weather="snow")[0]    # nieve dentro de casa: no
    assert "interior" in _errs(bg="toon_concert", weather="rain")[0]   # interior del kit
    assert "no existe" in _errs(bg="toon_suburb", weather="hail")[0]
    assert "no existe" in _errs(bg="toon_suburb", time_of_day="noon")[0]
    assert "3D" in _errs(bg="paper", weather="rain")[0]


def test_atmos_lists_match_render():
    ts = (SRC / "Atmos.ts").read_text(encoding="utf-8")
    w = set(re.findall(r'"(\w+)"', re.search(r"WEATHERS = \[([^\]]*)\]", ts).group(1)))
    t = set(re.findall(r'"(\w+)"', re.search(r"TIMES = \[([^\]]*)\]", ts).group(1)))
    assert w == validate.WEATHERS and t == validate.TIMES_OF_DAY


def test_indoor_sets_cover_hand_and_kit():
    ins = validate.indoor_sets()
    assert {"toon_living", "toon_kitchen", "toon_concert"} <= ins and "toon_suburb" not in ins


def test_weather_sounds_follow_beats():
    import numpy as np
    from cutaway.engine import sfx
    sc = {"start": 0, "frames": 300, "words": [], "visual": {"kind": "info", "beats": [
        {"at": 0.0, "bg": "toon_suburb"},
        {"at": 2.0, "bg": "toon_suburb", "weather": "storm"},
        {"at": 8.0, "bg": "toon_suburb", "time_of_day": "night"}]}}
    buf = np.zeros((int(11 * sfx.SR), 2))
    done = sfx._toon_weather(buf, sc, 0, 30)
    names = [n for _, n in done]
    assert "rain" in names and "crickets" in names and "thunder" in names
    assert all(2.0 <= t < 8.0 for t, n in done if n == "thunder")
    assert np.abs(buf[: int(1.9 * sfx.SR)]).max() == 0          # el primer beat (sin clima) queda en silencio
    assert np.abs(buf[int(3 * sfx.SR):int(7 * sfx.SR)]).max() > 0


def test_storm_flash_formula_matches_render():
    ts = (SRC / "Atmos.ts").read_text(encoding="utf-8")
    assert "Math.sin(n * 91.3458 + 17.17) * 47453.5453" in ts and "k * 2.6 + 0.6 + 1.2 * rnd(k + 77)" in ts


def test_rain_splashes_and_wet_ground():
    src = (Path(__file__).resolve().parents[1] / "render" / "src" / "Atmos.ts").read_text(encoding="utf-8")
    assert "export function splashAt(i: number, t: number)" in src       # determinista: función del tiempo
    assert "RingGeometry(0.7, 1, 18).rotateX(-Math.PI / 2)" in src        # plana sobre el suelo (no flota, no tapa)
    assert "m.color.copy(c).multiply(WET)" in src                          # suelo mojado con lluvia y tormenta
    assert "splashM]" in src                                               # fuera de la pasada de normales
