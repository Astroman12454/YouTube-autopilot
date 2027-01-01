"""1-1-2027 (Luis, 30-12: «hay que seguir mejorando los gráficos escenarios y personajes y como se ven los videos»): el catálogo de piezas mirado una a una. Lo que echan las teles, las letras que se pisaban, lo que alguien
lleva en brazos sin taparle la cara, la cámara que no esconde un letrero, y las piezas rehechas."""
import json

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, rig
from cutaway.tests.test_tumbados_1ene import ROOM, SETUP, STREET, actor, plano

CARRY = [
    {"name": "zzcake", **ROOM, "props": [actor(0, -0.1, 0, "gary", (0, "hug", "happy")), ["bday_cake", 0, 0.36, 0, {"y": 1.0, "name": "EARL"}], plano()]},
    {"name": "zzlow", **ROOM, "props": [actor(0, -0.1, 0, "gary", (0, "hug", "happy")), ["bday_cake", 0, 0.36, 0, {"y": 0.55, "name": "EARL"}], plano()]},
]


GLASS = [
    {"name": "zzglare", **STREET, "props": [["car_face", 0, 0, 0, {}], ["actor", -0.42, -0.62, 0, {"who": "hero", "keep": True, "y": 0.12, "legs": False}], ["actor", 0.44, -0.62, 0, {"who": "gary", "keep": True, "y": 0.12, "legs": False}], plano(0, -0.4, 0, y=1.4, d=4.9)]},
    {"name": "zzalone", **STREET, "props": [["car_face", 0, 0, 0, {}], ["actor", 0.44, -0.62, 0, {"who": "gary", "keep": True, "y": 0.12, "legs": False}], plano(0, -0.4, 0, y=1.4, d=4.9)]},
    {"name": "zzstand", **STREET, "props": [["stage", 0, 0, 0, {"h": 0.9}], actor(0, 0, 0, "gary", (0, "stand", "happy"), y=0.72), plano()]},
]


FACES = [
    {"name": "zzgive", **ROOM, "props": [actor(-0.35, 0.1, 0.1, "hero", (0, "scream", "shock")), actor(0.5, -0.1, -0.45, "dad", (0, "give", "neutral"), palm=True), plano(y=1.4, d=4.4)]},
    {"name": "zzbehind", **ROOM, "props": [actor(-0.35, 0.35, 0, "mom", (0, "cheer", "happy")), actor(0.3, -0.3, 0, "gary", (0, "stand", "happy")), plano(y=1.4, d=5)]},
    {"name": "zcposter", "indoor": True, "dress": False, "windows": False, "walls": False, "wall": "#a8c8c0", "floor": "#b8845a", "desc": "her dad on the phone at home with a tool belt", "props": [["wall_art", 0, -3.02, 0, {"items": [["poster", 0, 2.6, 1.4, 0.6, 0, {"t": "BEST DAD", "head": "#2f7a54"}]]}], ["plant", -1.6, -1.8, 0, {}], actor(0, 0, -0.1, "dad", (0, "phone", "happy")), plano(y=1.45, pitch=0.04, d=4.2)]},
    {"name": "zzrun", **STREET, "props": [actor(0, 0, 0, "mom", (0, "run", "scared")), ["bday_cake", 0, 0.42, 0, {"y": 0.6, "name": "EARL"}], plano()]},
]


