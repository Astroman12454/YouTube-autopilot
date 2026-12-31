"""31-12-2026: mirando fotograma a fotograma los 1.410 sitios puestos a mano con alguien dentro. En uno de cada tres cambios de gesto una mano aparecía de golpe a más de diez centímetros, y en noventa sitios saltaba en mitad de un
gesto (al lado de alguien, al borde de una mesa, al soltar el martillo). Ahora cada gesto sale de donde estaba el anterior (`KitSets.play`) y los brazos recuerdan por dónde se apartaban (`Clear.steady`, `KitSets.armSense`)."""
import json
import math

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, rig

SETUP = """
const at = (b, u, marks = [1.2, 2.4, 3.6, 4.8]) => { Object.assign(BEAT, { bt: u, on: false, marks, open: 0 }); Object.assign(VOICE, { now: 10 + u, start: 10, list: null, turns: null }); b.ups.forEach((f) => f(u)); b.s.updateMatrixWorld(true); lastArms(b.s); b.s.updateMatrixWorld(true); };
const cast = (b) => { const L = []; b.s.children.forEach((g) => { if (g.userData.pieza === "actor") g.traverse((q) => { if (q.userData.celActor && q.userData.arms?.[0]?.sh) L.push(q); }); }); return L; }, who = (b, w) => cast(b).find((r) => r.userData.who === w);
const hands = (r) => r.userData.arms.map((A) => armShot(A).hand.clone().multiplyScalar(r.getWorldScale(new THREE.Vector3()).x));
/** Lo más que se mueve una mano de un fotograma a otro, vista desde su tronco, sin contar los movimientos rápidos de verdad (los que siguen en el fotograma de antes o en el de después). */
const jumps = (b, a, z) => { const C = cast(b), H = C.map(() => []), out = []; for (let i = Math.round(a * 30); i <= Math.round(z * 30); i++) { at(b, i / 30); C.forEach((r, j) => H[j].push({ h: hands(r), p: r.userData.act.pose })); }
  C.forEach((r, j) => { const q = H[j], d = (i, k) => (i < 1 || i >= q.length ? 0 : q[i].h[k].distanceTo(q[i - 1].h[k])); for (let i = 1; i < q.length; i++) for (let k = 0; k < q[i].h.length; k++) { const x = d(i, k); if (x > 0.2 && x > 2.2 * Math.max(d(i - 1, k), d(i + 1, k)) + 0.04) out.push([r.userData.who, q[i].p, +(a + i / 30).toFixed(2), +x.toFixed(2)]); } }); return out; };
"""


def have(*names: str) -> list[str]:
    """Los sitios de un vídeo viejo se pueden quitar algún día."""
    got = [n for n in names if n in PLACES]
    if not got:
        pytest.skip("esos sitios ya no están")
    return got


def test_no_arm_teleports_next_to_somebody():
    """Saludando, celebrando o abrazando pegados, la salida más corta cambiaba de lado y la mano aparecía hasta 85 cm más allá, y vuelta."""
    names = have("wbfive", "ffhug", "snsixty", "xcphoto", "mgnine", "fbcrazy", "xgplane")
    r = rig(SETUP + f"for (const n of {json.dumps(names)}) out[n] = jumps(site(n).b, n === 'ffhug' ? 0.2 : 0, 3.5);")
    assert not any(r.values()), r


def test_no_hand_jumps_when_the_gesture_changes():
    """De correr a pararse, de gatas a celebrarlo, de estar quieto a tocar un botón, dos cambios seguidos en 0,15 s."""
    names = have("kwrun", "snoff", "qtpass3", "hptouch", "twsun", "cxguitar", "mdfork", "qhhall")
    r = rig(SETUP + f"for (const n of {json.dumps(names)}) out[n] = jumps(site(n).b, 0, 3.2);")
    assert not any(r.values()), r


