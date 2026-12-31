"""31-12-2026 (Luis: «hay que seguir mejorando los gráficos, escenarios y personajes y cómo se ven los vídeos»): los personajes de cerca. La ropa se arruga (`Creases.ts`), la muñeca sale de la manga sin escalón ni corte, los bajos y
las faldas caen por fuera de las piernas (`Skirt.ts`), el brazo lleva su línea delante del cuerpo (`Cel.ts`), los actores puestos a mano son del reparto y no figurantes, y la mano va con su figura (`Body.ts`)."""
import json
import math
import re

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, SRC, rig
from cutaway.tests.test_fumado_borracho_28dic import BODY, M, _node, needs_node

MORE = M + ' export { creaseTone } from "./Creases"; export { bladeGeo } from "./Garden"; export { chinBeard } from "./HeadBits"; export * as LI from "./Limbs"; export * as SK from "./Skirt"; export * as GE from "./Gestures"; export * as CLR from "./Clear"; export { poolAt } from "./Paint"; export { fanDepth } from "./Atmos";'
UP = """setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const FAM = (w) => quien((k) => R.buildFamily3D(k, w)), kids = (q, f) => { const L = []; q.e.root.traverse((o) => { if (f(o)) L.push(o); }); return L; }, hands = (q) => q.e.root.userData.arms.map((A) => A.el.children.find((c) => c.userData.handRig)), at = (o) => o.getWorldPosition(V3());
"""


def text(name: str) -> str:
    return (SRC / name).read_text(encoding="utf-8")


# ------------------------------------------------------------------------------------------------ la línea del brazo
def _ids():
    """Las cuentas de `Cel.ts`, leídas de su código."""
    s = text("Cel.ts")
    base, step, levels = map(float, re.search(r"gl_FragColor\.a = ([\d.]+) \+ ([\d.]+) \* floor\( celN \* ([\d.]+) \)", s).groups())
    limb = float(re.search(r"gl_FragColor\.a \+= ([\d.]+) \* float\( CEL_LIMB \)", s).group(1))
    paint, cut = float(re.search(r"#ifdef CEL_PAINT\s+gl_FragColor\.a = ([\d.]+);", s).group(1)), float(re.search(r"if \(i0 > ([\d.]+)\) \{ gl_FragColor = vec4\(0\.\); return; \}", s).group(1))
    return s, base, step, levels, limb, paint, cut