@pytest.fixture(scope="module")
def built() -> dict:
    names = [n for n in ("ngbday", "hzware") if n in PLACES]
    near = [n for n in ("pkfour", "fbcrazy", "mdice") if n in PLACES]
    return rig(SETUP + f"""{json.dumps(CARRY + GLASS + FACES)}.forEach((p) => addPlace(p));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eye = () => {{ const v = Vw.VIEW.at[0]; return V(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry)); }};
for (const n of ["zzcake", "zzlow", "zzrun"]) {{ const {{ b }} = site(n); at(b, 1.4); const g = kin(b, "bday_cake")[0], who = cast(b)[0], c = who.userData.rig.head.localToWorld(V(0, 0.05, 0.25)), B = Ri.hardBox(g); let solid = -9; g.traverse((m) => {{ if (m.isMesh && m.visible && !m.material.transparent) {{ const q = box(m); if (q.max.x - q.min.x > 0.12) solid = Math.max(solid, q.max.y); }} }}); const e = eye(), u = Math.hypot(B.getCenter(V()).x - e.x, B.getCenter(V()).z - e.z) / Math.hypot(c.x - e.x, c.z - e.z), arms = who.userData.arms.map((A) => who.userData.rig.torso.localToWorld(armShot(A).hand.clone())).map((h) => B.distanceToPoint(h));
  out[n] = {{ over: solid - (e.y + (c.y - e.y) * u), low: b.s.userData.bajado ?? [], hands: arms, y: g.position.y }}; }}
// lo escrito en un sitio ya montado: qué puntos de cada letrero quedan detrás de otra pieza, con la cámara como la ha dejado
{{ const {{ b }} = site("zcposter"), e = eye(), R = new THREE.Raycaster(), F = b.s.children.filter((q) => q.userData.fondo), P = b.s.children.find((q) => q.userData.pieza === "wall_art"), B = box(P); let hid = 0; for (const u of [-0.45, -0.2, 0, 0.2, 0.45]) for (const v of [-0.3, 0.3]) {{ const p = V((B.min.x + B.max.x) / 2 + u * (B.max.x - B.min.x), (B.min.y + B.max.y) / 2 + v * (B.max.y - B.min.y), B.max.z); R.set(e, p.clone().sub(e).normalize()); R.far = p.distanceTo(e) - 0.05; if (R.intersectObjects(F, true).some((h) => h.object.visible)) hid++; }} let wide = 0; for (const x of [B.min.x, B.max.x]) for (const y of [B.min.y, B.max.y]) wide = Math.max(wide, Math.abs(Vw.seen(Vw.VIEW.at[0], x, y, B.max.z).u)); out.poster = {{ fondo: F.length, hid, wide }}; }}
for (const n of {json.dumps(names)}) {{ const {{ b, turn }} = site(n); at(b, 0.1); const e = eye(), R = new THREE.Raycaster(); let hid = 0, all = 0; b.s.traverse((m) => {{ const a = m.userData.letras ? 0.84 * (m.geometry.parameters?.width ?? 0) : 0; if (!m.visible || a < 1) return; for (const u of [-0.42, -0.21, 0, 0.21, 0.42]) {{ const p = m.localToWorld(V(u * a, 0, 0)), L = p.distanceTo(e); all++; R.set(e, p.clone().sub(e).normalize()); R.far = L - 0.12; if (R.intersectObject(b.s, true).some((h) => h.object.visible && !h.object.material.transparent)) hid++; }} }}); out[n] = {{ turn, hid, all }}; }}
// los reflejos del parabrisas y la cabeza del copiloto
for (const n of ["zzglare", "zzalone"]) {{ const {{ b }} = site(n), cam = new THREE.PerspectiveCamera(Vw.VIEW.fov, 1080 / 1920, 0.1, 400), v = Vw.VIEW.at[0]; at(b, 0.5); cam.position.copy(eye()); cam.lookAt(v.x, v.y, v.z); cam.updateMatrixWorld(); let all = 0; b.s.traverse((o) => {{ if (o.userData.brillo) all++; }}); out[n] = {{ all, off: Sg.glareOn(b.s, cam, [0.5], (u) => at(b, u), () => cast(b), Fr.headSpot).length }}; }}
// las manos de uno y las caras de los demás, en la pantalla: lo cerca que pasa la palma del centro de la cara, en radios de cabeza
for (const n of {json.dumps(["zzgive", "zzbehind", *near])}) {{ const {{ b }} = site(n), e = b.s.userData.ojo; let least = 9, moved = 0; for (const u of [0.3, 0.7, 1.1, 1.5, 1.9, 2.3]) {{ at(b, u); const C = cast(b).filter((r) => r.visible); for (const q of C) {{ const h = q.userData.rig.head, c = h.localToWorld(V(0, 0.3, 0)), D = c.clone().sub(e), dc = D.length(), rad = 0.3 * h.getWorldScale(V()).x; D.divideScalar(dc); if (V(0, 0, 1).transformDirection(h.matrixWorld).dot(D) > -0.25) continue; for (const r of C) {{ if (r === q || !["give", "cheer", "point", "flex", "wave", "hands_up"].includes(r.userData.act.pose)) continue; for (const A of r.userData.arms) {{ const p = r.userData.rig.torso.localToWorld(armShot(A).hand.clone()).sub(e), t = p.dot(D); if (t > dc - 0.12 || p.distanceTo(D.clone().multiplyScalar(dc)) > 1.5) continue; least = Math.min(least, p.addScaledVector(D, -t).length() / ((rad * t) / dc)); moved++; }} }} }} }} out["face_" + n] = {{ least, moved }}; }}
// una tele en brazos con el cable colgando hasta el suelo: lo que se coge es la tele
{{ const S = new THREE.Scene(), g = new THREE.Group(), M = new THREE.MeshBasicMaterial(), m = (q) => {{ const o = new THREE.Mesh(q, M); g.add(o); return o; }}; g.userData.pieza = "arm_tv"; g.position.y = 0.72; m(new THREE.BoxGeometry(0.9, 0.53, 0.05)); m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.3, -0.26, 0), V(0.4, -0.5, 0), V(0.45, -0.69, 0.05)]), 12, 0.01, 6)); m(new THREE.BoxGeometry(0.05, 0.03, 0.03)).position.set(0.47, -0.69, 0.05); S.add(g); const L = Cl.looseIn(S); out.cord = {{ n: L.length, low: Math.min(...(L[0]?.pts ?? [V()]).map((p) => p.y)) }}; }}
// el tablero de un letrero, suelto; con su marco, o en un móvil, es parte de la pieza
{{ const M = new THREE.MeshBasicMaterial(), mk = (kind, extra = []) => {{ const S = new THREE.Scene(), g = new THREE.Group(), m = (w, h, d, x, y, z) => {{ const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M); o.position.set(x, y, z); g.add(o); return o; }}, t = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.38), M); g.userData.pieza = kind; const tab = m(1.7, 0.5, 0.06, 0, 3.3, -1.7); m(4.6, 0.06, 0.24, 0, 2.68, -1.75); extra.forEach((q) => m(...q)); t.position.set(0, 3.3, -1.66); t.userData.ancho = ["NAILS", 1.3]; t.userData.letras = 0.38; g.add(t); S.add(g); S.updateMatrixWorld(true); Wo.boardsFor(S); return {{ S, t, tab, n: (t.userData.tabla ?? []).length }}; }};
  const a = mk("nail_bar"), fix = [{{ o: a.t, p: a.t.position.clone(), s: a.t.scale.clone(), dx: 0, dy: 0, k: 1, off: true, tab: a.t.userData.tabla }}]; Wo.putWords(fix, true); const gone = [a.t.visible, a.tab.visible]; Wo.putWords(fix, false); out.board = {{ alone: a.n, gone, back: [a.t.visible, a.tab.visible], framed: mk("blackboard", [[1.8, 0.05, 0.1, 0, 3.57, -1.7]]).n, phone: mk("phone_big").n, wall: mk("facade", [[6, 5, 0.3, 0, 2.5, -1.9]]).n }}; }}
// subido a algo con la altura a ojo
{{ const {{ b }} = site("zzstand"); at(b, 0.5); const g = b.s.children.find((q) => q.userData.alto), who = cast(b)[0], feet = who.getWorldPosition(V()).y, R = new THREE.Raycaster(V(0, 9, 0.03), V(0, -1, 0)); out.stand = {{ up: g?.userData.subido ?? 0, feet, top: R.intersectObjects(b.s.children.filter((q) => q.userData.pieza === "stage"), true).map((h) => h.point.y)[0] ?? -9 }}; }}
// las teles: todos los programas, a varias horas y con pantallas altas y bajas
let ink = 0; const c2 = new Proxy({{}}, {{ get: (_, k) => (k === "measureText" ? () => ({{ width: 10 }}) : k === "createLinearGradient" ? () => ({{ addColorStop() {{}} }}) : k === "stroke" ? () => {{ ink++; }} : () => {{}}), set: () => true }});
globalThis.Path2D = class {{}}; out.shows = {{}}; for (const k of ["chase", "match", "newsdesk", "swipes", "gig", "orbit"]) {{ ink = 0; let n = 0; for (const H of [130, 290, 512]) for (const sd of [0, 1, 4]) for (let t = 0; t < 9; t += 0.37) {{ Sc[k](c2, H, t, sd); n++; }} out.shows[k] = ink / n; }}
// «un cuadro cualquiera»: cada casa el suyo; con su chapita o si la escena va de barcos, el del guion
out.pics = {{ kinds: new Set([0, 1, 2, 3, 4, 5, 6].map((i) => Wh.stock({{ of: "boat" }}, i, "the living room at night"))).size, apart: [0, 1, 2, 3, 4, 5, 6].every((i) => {{ const a = Wh.stock({{ of: "boat" }}, i, ""), h = Wh.stock({{ of: "horse" }}, i, ""); return a < 0 && h < 0 || a !== h; }}), year: Wh.stock({{ of: "boat", t: "2014" }}, 3, ""), story: Wh.stock({{ of: "boat" }}, 3, "he shows them the yacht"), other: Wh.stock({{ of: "dad_wedding" }}, 3, "") }};
{{ let n = 0; const P = []; const c = new Proxy({{}}, {{ get: (_, k) => (k === "closePath" ? () => {{ n++; }} : k === "lineTo" || k === "moveTo" ? (x, y) => P.push(y) : () => {{}}), set: () => true }}); Wh.WALL.flags(c, 180, 260, {{}}); out.flags = {{ n, low: Math.max(...P) }}; }}
// letra sobre letra
const it = {{ hw: 0.5, hh: 0.1 }}, L = {{ lo: -2, hi: 2, lowY: -2, topY: 2, hid: [], px: 60 }}; out.read = {{ free: Wo.reads(it, L, 0, 0, 1), under: Wo.reads(it, {{ ...L, over: [[-0.7, -0.1, 0.02, 0.3]] }}, 0, 0, 1), moved: Wo.reads(it, {{ ...L, over: [[-0.7, -0.1, 0.02, 0.3]] }}, 0, -0.1, 1) }};
const cap = {{ ...L, hid: [[-9, 9, -0.06, 0.4]] }}; out.button = {{ loose: Wo.placeWord({{ ...it }}, [cap, cap], () => true)?.dy ?? 0, kept: Wo.placeWord({{ ...it, high: 0.01 }}, [cap, cap], () => true)?.dy ?? 0 }};""")