def test_the_memory_of_the_arms_depends_on_the_shot_and_not_on_the_machine():
    """Un trozo del vídeo empieza a mitad de plano en otra máquina: tiene que salir lo mismo que recorriéndolo entero."""
    names = have("wbfive", "ffhug", "kwrun")
    r = rig(SETUP + f"""for (const n of {json.dumps(names)}) {{ const a = site(n).b, z = site(n).b; for (let i = 0; i <= 70; i++) at(a, i / 30); at(z, 70 / 30); const A = cast(a).map(hands), Z = cast(z).map(hands); out[n] = Math.max(...A.flatMap((h, i) => h.map((v, k) => v.distanceTo(Z[i][k]))));
      at(a, 20 / 30); at(z, 20 / 30); out[n + " atrás"] = Math.max(...cast(a).map(hands).flatMap((h, i) => h.map((v, k) => v.distanceTo(hands(cast(z)[i])[k])))); }}""")
    assert all(v < 1e-4 for v in r.values()), r   # una décima de milímetro: el último decimal de las cuentas


def test_a_gesture_that_starts_on_the_edge_of_the_dice_has_one_figure():
    """Un gesto que empieza en 0,55 s caía en el filo del redondeo y salía una postura u otra según el último decimal de cada fotograma: la mano, de la gorra a la nuca y vuelta."""
    r = rig("""out.n = 0; for (let i = -40; i < 400; i++) { const t = i / 100, S = new Set([-3e-15, -4e-16, 0, 4e-16, 3e-15].map((d) => seedOf(0.9, t + d))); if (S.size > 1) out.n++; }""")
    assert r["n"] == 0
    if "brshelf" in PLACES:
        assert rig(SETUP + "out.j = jumps(site('brshelf').b, 0, 4);")["j"] == []


