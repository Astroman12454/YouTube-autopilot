"""CARAS ENTERAS EN LOS PLANOS PUESTOS A MANO (27-12-2026, noche).

En esos planos no miraba nadie si alguien salía con media cara fuera (131 veces en 19 vídeos), y el rótulo de las noticias le tapaba la boca a dos durante tres segundos. Ahora se junta a los sueltos, se corre y se
abre el cuadro lo justo, y los letreros sueltos bajan de la boca. Todo se decide una vez por plano."""
import json

from cutaway.engine import ensayo

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import src

FR = ' export * as FR from "./Framing";'
CARA = """const {FR} = MOD, M = (F, texts = []) => Array.from({ length: 7 }, (_, i) => ({ faces: F.map(([id, u, r, v = 0.1, w]) => ({ id, u, r, v, w })), texts })), s = (q) => q && { z: +q.z.toFixed(3), dx: +q.dx.toFixed(3), dy: +q.dy.toFixed(3), moves: q.moves.map(([a, b]) => [a, +b.toFixed(3)]) };
const ve = (F, q) => F.map(([id, u, r]) => { const d = q?.moves.find((m) => m[0] === id)?.[1] ?? 0, z = q?.z ?? 1, x = z * (u + d) + (q?.dx ?? 0), k = r * z; return +Math.max(0, Math.min(1, (1 - (Math.abs(x) - k)) / (2 * k))).toFixed(3); });
"""


@needs_node
def test_los_cortados_entran_y_nadie_sale_peor():
    casos = [[[1, -0.98, 0.3], [2, 0.05, 0.28], [3, 1.0, 0.3]], [[1, -1.0, 0.32], [2, 0.3, 0.3]], [[1, -0.7, 0.25], [2, -0.1, 0.25], [3, 0.95, 0.25]]]
    d = _node(CARA + f"const C = {json.dumps(casos)}; console.log(JSON.stringify(C.flatMap((F) => [0, 0.55].map((lib) => {{ const q = FR.handFaces(M(F), () => lib); return [lib, s(q), ve(F, null), ve(F, q)]; }}))));", FR)
    for lib, q, antes, ahora in d:
        assert q and 1 / 1.18 - 0.001 <= q["z"] <= 1 and abs(q["dx"]) <= 0.281 and (q["moves"] != []) == (lib > 0), (lib, q)
        assert all(b >= a - 0.041 for a, b in zip(antes, ahora)) and min(ahora) > min(antes) + 0.1, (lib, antes, ahora)
        assert lib == 0 or min(ahora) > 0.97, (antes, ahora)   # con los sueltos juntándose, caben todos enteros


@needs_node
def test_lo_que_ya_cabe_no_se_toca_y_los_letreros_no_se_cortan():
    d = _node(CARA + """const q1 = FR.handFaces(M([[1, -0.5, 0.3], [2, 0.5, 0.3]]), () => 0.55), asoma = FR.handFaces(M([[1, -1.35, 0.3], [2, 0.2, 0.3]]), () => 0.55), T = [[-0.95, -0.2]], DOS = [[1, 0.2, 0.3], [2, 1.02, 0.3]], q3 = FR.handFaces(M(DOS, T), () => 0);
      const anda = FR.handFaces([0, 1, 2, 3, 4, 5, 6].map((i) => ({ faces: [{ id: 1, u: -1.2 + 0.4 * i, r: 0.3, v: 0 }], texts: [] })), () => 0.55), suelo = FR.handFaces(M([[1, -1.0, 0.3, 0.2, -0.5], [2, 1.0, 0.3, 0.2, -0.5]]), () => 0);
      console.log(JSON.stringify({ q1: s(q1), asoma: s(asoma), letra: q3 ? T.map(([a, b]) => [q3.z * a + q3.dx, q3.z * b + q3.dx]) : null, anda: s(anda), suelo: s(suelo) }));""", FR)
    assert d["q1"] is None and d["asoma"] is None and d["anda"] is None   # quien asoma a propósito o cruza el cuadro se queda como lo compusieron
    assert d["letra"] is None or all(a >= -1 and b <= 1 for a, b in d["letra"])
    assert abs(d["suelo"]["dy"] - (1 - d["suelo"]["z"]) * -0.5) < 0.01   # al abrir, los pies no se mueven del sitio: no aparece más suelo