def test_every_part_of_an_arm_survives_the_trip_through_the_image():
    """El número va en el alfa de una imagen de 16 bits, que de 2 a 4 solo tiene pasos de 1/512: cuerpo, mangas y manos de un mismo color no se confunden entre sí, ni con otro color, ni con lo pintado."""
    s, base, step, levels, limb, paint, cut = _ids()
    half = lambda x: round(x * 512) / 512  # noqa: E731
    seen = {}
    for n in range(int(0.46 * levels) + 1):
        for f in range(5):
            v = half(base + step * n + limb * f)
            assert v not in seen and 2 < v < 3, (n, f, v)
            seen[v] = (n, f)
            k = round((v - base) * 512)
            assert (k // 5, k % 5) == (n, f)
    assert max(seen) < cut < paint and "hi - lo < 0.0085" in s and len(seen) > 480


def test_what_gets_a_line_in_front_of_what():
    """La mano (o el otro brazo) delante de lo que sea va perfilada; la manga delante de su propio cuerpo, solo donde despega; la mano con su manga, nada: es la misma pieza."""
    s, *_ = _ids()
    rule = re.search(r"if \(n == floor\(b / 5\.\)\) \{ (.*?) \} \}\n", s, re.S).group(1)
    assert rule == "a -= 5. * n; b -= 5. * n; if (b < 0.5) { if (a < 2.5) { other = false; seam = true; } } else if (abs(a - b - 2.) < 0.5) other = false;"

    def line(a, b):
        a, b = max(a, b), min(a, b)
        if b == 0:
            return "seam" if a in (1, 2) else "line"
        return "same" if abs(a - b - 2) < 0.5 else "line"
    assert [line(0, q) for q in (1, 2, 3, 4)] == ["seam", "seam", "line", "line"]
    assert line(1, 3) == line(2, 4) == "same" and line(1, 2) == line(3, 4) == line(1, 4) == line(2, 3) == "line"
    assert "smoothstep(seam ? 0.0006" in s and "bool slit" in s and "LA CARA DE UN TUBO VISTA CASI DE CANTO" in s


def test_the_actors_of_a_hand_made_place_are_cast_not_extras():
    """Una pieza `actor` lleva la línea y la luz del reparto, con sus mangas y sus manos marcadas; la gente del sitio, las de figurante. Y si la prenda cambia de color, cambian todas sus copias."""
    names = [n for n in ("mjsmile", "hbkyle", "fbwife", "pzeat") if n in PLACES]
    if not names:
        pytest.skip("sin esos sitios")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); R.extrasLook(b.s); const L = [], src = new Map(); b.s.traverse((o) => {{ if (!o.isMesh || Array.isArray(o.material) || !o.visible) return; let act = false, side = 0, hand = false, rigged = false; for (let q = o; q; q = q.parent) {{ if (q.userData.pieza === "actor") act = true; if (q.userData.rig) rigged = true; if (q.userData.armSide && !rigged) side = q.userData.armSide; if ((q.userData.handRig || q.userData.antebrazo) && !rigged) hand = true; }} if (!act || !rigged) return; const d = o.material.defines ?? {{}}; if ("CEL_PAINT" in d || R.OUTSET.has(o.material)) return; L.push([side, hand, "CEL_CAST" in d, "CEL_EXTRA" in d, d.CEL_LIMB ?? null, o.userData.limb ? 1 : 0]); }}); out[n] = L; }}""")
    for n, L in r.items():
        assert L and all(cast and not extra for _, _, cast, extra, _, _ in L), n
        for side, hand, _, _, limb, _ in L:
            assert limb == (None if not side else str((1 if side < 0 else 2) + (2 if hand else 0))), (n, side, hand, limb)
    assert any(limb for L in r.values() for *_, limb, _ in L)


def test_a_garment_that_changes_colour_changes_on_the_sleeves_too():
    r = rig("""const g = new THREE.Group(), body = new THREE.Group(), arm = new THREE.Group(), hand = new THREE.Group(), m = new THREE.MeshToonMaterial({ color: 0x2ecc71 }), skin = new THREE.MeshToonMaterial({ color: 0xf2b88f }); g.userData.rig = {}; arm.userData.armSide = -1; hand.userData.handRig = true; g.add(body); body.add(arm); arm.add(hand);
      const put = (p, q) => { const o = new THREE.Mesh(new THREE.BoxGeometry(), q); p.add(o); return o; }, torso = put(body, m), sleeve = put(arm, m), palm = put(hand, skin), face = put(body, skin); castMaterials(g, new Set()); out.d = [torso, sleeve, palm, face].map((o) => o.material.defines.CEL_LIMB ?? null); m.color.set(0xff0000); out.c = [torso, sleeve].map((o) => o.material.color.getHex()); skin.color.set(0x00ff00); out.s = [palm, face].map((o) => o.material.color.getHex());""")
    assert r["d"] == [None, "1", "3", None] and r["c"] == [0xFF0000] * 2 and r["s"] == [0x00FF00] * 2, r


def test_two_faces_in_the_same_place_look_the_same_way():
    """Una hoja tiene la de delante y la de detrás en el mismo sitio: en el pase de normales ganaba una u otra a ratos y la hoja salía llena de rayitas."""
    s = text("Toon3D.tsx")
    assert "nmat: facing(new THREE.MeshNormalMaterial(" in s and "if ( normal.z < -0.3 ) normal = -normal;" in s
    shader = (SRC.parent / "node_modules/three/src/renderers/shaders/ShaderLib/meshnormal.glsl.js").read_text(encoding="utf-8")
    assert "gl_FragColor = vec4( packNormalToRGB( normal )" in shader          # la línea de Three a la que se engancha


# ------------------------------------------------------------------------------------------------ la ropa se arruga
@needs_node
def test_a_sleeve_creases_when_the_elbow_bends_and_only_then():
    """Nada con el brazo casi recto; al doblar, dos pliegues que nacen en el hueco del codo y crecen. Van pintados (no levantan) y son del color de su prenda, también si se la cambian."""
    d = _node(BODY + UP + """const q = FAM("brother"), A = q.e.root.userData.arms?.[1] ?? (pon(q, {}, 1), q.e.root.userData.arms[1]), tube = A.sh.children.find((o) => o.userData.limb), ink = tube.children.find((o) => o.name === "arrugas"), size = () => { const P = ink.geometry.attributes.position; let w = 0; for (let i = 0; i < P.count; i += 2) w = Math.max(w, Math.hypot(P.getX(i) - P.getX(i + 1), P.getY(i) - P.getY(i + 1), P.getZ(i) - P.getZ(i + 1))); return w; };
      const W = [0, 25, 45, 70, 100].map((g) => { A.el.rotation.set((-g * Math.PI) / 180, 0, 0); q.e.root.updateMatrixWorld(true); return size(); }), c0 = ink.material.color.getHex(), low = ink.material.depthWrite; const mat = tube.material.clone(); mat.color.set(0xffffff); tube.material = mat; q.e.root.updateMatrixWorld(true);
      console.log(JSON.stringify({ W, c0, c1: ink.material.color.getHex(), low, paint: "CEL_PAINT" in ink.material.defines, order: ink.renderOrder }));""", MORE)
    assert d["W"][0] < 1e-4 and d["W"][1] < 1e-4 and 0.001 < d["W"][2] < d["W"][3] <= d["W"][4] + 1e-6 and d["W"][4] > 0.006, d
    assert d["c0"] != d["c1"] and d["low"] is False and d["paint"] and d["order"] == 1, d


@needs_node
def test_the_crease_is_drawn_in_ink_dark_on_light_and_light_on_dark():
    d = _node(BODY + """const L = (h) => { const c = new THREE.Color(h), o = { h: 0, s: 0, l: 0 }; c.getHSL(o, THREE.SRGBColorSpace); return o.l; }, f = (h) => { const o = new THREE.Color(); MOD.creaseTone(new THREE.Color(h), o); return [L(h), L("#" + o.getHexString(THREE.SRGBColorSpace))]; }; console.log(JSON.stringify([0xffffff, 0xc8282e, 0x2ecc71, 0x1d1d22].map(f)));""", MORE)
    for base, ink in d[:3]:
        assert ink < 0.36 * base, d
    assert d[3][1] > d[3][0] + 0.1, d


@needs_node
def test_the_wrist_reaches_the_hand_however_long_the_arm():
    """Con los brazos cruzados el antebrazo se estira: el tubo se quedaba corto y entre él y la mano se veía la camisa. Y al salir de la manga, la muñeca mide lo que la mano."""
    d = _node(BODY + UP + """const OUT = []; for (const [w, q] of [["earl", EARL()], ["mom", FAM("mom")], ["rocco", ROCCO()]]) { pon(q, {}, 1); const A = q.e.root.userData.arms[1], h = hands(q)[1], y0 = h.position.y, tubes = A.sh.children.filter((o) => o.userData.limb), last = tubes[tubes.length - 1]; for (const k of [1, 1.3, 1.6]) { h.position.y = y0 * k; q.e.root.updateMatrixWorld(true); const P = last.geometry.attributes.position, T = at(h); let near = 9; for (let i = 0; i < P.count; i++) near = Math.min(near, last.localToWorld(V3(P.getX(i), P.getY(i), P.getZ(i))).distanceTo(T)); OUT.push([w, k, near / q.e.root.scale.x]); } h.position.y = y0; } console.log(JSON.stringify(OUT));""", MORE)
    assert len(d) == 9 and all(near < 0.081 for _, _, near in d), d


# ------------------------------------------------------------------------------------------------ bajos y faldas
FALDA = """const dentro = (q, P, t) => { pon(q, P, t); let F = null; q.e.root.traverse((o) => { if (o.userData.skirt) F = o; }); const rc = new THREE.Raycaster(), I = F.matrixWorld.clone().invert(), W = (v) => F.localToWorld(v.clone()), V = F.geometry.attributes.position, hem = []; for (let i = 320; i < 360; i++) hem.push([Math.atan2(V.getX(i), V.getZ(i)), V.getY(i)]);
  const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); let bad = -9; for (const L of q.e.root.userData.legs) { const T = -L.knee.position.y; for (const v of [0.3, 0.55, 0.8, 0.97]) for (const a of [-60, -30, 0, 30, 60]) { const p = V3(0.06 * Math.sin((a * Math.PI) / 180), -v * T, 0.06 * Math.cos((a * Math.PI) / 180)); L.hip.localToWorld(p).applyMatrix4(I);
    const r = Math.hypot(p.x, p.z), g = Math.atan2(p.x, p.z), low = Math.max(-9, ...hem.filter(([b]) => turn(b, g) < 0.3).map(([, y]) => y)); if (r < 0.03 || p.y > 0.05 || p.y < low + 0.012) continue; const f = V3(p.x / r, 0, p.z / r), A = V3(f.x * 2, p.y, f.z * 2), B = V3(0, p.y, 0); rc.set(W(A), W(B).sub(W(A)).normalize()); const h = rc.intersectObject(F, false)[0]; seen++; bad = Math.max(bad, h ? r - h.point.clone().applyMatrix4(I).dot(f) : 9); } } return bad; }; let seen = 0;
