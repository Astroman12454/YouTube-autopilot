"""31-12-2026: lo que cantaba en los cuatro vídeos programados para el 1 y el 2 de enero, mirados enteros. La mesa que cruza el plano era un tablón en el aire con unas piernas debajo; la puerta, suelta en medio de la habitación con la
ventana por detrás; la barba de «cumplo cien años», bolas y tubos; el cartel «DEFENSE», hundido en la mesa; y las copas de los árboles y las piedras, con la luz a manchas y a escalones."""
import json

from cutaway.tests.test_decorado_30dic import PLACES, SRC, rig
from cutaway.tests.test_grandes_31dic import have
from cutaway.tests.test_manos_jardin_31dic import KIT


def test_a_table_across_the_whole_frame_shows_its_legs():
    """Si de lado a lado del cuadro no se le ve ninguna pata, se arriman hasta que se ven; una mesa que ya las enseña se queda como está."""
    names = have("lsnobody", "lshalf", "lscuts", "lsolive2", "ffshoe")
    r = rig(f"""const P = {json.dumps({n: PLACES[n]["props"] for n in names})}; for (const n of {json.dumps(names)}) {{ const {{ b, turn }} = site(n); Vw.lookFrom(P[n]); if (turn) Vw.VIEW.at.forEach((v) => {{ v.ry = turn; }}); const T = b.s.children.find((o) => o.userData.pieza === "table"), L = [], q = new THREE.Box3(), c = new THREE.Vector3();
      T.traverse((m) => {{ if (!m.isMesh || m.material.side === THREE.BackSide) return; q.setFromObject(m); if (q.min.y < 0.06 && q.max.y > 0.4) L.push(q.getCenter(c).clone()); }}); out[n] = Vw.VIEW.at.map((v) => L.filter((p) => Math.abs(Vw.seen(v, p.x, 0.3, p.z).u) < 0.96).length); }}
      Vw.lookFrom([["actor", 0, -0.4], ["plano", 0, 0, 0, {{ d: 4.4, y: 1.3, to: {{ d: 4 }} }}]]); out.wide = legsIn(0, 0.4, 0, 1.9, 0.8); out.small = legsIn(0, 0.4, 0, 1.2, 0.7) ?? null; out.side = legsIn(0.9, 0.4, 0, 1.9, 0.8) ?? null; Vw.lookFrom([["actor", 0, 0]]); out.none = legsIn(0, 0, 0, 3, 1) ?? null;""")
    for n in names:
        assert min(r[n]) >= 2, (n, r[n])
    assert 0.4 < r["wide"] < 0.8 and r["small"] is None and r["side"] is None and r["none"] is None, r


def test_an_office_desk_is_closed_in_front():
    """En un despacho o en un juicio, a quien está detrás de la mesa no se le ven las piernas: el frente está cerrado hasta el suelo. Las de casa siguen con sus cuatro patas."""
    r = rig(KIT + """
      const front = (desk) => { const k = kit(), g = k.group(0, 0, 0); woodTable(k, g, 1.9, 0.8, 0.75, 0x8a5a30, undefined, desk); k.s.updateMatrixWorld(true); const R = new THREE.Raycaster(); let hit = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { R.set(new THREE.Vector3(-0.8 + i * 0.2, 0.06 + j * 0.11, 3), new THREE.Vector3(0, 0, -1)); if (R.intersectObject(g, true).some((h) => h.point.z > 0.1)) hit++; } return hit / 54; }; out.desk = front(true); out.table = front(false);""")
    assert r["desk"] == 1 and r["table"] < 0.4, r
    s = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "office|boss|ceo" in s and "VIEW.cast.some(([X, Z]) => Z < z - 0.1" in s   # solo si hay alguien detrás


