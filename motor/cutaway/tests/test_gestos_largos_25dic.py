"""Gestos que duran, el que está en el suelo y fondos con vida (25-12-2026). Cada prueba guarda un fallo que se vio en una tira de tres segundos o en la hoja de sitios."""
from pathlib import Path

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = (SRC / "KitSets.ts").read_text(encoding="utf-8")
EXTRA = 'export * as GS from "./Gestures"; export * as BD from "./Boards"; export * as SL from "./StreetLife"; export * as SS from "./ScreenShows";'
BOX = """
const LIMITS = (e) => { e.root.visible = true; e.root.updateMatrixWorld(true); const b = new THREE.Box3(), q = new THREE.Box3(); e.root.traverse((o) => { if (!o.isMesh || o.userData.blob || !o.geometry?.attributes?.position) return; let v = true; for (let p = o; p; p = p.parent) v &&= p.visible; if (!v) return; const m = o.material; if (m && !Array.isArray(m) && m.transparent && (m.opacity ?? 1) < 0.6) return; q.setFromObject(o); if (!q.isEmpty() && q.max.y - q.min.y < 2.4) b.union(q); }); return b; };
"""


@needs_node
def test_quien_esta_en_el_suelo_sale_entero_y_apoyado():
    """Tumbado, la cabeza se salía del cuadro por la izquierda (sin gorra ni frente) y el cuerpo flotaba a un palmo del suelo."""
    d = _node(BOX + """
const RES = {}, k = new R.Kit(), e = R.buildEarl3D(k), L = MOD.GS.LIE;
for (const mood of ["happy", "bored", "cry", "sad", "scared", "stoned", "confused"]) for (const side of [1, -1]) {
  Object.assign(L, { across: true, side, yaw: 0.26, dx: 0.9, asleep: false }); let u0 = 9, u1 = -9, top = 9999, low = -9999, floor = 9;
  for (const bt of [0.9, 1.4, 2.1, 2.7]) { e.pose({ pose: "lie", mood, bt, fx: 0.45 }, 20 + bt, 0, 0, 0.8); const b = LIMITS(e), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0.6, 2, 9.4); F.lieShot(c, { X: 0, Z: 0.8, sd: side }, 28, false, () => {});
    floor = Math.min(floor, b.min.y); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { const v = new THREE.Vector3(x, y, 0.8).project(c); u0 = Math.min(u0, v.x); u1 = Math.max(u1, v.x); top = Math.min(top, (1 - v.y) * 960); low = Math.max(low, (1 - v.y) * 960); } }
  RES[mood + side] = [u0, u1, top, low, floor].map((q) => +q.toFixed(3)); }
L.across = false; console.log(JSON.stringify(RES));""", EXTRA)
    for k, (u0, u1, top, low, floor) in d.items():
        assert u0 > -1.0 and u1 < 1.0, (k, "se sale por un lado", u0, u1)
        assert top > 600, (k, "se mete debajo del titular", top)
        assert low < 1440, (k, "se mete debajo de los subtítulos", low)
        assert -0.2 < floor < 0.1, (k, "flota o se hunde", floor)


@needs_node
def test_lanzar_no_se_queda_con_el_brazo_en_alto():
    """Levantaba el brazo, el objeto salía y él se quedaba el resto del plano con el puño junto a la oreja."""
    d = _node("""
const RES = {}, k = new R.Kit(), e = R.buildEarl3D(k); const hand = () => { e.root.updateMatrixWorld(true); const H = []; e.root.traverse((o) => { if (o.userData.handRig) H.push(o.getWorldPosition(new THREE.Vector3())); }); return H.sort((a, b) => b.x - a.x); };
for (const mood of ["happy", "angry", "neutral"]) { const row = []; for (const bt of [0.24, 0.62, 2.4]) { e.pose({ pose: "throw", mood, bt, fx: 0.4 }, 20 + bt, 0, 0, 0); const H = hand(); row.push([+Math.max(H[0].y, H[1].y).toFixed(2), +Math.min(H[0].y, H[1].y).toFixed(2)]); } RES[mood] = row; }
console.log(JSON.stringify(RES));""", EXTRA)
    for mood, (wind, after, end) in d.items():
        assert wind[0] > 1.15, (mood, "no se arma", wind)
        assert after[1] < 0.7, (mood, "el brazo no acaba abajo", after)
    assert d["angry"][2][0] < 1.1, ("enfadado, las manos en las caderas", d["angry"][2])