"""


@needs_node
def test_no_leg_comes_through_the_skirt_whatever_she_does():
    """Al doblar las rodillas o correr, la rodilla salía por un roto en mitad de la falda."""
    d = _node(BODY + UP + FALDA + """const OUT = {}; for (const w of ["mom", "girlfriend"]) { const q = FAM(w); for (const [pose, mood] of [["talk", "angry"], ["run", "scared"], ["tiptoe", "smug"], ["walk", "happy"], ["jump", "happy"], ["kick", "angry"], ["dance", "happy"], ["stand", "neutral"]]) { let m = -9; for (let i = 0; i < 24; i++) m = Math.max(m, dentro(q, { pose, mood }, 0.7 + i * 0.19)); OUT[w + "/" + pose] = +m.toFixed(3); } } console.log(JSON.stringify([OUT, seen]));""", MORE)
    d, seen = d
    assert len(d) == 16 and seen > 3000 and all(v < 0.004 for v in d.values()), (d, seen)


@needs_node
def test_a_skirt_keeps_its_length():
    """Es tela, no goma: cada columna mide lo mismo con la pierna en alto que de pie (el bajo sube por el lado de la rodilla)."""
    d = _node(BODY + UP + """const q = FAM("mom"), len = () => { let F; q.e.root.traverse((o) => { if (o.userData.skirt) F = o; }); const P = F.geometry.attributes.position, N = 40, L = []; for (let i = 0; i < N; i++) { let s = 0; for (let j = 1; j <= 8; j++) { const a = ((j - 1) * N + i), b = j * N + i; s += Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)); } L.push(s); } return [Math.min(...L), Math.max(...L)]; };
      pon(q, {}, 1); const rest = len(), OUT = []; for (let i = 0; i < 20; i++) { pon(q, { pose: "run", mood: "scared" }, 0.7 + i * 0.11); OUT.push(len()); } console.log(JSON.stringify([rest, Math.min(...OUT.map((v) => v[0])), Math.max(...OUT.map((v) => v[1]))]));""", MORE)
    (lo, hi), least, most = d
    assert least > 0.86 * lo and most < 1.3 * hi, d


@needs_node
def test_the_cloth_is_fitted_after_the_last_one_who_moves_the_legs():
    """El baile o el pasito del borracho mueven las piernas después de la pose: la tela se vuelve a mirar al ir a pintar."""
    d = _node(BODY + UP + """const OUT = []; for (const w of ["mom", "brother"]) { const q = FAM(w); pon(q, {}, 1); const T = q.e.root.userData.arms[0].sh.parent, cloth = kids(q, (o) => o.isMesh && o.parent === T && o.updateMatrixWorld !== THREE.Object3D.prototype.updateMatrixWorld && o.name !== "arrugas" && !o.userData.limb), sum = () => cloth.map((o) => { const P = o.geometry.attributes.position; let s = 0; for (let i = 0; i < P.count; i++) s += P.getZ(i); return s; }), a = sum(); q.e.root.updateMatrixWorld(true); const same = sum(); q.e.root.userData.legs[0].hip.rotation.x -= 0.7; q.e.root.updateMatrixWorld(true); const b = sum(); OUT.push([cloth.length, Math.max(...a.map((v, i) => Math.abs(v - same[i]))), Math.max(...a.map((v, i) => Math.abs(v - b[i])))]); } console.log(JSON.stringify(OUT));""", MORE)
    for n, still, moved in d:
        assert n >= 1 and still < 1e-6 and moved > 0.05, d


def test_no_trousers_in_front_of_the_hem_of_a_hoodie():
    """Echado hacia un lado, bailando o de pie: de fuera adentro, a la altura de la goma, lo primero que se encuentra es la sudadera (en verde, amarillo o morado), nunca el pantalón."""
    names = [n for n in ("ghend", "wbbeard", "hbkyle", "fbwife", "pzeat") if n in PLACES]
    if not names:
        pytest.skip("sin esos sitios")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), L = []; b.s.traverse((o) => {{ if (o.userData.celActor && o.userData.rig) L.push(o); }}); const bad = []; let seen = 0; for (const t of [0.7, 1, 1.6, 2.3]) {{ Object.assign(BEAT, {{ bt: t, on: false, marks: [], open: 0 }}); b.ups.forEach((f) => f(t)); b.s.updateMatrixWorld(true); for (const a of L) {{ const q = a.userData.rig, T = q.torso, rubber = T.children.find((o) => o.isMesh && o.geometry.type === "CylinderGeometry" && Math.abs(o.position.y + 0.005) < 1e-6 && o.geometry.parameters.height === 0.06); if (!rubber || q.L.hip.quaternion.w < 0.9 || q.R.hip.quaternion.w < 0.9) continue; let pants; q.L.hip.traverse((o) => {{ if (!pants && o.userData.limb) pants = o.material.color.getHex(); }}); const rc = new THREE.Raycaster();
      for (const y of [0.075, 0.05, 0.02, -0.02]) for (let g = -88; g <= 90; g += 10) {{ /* nunca justo por una costura: el rayo se cuela entre dos caras */ const f = (g * Math.PI) / 180, d = new THREE.Vector3(Math.sin(f), 0, Math.cos(f)); rc.set(T.localToWorld(new THREE.Vector3(0, y, 0).addScaledVector(d, 0.5)), d.clone().negate().transformDirection(T.matrixWorld)); const h = rc.intersectObject(a, true).find((v) => {{ for (let p = v.object; p; p = p.parent) if (!p.visible || p.userData.armSide) return false; return v.object.material.colorWrite !== false && v.object.name !== "arrugas"; }}); if (!h) continue; seen++; if (h.object.material.color.getHex() === pants) bad.push([t, y, g]); }} }} }} out[n] = [seen, bad.slice(0, 5)]; }}""")
    assert sum(s for s, _ in r.values()) > 300 and not any(b for _, b in r.values()), r


