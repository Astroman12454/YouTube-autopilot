"""Objetos de mano, lluvia de cosas, lo que se rompe, la tele y el cartel (25-12-2026, Luis: «cómo se ven los objetos»): eran cajas y cilindros lisos."""
import re
from pathlib import Path

from cutaway.engine import validate
from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")
EXTRA = 'export * as HT from "./HandThings"; export * as HG from "./HandGear"; export * as PL from "./FoodPlates"; export * as FA from "./Falling"; export * as SM from "./Smash"; export * as TV from "./TvSet";'
MEASURE = """
const box = (g) => { g.updateMatrixWorld(true); const b = new THREE.Box3(); let n = 0, bad = 0; g.traverse((o) => { if (!o.isMesh) return; n++; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) bad++; }); b.setFromObject(g); const s = b.getSize(new THREE.Vector3()); return { n, bad, size: +Math.max(s.x, s.y, s.z).toFixed(2), low: +b.min.y.toFixed(2) }; };
"""


@needs_node
def test_cada_objeto_de_mano_tiene_su_dibujo():
    d = _node(MEASURE + """
const RES = {}; for (const [n, q] of Object.entries(MOD.HT.THINGS)) { const k = new R.Kit(), g = k.group(0, 0, 0); q.make(k, g, 1, { bill: () => new THREE.MeshBasicMaterial(), screw: (kk, o) => { for (let i = 0; i < 6; i++) kk.ball(0.05, 0, 0.05 * i, 0, 0, o); } }); RES[n] = box(g); } console.log(JSON.stringify(RES));""", EXTRA)
    assert len(d) >= 110, len(d)
    small = {"fry", "kernel", "chip", "kib"}   # lo que se lleva a la boca
    big = {"mop": 1.0, "marsh_stick": 0.75, "cane": 0.9, "fold_chair_hand": 1.2, "ladder_hand": 2.35, "ex_hoodie": 0.85, "walker_frame": 0.9, "plug_end": 0.95, "fishing_rod": 1.7, "vacuum": 1.0, "catch_net": 1.2, "leaf_blower": 0.8, "trumpet": 0.7, "broom": 0.8, "snow_shovel": 0.8, "spade": 0.8, "umbrella": 1.25, "balloon": 0.8, "golf_club": 0.7, "gas_nozzle": 0.7, "phone_light": 1.0, "three_sweater": 0.72, "sweater": 0.72, "string_lights": 0.8, "six_socks": 0.65, "pizza_box": 0.7}
    for n, q in d.items():
        assert not q["bad"], (n, "geometría rota", q)
        if n == "push_bar":   # el asa que no se ve (el cortacésped y el carrito van aparte, 28-12-2026)
            continue
        assert q["n"] >= 3, (n, "sigue siendo una caja", q)
        assert (0.03 if n in small else 0.09) < q["size"] < big.get(n, 0.62), (n, "no cabe en la mano o no se ve", q)


@needs_node
def test_lo_que_cae_y_lo_que_se_rompe():
    """Todo lo que admite el guion se dibuja; al romperse, el objeto desaparece, los trozos vuelan y acaban en el suelo, y el mismo instante sale siempre igual."""
    d = _node(MEASURE + """
const RES = { cae: {}, rompe: {} }, bill = () => new THREE.MeshBasicMaterial(); for (const n of %s) { const row = []; for (let i = 0; i < 5; i++) { const k = new R.Kit(), g = k.group(0, 0, 0); row.push(MOD.FA.fallingThing(k, g, n, i, bill) ? box(g) : null); } RES.cae[n] = row; }
for (const n of %s) { const k = new R.Kit(), s = MOD.SM.buildSmashDrawn(k, k.s, n), at = (t) => { s.update(true, 0, 0, t); k.s.updateMatrixWorld(true); const bits = k.s.getObjectByName("trozos"); return { whole: k.s.getObjectByName("entero").visible, y: bits.children.map((b) => +b.position.y.toFixed(3)), seen: bits.visible }; }; const a = at(0.1), b = at(0.5), c = at(2.4), b2 = at(0.5); RES.rompe[n] = { whole: [a.whole, b.whole], seen: [a.seen, b.seen], high: Math.max(...b.y), end: Math.max(...c.y), same: JSON.stringify(b) === JSON.stringify(b2), n: b.y.length }; }
console.log(JSON.stringify(RES));""" % (sorted(validate.DROPS), list(validate.SMASHES)), EXTRA)
    for n, row in d["cae"].items():
        assert all(q and not q["bad"] for q in row), (n, row)
        assert all(0.12 < q["size"] < 0.75 for q in row), (n, "demasiado grande o demasiado pequeño para llover", row)
    for n, q in d["rompe"].items():
        assert q["whole"] == [True, False] and q["seen"] == [False, True] and q["n"] >= 14, (n, q)
        assert q["high"] > 0.7 and q["end"] < 0.12 and q["same"], (n, q)


