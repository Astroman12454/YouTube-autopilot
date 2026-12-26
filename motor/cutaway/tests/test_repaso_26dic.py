"""Repaso de los doce guiones del 26-12-2026 con el motor de esa noche: lo que se vio mal, arreglado en el motor para todos los vídeos."""
import json
import re
from pathlib import Path

from cutaway.engine import validate as V

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")


def test_le_duele_la_espalda_tiene_su_gesto():
    assert "sore" in V.POSES_3D and '"sore"' in read("Toon3D.tsx") and "  sore: ({ p, q, t, bt, e }, flat) =>" in read("Gestures.ts") and "painPass(" in read("Cartoon.ts")
    row = {r[0]: r for r in V._SEEN}["dolor de espalda"]; assert V._SEEN_SINCE[row[0]] == "2026-12-27" and row[2][0] == "sore"
    for said in ("Your back hurts.", "He threw out his back.", "My back is killing me."): assert re.search(row[1], said, re.I), said
    assert not re.search(row[1], "You go back home.", re.I) and not re.search(row[1], "He comes back.", re.I)


@needs_node
def test_el_pinchazo_da_y_los_ojos_se_aprietan():
    d = _node("console.log(JSON.stringify([0, 0.2, 0.45, 0.53, 0.6, 1.2, 1.5].map((t) => { const p = MOD.G.sorePain(t); return [t, p.x, p.bend, MOD.A.POSE_EYES.sore(t)]; })));", 'export * as G from "./Gestures"; export * as A from "./Attitudes";')
    at = {t: (x, b, e) for t, x, b, e in d}; assert at[0][1] == 0.5 and at[0.45][1] < 0.24 and at[0.6][1] > 0.5 and at[0.45][2] is None and at[0.6][2] == {"shut": 1} and at[1.5][2] is None


@needs_node
def test_el_signo_no_tapa_la_cara_de_nadie_ni_se_corta():
    """El corazón de uno, encima de la cara de la otra madre; y al acercarse la cámara, medio corazón fuera del cuadro."""
    d = _node(r"""const T = MOD.THREE, run = (side, faces, camX = 0) => { const s = new T.Scene(), e = MOD.C.buildEmanata(s, new Set()), h = new T.Vector3(0, 1.5, 0); e.update("love", h, 0.5, side); const c = new T.PerspectiveCamera(30, 9 / 16, 0.1, 100); c.position.set(camX, 1.5, 7); c.lookAt(camX, 1.4, 0); c.updateMatrixWorld(true);
  e.fit(c, h, faces.map((x) => new T.Vector3(x, 1.4, 0)), 0); const q = s.children.find((o) => o.isSprite && o.visible); return q ? q.position.x : null; };
console.log(JSON.stringify({ free: run(1, []), moved: run(1, [0.6]), both: run(1, [0.6, -0.6]), edge: run(1, [], -0.75) }));""", 'export * as C from "./Cartoon";')
    assert abs(d["free"] - 0.54) < 1e-6 and abs(d["moved"] + 0.54) < 1e-6 and d["both"] is None and d["edge"] < -0.4, d
    toon = read("Toon3D.tsx"); assert toon.index("ema.fit(") > toon.index("REACT_ZOOM.has(String(hero.take))) {")      # con la cámara ya quieta


@needs_node
def test_cada_sitio_sabe_de_que_habitacion_es():
    """«The shelves fly by, the cart goes left» es el supermercado de esa historia: ni bodegones ni un cactus al atardecer."""
    P = {p["name"]: p for p in json.loads(read("kit_places.json"))["places"]}; S = [P[n] for n in ("lcgo", "lcwheel", "lcaisle", "fifliv") if n in P]
    d = _node("console.log(JSON.stringify(%s.map((p) => [p.name, MOD.W.roomKind(MOD.W.roomText(p))])));" % json.dumps(S), 'export * as W from "./WallLife";'); k = dict(d); assert k["lcgo"] == k["lcwheel"] == "store" and k["fifliv"] == "living", k


@needs_node
def test_con_los_abrigos_puestos_lleva_dos_zapatos_y_la_bola_es_redonda():
    d = _node(r"""const T = MOD.THREE, n = (big) => { const g = new T.Group(); MOD.P.clothesBall(g, (c) => new T.MeshBasicMaterial({ color: c }), big); let shoes = 0; g.traverse((o) => { if (o.isMesh && o.geometry.type === "SphereGeometry" && o.position.y < 0.12) shoes++; }); return shoes; };
console.log(JSON.stringify({ shoes: [n(false), n(true)], round: [MOD.RB.ballSegments(1)[0], MOD.RB.ballSegments(0.1)[0], MOD.RB.roundSegments(0.9)] }));""", 'export * as P from "./Pieces4"; export * as RB from "./RBox";')
    assert d["shoes"] == [0, 2] and d["round"][0] >= 48 and d["round"][1] == 24 and d["round"][2] >= 40


def test_reaccion_de_cerca_y_muebles_detras():
    info = read("InfoScene.tsx"); assert 'reactCut ? "face"' in info and "const reactCut = !!shot?.extra && !!(cur.b as { insert?: string }).insert" in info
    kit = read("KitSets.ts"); assert '"tv"' in re.search(r"SOLID_AT_HIM = new Set\((.*?)\)", kit).group(1) and "g.userData.along = 0.72 + o.hang" in kit and "o.userData.along ?" in read("Toon3D.tsx")
    assert "chapitas" not in read("Dressing.ts") and "boxers(k, fly)" in read("Pieces10.ts")


# ---------------------------------------------------------------- 23 objetos de mano más (Props29.ts)
MORE = ("jacket stopwatch coupon pillow newspaper balloon baseball_bat golf_club bowling_ball bucket sponge thermometer pill_bottle alarm_clock piggy_bank gas_nozzle fire_extinguisher popsicle plant_pot lightbulb tape_measure "
        "fishbowl scratch_ticket").split()


