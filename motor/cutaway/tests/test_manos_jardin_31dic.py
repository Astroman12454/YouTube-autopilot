"""31-12-2026, tres vídeos más mirados plano a plano: la palma en primer plano era una caja con cápsulas, el móvil lo sujetaban cuatro huevos, el arbusto donde se esconde parecía un erizo de cristales, con la cámara en alto la visera tapaba
los ojos y por la melena asomaba una oreja. Manos de una pieza (`Soft.ts`, `BigHand.ts`), hojas de verdad (`Garden.ts`), barbilla arriba (`Framing.chinUp`)."""
from cutaway.tests.test_decorado_30dic import rig

# un «kit» mínimo, como el de los sitios: mallas en grupos, sin nada más
KIT = """
const kit = () => { const s = new THREE.Scene(), mt = new Map(), mat = (c) => mt.get(c) ?? mt.set(c, new THREE.MeshToonMaterial({ color: c })).get(c); const mesh = (g, c, x = 0, y = 0, z = 0, line = 0, p = s) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); p.add(m); return m; };
  return { s, ups: [], mesh, group: (x, y, z, p = s) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }, ball: (r, c, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 12, 8), c, x, y, z, 0, p), box: (w, h, d, c, x, y, z, r, p) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, 0, p), cyl: (a, b, h, c, x, y, z, p) => mesh(new THREE.CylinderGeometry(a, b, h, 12), c, x, y, z, 0, p) }; };
// trozos sueltos, aristas que no cierran y caras del revés
const skin = (g) => { const I = g.index.array, P = g.attributes.position, N = g.attributes.normal, n = P.count, up = [...Array(n).keys()], find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, E = new Map(); let back = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3();
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; for (const [u, v] of [[a, b], [b, c], [c, a]]) { up[find(u)] = find(v); const k = u < v ? u * n + v : v * n + u; E.set(k, (E.get(k) ?? 0) + 1); } A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b); C.fromBufferAttribute(P, c); B.sub(A); C.sub(A); B.cross(C); if (B.dot(M.fromBufferAttribute(N, a)) < 0) back++; }
  return { parts: new Set([...new Set(I)].map(find)).size, open: [...E.values()].filter((v) => v === 1).length, back: back / (I.length / 3), tris: I.length / 3 }; };
"""


def test_a_big_hand_is_one_closed_piece():
    r = rig(KIT + """
      for (const pose of ["open", "back", "grip", "press"]) { const k = kit(), q = Bh.bigHand(k, k.s, pose, { skin: 0xf2b88f, sleeve: 0xc8282e }); k.s.updateMatrixWorld(true); const big = [...q.children].filter((m) => m.isMesh).sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count)[0]; out[pose] = { ...skin(big.geometry), size: box(big).getSize(new THREE.Vector3()).toArray(), colors: new Set(q.children.filter((m) => m.isMesh).map((m) => m.material.color.getHex())).size }; }
      const side = (sd) => { const k = kit(), q = Bh.bigHand(k, k.s, "open", { skin: 1 }, { side: sd }); k.s.updateMatrixWorld(true); const b = box(q.children[0]); return b.max.x + b.min.x; }; out.right = side(1); out.left = side(-1);""")
    for pose in ("open", "back", "grip", "press"):
        q = r[pose]
        assert q["parts"] == 1 and q["open"] == 0, (pose, q)          # una sola piel, sin agujeros
        assert q["back"] < 0.01 and 1500 < q["tris"] < 40000, (pose, q)
        assert q["colors"] >= 2, (pose, q)                             # con sus pliegues o sus uñas
    assert r["right"] > 0.1 > -0.1 > r["left"]                         # el pulgar, al lado que se pide


def test_the_hand_that_holds_a_phone_leaves_the_screen_free():
    """Dedos por un canto y pulgar por el otro: lo de en medio de la pantalla se ve; por debajo asoma la muñeca."""
    r = rig(KIT + """
      const k = kit(), g = k.group(0, 0, 0), th = Bh.phoneGrip(k, g, { skin: 0xf2b88f, sleeve: 0xc8282e }); k.s.updateMatrixWorld(true); const V = new THREE.Vector3(), front = []; g.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (V.z > 0.05 && Math.abs(V.y) < 0.8) front.push([V.x, V.y]); } });
      out.mid = front.filter(([x]) => Math.abs(x) < 0.12).length; out.l = front.filter(([x]) => x < -0.2).length; out.r = front.filter(([x]) => x > 0.2).length; out.low = box(g).min.y; out.thumb = th.children.length;""")
    assert r["mid"] == 0 and r["l"] > 50 and r["r"] > 50
    assert r["low"] < -1.2 and r["thumb"] >= 3


