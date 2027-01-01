"""Réplicas de virales (1-1-2027): piezas de Pieces38.ts y su sonido."""
import json
from pathlib import Path

from cutaway.engine import piece_sounds as P

SRC = Path(__file__).resolve().parent.parent / "render" / "src"


def test_every_new_piece_is_registered_once():
    kit = (SRC / "KitSets.ts").read_text()
    for name in ("trash_tank", "hill_road", "can_bottom", "pedal_cut", "big_steps", "bowling_rain", "paint_dump", "pillow_fort", "share_blanket", "tiny_purse", "purse_inside", "pop_out", "chip_floor", "dispatch_desk"):
        assert kit.count(f"\n  {name}(A, k, x, z, ry, o)") == 1, name


def test_sounds_follow_what_is_seen():
    assert P.cues("trash_tank", {"fire": 0.3, "dent": [0.1]}, 1.5)[:2] == [("clang", 0.1, 0.5), ("crash", 0.3, 0.62)]
    assert [c[0] for c in P.cues("trash_tank", {"tracks": [[0.1, 0], [0.4, 1]], "drive": 2}, 1.5)] == ["clatter", "diesel"]   # las orugas suenan cuando se enrollan, no antes
    assert P.cues("trash_tank", {"tracks": 1, "armor": 1}, 1.5) == []
    hits = [round(c[1], 2) for c in P.cues("bowling_rain", {"at": [0.0, 0.4]}, 1.5)]; assert hits == [0.42, 0.82]
    assert all(c[0] in P.HIT or c[0] in P.LOOP for k, o in (("hill_road", {"roll": [0, 1.9]}), ("can_bottom", {"cut": [0.05, 1.5], "legs": 1.2}), ("paint_dump", {"at": 0.2}), ("mega_umbrella", {"open": [[0, 0], [0.4, 1]]}), ("cab_meter", {})) for c in P.cues(k, o, 2.0))


def test_the_can_that_rolls_stops_sounding_when_it_is_gone():
    roll = [c for c in P.cues("hill_road", {"roll": [0, 1.9]}, 3.0) if c[0] == "roll_hard"]
    assert roll and roll[0][3] <= 1.9


def test_whoever_is_inside_something_keeps_the_tail_in():
    """`boxed`: dentro del cubo, la cola del mapache atravesaba la coraza."""
    assert "if (o.boxed) e.root.userData.boxed = true" in (SRC / "KitSets.ts").read_text()
    sites = json.loads((SRC / "kit_places.json").read_text()); blob = json.dumps(sites)
    assert '"boxed": 1' in blob
