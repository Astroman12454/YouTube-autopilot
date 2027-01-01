"""Normas comunes de objetos y tamaños (Luis, 11-12-2026): las mismas cifras en todos los motores."""
import re
import os
from pathlib import Path

from cutaway.engine import world_rules as W
from cutaway.tests.refdata import ref  # episodios de referencia (motor común)
from cutaway.tests.refdata import mayday_only  # noqa: E402
from cutaway.tests.refdata import render_workflow  # noqa: E402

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


def test_earl_is_3d_on_3d_sets():
    """Luis eligió (11-12-2026) Earl en 3D de dibujos en los escenarios 3D: misma luz, contorno y sombra que el escenario."""
    c = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    # 21-12-2026: la regla es más amplia (antes solo `who === "earl"`; un `who` desconocido salía como muñeco plano junto a Earl)
    assert 'gd0 && g.look !== "2d"' in c   # el SVG no dibuja a nadie en 3D salvo que se pida look "2d"
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "function buildEarl3D" in t and "SpeechCtx" in t   # el 3D lo dibuja y habla con la voz


def _some_sets(every: int = 12) -> list[str]:
    import datetime
    import json
    import subprocess
    f = "cutaway/render/src/kit_places.json"
    now = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    old = subprocess.run(["git", "show", f"origin/main:{f}"], cwd=SRC, capture_output=True, text=True).stdout
    was = {p["name"]: p for p in json.loads(old)["places"]} if old else now
    names = list(now)
    return ["toon_" + n for n in dict.fromkeys([n for n in names if now[n] != was.get(n)] + names[datetime.date.today().toordinal() % every::every])]


RECENT = 600