def test_what_somebody_carries_never_covers_the_face(built):
    """La tarta de cumpleaños a la altura de los ojos: baja hasta la barbilla y las manos van con ella; la que ya iba baja se queda donde está."""
    a, b = built["zzcake"], built["zzlow"]
    assert a["low"] and a["over"] < 0.04 and a["y"] < 1, a
    assert max(a["hands"]) < 0.1, a
    assert not b["low"] and abs(b["y"] - 0.55) < 1e-6, b


def test_the_camera_does_not_hide_a_sign_to_get_a_better_angle(built):
    """«HOODIES A-M», con las sudaderas de un lado encima de la H por ladear la cámara."""
    v = built.get("hzware") or pytest.skip("el sitio no está en esta rama")
    assert v["all"] and v["hid"] == 0, v


def test_every_programme_on_tv_is_drawn_with_its_ink_line(built):
    """Ninguno falla a ninguna hora ni con ninguna forma de pantalla, y todos llevan línea: eran manchas de color."""
    assert set(built["shows"]) == {"chase", "match", "newsdesk", "swipes", "gig", "orbit"}
    assert all(n > 15 for n in built["shows"].values()), built["shows"]


def test_letters_on_letters_cannot_be_read(built):
    """«REC · CAM 04» sobre el «SNEAKS» de la tienda de detrás: aunque se pisen poco, no vale; apartadas, sí."""
    r = built["read"]
    assert r["free"] == 1 and r["under"] < 0.5 and r["moved"] > 0.95, r


