"""LOS OBJETOS SON SIEMPRE LOS MISMOS (26-12-2026, TrueThings.ts): lo que espera en el suelo no se mueve de su sitio hasta que lo agarra, y lo que lleva en la mano no se estira cuando
el brazo da el tirón de un gesto rápido."""
from pathlib import Path

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
EXTRA = 'export * as TT from "./Toon3D"; export * as CA from "./Cartoon"; export * as TH from "./TrueThings";'
HEAD = """
const T3 = MOD.TT, find = (root, n) => { let r = null; root.traverse((o) => { if (o.userData.propName === n && o.visible) r = o; }); return r; };
const seen = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, len = (i) => Math.hypot(e[i], e[i + 1], e[i + 2]), dot = (i, j) => (e[i] * e[j] + e[i + 1] * e[j + 1] + e[i + 2] * e[j + 2]) / (len(i) * len(j)); return { at: [e[12], e[13], e[14]].map((v) => +v.toFixed(3)), s: [len(0), len(4), len(8)].map((v) => +v.toFixed(3)), skew: +Math.max(Math.abs(dot(0, 4)), Math.abs(dot(4, 8)), Math.abs(dot(0, 8))).toFixed(3) }; };
const step = (e, p, bt, from) => { const q = { fx: 0.4, mood: "neutral", from, ...p, bt }, body = (dt) => e.pose({ ...q, bt: bt - dt }, 20 + bt - dt, 0, 0, 0); MOD.TH.floorSpot(e.root, ["grab"].includes(p.pose) ? "grab" : ["fall"].includes(p.pose) ? "drop" : null, bt, body); body(0); e.root.visible = true; T3.uprightProps(e.root, 20 + bt); MOD.CA.cartoonPass(e.root, q, 20 + bt, T3.rigFor, 0); MOD.TH.thingsTrue(e.root); e.root.updateMatrixWorld(true); let k = 0; e.root.traverse((o) => { if (o.userData.armSide) k = Math.max(k, o.scale.y); }); return { ...seen(find(e.root, p.prop)), arm: +k.toFixed(3) }; };
const k = new R.Kit(), e = R.buildEarl3D(k);
"""


@needs_node
def test_lo_que_va_a_coger_del_suelo_no_se_mueve():
    d = _node(HEAD + """console.log(JSON.stringify([0.03, 0.1, 0.17, 0.23, 0.3, 0.37].map((bt) => step(e, { pose: "grab", prop: "wallet" }, bt, "plead"))));""", EXTRA)
    for ax in (0, 1, 2):
        v = [q["at"][ax] for q in d]
        assert max(v) - min(v) < 0.03, (ax, v)


@needs_node
def test_lo_que_se_le_cae_se_queda_donde_cayo():
    d = _node(HEAD + """console.log(JSON.stringify([0.4, 0.5, 0.7, 0.9, 1.3].map((bt) => step(e, { pose: "fall", prop: "burger" }, bt, "stand"))));""", EXTRA)
    for ax in (0, 2):
        v = [q["at"][ax] for q in d]
        assert max(v) - min(v) < 0.03, (ax, v)


@needs_node
def test_lo_que_lleva_no_se_estira_con_el_brazo():
    d = _node(HEAD + """const res = {}; for (const [pose, prop, from] of [["cheer", "burger", "stand"], ["point", "coffee", "hands_up"], ["scream", "phone_light", "sit"], ["recoil", "burger", "phone"], ["wave", "wallet", "plead"]]) res[pose] = [0.04, 0.08, 0.12, 0.17, 0.23].map((bt) => step(e, { pose, prop }, bt, from)); console.log(JSON.stringify(res));""", EXTRA)
    assert max(q["arm"] for row in d.values() for q in row) > 1.1, "ningún brazo da el tirón"
    for pose, row in d.items():
        for q in row:
            assert max(q["s"]) / min(q["s"]) < 1.02 and q["skew"] < 0.01, (pose, q)
            assert abs(q["s"][0] / row[-1]["s"][0] - 1) < 0.02, (pose, q, row[-1])


def test_los_dos_pasan_por_el_mismo_sitio():
    code = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "floorSpot(e3.root," in code and "floorSpot(e2.root," in code and "thingsTrue(e3.root)" in code and "armsBack(root, arms0); thingsTrue(root);" in code


