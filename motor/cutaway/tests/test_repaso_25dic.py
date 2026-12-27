"""Repaso de los 12 vídeos del 25-12-2026 (Luis: «quiero que sigas mejorando los vídeos hasta que queden los más perfectos posibles»):
los planos entran al empezar su frase, las piezas del escenario suenan, un golpe fuerte no baja toda la pista y los gestos nuevos están en las dos listas."""
import json
import re
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import piece_sounds as P
from cutaway.engine import sfx as S
from cutaway.engine import timeline as T
from cutaway.engine import validate as V

SRC = Path(__file__).resolve().parents[1] / "render/src"
src = lambda n: (SRC / n).read_text(encoding="utf-8")


def _num(name, text):
    return float(re.search(rf"{name}\s*=\s*([\d.]+)", text).group(1))


@pytest.mark.parametrize("name", sorted(P.HIT))
def test_cada_golpe_suena_limpio(name):
    x = P.HIT[name](11)
    assert np.isfinite(x).all() and 0.05 < np.max(np.abs(x)) <= 1.0 and 0.03 < len(x) / S.SR < 4.0
    assert abs(float(np.mean(x))) < 0.03                       # sin corriente continua: haría un chasquido al cortar


@pytest.mark.parametrize("name", sorted(P.LOOP))
def test_cada_ambiente_dura_lo_que_se_le_pide(name):
    x = P.LOOP[name](11, 1.4)
    assert np.isfinite(x).all() and 0.03 < np.max(np.abs(x)) <= 1.0 and abs(len(x) / S.SR - 1.4) < 0.1


def test_los_tiempos_son_los_del_dibujo():
    g, p5 = src("Gestures.ts"), src("Pieces5.ts")
    assert _num("HAMMER_HZ", g) == P.HAMMER_HZ and _num("HAMMER_HIT", g) == P.HAMMER_HIT and _num("SALT_W", g) == P.SALT_W
    assert "BUILD_HITS" in p5 and len(P.BUILD_HITS) == 3


def test_el_martillo_y_la_casa_suenan_cuando_se_ven():
    b = {"graphic": {"type": "mascot", "pose": "hammer"}}
    hits = [c[1] for c in P.beat_cues(b, "toon_nada", 3.0) if c[0] == "hammer"]
    assert hits[:3] == P.BUILD_HITS
    fall = P.cues("house_fall", {"at": 0.75}, 2.5)
    assert ("collapse", 0.75, 0.8) in fall


def _scene():
    n = "You drink the lake. Then you drink the fire truck. Everybody claps."
    return {"id": "s1", "narration": n, "visual": {"kind": "info", "bg": "toon_nada", "beats": [
        {"on": "lake", "hi": "LAKE"}, {"on": "truck", "hi": "TRUCK"}, {"on": "claps", "hi": "CLAPS"}]}}


def test_el_plano_entra_al_empezar_su_frase():
    sc = _scene(); ws = [dict(w, s=i * 0.4, e=i * 0.4 + 0.35) if isinstance(w, dict) else {"w": w, "s": i * 0.4, "e": i * 0.4 + 0.35} for i, w in enumerate(T.words(sc["narration"]))]
    for w in ws:
        w["s"], w["e"] = round(w["s"] * 30), round(w["e"] * 30)
    late, early = T.resolve_beats(sc, ws, 0, 30), T.resolve_beats(sc, ws, 0, 30, lead=True)
    a, b = [x["at"] for x in late["beats"]], [x["at"] for x in early["beats"]]
    assert b[1] < a[1] - 1.0 and abs(b[1] - ws[4]["s"] / 30) < 0.12      # «Then…» es la 5.ª palabra
    sc["visual"]["beats"][1]["hit"] = True
    assert T.resolve_beats(sc, ws, 0, 30, lead=True)["beats"][1]["at"] == a[1]


def test_el_adelanto_solo_vale_desde_el_25():
    assert T.lead_on({"format": "humor", "episode_id": "2026-12-25-x-01-en"}) and not T.lead_on({"format": "humor", "episode_id": "2026-12-24-x-01-en"})
    assert not T.lead_on({"format": "humor", "episode_id": "2026-12-25-x-01-en", "beat_lead": False})