@needs_node
def test_las_cartas_se_quitan_enteras_y_llevan_su_plato():
    """La carta de la pizzería se quedaba como una chapa negra vacía cuando su texto caía detrás del titular."""
    d = _node("""
const RES = { sueltas: [], n: 0, tipos: [] }; for (const n of ["pizzaparlor", "dmvline", "bakery", "diner", "fastfood", "bbq", "drivethru", "drvlane"]) { const b = R.SETS["toon_" + n](); b.s.traverse((o) => { if (!o.userData.carta) return; RES.n++; let w = false; for (let q = o; q; q = q.parent) w ||= !!q.userData.wallSign; if (!w) RES.sueltas.push(n); }); }
RES.tipos = ["retro pizza parlor", "airport gate", "1950s diner", "burger drive-thru"].map((t) => MOD.BD.menuFor(t)); RES.detras = ["movie theater screen", "train station hall", "corporate boardroom", "tv studio"].map((t) => MOD.SS.showBehind(t)); console.log(JSON.stringify(RES));""", EXTRA)
    assert d["n"] >= 8 and not d["sueltas"], d
    assert all(t[0] in ("MENU", "SNACKS") and all("$" in r for r in t[1:]) for t in d["tipos"]), d["tipos"]
    assert d["detras"] == ["movie", "flights", "chart", "news"], d["detras"]
    assert "showBehind(PLACE)" in KIT, "una pantalla con texto tiene que echar algo por detrás: cuando el titular tapa el texto, se apaga"


@needs_node
def test_coches_solo_por_un_carril_libre_y_ninguno_alcanza_a_otro():
    """Lo que pasa por el fondo no atraviesa nada, no aparece dentro del cuadro y nunca va por delante de nadie."""
    d = _node("""
const RES = {}; for (const n of ["lateroad", "cattower", "nodcop", "office", "beach"]) { const b = R.SETS["toon_" + n](), v = b.s.userData.vida, C = b.s.children.filter((o) => o.userData.passing); let hit = 0, inside = 0, last = null;
  for (let i = 0; i < 900; i++) { for (const u of b.ups ?? []) try { u(i / 15); } catch { /* lienzo */ } const on = C.filter((c) => c.visible).map((c) => { c.updateMatrixWorld(true); return new THREE.Box3().setFromObject(c); }); for (let a = 0; a < on.length; a++) for (let q = a + 1; q < on.length; q++) if (on[a].intersectsBox(on[q])) hit++;
    const now = C.map((c) => [c.visible, c.position.x]); if (last) now.forEach(([w, x], j) => { if (w !== last[j][0] && Math.abs(w ? x : last[j][1]) < 11) inside++; }); last = now; }
  RES[n] = { cars: v?.cars ?? null, n: C.length, hit, inside, z: C.map((c) => +c.position.z.toFixed(1)) }; }
console.log(JSON.stringify(RES));""", EXTRA)
    assert d["lateroad"]["cars"] is not None and d["lateroad"]["n"] == 3 and d["cattower"]["cars"] is not None, d
    assert d["office"]["cars"] is None and d["beach"]["cars"] is None and not d["office"]["n"], d
    for n, r in d.items():
        assert not r["hit"] and not r["inside"], (n, r)
        assert all(z < -6 for z in r["z"]), (n, "un coche que pasa va por detrás de todos", r)


def test_el_orden_de_los_fotogramas_tambien_se_comprueba_en_el_suelo():
    """Las rabietas y los ovillos doblan rodillas y tronco como ningún otro gesto: si algo se quedara puesto, el plano siguiente saldría distinto según la pestaña que lo pinte."""
    t = (SRC.parent / "tools" / "order_check.mjs").read_text(encoding="utf-8")
    assert "across: true" in t and "FLOOR" in t