@needs_node
def test_nothing_sticks_out_of_the_back_of_his_shirt():
    """De espaldas, el cinturón de Earl asomaba por en medio de la camisa como una etiqueta marrón."""
    d = _node(BODY + UP + """const q = EARL(); pon(q, {}, 1); const T = q.e.root.userData.arms[0].sh.parent, rc = new THREE.Raycaster(), OUT = new Set(); for (const y of [-0.03, 0, 0.03, 0.06]) for (let g = 140; g <= 220; g += 5) { const f = (g * Math.PI) / 180, v = V3(Math.sin(f), 0, Math.cos(f)); rc.set(T.localToWorld(V3(0, y, 0).addScaledVector(v, 0.6)), v.clone().negate().transformDirection(T.matrixWorld)); const h = rc.intersectObject(q.e.root, true).find((x) => { for (let p = x.object; p; p = p.parent) if (!p.visible || p.userData.armSide) return false; return x.object.name !== "arrugas"; }); if (h) OUT.add((Array.isArray(h.object.material) ? h.object.material[0] : h.object.material).color.getHexString()); } console.log(JSON.stringify([...OUT]));""", MORE)
    assert d and "5a3a1a" not in d, d


# ------------------------------------------------------------------------------------------------ la mano, la de su figura
@needs_node
def test_the_fingers_go_with_the_pose_that_is_being_held():
    """Con los brazos cruzados se le estiraba un índice, y al descruzarlos le quedaba la manita encogida de cuando iba escondida: los dedos iban con el reloj y el brazo, con la pose sostenida."""
    d = _node(BODY + UP + """const OUT = []; for (const [w, q] of [["earl", EARL()], ["mom", FAM("mom")]]) for (let i = 0; i < 130; i++) { const t = 0.6 + i / 30; pon(q, { pose: "cross_arms", mood: "angry", hold: 0, nth: 0, vs: 0 }, t); const T = q.e.root.userData.arms[0].sh.parent, H = hands(q), P = H.map((h) => T.worldToLocal(at(h))); OUT.push([w, +t.toFixed(2), P[0].x, P[1].x, H[1].userData.pin?.to, H[0].scale.x]); } console.log(JSON.stringify(OUT));""", MORE)
    big = max(v[5] for v in d)
    for who, t, left, right, grip, scale in d:
        if grip == "one":
            assert abs(right) < 0.1, (who, t, right)                          # el dedo que da golpecitos en la muñeca, solo cuando la mano está en la muñeca
        if scale < 0.5 * big:
            assert left > 0.1, (who, t, left)                                 # la mano encogida, solo cuando va metida debajo del otro brazo