def test_un_golpe_fuerte_no_baja_los_demas():
    x = np.zeros(2000); x[100] = 0.2; x[1000] = 1.6; y = S.limit(x.copy())
    assert y[100] == pytest.approx(0.2) and S.LIMIT_KNEE < y[1000] <= S.LIMIT_TOP


@pytest.mark.parametrize("name", sorted(P.LOOP))
def test_lo_que_suena_seguido_no_tapa_la_voz(name):
    x = P.LOOP[name](7, 2.0); g = P.bed_gain(name, x, 0.42); db = 20 * np.log10(np.sqrt(np.mean(x ** 2)) * g)
    assert db <= (P.BED_DB if name in P.BED else P.LOUD_DB) + 0.01 and g <= 0.42


def test_lo_que_ya_estaba_puesto_no_vuelve_a_sonar():
    """La reja de la celda sonaba en los siete planos de la celda, y la ventana de la abuela se abría en cada corte."""
    b = lambda at: {"at": at, "graphic": {"type": "mascot", "pose": "stand"}}
    sc = {"start": 0, "frames": 120, "visual": {"kind": "info", "bg": "toon_nodcell", "beats": [b(0.0), b(1.5), b(2.6)]}}
    buf = np.zeros((6 * S.SR, 2))
    assert [n for _, n in P.place(buf, sc, 0, 30)].count("clang") == 1
    assert not [n for _, n in P.place(buf, sc, 1, 30, "toon_nodcell") if n == "clang"]


def _ep(snd):
    return {"scenes": [{"id": "s1", "visual": {"kind": "info", "beats": [{"on": "a", "snd": snd}]}}]}


def test_snd_solo_con_nombres_que_existen():
    for snd, bad in (([["crash", 0.4]], 0), ([["horn", 1.0, 0.3]], 0), ([["fire", 0, 0.2, 1.0]], 0), ([["nada", 0.4]], 1), ([["crash", 0.4, 0.95]], 1), ("crash", 1)):
        errs = []; V._snd_rules(_ep(snd), errs); assert len(errs) == bad, (snd, errs)


def test_los_gestos_nuevos_estan_en_las_dos_listas():
    g = src("Gestures.ts")
    for pose in ("inspect", "work", "hammer", "finger_pull", "sprinkle", "ears"):
        assert pose in V.POSES_3D and re.search(rf"\b{pose}\b", g), pose
    for hat in ("mail", "army", "army2"):
        assert hat in V.HATS and f'"{hat}"' in src("Hats.ts") + src("Cartoon.ts") or hat in src("Hats.ts"), hat
    assert "fire_ears" in V.TAKES and "fire_ears" in src("Cartoon.ts") and "cry" in V.CROWD_ACTS


def test_la_mano_va_en_la_cara_despues_de_girar_la_cabeza():
    """Con dos personajes, la cabeza se gira hacia la cámara DESPUÉS de poner la mano: sin recolocarla, el brazo cruzaba por delante del otro."""
    b, t = src("Body.ts"), src("Toon3D.tsx")
    assert re.search(r'ON_FACE = new Set\(\[[^\]]*"facepalm"[^\]]*"cover"', b) and "root.userData.regrip" in b
    i = t.index("function cheatToCamera"); assert "userData.regrip" in t[i:i + 2500]


def test_los_sitios_del_25_existen():
    names = {p["name"] for p in json.loads(src("kit_places.json"))["places"]}
    assert {"scrnine", "scrfall", "scrsun", "pulprice", "pulview", "luvpeace", "namtags", "cdlopen"} <= names


def test_ningun_sombrero_torneado_del_reves():
    """El casco del soldado tenía el perfil de arriba abajo: se veía el casco por dentro, con el pelo y la cara delante."""
    for m in re.finditer(r"lathe\((\[\[[^a-z]+?\]\])", src("Hats.ts")):
        pts = json.loads(m.group(1))
        assert not (pts[0][0] == 0 and pts[0][1] > pts[-1][1]), m.group(1)


