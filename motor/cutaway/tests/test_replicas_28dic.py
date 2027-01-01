"""Las doce réplicas del 28-12-2026 (NORMAS §35): piezas registradas, redes por vídeo, gestos y gorros en los dos lados, dormidos de verdad y vistas previas en GitHub."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
MINE = ("ck", "dt", "gf", "mb", "wb", "sh", "oc", "ls", "xg", "fb", "sn", "ff")


def _places():
    return [p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"] if p["name"][:2] in MINE and any(q[0] == "plano" for q in p["props"])]


def _known():
    return set(re.findall(r"^  ([a-z_0-9]+)\(A, k, x, z, ry, o\)", (SRC / "KitSets.ts").read_text(encoding="utf-8"), re.M))


def test_todas_las_piezas_de_los_sitios_existen():
    known = _known(); lost = {(p["name"], n) for p in _places() for q in p["props"] for n in [q[0], *([q[4]["of"]] if q[0] == "tilt" else [])] if n not in known}
    assert len(_places()) >= 320 and not lost, lost


def test_cada_sitio_lleva_una_sola_camara():
    assert not [p["name"] for p in _places() if sum(q[0] == "plano" for q in p["props"]) != 1]


def test_gestos_gorros_y_objetos_nuevos_en_los_dos_lados():
    from cutaway.engine import validate
    toon, hats, things, hold = ((SRC / f).read_text(encoding="utf-8") for f in ("Toon3D.tsx", "Cartoon.ts", "HandThings.ts", "Hold2.ts"))
    for p in ("shush", "cheek", "hold_up", "cough"):
        assert p in validate.POSES_3D and f'"{p}"' in toon
    for h in ("sailor", "surgeon", "shower", "fire", "hard", "ninja"):
        assert h in validate.HATS and f'"{h}"' in hats
    for q in ("cruise_fork", "good_shampoo", "hotel_shampoo", "job_duck", "duck_trophy", "key_ring", "shoes", "plug_end", "sand_shovel", "tiny_knife", "lunch_kevin", "wife_page", "last_page", "bath_brush", "whole_pizza", "soup_pot"):
        assert f"{q}:" in things and f'"{q}"' in toon
    two = toon[toon.index("export const TWO_HANDS"):].split("\n")[0]
    for q in ("whole_pizza", "soup_pot"):   # con las dos manos: en la lista de los que se cogen así y con su manera de agarrarlo
        assert f'"{q}"' in two and f"{q}: [" in hold


def test_redes_de_cada_video():
    """Como mucho cuatro al día por canal en TikTok (Luis, 27-12): el episodio dice en qué redes sale y el flujo de publicación lo respeta."""
    from cutaway.engine import validate
    assert "nets" in (ROOT / "cutaway" / "engine" / "validate.py").read_text(encoding="utf-8")
    for f in (ROOT / ".github/workflows/auto-produce.yml", ROOT.parent / ".github/workflows/motor-auto-produce.yml"):
        if f.exists():
            assert '.get("nets")' in f.read_text(encoding="utf-8")
            assert 'git show "FETCH_HEAD:./${{ inputs.episode }}" > /tmp/guion.json' in f.read_text(encoding="utf-8"), "las redes se leen del guion del commit aprobado, no del que haya en main"
    assert validate


def test_el_titulo_de_todo_el_mundo():
    from cutaway.engine import experiments as x
    ep = {"exp": {"title": "everyone"}, "format": "humor"}
    ok = lambda t: not [e for e in x.check_release(ep, {"youtube": {"title": t}}) if "everyone" in e]  # noqa: E731
    if x.active(ep):
        assert ok("Every Dad Asleep In Front Of The TV") and ok("At Your Grandma's House, You're Never Full")
        assert not ok("What If You Were Full?") and not ok("The Dog Said No")


def test_dormido_desde_el_primer_fotograma_y_sin_piernas_tambien_el_protagonista():
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "setAsleep(q?.asleep === undefined ? 2 : true)" in toon   # abría los ojos en cada corte
    run = toon[toon.index("function setActor("):]; run = run[:run.index("\n}\n")]
    assert "userData.noLegs" in run and "l.hip.visible = false" in run   # sentado en el coche, las botas salían por debajo del asiento


def test_los_rayos_del_tesoro_van_por_detras_de_la_gente():
    s = (SRC / "Pieces18.ts").read_text(encoding="utf-8")
    assert "o.gz ?? -1.45" in s   # por delante, dejaban amarillas las caras


def test_vistas_previas_en_github():
    """Una máquina por episodio y todas a la vez; lo que usa el flujo existe y viaja con el motor a ORYNAX."""
    wf = next((f for f in (ROOT / ".github/workflows/previas.yml", ROOT.parent / ".github/workflows/motor-previas.yml") if f.exists()), None)
    exported = (ROOT / "scripts" / "dev" / "export_motor.py").read_text(encoding="utf-8")
    for f in ("scripts/dev/fotos.py", "scripts/dev/sube_previas.sh", "scripts/dev/animatica.py"):
        assert (ROOT / f).exists() and f'"{f}"' in exported
        assert wf is None or f in wf.read_text(encoding="utf-8")


def test_el_ensayo_canta_los_letreros_cortados():
    """27-12-2026: «SURPRISE!» salía «URPRIS». Cuenta el peor momento de cada plano; un roce de un instante, no."""
    from cutaway.engine import ensayo
    beats = [(0, 60, "Surprise", {}), (60, 120, "The", {})]; rows = [{"f": f, **({"txt": [["SURPRISE!", 0.1 + f / 600], ["EXIT", 0.02]]} if f % 6 == 0 and f < 60 else {"txt": [["PIZZA", 0.3]]} if f in (60, 66) else {})} for f in range(120)]
    assert ensayo.texts(rows, beats) == [(0, "SURPRISE!", 19, 2.0), (60, "PIZZA", 30, 0.4)] and ensayo.texts(rows[:61], beats) == [(0, "SURPRISE!", 19, 2.0)]
    src = {n: (ROOT / "cutaway/render/src" / n).read_text(encoding="utf-8") for n in ("Props28.ts", "Pieces18.ts", "Pieces14.ts", "Ensayo.ts")}; assert all("userData.ancho" in s for s in src.values()) and "txt: f % BODY_EVERY" in src["Ensayo.ts"]
