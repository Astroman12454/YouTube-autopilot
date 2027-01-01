"""1-1-2027 (Luis, 30-12: «hay que seguir mejorando los gráficos escenarios y personajes y como se ven los videos»): una muestra de setenta y ocho planos mirados uno a uno. Los carteles de la pared, enteros; las letras del
decorado que cortaba el borde; la pegatina que se quedaba sin letras; el camión de tacos con su cocina; el vaho, de la boca; y ventanas altas donde había pared lisa."""
import json

import pytest

from cutaway.tests.test_decorado_30dic import rig
from cutaway.tests.test_tumbados_1ene import ROOM, SETUP, STREET, actor, plano

HOME = {"indoor": True, "dress": False, "walls": False, "windows": False, "desc": "the living room in the afternoon"}
TWO = [actor(-0.5, 0, 0.2, "hero", (0, "stand", "happy")), actor(0.5, 0, -0.2, "mom", (0, "stand", "happy"))]


def art(*items):
    return ["wall_art", 0, -3.02, 0, {"items": list(items)}]


SITES = [
    {"name": "zzposter", **ROOM, "props": [art(["poster", -0.5, 3.3, 0.8, 1.0, 0, {"rows": ["GAME", "NIGHT"]}]), actor(0.4, 0, 0, "hero", (0, "stand", "happy")), plano(d=4.8)]},
    {"name": "zytall", **HOME, "wall": "#d8c8a8", "floor": "#8a5a40", "props": [*TWO, plano()]},
    {"name": "zyfull", **HOME, "wall": "#d8c8a8", "floor": "#8a5a41", "props": [art(*[["frame", x, 2.95, 0.95, 0.7, 0, {"of": "boat"}] for x in (-2, -1, 0, 1, 2)]), *TWO, plano()]},
    {"name": "zxalone", **HOME, "windows": True, "wall": "#c8d8c8", "floor": "#8a5a42", "props": [*TWO, plano()]},
    {"name": "zwone", **HOME, "windows": True, "wall": "#c8d8c8", "floor": "#8a5a43", "props": [*TWO, plano()]},
    {"name": "zwtwo", **HOME, "windows": True, "wall": "#c8d8c8", "floor": "#8a5a43", "props": [art(["frame", 1.28, 2.75, 0.8, 0.6, 0, {"of": "boat"}]), *TWO, plano()]},
    {"name": "zztruck", **STREET, "props": [["food_truck", 0, -3, 0, {}], actor(0.9, 0, 0, "hero", (0, "stand", "happy")), plano()]},
    {"name": "zzvendor", **STREET, "props": [["food_truck", 0, -3, 0, {}], actor(0.9, 0, 0, "gary", (0, "stand", "happy"), hat="chef"), plano()]},
    {"name": "zvride", **ROOM, "wall": "#5a5f70", "desc": "the back seat of a taxi at night", "props": [["sofa", 0, -0.75, 0, {"c": "#3a3f4c", "w": 2.6}], actor(0, -0.3, 0, "hero", (0, "sit", "happy")), plano(d=4.6)]},
    {"name": "zuone", **ROOM, "wall": "#5a5f71", "desc": "inside the van between two cops", "props": [["van_bench", 0, -0.5, 0, {}], actor(0, -0.3, 0, "hero", (0, "sit", "happy")), plano(d=4.6)]},
    {"name": "zutwo", **ROOM, "wall": "#5a5f71", "desc": "inside the van, a sign on the wall", "props": [["van_bench", 0, -0.5, 0, {}], art(["poster", 0, 2.55, 1.9, 0.7, 0, {"t": "BOMB SQUAD"}]), actor(0, -0.3, 0, "hero", (0, "sit", "happy")), plano(d=4.6)]},
    {"name": "ztsofa", **ROOM, "wall": "#5a5f72", "desc": "the living room with a sofa", "props": [["sofa", 0, -0.75, 0, {}], actor(0, -0.3, 0, "hero", (0, "sit", "happy")), plano(d=4.6)]},
    {"name": "zzbreath", **ROOM, "props": [actor(0, 0, 0, "hero", (0, "shiver", "sad")), ["breath", 0.4, 0.2, 0, {"y": 1.75, "d": [0.5, 0.1, 0.3], "T": 1.2}], plano()]},
]