@needs_node
def test_hush_is_a_finger_on_the_lips():
    """Por debajo de la barbilla, o con el dorso por delante y el dedo saliendo del centro del puño, se leía como un insulto. La yema, entre la boca (0,12) y los ojos (0,3); el dedo, de pie y en la orilla:
    el resto de la mano queda a un solo lado; y la palma, hacia el público."""
    d = _node(BODY + UP + """const OUT = []; for (const [w, q] of [["earl", EARL()], ["rocco", ROCCO()], ...["girlfriend", "mom", "brother", "grandma", "dad"].map((v) => [v, FAM(v)])]) { pon(q, { pose: "shush", mood: "angry" }, 1.4); MOD.CLR.clearArms(q.e.root); MOD.CLR.lastArms(q.e.root); q.e.root.updateMatrixWorld(true);
      const h = hands(q)[1], g = h.isMesh ? h : h.children.find((o) => o.isMesh), P = g.geometry.attributes.position, L = []; for (let i = 0; i < P.count; i++) L.push(q.H.worldToLocal(g.localToWorld(V3(P.getX(i), P.getY(i), P.getZ(i))))); const top = L.reduce((a, b) => (b.y > a.y ? b : a)), mid = L.filter((p) => Math.abs(p.y - top.y + 0.06) < 0.02), fist = L.filter((p) => p.y < top.y - 0.12 && p.y > top.y - 0.2), avg = (A, k) => A.reduce((a, b) => a + b[k], 0) / A.length, X = fist.map((p) => p.x);
      const n = V3(0, 0, -1).transformDirection(g.matrixWorld).transformDirection(q.H.matrixWorld.clone().invert()); OUT.push([w, top.x, top.y, top.z, avg(mid, "x") - top.x, top.x - Math.min(...X), Math.max(...X) - top.x, n.z]); } console.log(JSON.stringify(OUT));""", MORE)
    for who, x, y, z, lean, near, far, palm in d:
        assert abs(x) < 0.05 and 0.2 < y < 0.3 and z > 0.33, d
        assert abs(lean) < 0.03 and near < 0.055 and far > 0.075 and palm > 0.4, d


