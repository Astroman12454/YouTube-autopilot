"""SENTADO DE VERDAD EN LOS PLANOS PUESTOS A MANO (28-12-2026; Luis, 27-12: «sigue mejorando animaciones»).

En los 47 sitios con gente sentada la cadera quedaba entre 14 y 47 cm por debajo del cojín: las piernas salían de dentro del sofá, las manos del cojín, y al subir el reposapiés los pies se quedaban debajo."""
import json

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import src

EXTRA = ' export * as SF from "./SitFit"; export * as BT from "./Beat"; export * as NA from "./Natural"; export * as KS from "./KitSets"; export * as EN from "./Ensayo"; export * as SO from "./Shoes";'
# `sitio(piezas)`: un sitio con la cámara puesta a mano hecho con esas piezas; `mide(b, u)`: lo que hay en el segundo `u`, con cada sentado en su asiento
BASE = """const {SF, BT, NA, KS, EN, SO} = MOD; setUpgrades(["clean_frame", "clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const cx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop: () => {} }) : () => {}), set: () => true }); globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => cx, style: {} }) };
const P0 = KS.KIT_PLACES.find((p) => p.indoor && p.props.some((q) => q[0] === "plano")), sitio = (props) => { P0.props = [...props, ["plano", 0, 0, 0, { focus: true, y: 1.2, d: 4 }]]; return R.SETS["toon_" + P0.name](); };
const at = (b) => (u) => { BT.BEAT.bt = u; NA.VOICE.now = u; (b.k?.ups ?? b.ups ?? []).forEach((f) => f(u)); b.update?.(u); b.s.updateMatrixWorld(true); };
const gente = (b) => { const L = []; b.s.traverse((o) => { if (o.userData.celActor) L.push(o); }); return L; };
const actor = (who, x, z, o = {}) => ["actor", x, z, 0, { who, keep: true, y: 0.05, seq: [{ t: 0, pose: "sit", mood: "happy" }], ...o }];
// de cada sentado: [cuánto le falta al muslo para el asiento (cm), rodilla (rad), lo más bajo del pie (m)] y lo que han bajado los muebles
const T = [0.01, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4];
const mide = (b, u) => { SF.seatThem(b.s, T, at(b)); at(b)(u); const all = [], walk = (o) => { if (!o.visible || o.userData.celActor || o.userData.noInk) return; if (o.isMesh) all.push(o); o.children.forEach(walk); }; walk(b.s); const ray = new THREE.Raycaster(), B = new THREE.Box3();
  return { gente: gente(b).filter((r) => r.userData.sit).map((r) => { const L = r.userData.legs, h = L[0].hip, c = h.getWorldPosition(new THREE.Vector3()); ray.set(new THREE.Vector3(c.x, c.y + 0.3, c.z), new THREE.Vector3(0, -1, 0)); const y = ray.intersectObjects(all, false)[0]?.point.y ?? -9; let lo = 9; L.forEach((l) => { B.setFromObject(l.knee); lo = Math.min(lo, B.min.y); });
      return [Math.round((c.y - y) * 100), +L[0].knee.rotation.x.toFixed(2), +lo.toFixed(2)]; }), baja: b.s.children.flatMap((o) => { const L = []; o.traverse((q) => { if (q.userData.lowered) L.push(+q.userData.lowered[0].toFixed(2)); }); return L; }) }; };
"""


@needs_node
def test_en_el_sofa_el_muslo_va_encima_del_cojin():
    d = _node(BASE + """const b = sitio([["sofa", 0, -0.42, 0, { w: 2.7 }], actor("hero", 0, -0.16), actor("mom", -0.8, -0.2)]), antes = BT.BEAT.marks; console.log(JSON.stringify({ ...mide(b, 1), marcas: BT.BEAT.marks === antes }));""", EXTRA)
    assert len(d["baja"]) == 1 and d["baja"][0] > 0.15 and d["marcas"]                 # baja el sofá, no sube la gente (la cámara ya está puesta en su cara)
    assert len(d["gente"]) == 2 and all(4 <= q[0] <= 17 for q in d["gente"]), d        # la articulación de la cadera, justo un muslo por encima del asiento
    assert all(q[1] > 1.0 and -0.03 < q[2] < 0.2 for q in d["gente"]), d               # rodillas dobladas y los pies en el suelo