def test_who_runs_on_the_spot_moves_his_legs():
    """Con el mundo pasando por detrás («Everybody runs») corrían como estatuas: las piernas, quietas en el mismo sitio en todo el plano."""
    names = have("ersame", "thmrun", "ifclear", "elboys", "ercatch")
    r = rig(SETUP + f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), C = cast(b).filter((r) => {{ at(b, 0.5); return r.userData.act.pose === "run"; }}), L = C.map(() => []); for (let i = 0; i < 30; i++) {{ at(b, 0.5 + i / 30); C.forEach((r, j) => L[j].push(r.userData.legs[0].hip.rotation.x)); }} out[n] = L.map((v) => +(Math.max(...v) - Math.min(...v)).toFixed(2)); }}""")
    assert all(v and min(v) > 0.8 for v in r.values()), r


def test_the_stride_goes_on_when_only_the_face_changes():
    """De correr preguntando a correr asustado es la misma carrera: la zancada volvía a empezar y el cuerpo daba un bote."""
    have("ercop")
    r = rig(SETUP + """const { b } = site("ercop"), c = who(b, "cop"), L = []; for (let i = 20; i < 50; i++) { at(b, i / 30); L.push([c.userData.legs[0].hip.rotation.x, c.userData.legs[1].hip.rotation.x, c.userData.act.bt]); } out.d = L.slice(1).map((v, i) => [Math.max(Math.abs(v[0] - L[i][0]), Math.abs(v[1] - L[i][1])), v[2] < L[i][2]]);""")
    normal = max(d for d, change in r["d"] if not change)
    assert all(d < 1.05 * normal for d, change in r["d"] if change), r


def test_the_arm_does_not_go_on_hammering_when_the_hammer_is_gone():
    have("tqgrow")
    r = rig(SETUP + "out.j = jumps(site('tqgrow').b, 3.75, 4.6);")
    assert r["j"] == [], r


def test_what_is_held_over_the_head_stays_there():
    """La abuela corre con el andador en alto: en cada bote le «tapaba la cara» y el brazo bajaba un metro."""
    have("ergran")
    r = rig(SETUP + """const { b } = site("ergran"), g = who(b, "grandma"); out.y = []; for (let i = 6; i < 75; i++) { at(b, i / 30); out.y.push(Math.min(...g.userData.arms.map((A) => armShot(A).hand.y - A.sh.position.y))); }""")
    assert min(r["y"]) > 0.15, r


def test_the_hand_that_writes_goes_back_to_the_top_of_the_page():
    """Al acabar la hoja, la mano se iba a la izquierda, aparecía al final del renglón y de ahí al principio, en tres fotogramas sueltos."""
    have("fqnothing")
    r = rig(SETUP + """const { b } = site("fqnothing"), h = who(b, "hero"); let was = null; out.d = 0; for (let i = 45; i < 110; i++) { at(b, i / 30); const now = hands(h); if (was) out.d = Math.max(out.d, now[0].distanceTo(was[0]), now[1].distanceTo(was[1])); was = now; }""")
    assert r["d"] < 0.12, r


def test_each_footstep_sounds_when_the_foot_lands():
    """También en el segundo tramo de un paseo que no se para, y en quien corre sobre el suelo que pasa: en el instante del sonido, el ciclo de las piernas está justo en un apoyo."""
    from cutaway.engine import piece_sounds as P
    marks = [1.2, 2.4, 3.6, 4.8]
    T = {}
    for n in have("xmcross", "xmmud", "ersame", "ercatch", "elhome", "kwrun"):
        t = sorted({c[1] for c in P.beat_cues({"marks_at": marks}, "toon_" + n, 3.0) if c[0].startswith("step_")})
        assert t, n
        T[n] = [x for x in t if x < 2.9]
    r = rig(SETUP + f"""for (const [n, T] of Object.entries({json.dumps(T)})) {{ const {{ b }} = site(n), C = cast(b); out[n] = T.map((u) => {{ at(b, u); return Math.min(...C.filter((r) => ["walk", "run"].includes(r.userData.act.pose)).map((r) => {{ const x = (r.userData.act.dist * (r.userData.act.pose === "run" ? 3.5 : 6) + 0.9) / Math.PI - 0.5; return Math.abs(x - Math.round(x)); }})); }}); }}""")
    assert all(max(v) < 0.02 for v in r.values()), r


def test_who_walks_faces_where_he_goes_and_steps_along_the_way():
    """Andando o corriendo en un plano puesto a mano, el gesto añadía su propio giro (51°): andaban de lado como los cangrejos y el que corría hacia la derecha enseñaba la nuca. `ry` es hacia dónde mira; las piernas, en la línea
    del camino."""
    got = {}
    for n, p in PLACES.items():
        props = p.get("props") or []
        if any(q[0] == "plano" for q in props):
            for q in props:
                S = q[4].get("seq") if q[0] == "actor" and isinstance(q[4], dict) else None
                if S and q[4].get("who") not in ("cat", "dog") and S[0].get("pose") in ("walk", "run") and S[0].get("to") and float(S[0].get("T") or 1) >= 0.5:
                    got[n] = [q[4]["who"], math.atan2(S[0]["to"][0] - q[1], S[0]["to"][1] - q[2])]
    names = dict(list(got.items())[:22]) | ({"ersame": ["hero", math.pi / 2]} if "ersame" in PLACES else {})
    r = rig(SETUP + f"""for (const [n, [w, dir]] of Object.entries({json.dumps(names)})) {{ const {{ b }} = site(n); at(b, 0.3); const g = who(b, w).userData.rig, yaw = (o) => {{ const v = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld); return Math.atan2(v.x, v.z); }}, d = (a) => Math.abs(Math.atan2(Math.sin(a - dir), Math.cos(a - dir))) * 180 / Math.PI, y = yaw(g.body); out[n] = [Math.round(d(y)), Math.round(d(y + g.L.hip.rotation.y))]; }}""")
    face = {k: v[0] for k, v in r.items()}
    assert all(v <= 52 or v >= 128 for v in face.values()), face   # o de espaldas, si reculan
    legs = {k: min(v[1], 180 - v[1]) for k, v in r.items()}
    assert all(v <= 14 for v in legs.values()), legs