def test_los_objetos_nuevos_se_pueden_pedir():
    from cutaway.engine import catalogo as C
    assert len(MORE) == 23 and set(MORE) <= set(C.hand_props()); src = read("HandThings.ts"); assert all(re.search(rf"\b{n}: t\(", src) for n in MORE)
    for alias, real in (("coat", "jacket"), ("pills", "pill_bottle"), ("plant", "plant_pot"), ("bat", "baseball_bat")): assert f'{alias}: "{real}"' in read("Body.ts") and alias in C.any_hand_prop()
    for n in ("pillow", "bowling_ball", "piggy_bank", "plant_pot", "fishbowl"): assert f'"{n}"' in re.search(r"\n\[(.*?)\]\.forEach\(\(n\) => TWO_HANDS\.add\(n\)\)", read("Toon3D.tsx")).group(1) and f"{n}: [" in read("Hold2.ts")


@needs_node
def test_la_frase_elige_el_objeto_nuevo():
    T = {("give", "YOU FORGOT YOUR JACKET"): "jacket", ("give", "SHE HAS A COUPON"): "coupon", ("throw", "PILLOW FIGHT"): "pillow", ("give", "TAKE YOUR MEDICINE"): "pill_bottle", ("eat", "A POPSICLE"): "popsicle", ("give", "HE BRINGS A BALLOON"): "balloon", ("give", "A GIFT CARD"): "card", ("give", "YOUR PLANT DIED"): "plant_pot"}
    d = _node("const T = %s; console.log(JSON.stringify(T.map(([p, s]) => MOD.FP.propFromText(p, s) ?? null)));" % json.dumps([list(k) for k in T]), 'export * as FP from "./FoodProps";'); assert d == list(T.values()), d


# ---------------------------------------------------------------- la punzada suena, y donde se ve
@needs_node
def test_el_sonido_del_gesto_cae_donde_el_gesto():
    """`onVoice` (Natural.ts) y `on_voice` (foley.py) son la misma cuenta: si se separan, la espalda cruje antes o después de la punzada."""
    from cutaway.engine import foley as F
    acc = [[0.31, 1.0], [0.9, 0.5], [1.7, 0.8], [2.2, 0.7], [4.9, 0.9], [9.4, 1.0]]
    ts = [round(0.05 * j, 2) for j in range(240)]
    d = _node("const N = MOD.N, T = %s; N.VOICE.list = %s; N.VOICE.start = 0.2; const on = T.map((t) => N.onVoice(t, 2.2, 0.5)); N.VOICE.list = null; console.log(JSON.stringify({ on, off: T.map((t) => N.onVoice(t, 2.2, 0.5)), soft: N.SOFT, sore: [MOD.G.SORE_S, MOD.G.SORE_AT] }));" % (json.dumps(ts), json.dumps(acc)), 'export * as N from "./Natural"; export * as G from "./Gestures";')
    assert d["soft"] == F.SOFT and d["sore"] == [F.SORE_S, F.SORE_AT]
    try:
        F.VOICE = acc
        for t, (x, n) in zip(ts, d["on"]):
            y, m = F.on_voice(t, 0.2, 2.2, 0.5); assert abs(x - y) < 1e-6 and n == m, (t, x, y, n, m)
        hits = F.voice_hits(9.0, 0.2, 2.2, 0.5)
        assert any(abs(h + 0.2 - 4.9) < 0.04 for h in hits), hits   # la palabra fuerte de los 4,9 s
    finally:
        F.VOICE = None
    for t, (x, n) in zip(ts, d["off"]):
        y, m = F.on_voice(t, 0.2, 2.2, 0.5); assert abs(x - y) < 1e-6 and n == m
    assert [e[1] for e in F.events("sore", 5.0)] == ["twinge"] * 3 and abs(F.events("sore", 5.0)[0][0] - 0.5) < 0.02



def test_quien_llora_de_pie_en_el_sitio_cuenta_como_visto():
    """26-12-2026: el policía que llora a lágrima viva, de pie, se ve llorar: no hace falta que se tape la cara (la tapaba a él y a Earl)."""
    row = next(r for r in V._SEEN if r[0] == "llorar")
    assert "cry" in V._set_poses("toon_slcry", "mood") and "stand" in V._set_poses("toon_slcry")
    assert V._action_seen(row, [{"bg": "toon_slcry", "graphic": [{"type": "mascot", "who": "earl", "mood": "happy"}]}])
    assert not V._action_seen(row, [{"bg": "toon_xtrcurb", "graphic": [{"type": "mascot", "who": "earl", "mood": "happy"}]}])


def test_el_suelo_gigante_va_en_cuadricula():
    """Vídeo real de la línea recta: detrás de su cara, el asfalto y la hierba se turnaban (11 cambios en un segundo). El suelo era un solo cuadrado de 1.200 m."""
    t, g = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"), (SRC / "Ground.ts").read_text(encoding="utf-8")
    assert "groundGrid(w, d), groundMat(c, w, d)" in t and "groundGrid(w, d), !road && w * d >= 400" in t   # el del sitio y las explanadas
    assert "export function groundGrid" in g and "[2, 4, 6, 8, 10, 12, 15, 30, 45, 60, 120, 300]" in g and "groundGrid(w, d)" in (SRC / "Dressing.ts").read_text(encoding="utf-8")


def test_las_letras_sueltas_no_salen_en_un_cuadrado_negro():
    """Las «Z» del oso dormido: al pasar por detrás del titular se les quitaba la transparencia y no se les devolvía."""
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "m.userData.noInk = m.userData.bare = true" in t and "h === undefined || m.userData.bare" in t
