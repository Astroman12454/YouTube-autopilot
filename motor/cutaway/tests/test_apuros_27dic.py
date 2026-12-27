"""Los nueve vídeos de apuros del 27-12-2026 (NORMAS §32): piezas registradas, mesa sin mantel que no se cuelga, alturas que no se suman dos veces y vista previa que no se come la memoria."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
MINE = ("br", "gb", "tw", "wj", "hb", "pk", "fc", "kw", "yt")


def _places():
    return [p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"] if p["name"][:2] in MINE and any(q[0] == "plano" for q in p["props"])]


def test_todas_las_piezas_de_los_sitios_existen():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    known = set(re.findall(r"^  ([a-z_0-9]+)\(A, k, x, z, ry, o\)", kit, re.M))
    lost = {(p["name"], q[0]) for p in _places() for q in p["props"] if q[0] not in known}
    assert len(_places()) >= 150 and not lost, lost


def test_cada_sitio_lleva_una_sola_camara():
    assert not [p["name"] for p in _places() if sum(q[0] == "plano" for q in p["props"]) != 1]


def test_mesa_sin_mantel_no_se_cuelga():
    s = (SRC / "Pieces15.ts").read_text(encoding="utf-8")
    body = s[s.index("export function dineTable"):s.index("// ----", s.index("export function dineTable"))]
    assert "const wood = (o.drop ?? 0.4) < 0.02" in body and "if (!wood) drawn(g," in body   # con drop 0, los cuadros daban vueltas sin fin


def test_la_altura_no_se_suma_dos_veces():
    # `own()` ya coloca el grupo en `y`: dentro de una pieza de estas no se vuelve a leer
    for f in ("Pieces15.ts", "Pieces16.ts", "Pieces17.ts"):
        s = (SRC / f).read_text(encoding="utf-8")
        assert not re.findall(r"\bo\.y\b", s), (f, re.findall(r".{40}\bo\.y\b.{20}", s)[:3])


def test_gestos_gorros_y_objetos_nuevos_en_los_dos_lados():
    from cutaway.engine import validate
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    for p in ("raise_hand", "touch", "loaded"):
        assert p in validate.POSES_3D and f'"{p}"' in toon
    hats = (SRC / "Cartoon.ts").read_text(encoding="utf-8")
    for h in ("plu", "leaf", "shako"):
        assert h in validate.HATS and f'"{h}"' in hats
    things = (SRC / "HandThings.ts").read_text(encoding="utf-8")
    for q in ("trumpet", "cup_broccoli", "lunch_broccoli", "bbq_fork", "safety_card"):
        assert f"{q}:" in things and f'"{q}"' in toon


def test_vista_previa_suelta_la_memoria_del_sonido():
    s = (ROOT / "scripts" / "dev" / "animatica.py").read_text(encoding="utf-8")
    assert "def draw(a)" in s and '"--no-video"' in s and "return draw(a)" in s


def test_de_una_persona_se_mide_el_cuerpo_y_no_el_paraguas():
    # El entierro de la barbacoa paraba el render: con el paraguas abierto, el vecino «medía» 2,00 m
    from cutaway.tests.test_sets_24dec import rig
    out = rig("""const d = R.SETS["toon_ckgrave"](); out.n = d.s.children.length;""")
    assert out["n"] > 5


def test_el_ensayo_dice_por_que_ha_fallado():
    s = (ROOT / "cutaway" / "engine" / "ensayo.py").read_text(encoding="utf-8")
    assert "p.stderr[-1500:]" not in s and "p.stderr[:1500]" in s


def test_el_lado_de_la_mano_no_se_toma_por_un_color():
    # `make(k, o, lado, …)`: el vaso, la taza, el libro y la mano de espuma tomaban el ±1 del lado por su color y salían negros o blancos
    things = (SRC / "HandThings.ts").read_text(encoding="utf-8")
    for mod, f in (("HG", "HandGear.ts"), ("HP", "HandProps.ts")):
        for name in re.findall(r"export function (\w+)\(k: O, g0?: O, c0? = 0x", (SRC / f).read_text(encoding="utf-8")):
            assert not re.search(rf"t\([\d.]+, {mod}\.{name}\b", things), f"{mod}.{name} sin envolver"


def test_la_dependienta_mapache_no_recuerda_a_nadie():
    # gorra y camisa rojas con peto azul: parecía un personaje protegido (Luis: nada de Mario/Nintendo)
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    row = re.search(r"cashier: \{ role: \"cashier\", hood: (0x\w+), .*?cap: (0x\w+), apron: (0x\w+)", s)
    assert row and row.group(1) != "0xd6262e" and row.group(2) != "0xd6262e" and row.group(3) != "0x2a6ad6"


def test_la_vista_previa_con_la_voz_buena_dura_lo_que_el_video():
    import numpy as np
    from cutaway.engine import dialogue, pauses
    import tempfile
    sr = 24000; tone = lambda s: 0.4 * np.sin(np.arange(int(s * sr)) * 2 * np.pi * 220 / sr).astype(np.float32); quiet = lambda s: np.zeros(int(s * sr), np.float32)
    x = np.concatenate([tone(1.0), quiet(1.5), tone(1.0), quiet(0.2), tone(0.5)])
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"; dialogue.write(a, x); cut = pauses.shifts(a); info = pauses.compress(a, b)
        assert abs(sum(c for _, c in cut) - info["removed_s"]) < 0.02 and len(cut) == 2
        y = dialogue.read(b); second = 2.5 - cut[0][1]      # la segunda palabra empezaba en 2,5 s
        assert abs(np.abs(y[int((second + 0.05) * sr):int((second + 0.2) * sr)]).max() - 0.4) < 0.05 and np.abs(y[int((second - 0.2) * sr):int((second - 0.06) * sr)]).max() < 0.05
