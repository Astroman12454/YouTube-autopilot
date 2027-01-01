"""1-1-2027 (Luis: «hay que seguir mejorando los gráficos, escenarios y personajes»): quien abraza, besa, cuchichea o da la mano en un plano puesto a mano, toca al otro de verdad. En 47 planos el gesto no sabía dónde estaba el otro y
abrazaban el aire; el brazo que rodea la espalda salía por delante del pecho; y al darse la mano chocaban los nudillos."""
import json

from cutaway.tests.test_decorado_30dic import PLACES, rig
from cutaway.tests.test_gestos_31dic import SETUP

HUGS = [n for n in ("xubl", "yqbd", "xuae", "fbhug", "pkhug", "pwxhome") if n in PLACES]


def test_two_that_touch_know_where_the_other_is():
    r = rig("""const A = (x, z, ry, o) => ["actor", x, z, ry, o], up = (...L) => Fo.pairUp(L);
      out.hug = up(A(-0.3, 0, 0.3, { seq: [{ t: 0, pose: "hug" }] }), A(0.3, 0.1, -0.3, { pose: "stand" }))[0][4].seq[0];
      out.alone = up(A(-0.3, 0, 0, { pose: "hug" }))[0][4].pair ?? null; out.far = up(A(-1, 0, 0, { pose: "hug" }), A(1, 0, 0, {}))[0][4].pair ?? null;
      out.back = up(A(-0.3, 0, -0.6, { pose: "hug" }), A(0.3, 0, 0, {}))[0][4].pair ?? null; out.high = up(A(-0.3, 0, 0, { pose: "hug" }), A(0.3, 0, 0, { y: 0.8 }))[0][4].pair ?? null;
      out.said = up(A(-0.3, 0, 0, { pose: "hug", pair: -1, gap: 0.5 }), A(0.3, 0, 0, {}))[0][4]; out.other = up(A(-0.3, 0, 0, { pose: "wave" }), A(0.3, 0, 0, {}))[0][4].pair ?? null;""")
    assert (r["hug"]["pair"], r["hug"]["gap"], r["hug"]["dz"]) == (1, 0.6, 0.1), r
    assert r["alone"] is None and r["far"] is None and r["back"] is None and r["high"] is None and r["other"] is None, r
    assert (r["said"]["pair"], r["said"]["gap"]) == (-1, 0.5), r   # lo que diga el sitio, manda


def test_a_hug_goes_round_the_other():
    """Un brazo por delante y el otro por la espalda, y las dos caras al público."""
    r = rig(SETUP + f"""const V = () => new THREE.Vector3(); for (const n of {json.dumps(HUGS)}) {{ const {{ b }} = site(n); for (let i = 0; i <= 42; i += 1) at(b, i / 30); const C = cast(b); out[n] = C.filter((q) => q.userData.act?.pose === "hug").map((q) => {{
        const T = q.userData.rig.torso, sd = T.userData.rear, A = q.userData.arms, w = (a) => T.localToWorld(armShot(a).hand.clone()), me = q.getWorldPosition(V()), he = C.filter((o) => o !== q && Math.sign(o.getWorldPosition(V()).x - me.x) === sd).sort((x, y) => x.getWorldPosition(V()).distanceTo(me) - y.getWorldPosition(V()).distanceTo(me))[0], c = he.userData.rig.torso.getWorldPosition(V());
        const back = A.find((a) => (a.sh.position.x < 0 ? -1 : 1) === sd), front = A.find((a) => a !== back), f = V().set(0, 0, 1).transformDirection(q.userData.rig.head.matrixWorld); return {{ who: q.userData.who, back: +(w(back).z - c.z).toFixed(2), front: +(w(front).z - c.z).toFixed(2), face: +f.z.toFixed(2) }}; }}); }}""")
    for n, L in r.items():
        assert L and all(q["back"] < -0.12 and q["front"] > 0 and q["face"] > 0.35 for q in L), (n, L)