@needs_node
def test_con_el_reposapies_las_piernas_suben_con_el():
    d = _node(BASE + """const b = sitio([["recliner", 0, -0.35, 0, { up: [0, 1, 0.6] }], actor("dad", 0, -0.21)]); console.log(JSON.stringify([0.3, 1.6].map((u) => mide(b, u))));""", EXTRA)
    antes, arriba = d
    assert antes["gente"][0][1] > 1.0 and arriba["gente"][0][1] < 0.2, d               # sentado; y al salir el reposapiés, estiradas
    assert arriba["gente"][0][2] > antes["gente"][0][2] + 0.08 and arriba["baja"][0] > 0.15, d


@needs_node
def test_la_fila_del_avion_baja_solo_los_asientos_y_no_si_hay_medio_cuerpo_dentro():
    d = _node(BASE + """const b = sitio([["seat_row", 0, 0, 0, { row: 14 }], actor("mom", -0.82, 0, { y: -0.02 }), actor("dad", 0.82, 0, { y: -0.02 })]), B = new THREE.Box3().setFromObject(b.s.children.find((o) => o.userData.pieza === "seat_row")), a = mide(b, 1);
      const c = mide(sitio([["seat_row", 0, 0, 0, { row: 14 }], actor("mom", -0.82, 0, { y: -0.02 }), ["actor", 0, 0, 0, { who: "hero", keep: true, y: -0.32, legs: false, pose: "stand" }]]), 1); console.log(JSON.stringify({ a, techo: B.max.y, c }));""", EXTRA)
    assert d["a"]["baja"] and d["techo"] > 2.5 and all(4 <= q[0] <= 17 for q in d["a"]["gente"]), d   # el techo de la cabina no se mueve
    assert d["c"]["baja"] == [] and d["c"]["gente"] == []                                                  # quien asoma medio cuerpo por el asiento se quedaría flotando: como estaba


@needs_node
def test_en_el_suelo_piernas_estiradas_y_lo_que_no_es_un_asiento_no_se_toca():
    d = _node(BASE + """const suelo = mide(sitio([actor("hero", 0, 0, { y: -0.2 })]), 1), aire = mide(sitio([actor("hero", 0, 0, { y: 1.4 })]), 1), coche = gente(sitio([["sofa", 0, -0.42, 0, {}], actor("dad", 0, -0.2, { legs: false })])).map((r) => !!r.userData.noLegs);
      console.log(JSON.stringify({ suelo, aire, coche }));""", EXTRA)
    assert d["suelo"]["gente"] and d["suelo"]["gente"][0][1] < 0.2 and d["suelo"]["baja"] == [], d
    assert d["aire"]["gente"] == [] and d["coche"] == [True]


@needs_node
def test_lo_que_hay_encima_del_sofa_baja_con_el_y_el_respaldo_no_se_encoge():
    d = _node(BASE + """const mk = (con) => { const b = sitio([["striped_couch", 0, -0.62, 0, {}], ["tv_remote_big", -0.62, -0.5, 0, { y: 0.62 }], ...(con ? [actor("hero", 0.1, -0.35)] : [])]); at(b)(1); const g = b.s.children.find((o) => o.userData.pieza === "striped_couch"), r = b.s.children.find((o) => o.userData.pieza === "tv_remote_big"); return { alto: new THREE.Box3().setFromObject(g).max.y, mando: r.position.y, baja: g.userData.lowered?.[0] ?? 0 }; };
      console.log(JSON.stringify([mk(false), mk(true)]));""", EXTRA)
    solo, con = d
    assert solo["baja"] == 0 and con["baja"] > 0.15 and abs(solo["alto"] - con["alto"] - con["baja"]) < 0.01, d   # el respaldo baja entero
    assert con["mando"] < solo["mando"] + 1e-6