def test_the_word_on_a_button_stays_in_the_middle(built):
    """«CONFIRM» acababa pegado al canto de abajo de su botón para salirse del subtítulo."""
    assert abs(built["button"]["loose"]) > 0.05 and abs(built["button"]["kept"]) <= 0.01, built["button"]


def test_the_windscreen_never_puts_a_helmet_on_anybody(built):
    """Las dos rayas blancas del cristal cruzaban la cabeza del copiloto y parecía una escafandra; con ese asiento vacío, se quedan."""
    assert built["zzglare"]["all"] >= 2 and built["zzglare"]["off"] >= 2, built["zzglare"]
    assert built["zzalone"]["all"] >= 2 and built["zzalone"]["off"] == 0, built["zzalone"]


def test_whoever_is_up_on_something_stands_on_it(built):
    """Saltaba al camión de las gallinas y caía 20 cm dentro del techo."""
    v = built["stand"]
    assert v["up"] > 0.05 and abs(v["feet"] - v["top"]) < 0.02, v


def test_nobodys_hand_covers_somebody_elses_face(built):
    """El padre pide el móvil con la palma abierta y los dedos caían sobre la boca de Earl; en los grupos, el brazo levantado de uno tapaba la cara del de detrás. Mirado desde la cámara, la mano pasa por fuera de la cara."""
    got = {n: v for n, v in built.items() if n.startswith("face_")}
    assert got["face_zzgive"]["moved"] and got["face_zzbehind"]["moved"], got
    assert all(v["least"] > 0.9 for v in got.values()), got


