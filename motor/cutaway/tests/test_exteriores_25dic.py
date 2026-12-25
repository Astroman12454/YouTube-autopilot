"""CADA SITIO CON LO SUYO Y MUEBLES QUE SE RECONOCEN (25-12-2026; Luis: «los escenarios… hasta el más mínimo detalle»; hoja de los 268 exteriores y galería de piezas sueltas).

Lo que se veía y ninguna prueba miraba: en todas las fachadas la misma mercancía (el hotel vendía botes de colores), una boca de incendio en la azotea, el callejón en
mitad de un prado, losas de jardín en el campo de fútbol, focos que eran lanzas macizas y muebles que eran cajas lisas."""
import json
from pathlib import Path

from .test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render/src"
PLACES = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}


@needs_node
def test_cada_escaparate_vende_lo_suyo():
    ask = [["DONUTS", ""], ["COFFEE", ""], ["BAR", ""], ["BARBER", ""], ["LAST STOP DINER", ""], ["BOOKS", ""], ["SHOES", ""], ["PHARMACY", ""], ["LAUNDRY", ""], ["GYM", ""], ["TATTOO", ""], ["PAWN SHOP", ""], ["WEDDING CHAPEL 24/7", ""],
           ["SUPER SUDS", ""], ["OFFICE", ""], ["", "hotel entrance at noon"], ["", "a fast food drive-thru lane at dusk"], ["MEGA MART", ""]]
    d = _node("console.log(JSON.stringify(" + json.dumps(ask) + ".map(([t, p]) => SH.goodsOf(t, p, 0))));")
    assert d == ["bakery", "cafe", "bar", "barber", "diner", "books", "shoes", "pharmacy", "laundry", "gym", "tattoo", "pawn", "chapel", "wash", "inside", "inside", "diner", "goods"]
    # y una calle sin rótulos no repite tienda
    assert len(set(_node("console.log(JSON.stringify([0, 1, 2, 3, 4].map((i) => SH.goodsOf('', 'a sunny downtown street', i))));"))) == 5


def test_ni_boca_de_incendio_en_la_azotea_ni_prado_en_el_callejon():
    kinds = lambda n: [q[0] for q in PLACES[n]["props"]]
    assert {"ac_unit", "roof_tank", "parapet"} <= set(kinds("rooftop")) and not {"hydrant", "mailbox", "speaker", "tank"} & set(kinds("rooftop"))
    assert kinds("alley").count("alley_wall") == 2 and "alley_back" in kinds("alley")
    for n in ("townsquare", "protest", "renomayor"):
        assert "civic_front" in kinds(n), n   # el ayuntamiento no es una tienda con toldo
    assert "stadium_front" in kinds("stadiumlot") and "casino_front" in kinds("vegas")


@needs_node
def test_en_un_campo_de_juego_no_hay_caminito_de_losas():
    d = _node("""const res = {}; for (const n of ["football", "golf", "swamp", "townsquare"]) { const b = R.SETS["toon_" + n](); let y = 0, losas = 0; b.s.traverse((o) => { if (o.name === "yardas") y++; if (/losa|camino/i.test(o.name)) losas++; }); res[n] = [y, losas]; } console.log(JSON.stringify(res));""")
    assert d["football"][0] == 1 and d["golf"][0] == 0 and d["swamp"][1] == 0 and d["golf"][1] == 0


@needs_node
def test_el_foco_se_funde_y_deja_ver_lo_de_detras():
    d = _node("""const m = SH.lightCone(0xff3ad0, 7), c = m.geometry.attributes.color; let top = 0, low = 1; for (let i = 0; i < c.count; i++) { const y = m.geometry.attributes.position.getY(i); if (y > -0.01) top = Math.max(top, c.getW(i)); if (y < -6.99) low = Math.min(low, c.getW(i)); }
console.log(JSON.stringify({ tr: m.material.transparent, dw: m.material.depthWrite, top, low, ink: !!m.userData.noInk }));""")
    assert d["tr"] and not d["dw"] and d["ink"] and 0.3 < d["top"] < 0.6 and d["low"] == 0