@needs_node
def test_el_rotulo_baja_de_la_boca_una_vez_y_vuelve_a_su_sitio():
    d = _node("""const {FR} = MOD, S = new THREE.Scene(), c = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 100); c.position.set(0, 1.4, 5); c.lookAt(0, 1.3, 0); c.updateMatrixWorld(); const k = new R.Kit(), e = R.buildEarl3D(k), g = new THREE.Group(); g.userData.kind = "mascot"; g.add(e.root); S.add(g); e.pose({ pose: "stand", mood: "neutral", fx: 0.5, bt: 0.5 }, 1, 0, 0, 0);
      const r = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.34), new THREE.MeshBasicMaterial()); m.userData.ancho = ["LIVE", 1.1]; r.add(m); r.userData.pieza = "news_bar"; r.position.set(0, 1.0, 0.75); S.add(r); const w = new THREE.Group(), n = m.clone(); n.userData.ancho = ["EXIT", 1.1]; w.add(n); w.userData.pieza = "sign"; w.position.set(0, 1.0, -2); S.add(w); S.updateMatrixWorld(true);
      let H; g.traverse((x) => { if (!H && x.userData.head) H = x; }); const y = (v) => (1 - v.project(c).y) * 960, boca = y(H.localToWorld(new THREE.Vector3(0, 0.07, 0.3))), alto = () => y(new THREE.Vector3(0, r.position.y + 0.17 * r.scale.y, 0.75)), antes = alto(), go = (key) => { FR.chinsFree(S, c, () => [g], 1440, key, [0, 1, 2], () => {}, () => {}); return [+r.position.y.toFixed(4), +r.scale.x.toFixed(3)]; };
      const a = go("uno"), b = go("uno"), ahora = alto(), fondo = w.position.y; g.position.x = 9; g.updateMatrixWorld(true); const z = go("dos"); console.log(JSON.stringify({ boca, antes, ahora, a, b, z, fondo }));""", FR)
    assert d["antes"] < d["boca"] < d["ahora"]   # tapaba la boca y ya no
    assert d["a"] == d["b"] and d["z"] == [1.0, 1.0] and d["fondo"] == 1.0   # no se va acumulando, en otro plano vuelve a su sitio, y el letrero de detrás no se mueve
    assert "chinsFree(b.s, c" in src("Toon3D.tsx")


@needs_node
def test_quien_esta_atado_a_algo_no_se_mueve():
    d = _node("""const L = MOD.KS.looseActor; console.log(JSON.stringify([{ pose: "stand" }, { seq: [{ pose: "sneak" }, { pose: "cheer" }] }, { pose: "stand", y: -0.4 }, { pose: "sit" }, { pose: "hug" }, { pose: "point", pair: 1 }, { pose: "walk", gox: 1 }, { seq: [{ pose: "stand" }, { pose: "pull" }] }, { pose: "stand", fixed: true }, { pose: "stand", load: true }].map(L)));""", ' export * as KS from "./KitSets";')
    assert d == [0.55, 0.55, 0.28, 0, 0, 0, 0, 0, 0, 0]


@needs_node
def test_las_letras_no_se_aplastan():
    d = _node("""const L = MOD.HD.leanOf; console.log(JSON.stringify([0.9, 0.7, 0.5, 0.3].map((r) => [r, +L(r).toFixed(3), +(r / L(r)).toFixed(3)])));""", ' export * as HD from "./Hd";')
    for r, ancho, alto in d:
        assert ancho >= 0.74 and alto <= 1 and abs(ancho * alto - r) < 0.01, (r, ancho, alto)   # se reparte entre estrechar la letra y encogerla
    assert '["fillText", "strokeText"]' in src("Hd.ts")


def test_el_ensayo_avisa_de_lo_que_tapa_una_boca():
    fila = lambda f, *c: {"f": f, "id": "toon_x|0", "cara": [list(q) for q in c]}
    rot = ["mascot", 240, 0, 1, "«LIVE» news_bar", False, True]; vela = ["hero", 300, 0, 0.67, "bday_cake", False, False]; mano = ["hero", 300, 0, 1, "actor", True, False]; gente = ["hero", 300, 0, 1, "actor", False, False]
    v = ensayo.veils([fila(f, rot, vela, mano, gente) for f in range(0, 60, 6)])
    assert [(q[3], q[4]) for q in v] == [("bday_cake", True), ("news_bar", False)]
    assert ensayo.veils([fila(f, vela) for f in range(0, 18, 6)]) == []   # un instante no cuenta
    aviso = [w for w in ensayo.warnings({"scenes": []}, {"camera": {"jumps": [], "rolls": []}, "bodies": [], "faces": [], "pops": [], "texts": [], "unseen": [], "veils": v}) if "tapa la boca" in w]
    assert len(aviso) == 2 and "al protagonista" in " ".join(aviso)


def test_se_decide_una_vez_por_plano_y_por_corte():
    """Los siete momentos son siempre los mismos, se dibuje el fotograma que se dibuje: dos máquinas que hagan trozos distintos del mismo plano lo encuadran igual."""
    t = src("Toon3D.tsx"); i = t.index("type Hand = {"); b = t[i:t.index("VOICE.now = live; }", i)]
    assert "key = `${shotKey}|${piece}`" in b and "VOICE.now = live - bt + u" in b and "focusO.userData.cortes" in b and "cortes: () =>" in src("KitSets.ts")
    assert "worse(v, sights(b.s, c, folk))" in b   # a nadie se le junta si con eso tapa una cara o un cartel


def test_el_ensayo_mide_a_los_actores_de_los_planos_a_mano():
    t = src("Toon3D.tsx")
    assert 'if (insert === "plano") folkOf(b.s, on).forEach(' in t and "veiled(b.s, c, [...on, ...folkOf(b.s, on)])" in t