def test_running_with_something_in_the_arms(built):
    """«Dad real quick»: la madre corría con los brazos en alto y la tele flotando delante. Quien corre con algo lo lleva cogido, y el cable que cuelga no cuenta como tele."""
    assert max(built["zzrun"]["hands"]) < 0.12, built["zzrun"]
    assert built["cord"]["n"] == 1 and built["cord"]["low"] > -0.4, built["cord"]


def test_a_sign_without_its_letters_takes_its_board_with_it(built):
    """«Got the ring»: el neón «NAILS» no cabía en el plano y de él quedaba un tablero blanco vacío. El tablero que lleva una sola chapa se va con sus letras; la pizarra con su marco y la pantalla de un móvil, no."""
    b = built["board"]
    assert b["alone"] == 1 and b["wall"] == 1 and b["framed"] == 0 and b["phone"] == 0, b
    assert b["gone"] == [False, False] and b["back"] == [True, True], b


def test_the_room_dresses_itself_without_covering_a_poster(built):
    """«BEST DAD» detrás de la cortina de la ventana que pone sola el motor: lo que cuelga `wall_art` también se lee."""
    v = built["poster"]
    assert v["fondo"] > 0 and v["hid"] == 0, v
    assert v["wide"] < 0.9, v   # ni lo corta la cámara por ladearse


def test_the_rehearsal_tells_when_somebody_stands_in_front_of_a_sign():
    """«MORTGAGE · 30 YEARS» con la coleta de la niña delante del 3, en el plano del remate."""
    from cutaway.engine.ensayo import masked

    rows = [{"id": "toon_dbend|0", "f": 7, "how": ["letrero tapado «30 YEARS» 0.74", "sube 0.10"]}, {"id": "toon_dbend|0", "f": 8, "how": ["letrero tapado «30 YEARS» 0.74"]}, {"id": "x|0", "f": 9, "how": []}]
    assert masked(rows) == [(7, "30 YEARS", 0.74)]


def test_every_house_has_its_own_picture_on_the_wall(built):
    """El mismo barquito colgaba en 105 salones. La casa de cada historia tiene el suyo, el mismo en todos sus planos; el que lleva su año o va con la escena se queda."""
    p = built["pics"]
    assert p["kinds"] == 7 and p["apart"], p
    assert p["year"] == p["story"] == p["other"] == -1, p


def test_a_bunting_in_a_narrow_gap_is_still_a_bunting(built):
    """En el juzgado, once banderines en un hueco de 70 × 100 cm eran un fleco negro."""
    assert 4 <= built["flags"]["n"] <= 6 and built["flags"]["low"] < 80, built["flags"]