@needs_node
def test_los_muebles_conservan_su_asiento_y_su_hueco():
    """Los personajes se sientan en ellos: misma altura y misma planta que antes, con más detalle."""
    want = {"bench": (0.48, 1.8, 0.75), "stool": (0.80, 0.44, 0.44), "chair": (0.475, 0.5, 0.56), "bed": (0.63, 1.86, 2.3), "booth": (0.78, 2.3, 1.4), "toilet": (0.46, 0.55, 0.85), "picnic": (0.79, 1.9, 1.75), "pool_table": (0.86, 2.55, 1.45), "lounger": (0.40, 0.75, 2.2), "pew": (0.485, 3.4, 0.62)}
    d = _node("const W = " + json.dumps(list(want)) + """, res = {}; for (const n of W) { const k = new R.Kit(); PIECES[n]({ THREE, T: (c) => new THREE.MeshBasicMaterial({ color: c }), shade: (c) => c, label: () => new THREE.Mesh(), flat: () => new THREE.Mesh() }, k, 0, 0, 0, {}); k.s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(k.s), r = new THREE.Raycaster(new THREE.Vector3(n === "toilet" ? 0.17 : 0.03, 3, n === "bed" ? 0.2 : 0.1), new THREE.Vector3(0, -1, 0)), h = r.intersectObjects(k.s.children, true)[0];
  let parts = 0; k.s.traverse((o) => { if (o.isMesh) parts++; }); res[n] = { y: h ? h.point.y : -1, w: b.max.x - b.min.x, d: b.max.z - b.min.z, low: b.min.y, parts }; } console.log(JSON.stringify(res));""")
    for n, (y, w, dp) in want.items():
        q = d[n]
        assert abs(q["y"] - y) < 0.05, (n, q)
        assert q["w"] <= w + 0.06 and q["d"] <= dp + 0.06, (n, q)
        assert -0.02 <= q["low"] <= 0.03, (n, q)   # se apoya en el suelo
        assert q["parts"] >= 6, (n, q)   # y ya no es una caja


def test_un_edificio_no_tiene_las_esquinas_de_una_almohada():
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "Math.min(0.16 * lo, 0.115 + 0.012 * lo)" in t
    assert min(0.16 * 4, 0.115 + 0.012 * 4) < 0.17 and min(0.16 * 0.5, 0.115 + 0.012 * 0.5) == 0.08   # lo pequeño, igual que antes


@needs_node
def test_detras_de_el_hay_sitio_y_no_pared_pelada():
    """Con la frase sin nombrar nada, el plano de turno caía en la pared vacía (guardería, sala del jurado, despacho del jefe): se coge uno con fondo, y distinto del corte de al lado."""
    names = ["daycare", "juryroom", "ceooffice", "speakerhome", "drylaundry", "bedroom", "bar", "classroom"]
    d = _node("const res = {}; for (const n of " + json.dumps(names) + """) { const nm = "toon_" + n, b = R.SETS[nm](), see = (k) => R.backdrop(b.s, nm, k, [0.5], undefined, true); const k = [0, 1, 2, 3].map((q) => R.fullShot(b.s, nm, q, [0.5], undefined)); res[n] = { was: [0, 1, 2, 3].map(see), now: k.map(see), k }; } console.log(JSON.stringify(res));""")
    for n, q in d.items():
        assert min(q["now"]) >= 0.45, (n, q)
        assert all(a >= b - 1e-9 for a, b in zip(q["now"], q["was"])), (n, q)   # nunca a peor
        assert all(q["k"][i] != q["k"][i + 1] for i in range(3)), (n, q)   # dos cortes seguidos, dos planos
        assert all(k == i for i, k in enumerate(q["k"]) if q["was"][i] >= 0.45), (n, q)   # el que ya estaba bien no se toca
    assert min(d["ceooffice"]["was"]) < 0.25 and min(d["daycare"]["was"]) < 0.3   # y aquí hacía falta


