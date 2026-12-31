"""31-12-2026: en los setecientos sitios de exterior puestos a mano el suelo era una plancha de un color (la losa tapaba las matas), los árboles y las plantas de salón eran globos verdes, quien estaba en la cama salía como un busto
encima del colchón y a alguno se le veía flotar medio cuerpo. `Turf.ts`, `Garden.ts`, `Footing.ts` (`tuckBeds`, `openLegs`) y dos reglas más de `Words.ts`."""
import json

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, rig
from cutaway.tests.test_letreros_31dic import SETUP
from cutaway.tests.test_manos_jardin_31dic import KIT

HAND = {n: p for n, p in PLACES.items() if any(q[0] == "plano" for q in p.get("props", []))}
GROUND = """const ground = (n) => { const x = site(n), g = x.b.s.children.find((o) => o.userData.suelo), v = Vw.VIEW.at[0]; return { n: g?.children.length ?? 0, at: (g?.children ?? []).map((c) => { const w = Vw.seen(v, c.position.x, 0, c.position.z); return [w.u, w.v, c.position.x, c.position.z]; }) }; };
"""


def test_the_yard_is_mown_and_planted():
    """Césped a rayas, matas en las esquinas y al pie de la casa; nunca a los pies de nadie."""
    names = [n for n in ("mdchair", "mdbowl", "wjgary", "ngshake") if n in PLACES]
    if not names:
        pytest.skip("sin esos sitios")
    r = rig(GROUND + f"for (const n of {json.dumps(names)}) out[n] = ground(n);")
    for n in names:
        q, cast = r[n], [p for p in PLACES[n]["props"] if p[0] == "actor"]
        assert q["n"] >= 4, (n, q["n"])
        assert min((max(abs(x - a[1]), abs(z - a[2])) for _, _, x, z in q["at"] for a in cast), default=9) > 0.3, n
        assert any(v < -0.5 for _, v, _, _ in q["at"]), n                     # algo en primer término


def test_nothing_grows_where_there_is_no_ground():
    """En una celda, un centro comercial, el centro de la Tierra o detrás de los rayos de un cartel no hay matas ni hojas."""
    names = [n for n in ("zfcell", "zdhow", "qtshaft3", "qtcoin", "xcshirts") if n in PLACES] + [n for n, p in HAND.items() if p.get("indoor")][:3]
    r = rig(GROUND + f"for (const n of {json.dumps(names)}) out[n] = ground(n).n;")
    assert all(v == 0 for v in r.values()), r


def test_only_on_the_bare_slab_and_seen_from_the_camera():
    """Lo que tapa el suelo (un camino, una caja) no lleva nada encima, y con `"turf": false` el sitio se queda como estaba."""
    r = rig(KIT + """
      const go = (over = {}, more = () => {}) => { const k = kit(), slab = k.mesh(new THREE.PlaneGeometry(90, 60), 0x7cc95a, 0, 0.008, -12); slab.rotation.x = -Math.PI / 2; slab.userData.plane = true; more(k); const p = { name: "zz", desc: "the front yard of a house", floor: "#7cc95a", props: [["plano", 0, 0, 0, { y: 1.2, d: 7 }]], ...over }; Vw.lookFrom(p.props); const n = Tu.dressGround(k, p, []); const g = k.s.children.find((o) => o.userData.suelo); return [n, (g?.children ?? []).map((c) => [c.position.x, c.position.z])]; };
      out.bare = go(); out.off = go({ turf: false }); out.inside = go({ indoor: true }); out.purple = go({ floor: "#5a3a7a" });
      const rug = (k) => { const m = k.mesh(new THREE.PlaneGeometry(4, 40), 0xcccccc, -2.2, 0.02, -10); m.rotation.x = -Math.PI / 2; }; out.path = go({}, rug);
      const v = Vw.VIEW.at[0]; out.back = [[0.4, -0.6], [-0.7, -0.3], [0, -0.9]].map(([u, w]) => { const q = Tu.onGround(v, u, w), s = Vw.seen(v, q.x, 0, q.z); return [Math.abs(s.u - u), Math.abs(s.v - w)]; }); out.sky = Tu.onGround(v, 0, 0.7);""")
    assert r["bare"][0] >= 5 and r["off"][0] == r["inside"][0] == r["purple"][0] == 0
    assert all(not -4.2 < x < -0.2 for x, _ in r["path"][1]) and r["path"][1]
    assert all(a < 0.01 and b < 0.01 for a, b in r["back"]) and r["sky"] is None