def test_a_loose_door_goes_to_the_wall():
    """Una puerta suelta a dos metros de la pared era un armario; ahora está en la del fondo y la ventana no queda por detrás."""
    names = have("gfwalk", "gfleave", "dtbed", "snasleep")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), D = b.s.children.filter((o) => o.userData.pieza === "door").map((o) => new THREE.Box3().setFromObject(o)), W = b.s.children.filter((o) => o.userData.fondo).map((o) => new THREE.Box3().setFromObject(o)).filter((q) => q.min.y > 0.4 && q.min.z < -2.7);
      out[n] = {{ z: D.map((d) => (d.min.z + d.max.z) / 2), over: D.some((d) => W.some((w) => Math.min(d.max.x, w.max.x) - Math.max(d.min.x, w.min.x) > 0.05 && Math.min(d.max.y, w.max.y) - Math.max(d.min.y, w.min.y) > 0.05)) }}; }}""")
    for n, q in r.items():
        assert q["z"] and all(z < -2.6 for z in q["z"]) and not q["over"], (n, q)


def test_what_goes_on_a_table_rests_on_it():
    """La altura de la mesa es la mitad de su tablero: el cartel, la tarta y el plato se dejaban ahí y salían hundidos tres centímetros."""
    r = rig("""const T = ["table", 0, 0.35, 0, { w: 1.9, d: 0.7, h: 0.75 }]; const y = (q) => Fo.onTables([T, q])[1][4].y; out.sign = y(["name_plate", 0, 0.6, 0, { y: 0.75 }]); out.cake = y(["cake", 0.3, 0.3, 0, { y: 0.77 }]); out.off = y(["cake", 1.4, 0.3, 0, { y: 0.75 }]); out.high = y(["lamp", 0, 0.3, 0, { y: 1.6 }]); out.who = y(["actor", 0, 0.3, 0, { y: 0.75 }]); out.same = Fo.onTables([["cake", 0, 0, 0, { y: 0.75 }]])[0][4].y;""")
    assert abs(r["sign"] - 0.7775) < 1e-6 and abs(r["cake"] - 0.7775) < 1e-6, r
    assert r["off"] == 0.75 and r["high"] == 1.6 and r["who"] == 0.75 and r["same"] == 0.75, r


def test_grandpas_beard_is_one_piece_under_the_nose():
    """De patilla a patilla y hasta la barriga, sin huecos por los que se vea la camisa, y el bigote por debajo de la nariz."""
    r = rig("""for (const [w, make] of [["earl", (k) => R.buildEarl3D(k)], ["rocco", (k) => R.buildRocco3D(k)], ["dad", (k) => R.buildFamily3D(k, "dad")], ["mom", (k) => R.buildFamily3D(k, "mom")]]) { const k = new R.Kit(), e = make(k); e.root.visible = true; e.pose({ pose: "stand", fx: 0.5, mood: "neutral", bt: 1 }, 20, 0, 0, 0); const G = grandBeard(e.root, 2.1); if (!G) { out[w] = null; continue; } e.root.updateMatrixWorld(true);
      const H = G.parent, inv = H.matrixWorld.clone().invert(), b = new THREE.Box3().setFromObject(G.children[0]).applyMatrix4(inv), m = new THREE.Box3().setFromObject(G.children[1]).applyMatrix4(inv), z0 = b.max.z + 1; let nose = null; H.traverse((o) => { if (o.userData.nose && !nose) nose = new THREE.Box3().setFromObject(o).applyMatrix4(inv); });
      const R1 = new THREE.Raycaster(); let hole = 0, n = 0; const w1 = b.max.x - b.min.x; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const p = new THREE.Vector3(b.min.x + w1 * (0.36 + 0.035 * i), b.min.y + (b.max.y - b.min.y) * (0.3 + 0.045 * j), z0).applyMatrix4(H.matrixWorld), d = new THREE.Vector3(0, 0, -1).transformDirection(H.matrixWorld); R1.set(p, d); n++; if (!R1.intersectObject(G.children[0]).length) hole++; }
      out[w] = { meshes: G.children.length, wide: w1, low: b.min.y, stache: (m.min.y + m.max.y) / 2, nose: nose ? [nose.min.y, nose.max.y] : null, hole: hole / n }; }""")
    for w, q in r.items():
        assert q and q["meshes"] == 2 and q["wide"] > 0.45 and q["low"] < -0.2 and q["hole"] == 0, (w, q)
        assert q["nose"] is None or q["stache"] < sum(q["nose"]) / 2, (w, q)


def test_trees_and_rocks_have_clean_light():
    """La sombra que la copa se hacía a sí misma salía a manchas con dientes; y en medio de la piedra, un parche de luz a escalones (cada triángulo de una curva muy abierta contaba como una cara plana)."""
    r = rig("""const k = new R.Kit(), g = [0, 1, 2, 3, 4].map((i) => k.tree(i * 6, 0, 1.8, 0x4caf50, i)); out.shade = g.flatMap((t) => { const L = []; t.traverse((o) => { if (o.isMesh && o.receiveShadow) L.push(1); }); return L; }).length;
      const G = rockGeo(0), N = G.attributes.normal, I = G.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), P = G.attributes.position; let flat = 0, all = 0, len = 0; for (let i = 0; i < N.count; i++) { a.fromBufferAttribute(N, i); len = Math.max(len, Math.abs(a.length() - 1)); } for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const u = I[t + e], v = I[t + (e + 1) % 3]; if (P.getY(u) < -0.45 || P.getY(v) < -0.45) continue; all++; if (a.fromBufferAttribute(N, u).angleTo(b.fromBufferAttribute(N, v)) < 5e-4) flat++; } out.rock = [flat / all, len];""")
    assert r["shade"] == 0 and r["rock"][0] < 0.04 and r["rock"][1] < 1e-3, r   # ninguna zona del todo plana en una piedra
    cel = (SRC / "Cel.ts").read_text(encoding="utf-8")
    assert "celFlat = 1. - smoothstep( 0.00001, 0.00006," in cel


def test_earls_hair_has_no_square_corners_from_behind():
    """Sin la gorra (con un gorro de fiesta), por detrás era una plancha marrón de esquinas rectas. Ahora la línea de arriba va en arco, por debajo de la gorra, y por los lados se cierra redonda."""
    r = rig("""const g = mulletGeo(0.32), P = g.attributes.position, L = []; let n = 1; while (Math.abs(Math.atan2(P.getX(n), -P.getZ(n)) - Math.atan2(P.getX(0), -P.getZ(0))) < 1e-6) n++; for (let i = 0; i < P.count; i += n) { let lo = 9, hi = -9; for (let j = i; j < i + n; j++) { lo = Math.min(lo, P.getY(j)); hi = Math.max(hi, P.getY(j)); } L.push([Math.atan2(P.getX(i), -P.getZ(i)), lo, hi]); } out.L = L.sort((a, b) => a[0] - b[0]);""")
    L = r["L"]
    mid = L[len(L) // 2]
    assert L[0][2] - L[0][1] < 0.02 and L[-1][2] - L[-1][1] < 0.02, (L[0], L[-1])         # los lados acaban en punta redonda, no en un canto
    assert mid[2] > 0.17 and mid[1] < -0.2, mid                                             # sube por debajo de la gorra (0,06 + 0,315·cos 75°) y baja a la nuca
    side = [q for q in L if abs(abs(q[0]) - 0.95) < 0.06]
    assert side and all(q[2] < mid[2] - 0.03 for q in side), (side[:2], mid)


def test_small_things_that_hang_leave_no_stain_on_the_wall():
    """Las bolsas colgadas de una pieza grande dejaban en la pared unas manchas grises sin dueño. En una fachada, la sombra de la cornisa sigue."""
    r = rig(KIT + """
      const make = (kind) => { const k = kit(), g = k.group(0, 0, 0); g.userData.pieza = kind; k.box(8, 0.2, 4, 1, 0, 0.1, 0, 0, g).castShadow = true; const bag = k.box(0.6, 0.6, 0.3, 2, 1, 3, 1, 0, g), low = k.box(0.6, 0.6, 0.3, 3, -1, 0.5, 1, 0, g), beam = k.box(6, 0.2, 0.2, 4, 0, 3.4, 0, 0, g); [bag, low, beam].forEach((m) => { m.castShadow = true; }); k.s.updateMatrixWorld(true); selfShade(g); return [bag, low, beam].map((m) => m.castShadow); }; out.world = make("bag_world"); out.house = make("porch_house");""")
    assert r["world"] == [False, True, True] and r["house"] == [True, True, True], r