@pytest.fixture(scope="module")
def built() -> dict:
    return rig(SETUP + f"""{json.dumps(SITES)}.forEach((p) => addPlace(p));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), camOf = () => {{ const v = Vw.VIEW.at[0], c = new THREE.PerspectiveCamera(Vw.VIEW.fov, 1080 / 1920, 0.1, 400); c.position.set(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry)); c.lookAt(v.x, v.y, v.z); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c; }};
const spot = (o, c, hw, hh) => {{ o.updateWorldMatrix(true, false); const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => o.localToWorld(V(a * hw, b * hh, 0)).project(c)); return {{ x0: Math.min(...L.map((q) => q.x)), x1: Math.max(...L.map((q) => q.x)), y0: Math.min(...L.map((q) => q.y)), y1: Math.max(...L.map((q) => q.y)) }}; }};
// el cartel que el borde de arriba cortaba
{{ const {{ b }} = site("zzposter"), c = camOf(); at(b, 0.5); let m = null; b.s.traverse((q) => {{ if (q.userData.poster) m = q; }}); const [w, h] = m.userData.poster, was = spot(m, c, w / 2, h / 2), r = Wo.fitWords(b.s, c, [0.2, 0.7, 1.2], (u) => at(b, u), () => [], []); Wo.putWords(r.fix, true); const now = spot(m, c, w / 2, h / 2); Wo.putWords(r.fix, false); const back = spot(m, c, w / 2, h / 2);
  out.poster = {{ was: was.y1, now: [now.x0, now.x1, now.y0, now.y1], back: Math.abs(back.y1 - was.y1), name: m.userData.cartel, off: r.fix.some((q) => q.off) }}; }}
// los rótulos de la calle de detrás: el que cabe en su tabla se corre, el que no, se quita; el que se ve entero, como está
{{ const M = new THREE.MeshBasicMaterial(), S = new THREE.Scene(), mk = (x, board) => {{ const g = new THREE.Group(); g.userData.fondo = true; g.position.set(x, 1, 0); const p = new THREE.Mesh(new THREE.BoxGeometry(board, 0.5, 0.05), M), t = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), M); t.position.z = 0.03; t.userData.ancho = ["LAUNDRY" + x, 1.2]; t.userData.letras = 0.3; g.add(p, t); S.add(g); return t; }};
  const c = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 100); c.position.set(0, 1, 9); c.lookAt(0, 1, 0); c.updateMatrixWorld(); const half = 9 * Math.tan(20 * Math.PI / 180) * 1080 / 1920, a = mk(half - 0.35, 4), d = mk(-half + 0.1, 1.24); S.updateMatrixWorld(true); const r = Wo.fitWords(S, c, [0.2, 0.7, 1.2], () => {{}}, () => [], []), of = (t) => r.fix.find((q) => q.o === t);
  out.edge = {{ slid: of(a) ? [of(a).off, of(a).dx] : null, gone: of(d)?.off ?? false }}; const e = mk(0, 1.3); S.updateMatrixWorld(true); const r2 = Wo.fitWords(S, c, [0.2, 0.7, 1.2], () => {{}}, () => [], []); out.edge.still = !r2.fix.some((q) => q.o === e); }}
// la pegatina con su código de barras y la solapa de la caja por delante
{{ const M = new THREE.MeshBasicMaterial(), S = new THREE.Scene(), g = new THREE.Group(), m = (w, h, d, x, y, z) => {{ const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M); o.position.set(x, y, z); g.add(o); return o; }}; g.userData.pieza = "ship_box"; m(1.6, 1.2, 1, 0, 0, -0.53); const tag = m(0.9, 0.5, 0.01, 0, 0, -0.008), bars = [-0.2, 0, 0.2].map((x) => m(0.04, 0.08, 0.008, x, -0.19, 0)), flap = m(1.6, 0.3, 0.03, 0, 0.3, 0.12);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), M); t.userData.ancho = ["FRAGILE", 0.7]; t.userData.letras = 0.2; g.add(t); S.add(g); S.updateMatrixWorld(true); Wo.boardsFor(S); const L = t.userData.tabla ?? []; out.sticker = [L.includes(tag), bars.every((q) => L.includes(q)), L.includes(flap), L.length]; }}
// un letrero dibujado en un lienzo: con su chapa y su marco, de una pieza; el que tiene patas, no
{{ const M = new THREE.MeshBasicMaterial(), mk = (legs, y) => {{ const S = new THREE.Scene(), g = new THREE.Group(), m = (w, h, d, x, y1, z) => {{ const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M); o.position.set(x, y1, z); g.add(o); return o; }}; g.userData.pieza = "cake_diner"; m(9, 9, 0.1, 0, 2, -0.2); const b = m(2, 0.74, 0.08, 1.1, y, -0.05), t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.62), M); t.position.set(1.1, y, 0.01); t.userData.escrito = "RICO'S"; g.add(t); if (legs === 1) [-0.6, 0.6].forEach((x) => m(0.06, y, 0.06, 1.1 + x, y / 2, -0.02)); if (legs === 2) m(0.08, y + 0.3, 0.05, 1.1, (y + 0.3) / 2, -0.12); S.add(g); S.updateMatrixWorld(true); Wo.signsFor(S); return {{ S, t, b }}; }};
  const c = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 100); c.position.set(0, 2, 7); c.lookAt(0, 2, 0); c.updateMatrixWorld(); const a = mk(0, 4.2), at0 = a.t.position.toArray(), r = Wo.fitWords(a.S, c, [0.2, 0.7, 1.2], () => {{}}, () => [], []); Wo.putWords(r.fix, true); const s = spot(a.b, c, 1, 0.37), far = a.b.position.distanceTo(a.t.position), size = [a.b.scale.x, a.t.scale.x]; Wo.putWords(r.fix, false);
  out.sign = {{ n: r.fix.length, s: [s.x0, s.x1, s.y0, s.y1], far, size, back: a.t.position.toArray().every((v, i) => Math.abs(v - at0[i]) < 1e-6), legs: !!mk(1, 2).b.userData.enLetrero, post: !!mk(2, 2).b.userData.enLetrero, low: !!mk(0, 1).b.userData.enLetrero }}; }}
// las ventanas
const wins = (n) => {{ const {{ b, put }} = site(n), L = []; b.s.traverse((q) => {{ if (q.name === "ventana") L.push(q); }}); const pane = L[0]?.children.find((q) => q.geometry?.type === "PlaneGeometry" && q.material.map), R = pane?.material.map.repeat; return {{ put, tops: L.map((q) => box(q).max.y), low: L.map((q) => box(q).min.y), ratio: R ? (R.x / R.y) / (pane.geometry.parameters.width / pane.geometry.parameters.height) : null }}; }};
out.win = Object.fromEntries(["zytall", "zyfull", "zxalone", "zwone", "zwtwo"].map((n) => [n, wins(n)]));
// el camión: por la ventana se ve el fondo de la cocina, y quien despacha está dentro
for (const n of ["zztruck", "zzvendor"]) {{ const {{ b }} = site(n), g = kin(b, "food_truck")[0]; at(b, 0.4); const s = g.scale.x, R = new THREE.Raycaster(g.localToWorld(V(0.3, 1.9, 6)), V(0, 0, -1)); const hit = R.intersectObject(g, true).filter((h) => !h.object.userData.outline && h.object.material.side !== THREE.BackSide && !h.object.userData.ink)[0]; let in_ = 0; g.traverse((q) => {{ if (q.userData.celActor) in_++; }}); out[n] = {{ deep: g.worldToLocal(hit.point.clone()).z, cook: in_, s }}; }}
// dentro de un coche: detrás del asiento, la luneta y el techo; en una habitación, no
for (const n of ["zvride", "zuone", "zutwo", "ztsofa"]) {{ const {{ b }} = site(n); at(b, 0.4); const F = b.s.children.filter((q) => q.userData.fondo && !q.children.some((c) => c.name === "ventana")), c = camOf(), up = V(0, 0.1, -1).applyQuaternion(c.quaternion), R = new THREE.Raycaster(c.position.clone(), V(0, 0.27, -1).applyQuaternion(c.quaternion).normalize()), hit = F.length ? R.intersectObjects(F, true).filter((h) => h.object.visible)[0] : null, W = new THREE.Raycaster(V(0.7, 2.1, 3), V(0, 0, -1)).intersectObjects(F, true).filter((h) => h.object.visible && h.object.material.side !== THREE.BackSide)[0]; void up; out[n] = {{ n: F.length, roof: !!hit, glass: W ? !!W.object.material.map || W.object.geometry.type === "CircleGeometry" : false }}; }}
// el vaho, de la boca y sin tapar los ojos
{{ const {{ b }} = site("zzbreath"), g = b.s.children.find((q) => q.userData.boca), head = cast(b)[0].userData.rig.head; let near = 9, over = 0, seen = 0; for (let u = 0; u < 2.4; u += 0.05) {{ at(b, u); b.s.updateMatrixWorld(true); const m = head.localToWorld(V(0, 0.16, 0.34)), o = g.getWorldPosition(V()); near = Math.min(near, 9), out.far = Math.max(out.far ?? 0, o.distanceTo(m)); g.children.forEach((p) => {{ if (!p.visible || !p.isMesh) return; seen++; const B = box(p), e = head.localToWorld(V(0, 0.42, 0.3)); if (B.max.y > e.y - 0.05 && B.min.x < e.x + 0.3) over++; }}); }} out.breath = {{ over, seen }}; }}""")