def test_plants_have_leaves_and_poplars_have_a_tip():
    r = rig(KIT + """
      const k = kit(), g = k.group(0, 0, 0); Ga.broadLeaves(k, g, { y0: 0.9, y1: 1.6, len: 0.5 }); k.s.updateMatrixWorld(true); const b = box(g); out.leaves = g.children.length; out.size = [b.min.y, b.max.y, b.max.x - b.min.x]; out.tones = new Set(g.children.flatMap((q) => q.children.map((m) => m.material.color.getHex()))).size;
      const t = k.group(3, 0, 0); Ga.poplarTop(k, t, 0x4caf50, 2); k.s.updateMatrixWorld(true); const wide = (y0, y1) => { let w = 0; const V = new THREE.Vector3(); t.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (V.y > y0 && V.y < y1) w = Math.max(w, Math.abs(V.x - 3)); } }); return w; }; out.low = wide(0.4, 0.8); out.top = wide(2.1, 2.4);
      const q = leafShape(1, 12), P = q.attributes.position, L = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283, x = Math.cos(a), y = Math.sin(a); let m = 0; for (let j = 0; j < P.count; j++) m = Math.max(m, P.getX(j) * x + P.getY(j) * y); L.push(m); } out.crown = [Math.min(...L), Math.max(...L)];""")
    assert r["leaves"] >= 14 and r["tones"] >= 4                               # una a una, con su mitad al sol
    assert r["size"][0] > 0.4 and 1.7 < r["size"][1] < 2.4 and 0.8 < r["size"][2] < 1.7
    assert r["low"] > 1.6 * r["top"] > 0
    assert 0.35 < r["crown"][0] and r["crown"][1] < 0.95


def test_who_is_in_bed_is_under_the_blanket():
    """Sentado o de pie detrás del colchón, dentro de la cama: tapado hasta el pecho y con el bulto de las piernas; el que salta encima, no."""
    r = rig("""const bed = ["bed_front", 0, 0, 0, { w: 2.4 }], who = (o, x = 0, z = -0.2) => ["actor", x, z, 0, { who: "hero", legs: false, y: 0.4, ...o }];
      const a = Fo.tuckBeds([bed, who({ seq: [{ t: 0, pose: "sit" }] }), who({}, 0.5)]); out.y = a[1][4].y; out.z = a[1][2]; out.pose = a[1][4].seq[0].pose; out.tucked = a[0][4].tucked;
      out.jump = Fo.tuckBeds([bed, who({ seq: [{ t: 0, pose: "jump" }] })])[1][4].y; out.far = Fo.tuckBeds([bed, who({}, 3)])[1][4].y; const none = [who({})]; out.same = Fo.tuckBeds(none) === none;""")
    assert r["y"] <= 0.12 and -0.61 < r["z"] < -0.45 and r["pose"] == "stand"
    assert r["tucked"] == [0, 0.5] and r["jump"] == r["far"] == 0.4 and r["same"]