def _old_sets() -> list[str]:
    """Los sitios de los vídeos ya publicados no se vuelven a usar (cada vídeo, los suyos), y cada día entran unos doscientos más: el 30-12-2026 eran 2.597 y la prueba rozaba sus 25 minutos.
    De los puestos a mano se miran siempre los últimos 600 y los que hayan cambiado; de los demás, cada día un cuarto."""
    import datetime
    import json
    P = [p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"] if any(q[0] == "plano" for q in p.get("props") or [])]
    old, turn = [p["name"] for p in P[:-RECENT]], datetime.date.today().toordinal() % 4
    changed = {n[5:] for n in _some_sets(1000)}
    return ["toon_" + n for i, n in enumerate(old) if i % 4 != turn and n not in changed]


def test_every_toon_set_passes_the_common_rules_without_a_browser():
    """Luis, 11-12-2026: «los coches se atraviesan entre sí, la señal está en medio de la carretera… hay que evitarlo antes de
    generar el vídeo». Se construyen TODOS los escenarios 3D y se aplican las normas: nada flota, escala real, nada delante del
    personaje, nada que no sea un vehículo sobre la calzada o el arcén y ninguna pieza sólida atraviesa otra durante 40 s."""
    import shutil
    import subprocess
    import pytest
    render = SRC.parent
    if not shutil.which("node") or not (render / "node_modules" / "esbuild").exists():
        pytest.skip("sin node/esbuild")
    # las dos mitades a la vez: con 550 sitios, de uno en uno eran diez minutos y rozaba el límite (24-12-2026)
    # `PRUEBAS=rapidas` (scripts/dev/pruebas.sh, entre mejora y mejora): los sitios que han cambiado y uno de cada doce, cada día otros; al cerrar la tanda, todos
    some = ["--only", ",".join(_some_sets())] if os.environ.get("PRUEBAS") == "rapidas" else ["--skip", ",".join(_old_sets()) or "-"]
    halves = [subprocess.Popen(["node", "tools/check_sets.mjs", "--part", f"{i}/2", *some], cwd=render, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for i in range(2)]
    # las dos mitades antes de quejarse: con el fallo de la primera no se veía el de la segunda, y «datebistro» se descubrió ya en main (1-1-2027)
    outs = [(p.communicate(timeout=1500)[0], p.returncode) for p in halves]
    assert all(c == 0 for _, c in outs), "\n".join(x for out, c in outs if c for x in out.splitlines() if not x.startswith("ok"))[-4000:]
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "pisa la calzada" in s and "atraviesa" in s and "userData.road" in s


def test_variety_exception_needs_luis_by_name():
    """La regla de variedad (nunca 3 seguidos del mismo pilar/estilo) solo se salta con permiso escrito de Luis para ese vídeo."""
    s = (Path(__file__).resolve().parents[1] / "engine" / "validate.py").read_text(encoding="utf-8")
    assert '"Luis" in ep["variety_exception"]' in s


def test_humor_3d_uses_the_clay_finish_luis_chose():
    """Luis (11-12-2026) eligió el acabado «clay»: sombreado suave, bisel proporcional, cavity y contorno fino (mismos colores)."""
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'export const LOOK = "clay"' in s and 'CAVITY = LOOK === "clay"' in s and "KEEP_COLORS = true" in s


def test_render_stays_fast():
    """Luis (11-12-2026): «los vídeos no deberían tardar más de 10 minutos». Medido en local (60 fotogramas 3D):
    MSAA 4x en WebGL por software ≈ +60 % → FXAA en el sombreador final; normales del cavity a media resolución; piezas quietas
    fundidas por material; y la rama renders se guarda sin descargarla entera (era 1 min por render)."""
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "antialias: false" in s and "fragmentShader: EDGE_GLSL" in s and "samples: 0" in s and "samples: 4" not in s
    # 24-12-2026: normales a tamaño real pero en 8 bits y sin mezclar (más barato que a la mitad en coma flotante, y sin líneas dobles)
    assert "type: THREE.UnsignedByteType, samples: 0, minFilter: THREE.NearestFilter" in s and "mergeStatic(k);" in s
    wf = render_workflow().read_text(encoding="utf-8")
    assert "push_renders.py" in wf and "git checkout -B renders" not in wf and 'CUTAWAY_PROCS: "1"' in wf
    assert "export const ON_TWOS = true" in s and "Q = 0.75" in s   # 3D «a dos» (15 imágenes/s) y a 810×1440: medido −58 % en local
    r = (Path(__file__).resolve().parents[1] / "engine" / "run.py").read_text(encoding="utf-8")
    assert "def render_split" in r and "--muted" in r   # 3D en varios Chrome separados (no pestañas: rompen el WebGL)


def test_push_renders_builds_one_commit_on_top_without_cloning(tmp_path, monkeypatch):
    import importlib.util
    spec = importlib.util.spec_from_file_location("pr", Path(__file__).resolve().parents[2] / "scripts" / "dev" / "push_renders.py")
    pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)
    ep = tmp_path / "pub" / "ep1"; ep.mkdir(parents=True); (ep / "final.mp4").write_bytes(b"v"); (ep / "manifest.json").write_text("{}")
    calls = []
    def fake(method, path, body=None):
        calls.append((method, path, body))
        if path == "/git/ref/heads/renders": return {"object": {"sha": "P"}}
        if path.startswith("/git/commits/"): return {"tree": {"sha": "T"}}
        if path.startswith("/git/trees/T"): return {"tree": [{"type": "blob", "path": "cutaway_out/ep1/old.wav"}, {"type": "blob", "path": "cutaway_out/x/final.mp4"}]}
        return {"sha": "S"}
    monkeypatch.setattr(pr, "call", fake)
    pr.main(tmp_path / "pub")
    tree = next(b for m, p, b in calls if p == "/git/trees")
    paths = {e["path"]: e["sha"] for e in tree["tree"]}
    assert tree["base_tree"] == "T" and paths["cutaway_out/ep1/final.mp4"] == "S" and paths["cutaway_out/ep1/old.wav"] is None
    assert "cutaway_out/x/final.mp4" not in paths   # los demás episodios no se tocan
    assert ("PATCH", "/git/refs/heads/renders", {"sha": "S"}) in calls


def test_humor_voice_breathes_between_sentences():
    """Luis (11-12-2026): «la voz va demasiado seguida, no hay espacio entre frases». Desde el 12-12-2026 («hay cortes malos, no suena
    natural») la voz no se trocea; desde las 18:50 («silencios después de los puntos y las comas») los huecos se acortan con pauses.py."""
    from cutaway.engine import run
    # 20-12-2026 (Luis: «los vídeos van demasiado rápido»): sigue sin pausas en las comas, pero respira al final de cada frase
    assert "flow through commas" in run.HUMOR_STYLE and "so the punchline lands" in run.HUMOR_STYLE and "never rushed" in run.HUMOR_STYLE
    assert run.HUMOR_WPS <= 2.9   # atempo no acelera la voz para comerse esas respiraciones


@mayday_only
def test_humor_videos_do_not_reuse_sets_from_the_last_three():
    """Luis 12-12-2026: «siempre utilizas la Casa Blanca, la misma casa… no quiero eso». Un vídeo de humor nuevo no repite ningún
    sitio 3D de los 3 vídeos de humor anteriores (las variantes del mismo sitio cuentan igual)."""
    import json
    from pathlib import Path
    from cutaway.engine import validate
    ep = json.loads(ref("2026-12-12-captcha-robot-king-01-en.json").read_text())
    assert not [e for e in validate.validate(ep) if e.startswith("escenarios:")]
    bad = json.loads(json.dumps(ep)); bad["episode_id"] = "2026-12-12-capu-test-01-en"   # justo después del CAPTCHA (la ventana no depende de los vídeos nuevos)
    bad["scenes"][0]["visual"]["beats"][0]["bg"] = "toon_whitehouse_tip"   # la Casa Blanca otra vez
    bad["scenes"][1]["visual"]["beats"][0]["bg"] = "toon_garage"            # y el garaje del vídeo anterior
    errs = [e for e in validate.validate(bad) if e.startswith("escenarios:")]
    assert any("'whitehouse'" in e for e in errs) and any("'garage'" in e for e in errs)
    assert validate.toon_sites({"scenes": [{"visual": {"bg": "toon_driveway", "beats": [{"bg": "toon_suburb_bow"}]}}]}) == {"suburb"}
    # Luis 14-12-2026: si la historia coincide de verdad, se reutiliza, pero justificado (nunca una historia pensada para reciclar)
    bad["set_reuse"] = {"garage": "la historia vuelve al mismo garaje porque es la casa de Earl"}
    errs = [e for e in validate.validate(bad) if e.startswith("escenarios:")]
    assert not any("'garage'" in e for e in errs) and any("'whitehouse'" in e for e in errs)


def test_camera_moves_match_the_renderer_and_keep_earl_size():
    """Luis 12-12-2026: «cambios de cámara en el mismo plano, mucho dinamismo». Los nombres válidos son los mismos en el validador y en
    Toon3D, y ningún movimiento acerca la cámara a Earl (los acercamientos fuertes solo van a objetos: crash/push con insert)."""
    import re
    from pathlib import Path
    from cutaway.engine import validate
    src = Path("cutaway/render/src/Toon3D.tsx").read_text()
    ts = re.search(r"export const CAM_MOVES = \[(.*?)\] as const", src).group(1)
    assert tuple(re.findall(r'"(\w+)"', ts)) == validate.CAM_MOVES
    assert 'move === "crash" && insert' in src and 'move === "push" && insert' in src   # acercamientos solo en planos de detalle
    assert "c.fov = (2 * Math.atan(Math.tan((f0 * Math.PI) / 360) / kk)" in src   # vértigo: Earl no cambia de tamaño (con la distancia real)
    ep = {"scenes": [{"id": "s1", "visual": {"bg": "toon_gas", "beats": [{"cam": "zoomzoom"}, {"cam": "crash"}, {"cam": "orbit"}]}}]}
    errs = []; validate._cam_rules(ep, errs)
    assert len(errs) == 2 and "zoomzoom" in errs[0] and "insert" in errs[1]


def test_review_blocks_a_black_3d_frame():
    """12-12-2026 (móvil al 1 %): los planos de detalle con zoom de choque salían en negro y la vista previa decía «0 avisos».
    Ahora un fotograma 3D casi negro es un ERROR de la revisión (preflight → launch_render no lanza)."""
    import numpy as np
    from PIL import Image
    from cutaway.engine import review
    black = np.full((1920, 1080, 3), 22, np.uint8); black[100:250] = 255; black[1500:1600] = 255   # titular y subtítulos blancos
    ok = np.full((1920, 1080, 3), 22, np.uint8); ok[400:1200, 100:900] = (120, 170, 220)
    assert review.dark_3d(Image.fromarray(black)) and not review.dark_3d(Image.fromarray(ok))


def test_sets_are_complete_3d_rooms_and_surroundings():
    """Luis 12-12-2026: «si generas una habitación tienes que generar las 4 partes… desde el techo hasta los exteriores que se ven por la
    ventana… no vale con que generes solo la parte que se ve». Cada interior tiene su sala completa (ROOMS → completeRoom: laterales,
    pared de delante, techo, patio y cielo por las ventanas), la cámara no sale de ella (confine) y voidCheck lanza rayos desde cada
    plano y movimiento: ninguno puede ir al vacío (lo ejecuta checkAllSets → test_every_toon_set_passes_the_common_rules_without_a_browser)."""
    import re
    from pathlib import Path
    src = Path("cutaway/render/src/Toon3D.tsx").read_text()
    indoor = re.findall(r'"(toon_\w+)"', re.search(r"const INDOOR = new Set\(\[(.*?)\]\)", src).group(1))
    rooms = re.search(r"const ROOMS: Record<string, RoomDef> = \{(.*?)\n\};", src, re.S).group(1)
    assert all(f"{n}:" in rooms for n in indoor), "cada interior necesita su sala completa en ROOMS"
    assert "if (indoor) { indoorFloors(k, name); ROOM_NAME = toonBase(name); completeRoom(" in src and "voidCheck(name, b)" in src
    assert "confine(c.position, room)" in src                                   # la cámara no sale de la sala
    assert "a = -Math.PI + (2 * Math.PI * i) / 30" in src                       # colinas en los 360°