@needs_node
def test_la_salpicadura_son_gotas_de_agua():
    """Al lavar el algodón de azúcar subían siete bolitas iguales en fila, como un collar de perlas."""
    d = _node("""
const k = new R.Kit(), g = k.group(0, 0, 0), up = MOD.SP.splashUp(k, g, { x: 0, y: 1, w: 1, h: 0.7 }), at = (u) => { up(u); return g.children.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(3), +m.position.y.toFixed(3), +m.scale.x.toFixed(3), +m.scale.y.toFixed(3)]); };
console.log(JSON.stringify([-0.1, 0.12, 0.3, 0.3, 1.6].map(at)));""", 'export * as SP from "./Splash";')
    assert not d[0] and not d[4] and d[2] == d[3]                      # antes de tocar el agua, nada; al final, todo ha caído; el mismo instante, igual
    drops = [q for q in d[2] if q[2] == q[3]]
    assert len(drops) >= 9 and len(d[1]) > len(drops) - 6
    sizes, ys = [q[2] for q in drops], [q[1] for q in drops]
    assert max(sizes) > 1.6 * min(sizes) and max(ys) - min(ys) > 0.25, drops   # de distinto tamaño y cada una a su altura
    assert min(q[0] for q in drops) < -0.4 and max(q[0] for q in drops) > 0.4


@needs_node
def test_al_recoger_algo_no_se_hunde_y_lo_grande_va_con_las_dos_manos():
    """La bolsa de la compra esperaba hundida en el suelo (solo se le veían las barras de pan) y la caja de la mudanza subía pegada a un puño."""
    d = _node(HEAD + """
const low = (o) => { o.updateWorldMatrix(true, true); const b = new THREE.Box3(), one = new THREE.Box3(); o.traverse((m) => { if (!m.isMesh || m.userData.blob || m.userData.steam !== undefined || m.userData.splash !== undefined || m.userData.crumb !== undefined || m.userData.air) return; let vis = true; for (let a = m; a && a !== o; a = a.parent) if (!a.visible || a.userData.rest || a.userData.air) vis = false; if (!vis) return; m.geometry.computeBoundingBox(); b.union(one.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }); return b; };
const hands = (root) => { const r = []; root.traverse((o) => { if (o.userData.handRig) r.push(o.getWorldPosition(new THREE.Vector3())); }); return r; }, RES = {};
for (const [who, rig] of [["earl", e], ["rocco", R.buildRocco3D(k)]]) for (const prop of ["bag", "wallet", "ball", "newspaper", "phone_light", "gift", "pillow", "moving_box", "bomb", "suitcase", "parcel"]) {
  RES[who + " " + prop] = [0.05, 0.2, 0.36, 0.42, 0.5, 0.6, 0.72, 0.95].map((bt) => { step(rig, { pose: "grab", prop }, bt, "stand"); const o = find(rig.root, prop), b = low(o); return [+b.min.y.toFixed(3), ...hands(rig.root).map((h) => +b.distanceToPoint(h).toFixed(3))]; }); }
console.log(JSON.stringify(RES));""", EXTRA)
    big = {"gift", "moving_box", "pillow", "bomb", "parcel"}
    for n, row in d.items():
        for i, (y, *h) in enumerate(row):
            assert y > -0.06, (n, i, "se mete en el suelo", y)
            if i < 3:
                assert y < 0.07, (n, i, "flota", y)
            if i >= 3:
                assert (max(h) if n.split()[1] in big else min(h)) < 0.17, (n, i, "la mano no lo toca", h)


@needs_node
def test_a_otro_se_lo_quita_de_las_manos_no_del_suelo():
    """«HE STEALS GRANDMA'S GIFT»: con alguien al lado, el regalo esperaba en el suelo mientras las manos iban hacia la abuela."""
    d = _node(HEAD + """console.log(JSON.stringify(["burger", "gift"].map((prop) => [0.03, 0.12, 0.25, 0.38, 0.6, 0.9].map((bt) => step(e, { pose: "grab", prop, pair: 1, gap: 0.95, turn: 0.6 }, bt, "stand").at[1]))));""", EXTRA)
    for row in d:
        assert min(row) > 0.55, row