@needs_node
def test_la_tele_pone_un_programa_y_el_texto_cabe():
    d = _node("""const T = ["HOW TO COOK A TURKEY", "BRINE IT 2 DAYS", "VOTE: FAN FAVORITE", "I LOST MY TRUCK", "LIVE: RACCOON ON MOON", "EARL DANCES ON PORCH", "STOCKS ARE DOWN"]; console.log(JSON.stringify([T.map(MOD.TV.programFor), T.map(MOD.TV.twoLines), MOD.TV.twoLines("BEEP!")]));""", EXTRA)
    assert d[0] == ["cook", "cook", "show", "show", "live", "show", "news"], d[0]
    assert all(len(x) == 2 and all(len(q) <= 14 for q in x) for x in d[1]) and d[2] == ["BEEP!"], d
    assert "tvSet(k, g, tv, " in read("Toon3D.tsx")


@needs_node
def test_el_texto_del_cartel_cabe_entero():
    d = _node("""const f = MOD.TT.signRows; console.log(JSON.stringify(["WHISKERS", "$999", "WILL WORK FOR PIZZA", "FREE COOKIES HERE", "THIS IS NOT MY HOUSE OFFICER"].map(f)));""", 'export * as TT from "./Toon3D";')
    assert d == [["WHISKERS"], ["$999"], ["WILL WORK", "FOR PIZZA"], ["FREE", "COOKIES HERE"], ["THIS IS", "NOT MY HOUSE", "OFFICER"]] or all(max(map(len, r)) <= 13 for r in d), d
    assert [" ".join(r) for r in d][2:] == ["WILL WORK FOR PIZZA", "FREE COOKIES HERE", "THIS IS NOT MY HOUSE OFFICER"], d


def test_el_cartel_va_con_las_dos_manos_delante_del_pecho():
    """«MISTER WHISKERS»: el cartel, a un lado y en alto, se cortaba con el borde y se leía «WH»."""
    t = read("Toon3D.tsx")
    no = set(re.findall(r'"([a-z_]+)"', re.search(r"SIGN_NOT_HELD = new Set\(\[(.*?)\]", t).group(1)))
    assert "lie" in no and not no & {"stand", "talk", "look", "cheer", "point", "wave"}
    assert 'g.userData.way = ["side", -0.1]' in t and "holdBoth(signObj, arms!, hd!" in t


def test_lo_que_admite_el_guion_es_lo_que_se_dibuja():
    toon, cart, smash = read("Toon3D.tsx"), read("Cartoon.ts"), read("Smash.ts")
    drops = set(re.findall(r'"([a-z]+)"', re.search(r"export const DROPS = \[(.*?)\]", toon).group(1)))
    assert drops == validate.DROPS
    for src, name in ((cart, "SMASHES"), (smash, "SMASH_KINDS")):
        assert tuple(re.findall(r'"([a-z]+)"', re.search(name + r" = \[(.*?)\]", src).group(1))) == tuple(validate.SMASHES), name