# ------------------------------------------------------------------------------------------------ pelo, hojas, suelo y entrada
@needs_node
def test_the_beard_has_no_edge_that_would_draw_a_line():
    """Donde la patilla sube, con cuarenta columnas las caras se torcían (aristas hundidas hasta 7,5 mm): rayitas de tinta a lo largo de la barba de Earl."""
    d = _node(BODY + UP + """const g = MOD.chinBeard(0.3), P = g.attributes.position, I = g.index.array, E = new Map(), A = V3(), B = V3(), C = V3(), v = (i) => V3(P.getX(i), P.getY(i), P.getZ(i)); let deep = 0; for (let t = 0; t < I.length; t += 3) { const T = [I[t], I[t + 1], I[t + 2]]; for (let e = 0; e < 3; e++) { const a = T[e], b = T[(e + 1) % 3], c = T[(e + 2) % 3], k = Math.min(a, b) + "|" + Math.max(a, b); if (!E.has(k)) { E.set(k, [T, c]); continue; } const [Q] = E.get(k); A.copy(v(Q[0])); B.copy(v(Q[1])).sub(A); C.copy(v(Q[2])).sub(A); const n = B.cross(C); if (n.lengthSq() < 1e-14) continue; n.normalize(); if (n.dot(A) < 0) n.negate(); deep = Math.max(deep, n.dot(v(c).sub(A))); } } console.log(JSON.stringify([deep, P.count]));""", MORE)
    assert d[0] < 0.0026 and d[1] < 5000, d


def test_a_rug_stays_behind_the_people():
    """Zigzags crema y naranja sobre morado, a los pies de los personajes: el dibujo se queda, con la mitad de contraste."""
    r = rig("""const L = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, far = (a, b) => Math.hypot(...L(a).map((v, i) => v - L(b)[i])), sat = (h) => Math.max(...L(h)) - Math.min(...L(h)); out.q = [["#7a3a5a", "#f0dcb4", "#d8625a"], ["#54448a", "#f0e2d0", "#ee8f5c"], ["#2f5f8a", "#f2e6c8", "#e0a03a"]].map((p) => { const q = calmRug(p, 0x8a5a34); return [far(q[0], q[1]) / far(p[0], p[1]), far(q[0], q[2]) / far(p[0], p[2]), sat(q[2]) / sat(p[2]), far(q[0], q[1])]; });""")
    for a, b, c, left in r["q"]:
        assert a < 0.55 and b < 0.62 and c < 0.8 and left > 40, r


def test_the_house_number_is_not_hidden_by_the_open_door():
    r = rig("""const k = new R.Kit(), at = (open) => { const g = k.group(0, 0, 0); Ft.houseFront(k, g, { W: 5.4, H: 3.3, c: 0x9fc0d6, door: 0xc8414a, dx: 0.75, wx: -1.25, number: 40, lamp: -0.11, open }); const P = []; g.traverse((o) => { if (o.isGroup && o !== g && o.position.y > 1.7 && o.position.y < 2.4 && Math.abs(o.position.z - 0.03) < 1e-6) P.push(o.position.x); }); return P; }; out.shut = at(false); out.open = at(true);""")
    assert any(abs(x + 0.11) < 0.01 for x in r["shut"]) and any(x > 1.4 for x in r["open"]) and not any(abs(x + 0.11) < 0.01 for x in r["open"]), r