def test_a_poster_on_the_wall_is_seen_whole(built):
    p = built["poster"]
    assert p["was"] > 1.02 and p["name"] == "GAME NIGHT" and not p["off"], "el cartel del ensayo tiene que salirse por arriba"
    x0, x1, _, y1 = p["now"]
    assert y1 <= 1 and x0 >= -1 and x1 <= 1, "«GAME NIGHT», cortado por el borde de arriba"
    assert p["back"] < 1e-6, "al acabar el plano vuelve a su sitio"


def test_letters_of_the_street_behind_are_whole_or_gone(built):
    e = built["edge"]
    assert e["slid"] and not e["slid"][0] and e["slid"][1] < -0.1, "«LAUNDRY» cabía corriéndolo por su tabla"
    assert e["gone"], "en una tabla a su medida no cabe: fuera"
    assert e["still"], "el que se lee entero no se toca"


def test_a_sticker_goes_away_with_everything_printed_on_it(built):
    assert built["sticker"] == [True, True, False, 4], "sin «FRAGILE» quedaba la pegatina blanca con su código de barras; la solapa no es de la pegatina"


def test_a_drawn_sign_is_moved_in_one_piece(built):
    q = built["sign"]
    assert q["n"] == 1 and q["s"][0] >= -1 and q["s"][1] <= 1 and q["s"][3] <= 1, "«RICO'S» y «FREE CAKE», cortados por el borde en doce planos"
    assert abs(q["far"] - 0.06 * q["size"][0]) < 1e-4 and abs(q["size"][0] - q["size"][1]) < 1e-6, "la chapa va con sus letras"
    assert q["back"] and not q["legs"] and not q["post"] and not q["low"], "con patas, en un poste o a ras de suelo se queda donde está"