def test_the_arm_behind_stays_behind_on_its_sheet():
    """Con cada uno entero en su hoja (Layers), el brazo de la espalda se pintaba por delante del otro."""
    r = rig(SETUP + """const { b } = site("xubl"); for (let i = 0; i <= 42; i += 1) at(b, i / 30); const g = b.s.children.find((o) => o.userData.pieza === "actor" && La.rearArms(o).length), arm = La.rearArms(g)[0], c = new THREE.PerspectiveCamera(40, 0.5625, 0.1, 50); c.position.set(0, 1.4, 4); c.updateMatrixWorld(true);
      const at3 = () => arm.localToWorld(new THREE.Vector3(0, -0.2, 0)), head = () => cast(b).find((q) => g === q.parent || g.getObjectById(q.id)).userData.rig.head.getWorldPosition(new THREE.Vector3()), a0 = at3(), h0 = head(), back = La.onSheets([{ o: g, w: 0.2 }], c); out.arm = at3().distanceTo(a0); out.head = head().distanceTo(h0); back(); out.again = at3().distanceTo(a0);""")
    assert r["head"] > 0.3 and r["arm"] < 1e-6 and r["again"] < 1e-6, r


def test_a_handshake_is_not_two_fists_bumping():
    """Las dos derechas, una dentro de la otra, y nada más en medio: la otra mano de cada uno, lejos."""
    names = [n for n in ("ngshake", "ndfist", "wcshake") if n in PLACES]
    r = rig(SETUP + f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); for (let i = 0; i <= 36; i += 1) at(b, i / 30); const C = cast(b).filter((q) => q.userData.act?.pose === "handshake").sort((p, q) => p.getWorldPosition(new THREE.Vector3()).x - q.getWorldPosition(new THREE.Vector3()).x), w = (q, k) => q.userData.rig.torso.localToWorld(armShot(q.userData.arms[k]).hand.clone());
      const a = w(C[0], 0), c = w(C[1], 0), m = a.clone().add(c).multiplyScalar(0.5); out[n] = [a.x - c.x, a.distanceTo(c), a.z - c.z, Math.min(w(C[0], 1).distanceTo(m), w(C[1], 1).distanceTo(m))]; }}""")
    assert all(over > -0.05 and far < 0.16 and front > 0.02 and other > 0.25 for over, far, front, other in r.values()), r


def test_nobody_hugs_the_empty_side():
    """«pwxhome»: a su madre se le había escrito el hijo al lado contrario."""
    bad = []
    for p in PLACES.values():
        A = [q for q in p["props"] if q[0] == "actor" and len(q) > 4]
        for a in A:
            for s in [a[4], *a[4].get("seq", [])]:
                if "pair" not in s or not {str(v.get("pose")) for v in [s, *a[4].get("seq", [])]} & {"hug", "kiss", "whisper", "handshake", "high_five"}:
                    continue
                side = [(b[1] - a[1]) * s["pair"] for b in A if b is not a and abs(b[2] - a[2]) < 0.7 and abs(b[1] - a[1]) < 1.3]
                if side and max(side) < 0:
                    bad.append((p["name"], a[4].get("who")))
    assert not bad, bad


def test_the_phone_you_show_faces_the_viewer():
    """«eldoc»: el móvil, de canto y apuntando a la doctora, parecía un mando a distancia."""
    if "eldoc" not in PLACES:
        return
    r = rig(SETUP + """const { b } = site("eldoc"); for (let i = 0; i <= 27; i += 1) at(b, i / 30); let o = null; who(b, "hero").traverse((q) => { if (q.userData.propName === "smartphone" && q.visible) o = q; }); const e = o.matrixWorld.elements, l = Math.hypot(e[4], e[5], e[6]); out.up = e[5] / l;""")
    assert r["up"] > 0.9, r


def test_who_rides_shows_his_shoulders():
    """Una cabeza redonda posada en el salpicadero: 60 de los 75 que van en un vehículo. Suben, o encogen algo todos los de dentro si no caben, y el tamaño no encoge también el salto del autobús."""
    names = [n for n in ("ytway", "pktow", "ffdriver", "fffine", "ffbus", "nktaxi", "xcpick", "tqsleep", "zgcop") if n in PLACES]
    r = rig(SETUP + f"""const RC = new THREE.Raycaster(); for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), v = Vw.VIEW.at[0], eye = new THREE.Vector3(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry)); at(b, 0.3); const all = Si.things(b.s), L = [];
        b.s.children.filter((g) => g.userData.asomado).forEach((g) => {{ let h = null; g.traverse((o) => {{ if (o.userData.head) h = o; }}); const s = h.getWorldScale(new THREE.Vector3()).x, c = h.localToWorld(new THREE.Vector3(0, 0.26, 0)), chin = c.y - 0.31 * s; let y = chin + 0.18 * s; for (; y > chin - 0.4 * s; y -= 0.01) {{ const d = new THREE.Vector3(c.x, y, c.z).sub(eye), l = d.length(); RC.set(eye, d.divideScalar(l)); RC.far = l - 0.16 * s; if (RC.intersectObjects(all, false).length) break; }} L.push([+((chin - y) / s).toFixed(2), g.userData.asomado[1]]); }}); out[n] = L; }}
      const {{ b }} = site("ffbus"), Y = (u) => {{ at(b, u); let h = null; b.s.children.find((g) => g.userData.asomado).traverse((o) => {{ if (o.userData.head) h = o; }}); return h.getWorldPosition(new THREE.Vector3()).y; }}; out.jump = Y(1.6) - Y(0);""")
    jump = r.pop("jump")
    assert sum(1 for L in r.values() if L) >= len(names) - 1 and all(-0.03 < seen < 0.26 and k >= 0.84 for L in r.values() for seen, k in L), r
    every = [seen for L in r.values() for seen, _ in L]
    assert sum(every) / len(every) > 0.1, every   # el techo del autobús es bajo y al conductor, con la gorra, le falta un dedo
    assert abs(jump - 2.5) < 0.12, jump   # sube lo mismo que el autobús


SEATED = """const seat = (n) => { const { b } = site(n); at(b, 0.9); Si.seatThem(b.s, [0.1, 0.4, 0.7, 1, 1.3, 1.6, 1.9], (u) => at(b, u)); at(b, 0.9); const L = []; b.s.traverse((o) => { if (o.userData.celActor && (o.userData.seatedNow ?? 0) > 0.5) { let foot = 9; o.userData.legs.forEach((l) => { foot = Math.min(foot, new THREE.Box3().setFromObject(l.knee).min.y); }); L.push([o.userData.who, o.userData.sit?.out ?? null, +foot.toFixed(2)]); } }); return { b, L }; };"""


def test_who_sits_far_back_comes_to_the_edge():
    """«Got the ring»: Earl y su novia en el sofá con las suelas en la cámara. Lo que tenían a la altura de los pies era el propio cojín."""
    names = [n for n in ("xxbp", "ndcasual", "ndfist", "xuas") if n in PLACES]
    r = rig(SETUP + SEATED + f"""for (const n of {json.dumps(names)}) out[n] = seat(n).L;""")
    assert r and all(L and all(stretched == 0 and foot < 0.1 for _, stretched, foot in L) for L in r.values()), r


def test_a_blanket_on_the_lap_is_not_the_seat():
    """«The cat sat on me»: una cúpula con dos óvalos, y él sentado encima de ella con las piernas tiesas."""
    names = [n for n in ("ctxlaw", "ctxfire", "twnine", "twask") if n in PLACES]
    r = rig(SETUP + SEATED + f"""for (const n of {json.dumps(names)}) {{ const {{ b, L }} = seat(n), m = b.s.children.find((o) => o.userData.pieza === "blanket"), B = new THREE.Box3().setFromObject(m); out[n] = [!!m.userData.lap, B.min.y, B.max.y, L.map((q) => q[1])]; }}""")
    assert r and all(lap and 0.03 < low < 0.22 and 0.36 < top < 0.62 and set(legs) <= {0} for lap, low, top, legs in r.values()), r