def test_marks_on_the_ground_have_no_outline():
    """A dos dedos del suelo, la grieta del asfalto y las ondas de la arena salían perfiladas: parecían un garabato."""
    s = text("Turf.ts")
    assert "const m = soft(k.mesh(geo, c, x, y, z, 0, root) as THREE.Mesh);" in s and "softMaterial" in s


def test_a_fork_does_not_leave_a_scar_on_the_face():
    """La sombra del reparto sobre sí mismo la hacen el brazo, la gorra o la tarta; no un mango ni un botón."""
    r = rig("""const m = (g, u = {}) => { const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); Object.assign(o.userData, u); o.updateMatrixWorld(true); return tiny(o); }; out.t = [m(new THREE.CylinderGeometry(0.012, 0.012, 0.6)), m(new THREE.SphereGeometry(0.02)), m(new THREE.BoxGeometry(0.02, 0.5, 0.03)), m(new THREE.CylinderGeometry(0.01, 0.01, 0.4), { limb: true }), m(new THREE.BoxGeometry(0.3, 0.02, 0.2)), m(new THREE.SphereGeometry(0.08))];""")
    assert r["t"] == [True, True, True, False, False, False], r


def test_the_dots_of_his_pajamas_are_sewn_to_the_sleeve():
    """Al doblar el brazo la tela se mueve, y los lunares se quedaban en el aire."""
    names = [n for n in ("elbuzz", "elbed", "avcart", "avpeas") if n in PLACES]
    if not names:
        pytest.skip("sin esos sitios")
    r = rig(f"""for (const n of {json.dumps(names[:2])}) {{ const {{ b }} = site(n), P = new THREE.Vector3(), T = new THREE.Triangle(), C = new THREE.Vector3(); let far = 0, seen = 0; for (const t of [0.4, 0.9, 1.6, 2.4]) {{ Object.assign(BEAT, {{ bt: t, on: false, marks: [], open: 0 }}); b.ups.forEach((f) => f(t)); b.s.updateMatrixWorld(true); b.s.traverse((o) => {{ if (!o.isMesh || o.geometry.type !== "CircleGeometry" || !o.parent.userData.limb) return; const A = o.parent.geometry.attributes.position, I = o.parent.geometry.index.array; let near = 9; for (let i = 0; i < I.length; i += 3) {{ T.a.fromBufferAttribute(A, I[i]); T.b.fromBufferAttribute(A, I[i + 1]); T.c.fromBufferAttribute(A, I[i + 2]); const d = T.closestPointToPoint(o.position, C).distanceTo(o.position); if (d < near) near = d; }} far = Math.max(far, near); seen++; }}); }} out[n] = [far, seen]; }}""")
    assert all(seen > 20 and far < 0.009 for far, seen in r.values()), r


def test_the_name_on_the_freezer_fits_its_band():
    if "avpeas" not in PLACES:
        pytest.skip("sin ese sitio")
    r = rig("""const { b } = site("avpeas"), rc = new THREE.Raycaster(), f = kin(b, "pea_freezer")[0], q = box(f); out.c = [0.565, 0.59, 0.62, 0.65, 0.675].flatMap((y) => [-0.9, 0, 0.9].map((x) => { rc.set(new THREE.Vector3(f.position.x + x, f.position.y + y, q.max.z + 1), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(f, true).find((v) => !v.object.material.map); return h.object.material.color.getHexString(); }));""")
    assert set(r["c"]) == {"2f86d8"}, r


# ------------------------------------------------------------------------------------------------ de noche, bajo una farola
def test_the_beam_of_a_lamp_never_cuts_anybody():
    """El haz era la pared de delante de un cono: a quien estaba debajo le lavaba media cara y le dejaba un parche azul en la falda. Se dibuja donde siempre, pero a la profundidad del poste (y, por delante de él, a ras de suelo)."""
    s = text("Atmos.ts")
    cone = s[s.index("function lampCone"):s.index("function save(")]
    assert 'replace("#include <project_vertex>", fanDepth(y0))' in cone and "customProgramCacheKey" in cone
    assert int(re.search(r"CylinderGeometry\(i \? [\d.]+ : [\d.]+, f\.r \* q, f\.y, 40, (\d+), true\)", cone).group(1)) >= 16   # la profundidad cambia a lo alto: con un solo tramo no doblaría al llegar al suelo