@needs_node
def test_el_tablero_de_pie_se_mide_sin_las_patas():
    """Con las patas, su «medio alto» llegaba por encima del titular y el motor lo quitaba en todos los planos: ningún aula enseñaba su pizarra."""
    d = _node("""const b = R.SETS.toon_dmvtest(); const g = b.s.children.find((o) => o.userData.kind === "board"); console.log(JSON.stringify({ half: g.userData.signH, y: g.userData.signY }));""")
    assert 0.4 < d["half"] < 0.7 and d["y"] - d["half"] > 0.8
    for n in ("classroom", "juryroom", "airbnb", "crossfitbox", "dmvtest"):
        q = next(p for p in PLACES[n]["props"] if p[0] == "board")
        assert abs(q[1]) > 1.0 and q[4]["w"] < 1.5, n   # a su lado, no detrás de la cabeza


@needs_node
def test_el_agua_se_mueve_y_la_charca_no_es_un_rectangulo():
    d = _node("""const snap = (s) => { const o = []; s.traverse((m) => { if (m.isInstancedMesh) o.push(...m.instanceMatrix.array); o.push(...m.matrix.elements); }); return o; }, far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const at = (n, t) => { const b = R.SETS["toon_" + n](); b.k?.ups?.forEach((u) => u(t)); (b.ups ?? []).forEach((u) => u(t)); b.update?.(t); b.s.updateMatrixWorld(true); return snap(b.s); };
const sea = R.SETS.toon_beach(), zoo = R.SETS.toon_zoo(); const has = (b, f) => { let n = 0; b.s.traverse((o) => { if (f(o)) n++; }); return n; };
const k = new R.Kit(), A = { THREE }; PIECES.water(A, k, 0, -72, 0, { w: 400, d: 120 }); const a = (k.ups.forEach((u) => u(1)), k.s.updateMatrixWorld(true), snap(k.s)), b = (k.ups.forEach((u) => u(2.3)), k.s.updateMatrixWorld(true), snap(k.s)), c = (k.ups.forEach((u) => u(1)), k.s.updateMatrixWorld(true), snap(k.s));
const p = new R.Kit(); PIECES.pool(A, p, 0, 0, 0, {}); p.ups.forEach((u) => u(7)); p.s.updateMatrixWorld(true); const q = new THREE.Box3().setFromObject(p.s).getSize(new THREE.Vector3());
console.log(JSON.stringify({ waves: has(sea, (o) => o.name === "olas"), pond: has(zoo, (o) => o.name === "olas"), moves: far(a, b), same: far(a, c), pool: [q.x, q.z] }));""")
    assert d["waves"] == 1 and d["pond"] == 0
    assert d["moves"] > 0.2 and d["same"] == 0   # se mueve, y es función del tiempo
    assert d["pool"][0] < 8.7 and d["pool"][1] < 4.9


def test_las_flores_son_flores():
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "bloomGeo(), fc" in t and "put(petals, c, ...q)" in t and "put(stem," in t


@needs_node
def test_nadie_del_fondo_sin_cabeza():
    """El vecino del parque, de pie detrás del cartel «CENTRAL PARK»: se le veía el cuerpo y no la cara. Ese no sale en el plano; el resto de la gente, sí."""
    d = _node("""const res = {}; for (const n of ["park", "garagesale", "townsquare", "diner", "gym", "beach", "office"]) { const nm = "toon_" + n, b = R.SETS[nm](), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900), f = R.fitPerson(nm, 0.33);
  b.s.updateMatrixWorld(true); const folk = b.s.children.filter((o) => ["person", "seated"].includes(o.userData.kind)).length;
  res[n] = { folk, bad: [0, 1, 2].map((k) => { const w = R.personWorld(nm, 0.45, 0.33, 0, k); R.poseCamera(c, R.camDef(nm), 0, f.dy, k, undefined); R.frameCast(c, [w], 1.98); c.updateMatrixWorld(); return R.faceless(b.s, c).length; }) }; }
console.log(JSON.stringify(res));""")
    assert max(d["park"]["bad"]) == 1, d
    assert all(max(q["bad"]) <= 1 for q in d.values()), d   # uno suelto, nunca se vacía el sitio
    assert all(max(d[n]["bad"]) == 0 for n in ("diner", "gym", "office")), d