@needs_node
def test_en_la_cama_se_le_ve_la_cara_y_la_colcha_solo_abulta_con_alguien():
    """En la cama se le veían las suelas y la nariz: se mete con la espalda en la almohada, la cara al público y la colcha por encima de las piernas."""
    d = _node("""
const RES = {}, k = new R.Kit(), L = MOD.GS.LIE; for (const n of ["bedroom", "hotelroom", "hospital", "teenroom", "christmasroom"]) { const f = R.SETS["toon_" + n]; if (!f) continue; const b = f(); b.s.updateMatrixWorld(true); const T = []; b.s.traverse((o) => { if (o.userData.tuck) T.push(o.userData.tuck); }); if (!T.length) continue;
  const q = MOD.TT.nearestBed(b.s, { X: 0, Z: 0 }, false), r = { vacia: T.every((t) => !t.g.visible && !t.g.parent), tuck: !!q?.tuck, moods: {} }; if (q?.tuck) { const e = R.buildEarl3D(k); b.s.add(e.root); for (const mood of ["happy", "cry", "angry", "scared", "sad", "neutral", "confused"]) { Object.assign(L, { across: false, bed: q.tuck.top + 0.07, asleep: false });
    e.pose({ pose: "lie", mood, bt: 1.6, fx: 0.4 }, 21.6, q.x, 0, q.z); e.root.visible = true; e.root.updateMatrixWorld(true); let H = null; e.root.traverse((o) => { if (!H && o.userData.head) H = o; }); const w = H.getWorldPosition(new THREE.Vector3()), f3 = new THREE.Vector3(0, 0, 1).transformDirection(H.matrixWorld); r.moods[mood] = [+(w.y - q.tuck.top).toFixed(2), +f3.z.toFixed(2), +f3.y.toFixed(2)]; } b.s.remove(e.root); } L.bed = 0; RES[n] = r; }
console.log(JSON.stringify(RES));""", EXTRA + 'export * as TT from "./Toon3D";')
    assert len(d) >= 2, d
    for n, r in d.items():
        assert r["vacia"] and r["tuck"], (n, "una cama vacía no abulta y la de verdad tiene su colcha", r)
        for mood, (up, front, high) in r["moods"].items():
            assert up > 0.05, (n, mood, "el cuello está hundido en el colchón", up)
            assert front > 0.6 and abs(high) < 0.75, (n, mood, "no mira al público", front, high)


@needs_node
def test_a_la_cama_solo_va_quien_dice_la_frase():
    """«SHE'S STILL IN BED» y estaba de pie al lado; y «IT SLEEPS IN YOUR BED» es del pavo, no del mapache."""
    T = {"SHE'S STILL IN BED": (0, 1), "YOU'RE IN BED": (1, 0), "IT SLEEPS IN YOUR BED": (0, 1), "GET OUT OF BED": (0, 0), "BACK TO BED": (1, 0), "I CAN'T SLEEP": (1, 0), "MOM STAYS IN BED": (0, 1), "YOU MAKE THE BED": (0, 0), "A BEDTIME STORY": (0, 0)}
    d = _node("const RES = {}; for (const t of %s) RES[t] = [MOD.TT.abedSays(t, true), MOD.TT.abedSays(t, false)]; console.log(JSON.stringify(RES));" % __import__("json").dumps(list(T)), 'export * as TT from "./Toon3D";')
    assert {k: tuple(int(x) for x in v) for k, v in d.items()} == T


@needs_node
def test_el_que_resbala_junto_a_otro_cae_hacia_fuera_y_por_delante():
    """Con otro al lado, la cabeza le pasaba por la cara y las piernas (o la cabeza) se salían del cuadro."""
    d = _node("""
const RES = {}, k = new R.Kit(), e = R.buildEarl3D(k); let H = null; e.root.traverse((o) => { if (!H && o.userData.head) H = o; });
for (const pair of [1, -1]) { const row = []; for (const bt of [0.2, 0.3, 0.8, 1.6]) { e.pose({ pose: "fall", mood: "scared", bt, fx: 0.4, pair }, 20 + bt, 0, 0, 0); e.root.updateMatrixWorld(true); const w = H.getWorldPosition(new THREE.Vector3()); row.push([+(w.x * pair).toFixed(2), +w.y.toFixed(2), +w.z.toFixed(2)]); } RES[pair] = row; }
console.log(JSON.stringify(RES));""", EXTRA)
    for pair, row in d.items():
        assert row[0][0] < 0.02 and row[1][0] < 0.1, (pair, "en el aire la cabeza va hacia el otro", row)
        assert all(z > 0.45 for _, _, z in row[2:]) and all(y < 0.8 for _, y, _ in row[2:]), (pair, "acaba por delante y en el suelo", row)
        assert all(-0.7 < x < 0.7 for x, _, _ in row[2:]), (pair, "la cabeza se sale del cuadro", row)