def test_leaves_are_masses_not_shards():
    """El arbusto movía cada triángulo por su lado. Ahora son masas de hojas con flores, y el seto deja el hueco de la entrada."""
    r = rig(KIT + """
      const k = kit(), g = k.group(0, 0, 0); Ga.leafyBush(k, g, {}); k.s.updateMatrixWorld(true); const b = box(g); out.bush = [b.min.y, b.max.y, b.max.x - b.min.x]; let sharp = 0, all = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(); g.traverse((m) => { const q = m.isMesh && m.geometry.index, p = q && m.geometry.attributes.position; if (!q || p.count < 400) return; for (let i = 0; i < q.count; i += 3) { all++; A.fromBufferAttribute(p, q.getX(i)); B.fromBufferAttribute(p, q.getX(i + 1)); if (A.distanceTo(B) > 0.3) sharp++; } }); out.sharp = sharp; out.all = all;
      const h = k.group(0, 0, 5); Ga.hedgeRow(k, h, { x0: -4, x1: 4, h: 1, gap: [0, 0.7] }); out.gap = h.children.filter((m) => Math.abs(m.position.x) < 0.7).length; out.hedge = h.children.length;
      const w = k.group(0, 0, 9); Ga.flowerBox(k, w, { w: 1.2, n: 5 }); k.s.updateMatrixWorld(true); const c = box(w); out.box = [c.min.y, c.max.y, c.max.x - c.min.x];""")
    lo, hi, wide = r["bush"]
    assert lo < 0.03 and 0.8 < hi < 1.05 and 1.4 < wide < 2.0
    assert r["all"] > 1000 and r["sharp"] == 0
    assert r["gap"] == 0 and r["hedge"] > 8
    assert r["box"][0] < -0.15 and 0.12 < r["box"][1] < 0.35 and r["box"][2] < 1.6


def test_from_above_the_face_looks_up():
    """Con la cámara en alto se le ven los ojos por debajo de la visera; a su altura, quien mira al suelo sigue mirándolo; de espaldas o tumbado, nada."""
    r = rig("""
      const one = (y, bow, ry = 0, lie = 0) => { const s = new THREE.Scene(), g = new THREE.Group(), h = new THREE.Group(); h.userData.head = true; h.position.y = 1.2; h.rotation.x = bow; g.rotation.set(lie, ry, 0); g.add(h); s.add(g); s.updateMatrixWorld(true); const c = new THREE.PerspectiveCamera(); c.position.set(0, y, 5); c.updateMatrixWorld(true); const up = Fr.chinUp(g, c), v = c.position.clone().applyMatrix4(h.matrixWorld.clone().invert()); return [up, Math.atan2(v.y - 0.27, v.z)]; };
      out.high = one(3.6, 0.3); out.level = one(1.5, 0.4); out.back = one(3.6, 0.3, Math.PI); out.lying = one(3.6, 0.3, 0, -1.57);""")
    assert r["high"][0] > 0.2 and r["high"][1] < 0.36
    assert r["level"][0] == 0 and r["back"][0] == 0 and r["lying"][0] == 0


def test_a_sign_on_a_string_is_still_a_flat_sign():
    r = rig("""
      const sign = (cord) => { const s = new THREE.Scene(), g = new THREE.Group(); g.userData.pieza = "placa"; g.position.y = 0.9; const m = (geo, x, y, z) => { const q = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); q.position.set(x, y, z); g.add(q); return q; }; m(new THREE.BoxGeometry(1, 0.5, 0.05), 0, 0, 0); m(new THREE.PlaneGeometry(0.8, 0.2), 0, 0, 0.03).userData.ancho = ["COUNTY JAIL", 0.8]; const c = m(new THREE.BoxGeometry(0.02, 0.1, 0.4), 0.3, 0.28, -0.1); c.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.42), new THREE.MeshBasicMaterial())); if (cord) c.userData.cord = true; s.add(g); s.updateMatrixWorld(true); return !!Fr.flatSign(g); };
      out.v = [sign(true), sign(false)];""")
    assert r["v"] == [True, False]


def test_long_hair_covers_the_ears():
    r = rig(KIT + """
      const ears = (style) => { const k = kit(), h = k.group(0, 1, 0); [-0.265, 0.265].forEach((x) => cartoonEar(k, h, x, 0.28, 0.052, 0xf2b88f)); combHair(k, h, style, 0x4a2a1a, [0.27, 0.2835, 0.2592], 0.3); const c = new THREE.PerspectiveCamera(); c.position.set(0, 1.4, -4); c.updateMatrixWorld(true); k.s.updateMatrixWorld(true); farSide(h, c); return h.children.filter((o) => o.userData.ear && o.visible).length; };
      out.v = [ears("long"), ears("bob"), ears("short"), ears("bun")];""")
    assert r["v"] == [0, 0, 2, 2]