def test_las_caras_son_las_del_motor():
    got = re.search(r"export const MOODS = \[(.*?)\]", src("Acting.ts")).group(1)
    assert tuple(re.findall(r'"(\w+)"', got)) == V.MOODS
    ep = {"format": "humor", "episode_id": "2026-12-25-x-01-en", "scenes": [{"id": "s1", "visual": {"beats": [{"graphic": {"type": "mascot", "mood": "proud"}}]}}]}
    errs = []; V._mood_rules(ep, errs); assert len(errs) == 1


def test_el_grupo_lleva_la_cara_que_pide_la_historia():
    """Los invitados de la boda salían aburridos mientras el padrino hablaba."""
    assert "moodTxt ||" in src("Crowd3D.ts")
    for spec, bad in (("sit_around:4:happy", 0), ("sit_around:4", 0), ("sit_around::cry", 0), ("sit_around:4:proud", 1), ("sit_around:4:happy:x", 1)):
        ep = {"format": "humor", "episode_id": "2026-12-20-x", "scenes": [{"id": "s1", "narration": "x", "visual": {"kind": "info", "bg": "toon_namwed", "beats": [{"on": "x", "crowd": spec}]}}]}
        errs = []; V._crowd_rules(ep, errs); assert len(errs) == bad, (spec, errs)


def _beat_ep(beat, gr=None):
    b = dict({"on": "x", "head": "A", "hi": "B"}, **beat); b["graphic"] = dict({"type": "mascot", "who": "earl", "pose": "stand"}, **(gr or {}))
    return {"format": "humor", "episode_id": "2026-12-25-x-01-en", "scenes": [{"id": "s1", "narration": "x", "visual": {"kind": "info", "bg": "toon_catglass", "beats": [b]}}]}


def test_la_tripa_y_la_cuenta_tienen_sus_limites():
    """«You drink the whole lake» con la misma tripa de siempre; «she counts to ten» sin un número en pantalla."""
    for bl, bad in ((1.2, 0), ([0, 2], 0), ([0, 1.4, 0.8], 0), (3, 1), ([0, 5], 1), ("big", 1)):
        errs = []; V._mood_rules(_beat_ep({}, {"belly": bl}), errs); assert bool(errs) == bool(bad), (bl, errs)
    for cn, bad in (([1, 10], 0), ([10, 1], 0), ([1, 1], 1), ([0, 80], 1), ("10", 1)):
        errs = []; V._look_rules(_beat_ep({"count": cn}), errs); assert bool([e for e in errs if "count" in e]) == bool(bad), (cn, errs)
    n = P.beat_cues({"count": [1, 10]}, "toon_catglass", 3.0); assert sum(c[0] == "pop" for c in n) == 10
    b = P.beat_cues({"graphic": {"type": "mascot", "belly": [0, 2]}}, "toon_scrden", 3.0); assert {"stretch", "boing"} <= {c[0] for c in b}


def test_nudge_false_deja_un_solo_plano():
    """En «your cat pushes a glass» el corte de cerca sacaba el vaso del cuadro justo al caer, y en el remate del tornillo la cara tapaba el tornillo."""
    sc = lambda q: [{"start": 0, "frames": 180, "visual": {"kind": "info", "beats": [dict({"at": 0.0}, **q)]}}]
    a = sc({}); T.nudges(a, 30); b = sc({"nudge": False}); T.nudges(b, 30)
    assert a[0]["visual"].get("nudges") and not b[0]["visual"].get("nudges")
    s = src("InfoScene.tsx"); assert "nudge === false) ? v.shots!.find" in s and re.search(r"const autoFace = [^;]*nudge !== false", s)


def test_cada_grabacion_que_se_nombra_esta_en_la_carpeta():
    from cutaway.engine import sfx_lib as L
    names = {t[0] for v in P.TAKES.values() for t in v[0]} | {b[0] for b in P.BEDS.values()}
    faltan = [n for n in names if not list((Path(L.__file__).resolve().parents[1] / "sfx_lib").glob(f"{n}*"))]
    assert not faltan, faltan