@needs_node
def test_el_mueble_sale_igual_se_monte_cuando_se_monte():
    """Un vídeo lo dibujan varias máquinas y cada una monta el sitio en su primer fotograma: con otra voz sonando, el sofá quedaría a otra altura y daría un salto a mitad de plano."""
    d = _node(BASE + """const mk = (now, list, marks, bt) => { Object.assign(NA.VOICE, { now, start: now - bt, list, turns: [{ at: 0, who: "dad" }] }); Object.assign(BT.BEAT, { bt, marks, on: true }); const b = sitio([["sofa", 0, -0.42, 0, { w: 2.7 }], actor("hero", 0, -0.16, { voice: "main", seq: [{ t: 0, pose: "sit", mood: "angry" }, { t: "m0", pose: "sit", mood: "smug" }] }), actor("dad", 0.8, -0.2)]); const L = []; b.s.traverse((q) => { if (q.userData.lowered) L.push(...q.userData.lowered); }); return [...L, NA.VOICE.now, NA.VOICE.list?.length ?? 0]; };
      console.log(JSON.stringify([mk(0, null, [], 0), mk(12.4, [[12.1, 0.95], [12.9, 0.9], [13.6, 0.8]], [0.2, 0.7], 0.83), mk(31, [[30.2, 1], [30.9, 0.9]], [1.9], 2.2)]));""", EXTRA)
    assert d[0][0] > 0.15 and d[0][:2] == d[1][:2] == d[2][:2], d
    assert d[1][2:] == [12.4, 3] and d[2][2:] == [31, 2]   # y la voz, como estaba


@needs_node
def test_a_quien_se_traga_el_sofa_no_se_le_baja():
    d = _node(BASE + """const b = sitio([["striped_couch", 0, -0.62, 0, { open: 1 }], actor("mom", 0, -0.4, { seq: [{ t: 0, pose: "sit", mood: "happy" }, { t: 0.55, y: -1.2, T: 0.5, pose: "hands_up", mood: "shock" }] })]); const L = []; b.s.traverse((q) => { if (q.userData.lowered) L.push(q.userData.pieza); }); console.log(JSON.stringify(L));""", EXTRA)
    assert d == []


@needs_node
def test_las_suelas_tienen_su_pisada():
    d = _node(BASE + """const k = new R.Kit(), g = new THREE.Group(), n = (paw) => { const h = new THREE.Group(); SO.cartoonShoe({ mesh: (geo, c, x, y, z, l, p) => { const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: c })); m.position.set(x, y, z); p.add(m); return m; } }, h, { w: 0.09, z0: -0.09, z1: 0.23, bottom: -0.38, color: 0x5a3a1a, paw }); h.updateMatrixWorld(true); const m = h.children[h.children.length - 1]; m.geometry.computeBoundingBox(); return [m.material.color.getHexString(), +(m.position.y + m.geometry.boundingBox.min.y).toFixed(3), !!m.material.defines && "CEL_PAINT" in m.material.defines]; }; void k; void g; console.log(JSON.stringify([n(false), n(true)]));""", EXTRA)
    zapato, pata = d
    assert zapato[0] != pata[0] and all(q[1] < -0.38 and q[2] for q in d), d   # por debajo de la suela, pintadas (sin línea de tinta)


@needs_node
def test_el_ensayo_ve_las_piernas_dentro_de_un_mueble_puesto_a_mano():
    d = _node(BASE + """const b = sitio([["recliner", 0, -0.35, 0, {}]]); at(b)(1); console.log(JSON.stringify({ a: EN.furniture(b.s, []).filter((m) => m.parent && m.geometry.type).length, b: EN.furniture(b.s, [], true).length }));""", EXTRA)
    assert d["b"] > d["a"] + 5


def test_se_ajusta_una_vez_por_plano_y_antes_de_encuadrar():
    t = src("Toon3D.tsx"); assert "seatThem(b.s, T, at); const D: number[] = [], all = move" in t and "sitPass(e.root, sf, w)" in t
    k = src("KitSets.ts"); assert k.index("lowerSeats(k.s,") < k.index("if (k.s?.children) listPieces(A, k);") and "Object.assign(BEAT, keep)" in k