def test_windows_reach_up_where_the_wall_was_bare(built):
    w = built["win"]
    assert "big_window" in w["zytall"]["put"] and w["zytall"]["tops"][0] > 3.05 and w["zytall"]["low"][0] < 1.1, "sobre las cabezas, cielo y no pared"
    assert abs(w["zytall"]["ratio"] - 1) < 0.01, "la calle de fuera, sin estirar"
    assert not w["zyfull"]["tops"] or max(w["zyfull"]["tops"]) < 2.85, "con cuadros arriba, la ventana de siempre"
    assert min(w["zxalone"]["tops"]) > 2.85


def test_the_windows_of_a_room_are_the_same_in_every_shot(built):
    w = built["win"]
    assert max(w["zwone"]["tops"]) < 2.7 and max(w["zwtwo"]["tops"]) < 2.7, "en un plano hay un cuadro encima: en los dos, la de siempre"


def test_the_food_truck_has_a_kitchen_and_a_real_cook(built):
    a, b = built["zztruck"], built["zzvendor"]
    assert a["deep"] < 0.3, "la ventana era un panel pintado en la chapa"
    assert a["cook"] == 1, "quien despacha, del reparto: era una bola marrón con ojos"
    assert b["cook"] == 0, "si el cocinero ya está fuera, dentro no hay otro"


def test_sitting_in_a_car_looks_like_the_inside_of_a_car(built):
    assert built["zvride"]["n"] == 1 and built["zvride"]["roof"] and built["zvride"]["glass"], "«the back seat» era un sofá delante de la pared lisa de una habitación"
    assert built["zuone"]["n"] == 0 and built["zutwo"]["n"] == 0, "en un plano de esa furgoneta hay un cartel en la pared: en ninguno"
    assert not built["ztsofa"]["roof"], "un sofá en el salón es un salón"


def test_breath_comes_out_of_the_mouth_and_never_covers_the_eyes(built):
    assert built["far"] < 0.03 and built["breath"]["seen"] > 10 and built["breath"]["over"] == 0