def test_los_vehiculos_son_los_mismos_en_las_dos_listas():
    got = re.search(r"export const RIDES = \[(.*?)\]", src("Cartoon.ts")).group(1); assert tuple(re.findall(r'"(\w+)"', got)) == V.RIDES


def test_lo_que_se_cae_suena_cuando_llega_al_suelo():
    assert [c for c in P.cues("open_fridge", {"fall": 0.7}, 2) if c[0] == "slam"][0][1] == pytest.approx(1.08)
    assert not [c for c in P.cues("open_fridge", {}, 2) if c[0] == "slam"] and P.cues("rubble_house", {"door": 0.55}, 2)[-1][0] == "slam" and not P.cues("rubble_house", {}, 2)
    assert [c[0] for c in P.cues("kid_bike", {"apart": True, "at": 0.5}, 2)] == ["pop", "clatter"] and not P.cues("rubble_house", {"door": -9}, 2)   # lo que ya estaba en el suelo no vuelve a sonar
    one = P.cues("screw_row", {"n": 1, "t0": 0.12}, 2); assert len(one) == 1 and one[0][1] == pytest.approx(0.32)


def test_la_novia_va_de_blanco():
    """«You get married at the door»: la novia salía con velo, blusa roja y falda negra."""
    t = src("Toon3D.tsx"); assert "export const brideOf" in t and re.search(r'const bride2 = person2\?\.hat === "veil"', t) and "[b, fam2, bride2]" in t


def test_la_tele_sin_senal_suena_hasta_que_le_da_al_boton():
    c = P.cues("tv", {"bad": True, "fix": 0.5}, 2); assert c[0][0] == "static" and c[0][3] == pytest.approx(0.5) and [x[0] for x in c[1:]] == ["tv_off", "tv_on"]
    assert P.cues("tv", {"bad": True}, 2)[0][3] is None and P.cues("tv", {}, 2) == []
    assert '"snow"' in src("ScreenShows.ts") and "o.fix" in src("KitSets.ts")


def test_los_signos_no_tapan_la_cara_en_el_primer_plano():
    c = src("Cartoon.ts"); i = c.index("fit(cam: THREE.Camera"); assert "EMA_MAX" in c[i:i + 1500] and "s.visible = false" in c[i:i + 1500]


def test_lo_que_hace_quien_esta_en_el_sitio_cuenta_como_visto():
    """«She walks away»: la gata que se va es una pieza `actor` del sitio, no el acompañante."""
    ep = lambda bg: {"format": "humor", "episode_id": "2026-12-25-x", "scenes": [{"id": "s1", "narration": "She walks away.", "visual": {"beats": [{"on": "walks", "bg": bg, "graphic": {"type": "mascot", "pose": "cheer"}}]}}]}
    a, b = [], []; V._seen_rules(ep("toon_catleave"), a); V._seen_rules(ep("toon_catrest"), b); assert not a and b


def test_un_sitio_se_monta_sin_recordar_el_plano_anterior():
    """La paja de «you drink the fish tank» nacía apuntando a la boca del plano anterior y tumbaba el render según qué fotograma se pintara antes."""
    keys = set(re.findall(r"(\w+):", re.search(r"export const BEAT = \{(.*?)\};", src("Beat.ts")).group(1).split(" as {")[0]))
    fresh = re.search(r"freshBeat = \(\) => \{ Object\.assign\(BEAT, \{(.*?)\}\)", src("KitSets.ts")).group(1)
    assert keys == set(re.findall(r"(\w+):", fresh)), keys


def test_lo_que_se_apaga_en_grupo_desaparece_de_verdad():
    """Al taco le daban el mordisco y la lechuga seguía ahí: se había fundido con el resto del sitio porque solo se miraba la malla, no su grupo."""
    t = src("Toon3D.tsx"); i = t.index("function mergeStatic"); assert "const seen = " in t[i:i + 1200] and ", seen(m)]" in t[i:i + 1200]
    assert "bite = false" in src("HandProps.ts") and "o.bite" in src("Pieces4.ts")
    assert ("crunch", 0.68, 0.5) in P.cues("lava_plate", {"bite": 0.68}, 1.2) and not [c for c in P.cues("lava_plate", {}, 1.2) if c[0] == "crunch"] and len(P.HIT["crunch"](1)) > 1000