@needs_node
def test_the_depth_of_the_beam_is_the_lamp_or_the_ground():
    """Las cuentas del sombreador, hechas aquí con las mismas líneas: de lo que se ve por encima del pie de la farola, la del poste; por debajo, la del suelo; y nunca más cerca que la pared del cono."""
    d = _node(BODY + """const src = MOD.fanDepth(-1.9), a = src.slice(src.indexOf("float a"), src.indexOf("vec4 q")); const js = a.split("float ").join("let ").replace("- dot( c.xz, n ) / a", "-(c.x * n.x + c.z * n.z) / a").replace("dot( d.xz, n )", "(d.x * n.x + d.z * n.z)").split("min(").join("Math.min("); const f = new Function("c", "d", "n", js + " return t;");
      const c = V3(0.3, -0.7, 5.5), OUT = []; for (let i = 0; i <= 24; i++) { const v = i / 24, r = 0.16 + (2.3 - 0.16) * (1 - v), p = V3(0, -1.92 + 3.86 * v, r), D = p.clone().sub(c), l = Math.hypot(c.x, c.z), t = f(c, D, { x: c.x / l, z: c.z / l }), q = c.clone().addScaledVector(D, Math.max(t, 0.02)); OUT.push([v, t, q.y, (q.x * c.x + q.z * c.z) / l]); } console.log(JSON.stringify(OUT));""", MORE)
    for v, t, y, z in d:
        assert t > 0.98, d
        assert abs(z) < 1e-3 and y > -1.901 or abs(y + 1.9) < 1e-3 and z > -1e-3, d


@needs_node
def test_who_stands_under_a_street_lamp_gets_its_light():
    """La piel salía gris malva hasta en medio del charco. Dentro, el tono entero; fuera, nada; la luz de un escaparate, algo más floja."""
    d = _node(BODY + """const L = [new THREE.Vector4(1, 0, -1, 2.4)], W = [new THREE.Vector4(0, 0, 0, -2)]; console.log(JSON.stringify([MOD.poolAt(L, 1, -1), MOD.poolAt(L, 1, 1), MOD.poolAt(L, 1, 1.8), MOD.poolAt(L, 1, 2.6), MOD.poolAt(W, 0, 0), MOD.poolAt([new THREE.Vector4(0, 0, 0, 0)], 0, 0), MOD.poolAt([], 0, 0)]));""", MORE)
    assert d[0] == 1 and d[1] == 1 and 0.1 < d[2] < 0.9 and d[3] == 0 and d[4] == 0.85 and d[5] == 0 and d[6] == 0, d
    toon, cel = text("Toon3D.tsx"), text("Cel.ts")
    assert toon.index("screenGlow(has(") < toon.index("poolGlow(Math.max(MOONLIT, poolAt(nightLamps(b.s, dark, true), castX, castZ)))")   # detrás: `screenGlow` pone los valores de cada fotograma
    r, g, b = map(float, re.search(r"WARM = new THREE\.Vector3\(([\d.]+), ([\d.]+), ([\d.]+)\)", cel).groups())
    assert r > g > b and 1.1 < r < 1.4 and 0.6 < b < 0.9


@needs_node
def test_a_wrist_can_lean_sideways_without_changing_the_hand():
    """`turn`: la muñeca, ladeada en el plano de la palma. El dedo gira lo pedido y sigue midiendo lo mismo."""
    d = _node(BODY + """const L = MOD.LI, h = L.cartoonHand({ mesh: (g) => new THREE.Mesh(g) }, new THREE.Group(), 0, 0, 1, true), P = h.geometry.attributes.position, tip = () => { let b = V3(), m = 0; for (let i = 0; i < P.count; i++) { const v = V3(P.getX(i), P.getY(i) - 0.036, P.getZ(i)); if (v.length() > m) { m = v.length(); b = v; } } return [b.x, b.y, b.z, m]; }; const OUT = []; for (const turn of [0, 0.6, -1.2]) { L.HANDS.get(h).pose({ to: "one", turn }); OUT.push(tip()); } L.HANDS.get(h).pose({ to: "one" }); OUT.push(tip()); console.log(JSON.stringify(OUT));""", MORE)
    ang = [math.atan2(x, -y) for x, y, _, _ in d]
    assert abs(abs(ang[1] - ang[0]) - 0.6) < 0.02 and abs(abs(ang[2] - ang[0]) - 1.2) < 0.02 and (ang[1] - ang[0]) * (ang[2] - ang[0]) < 0, (ang, d)
    assert max(q[3] for q in d) - min(q[3] for q in d) < 1e-3 and abs(ang[3] - ang[0]) < 1e-6, d
