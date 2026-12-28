"""28-12-2026 · todo el mundo corre (Pieces27.ts): piezas dadas de alta, sonidos, y el bol que no se suelta al correr."""
from pathlib import Path

from cutaway.engine import piece_sounds as P
from cutaway.engine import validate as V

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ("run_world", "run_crowd", "horde", "gallop", "sloth", "cake_run", "tank_run", "speed_sign", "gym_front", "news_room", "step_watch", "globe_run", "milk_rings")


def test_las_piezas_estan_dadas_de_alta_y_suenan():
    kit, snd = (SRC / "KitSets.ts").read_text(encoding="utf-8"), Path(P.__file__).read_text(encoding="utf-8")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n
        assert f'kind == "{n}"' in snd, n


def test_corriendo_no_se_suelta_lo_que_se_lleva():
    """El brazo que lleva algo no bracea: el bol de cereales iba colgando por detrás en toda la carrera."""
    body, toon, hands = ((SRC / f).read_text(encoding="utf-8") for f in ("Body.ts", "Toon3D.tsx", "HandThings.ts"))
    assert "export const RUN_HOLD" in body and "RUN_HOLD[p.prop" in body
    for n in ("clippers", "walker_frame", "push_bar"):
        assert f"{n}: [" in body and f"{n}: t(" in hands and f'"{n}"' in toon


def test_la_cinta_y_el_medio_corte_existen_en_los_dos_sitios():
    hats = (SRC / "Hats.ts").read_text(encoding="utf-8")
    for n in ("sweatband", "halfcut"):
        assert n in V.HATS and f"out.{n} = g" in hats