def test_it_s_loud_se_tapa_los_oidos():
    """«There's a cop. It's loud.»: se tapaba la cara en una calle vacía. Palmas en las orejas, ojos apretados y un camión con la sirena."""
    assert "ears" in V.POSES_3D and re.search(r"\n  ears: ", src("Gestures.ts")) and '"ears", ' in re.search(r"FLAT = new Set\((.*?)\)", src("Cartoon.ts")).group(1) and 'p.pose === "ears"' in src("ClayEyes.ts")
    assert [c[0] for c in P.cues("fire_truck", {"hose": False}, 2)] == ["siren", "diesel"] and P.cues("fire_truck", {}, 2)[0][0] == "water"


def test_la_novia_mapache_tambien_lleva_vestido_y_los_grandullones_son_grandes():
    t = src("Toon3D.tsx"); assert "v.gown" in t and 'buildCast2(k, who, o.hat === "veil")' in t
    k = src("KitSets.ts"); assert "(o.s ?? 1) > 1.24" in k and "userData.big = true" in k and "!o.userData.big" in t   # «two big guys»: ni tope de estatura ni que él se gire a empujarlos a ellos


def test_la_bola_de_ropa_va_dentro_del_coche():
    assert "clothes_car" in V.RIDES and 'kind === "clothes_car"' in src("Cartoon.ts") and "export function openCar" in src("Pieces4.ts") and "CAR_YAW" in src("Toon3D.tsx") and '"clothes_car"' in src("Critter.ts")


def test_los_flujos_de_rocco_buscan_sus_archivos_en_su_carpeta():
    """Los seis vídeos de Rocco del 25-12 se renderizaron y ninguno se podía programar: sus pruebas buscaban `cutaway/requirements.txt` en la raíz del repo."""
    root = Path(V.__file__).resolve().parents[2]; inst = root / "scripts" / "dev" / "install_motor.py"
    if not inst.exists():
        pytest.skip("el instalador no viaja a ORYNAX")
    import importlib.util
    sp = importlib.util.spec_from_file_location("install_motor", inst); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    for name in ("auto-produce.yml", "pruebas-auto.yml", "auto-confirm.yml"):
        out = m.motorize_all((root / ".github" / "workflows" / name).read_text(encoding="utf-8"), "x")
        bad = [ln for ln in out.splitlines() if re.search(r"(^\s{12}|path: |'|working-directory: )cutaway/(requirements|render)", ln) and "pip install" not in ln]
        assert not bad, (name, bad)


def test_programar_dos_veces_no_publica_dos_veces():
    """25-12: dos chats vigilaban los mismos vídeos y la rama renders perdió el apunte de uno ya programado; relanzarlo lo habría publicado otra vez."""
    root = Path(V.__file__).resolve().parents[2] / ".github" / "workflows"; f = root / "auto-produce.yml"
    if not f.exists():
        pytest.skip("los flujos de ORYNAX se instalan desde aquí")
    a, p, lote = f.read_text(encoding="utf-8"), (root / "mayday-publish.yml").read_text(encoding="utf-8"), (root / "lanzar-lote.yml").read_text(encoding="utf-8")
    assert "Redes que faltan" in a and "needs.gate.outputs.networks != ''" in a and "networks: ${{ needs.gate.outputs.networks }}" in a
    assert "git checkout -q -B renders" not in p and "commit-tree" in p and "--filter=blob:none" in p and "exit 1" in p.split("Guardar el resultado")[1]
    plan = (root.parents[1] / "cutaway" / "engine" / "lote.py").read_text(encoding="utf-8")   # desde el 28-12 lo decide lote.py, y el flujo lo llama
    assert "cutaway.engine.lote" in lote and "if i in ok or api(" in plan and "published.json?ref=renders" in plan.split("if i in ok or api(")[1].split("continue")[0]