def test_nobody_floats_without_legs():
    """Quien está de pie en el suelo y sin nada delante lleva sus piernas aunque el sitio diga `legs: false`; detrás de un mostrador sigue sin ellas. Y los del cine, el avión y la furgoneta se sientan con las suyas."""
    names = [n for n in ("hbcramp", "hbface") if n in PLACES]
    if names:
        r = rig(f"for (const n of {json.dumps(names)}) {{ const b = site(n).b; b.s.traverse((o) => {{ if (o.userData.celActor && o.userData.who === 'hero') out[n] = !!o.userData.noLegs; }}); }}")
        assert r == {n: False for n in names}
    for n in ("ytcine", "ytrow", "xzax"):
        for a in (q for q in PLACES.get(n, {}).get("props", []) if q[0] == "actor"):
            assert a[4].get("legs") is not False, n


def test_a_badge_goes_with_the_shirt():
    """La chapa se quedaba quieta en el aire mientras él brincaba o se giraba: va cosida a su pecho, entera sobre la tela y sin que la atraviese."""
    names = [n for n in ("xzat", "wbbeard", "mgguy") if n in PLACES]
    if not names:
        pytest.skip("sin esos sitios")
    r = rig(f"for (const n of {json.dumps(names)})" + """ { const b = site(n).b, L = []; b.s.traverse((o) => { if (Wr.CHEST.test(String(o.userData.pieza ?? ""))) L.push(o); }); const home = (o) => { while (o && !o.userData.celActor) o = o.parent; return o; };
      out[n] = { free: b.s.children.filter((o) => Wr.CHEST.test(String(o.userData.pieza ?? ""))).length, n: L.length, worn: L.filter((o) => home(o)).length, slip: 0, move: 0 }; const was = [];
      for (const u of [0.3, 0.7, 1.1, 1.5]) { Object.assign(BEAT, { bt: u, on: false, marks: [], open: 0 }); b.ups.forEach((f) => f(u)); b.s.updateMatrixWorld(true); L.forEach((o, i) => { const T = home(o).userData.rig.torso, w = o.getWorldPosition(new THREE.Vector3()), p = T.worldToLocal(w.clone()); if (was[i]) { out[n].slip = Math.max(out[n].slip, was[i][0].distanceTo(p)); out[n].move = Math.max(out[n].move, was[i][1].distanceTo(w)); } was[i] = [p, w]; }); } }""")
    for n, q in r.items():
        assert q["free"] == 0 and q["worn"] == q["n"] > 0, (n, q)
        assert q["slip"] < 0.002, (n, q)
    if "xzat" in r:
        assert r["xzat"]["move"] > 0.1


def test_letters_stay_on_their_sticker():
    """«FRAGILE» se salía de su pegatina roja al correrse por la caja; y si solo la corta el borde de abajo, se queda: vacía, la pegatina era un parche."""
    r = rig(SETUP + """
      const a = stage({ w: 6, at: 0.95, t: 0.9 }); a.add(1.0, 0.5, 0.95, 1.6, 0.01).material.color.set(0xd02030); a.s.updateMatrixWorld(true); const f = fit(a, [head(a.s, -3, 1)]); out.moved = Math.max(0, ...f.fix.filter((q) => !q.off).map((q) => Math.abs(q.dx)));
      const b = stage({ w: 6, at: 0.95, t: 0.9 }), g = fit(b, [head(b.s, -3, 1)]); out.free = Math.max(0, ...g.fix.filter((q) => !q.off).map((q) => Math.abs(q.dx)));
      const c = stage({ at: 0, t: 1 }); c.t.position.y = -0.72; c.s.updateMatrixWorld(true); out.low = fit(c, [head(c.s, -3, 1)]).fix.filter((q) => q.off).length;""")
    assert r["moved"] < 0.08 < r["free"]
    assert r["low"] == 0


def test_grass_in_front_of_a_house_has_no_outline():
    from pathlib import Path
    src = (Path(__file__).parents[1] / "render/src/Cel.ts").read_text(encoding="utf-8")
    assert "if (iN > 0.3 && iN < 0.43) return;" in src                         # el contorno es de lo que está delante; lo que va sin línea, no lo tiene