@needs_node
def test_los_pies_no_patinan_estando_parado():
    """Medido en los 46 gestos (26-12-2026): si cambia de sitio un pie, lo levanta; mientras está apoyado, en segundo y medio no se corre más de tres centímetros."""
    d = _node("""
const RES = {}, k = new R.Kit(); for (const [who, e] of [["earl", R.buildEarl3D(k)], ["rocco", R.buildRocco3D(k)]]) for (const pose of ["stand", "talk", "think", "look", "point", "give", "write", "phone", "salute", "cross_arms"]) {
  const S = []; for (let i = 31; i <= 75; i++) { e.pose({ pose, mood: "neutral", bt: i / 30, from: "stand", fx: 0.4 }, 20 + i / 30, 0, 0, 0); S.push(MOD.GA.solesOf(e.root)); }
  RES[who + " " + pose] = [0, 1].map((q) => { const low = Math.min(...S.map((s) => s[q].y)) + 0.006; let d = 0; for (let i = 1; i < S.length; i++) if (S[i][q].y < low && S[i - 1][q].y < low) d += Math.hypot(S[i][q].x - S[i - 1][q].x, S[i][q].z - S[i - 1][q].z); return +d.toFixed(4); }); }
console.log(JSON.stringify(RES));""", 'export * as GA from "./Gait";')
    bad = {n: q for n, q in d.items() if max(q) > 0.035}
    assert not bad, bad


@needs_node
def test_lo_que_nadie_recoge_del_suelo_sale_de_detras():
    """«YOU GRAB THE MIC», «STEAL ONE HOT DOG»: los recogía del suelo. Ahora los saca de detrás de la espalda (Hold2.pullFromBack)."""
    d = _node(HEAD + """
const RES = {}, hands = (root) => { const r = []; root.traverse((o) => { if (o.userData.handRig) r.push(o.getWorldPosition(new THREE.Vector3())); }); return r; };
for (const [who, rig] of [["earl", e], ["rocco", R.buildRocco3D(k)]]) for (const prop of ["burger", "hotdog", "coffee", "megaphone", "mic", "turkey", "trophy", "laptop"]) RES[who + " " + prop] = [0.05, 0.2, 0.29, 0.36, 0.45, 0.6, 0.8, 1.2].map((bt) => {
  const q = { fx: 0.4, mood: "happy", from: "stand", pose: "grab", prop, bt }; MOD.TH.floorSpot(rig.root, "grab", bt, (dt) => rig.pose({ ...q, bt: bt - dt }, 20 + bt - dt, 0, 0, 0)); rig.pose(q, 20 + bt, 0, 0, 0); rig.root.visible = true; T3.uprightProps(rig.root, 20 + bt); MOD.CA.cartoonPass(rig.root, q, 20 + bt, T3.rigFor, 0); MOD.TH.thingsTrue(rig.root); rig.root.updateMatrixWorld(true);
  const o = find(rig.root, prop); if (!o) return null; const b = new THREE.Box3().setFromObject(o); return [...seen(o).at, ...hands(rig.root).map((h) => +b.distanceToPoint(h).toFixed(3))]; });
console.log(JSON.stringify(RES));""", EXTRA)
    for n, row in d.items():
        assert row[:3] == [None] * 3 and all(row[3:]), (n, "se ve antes de tiempo o no llega a verse", row)
        assert all(q[1] > 0.35 for q in row[3:]), (n, "sale del suelo", row)
        assert row[3][2] < row[6][2] - 0.2 and row[6][2] > 0.1, (n, "no pasa de detrás a delante", row)
        for q in row[5:]:
            assert (max if n.split()[1] in ("turkey", "trophy", "laptop") else min)(q[3:]) < 0.17, (n, "la mano no lo toca", q)


def test_el_sonido_sabe_de_donde_sale():
    import re
    from cutaway.engine import foley
    h = (SRC / "Hold2.ts").read_text(encoding="utf-8"); i = h.index("export const FROM_FLOOR = new Set([")
    assert set(re.findall(r'"(\w+)"', h[i:h.index("]);", i)])) == foley.FROM_FLOOR
    assert [e[1] for e in foley.events("grab", 1.5, prop="burger")][-1] == "pop" and "pop" not in [e[1] for e in foley.events("grab", 1.5, prop="bag")]
    assert "pop" not in [e[1] for e in foley.events("grab", 1.5, prop="burger", pair=True)]
