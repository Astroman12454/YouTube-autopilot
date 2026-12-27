"""PANTALLA LIMPIA Y FONDO DE SERIE (26-12-2026, 17:59; Luis: «que se vea como si fuera una serie de dibujos animados… que se vean tan limpias… que parezca que está hecho por un estudio»).

El titular repetía el subtítulo y tapaba el decorado, los personajes salían pequeños, los suelos llevaban grietas, manchas y gravilla, las sombras de la gente parecían charcos, el fondo
gritaba tanto como la ropa y la cámara daba vueltas alrededor de todo, como en un videojuego. `clean_frame` es norma del humor 3D (validate.hook_upgrades)."""
import json

from cutaway.engine import validate as V
from cutaway.engine.reading import title_adds

from .test_grupos_25dic import SRC, _node, needs_node

EXTRA = 'export * as TI from "./Tidy"; export * as BO from "./Body"; export * as RI from "./Rides"; export * as FR from "./Framing"; export * as FO from "./Fore"; export * as GR from "./Ground";'
CLEAN = 'setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]); '


def src(n: str) -> str:
    return (SRC / n).read_text(encoding="utf-8")


def test_es_norma_del_humor():
    ep = {"format": "humor", "scenes": [{"visual": {"kind": "info", "bg": "toon_living", "beats": [{}]}}]}
    assert "clean_frame" in V.hook_upgrades(ep) and "clean_frame" not in V.hook_upgrades({"format": "case", "scenes": []})
    assert "clean_frame" in V.SPEC["upgrades"] and '"clean_frame"' in src("upgrades.ts")
    bank = json.loads((SRC.parents[1] / "experiments.json").read_text(encoding="utf-8"))["dims"]["upgrade"]["options"]
    assert bank["clean_frame"]["ready"] is False   # norma: no se elige como experimento


def test_el_titular_solo_cuando_dice_algo_que_no_se_oye():
    assert not title_adds({"head": "HE'S RETURNING", "hi": "A GRILL"}, "He's returning a grill.")
    assert not title_adds({"head": "IT'S FROM", "hi": "2009"}, "It's from two thousand nine.")   # la cifra se oye
    assert not title_adds({"head": "WAITED", "hi": "9 HOURS"}, "They wait for nine hours.")   # la misma palabra en otro tiempo
    assert not title_adds({"head": "SPEECH TIME"}, "Never take the microphone during speeches.")   # una sola palabra nueva no basta
    assert title_adds({"head": "FORBIDDEN", "hi": "SNACK"}, "Rocco ate a glowing mushroom on a mountain trail.")
    assert title_adds({"head": "ACT", "hi": "NORMAL"}, "It was just a mistake, sir.") and not title_adds({}, "Hello.")
    t = (SRC.parents[1] / "engine" / "timeline.py").read_text(encoding="utf-8")
    assert 'b["_adds"] = True' in t and 'ep["scenes"][max(0, i - 1):i + 1]' in t
    i = src("InfoScene.tsx")
    assert 'typeof o.title === "boolean" ? o.title : (opener && at < HOOK_S) || !!o._adds' in i and "<TagChip text={chip}" in i


@needs_node
def test_cada_letrero_entero_en_su_plano():
    """El que se corta se corre lo justo (con la pizarra a la que va pegado), el que apenas asoma no sale, y al empezar el siguiente fotograma todo vuelve a su sitio."""
    d = _node(CLEAN + """const { TI } = MOD, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 8); c.lookAt(0, 1.6, 0); c.updateMatrixWorld();
const mk = (x, w, h, z, kind) => { const g = new THREE.Group(); g.position.set(x, 2, z); g.userData[kind] = true; g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshBasicMaterial())); s.add(g); return g; }, board = mk(1.0, 2.2, 0.8, -1, "wallSign"), sign = mk(1.0, 1.9, 0.5, -0.95, "placeSign"), far = mk(-1.75, 1.2, 0.5, -1, "wallSign"); s.updateMatrixWorld(true);
const box = (o) => { const b = new THREE.Box3().setFromObject(o), u = (x) => new THREE.Vector3(x, 2, b.max.z).project(c).x; return [u(b.min.x), u(b.max.x)]; }, before = box(board), x0 = [board.position.x, sign.position.x];
TI.wholeSigns(s, c); const a = { before, board: box(board), sign: box(sign), far: far.visible, moved: [board.position.x - x0[0], sign.position.x - x0[1]] }; TI.homeSigns(s); far.visible = true; const home = [board.position.x, sign.position.x]; TI.wholeSigns(s, c); a.same = [board.position.x - x0[0] === a.moved[0], home[0] === x0[0] && home[1] === x0[1]];
TI.homeSigns(s); s.userData.wallWins = [0]; TI.wholeSigns(s, c); a.window = board.position.x - x0[0]; console.log(JSON.stringify(a));""", EXTRA)
    assert d["before"][1] > 1 and -0.96 <= d["board"][0] and d["board"][1] <= 0.96 and d["far"] is False
    assert abs(d["moved"][0] - d["moved"][1]) < 1e-9 and d["moved"][0] < -0.05 and all(d["same"])
    assert d["window"] == 0   # encima de una ventana, no


@needs_node
def test_la_camara_se_acerca_sobre_el_dibujo():
    """Todo crece a la vez alrededor de la cara, que no se mueve: lo cercano y lo lejano, lo mismo (con una cámara que entra andando, lo cercano crece más). Y en los planos cortos, quieta."""
    d = _node(CLEAN + """const { BO } = MOD, c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(1, 1.6, 8); c.lookAt(0, 1, 0); c.updateMatrixWorld(); c.updateProjectionMatrix();
const at = new THREE.Vector3(0.4, 1.5, 0), P = [[-0.5, 0, 2], [0.5, 2, 0], [2, 3, -30]].map((q) => new THREE.Vector3(...q)), see = (v) => { const q = v.clone().project(c); return [q.x, q.y]; }, A = P.map(see), f = see(at), M = c.projectionMatrix.elements.join();
BO.flatPush(c, at, 1.2, 1.4); const still = c.projectionMatrix.elements.join() === M; BO.flatPush(c, at, 2.12, 3); const B = P.map(see), g = see(at), k = B.map((b, i) => [(b[0] - g[0]) / (A[i][0] - f[0]), (b[1] - g[1]) / (A[i][1] - f[1])]).flat();
const v = new THREE.Vector3(0.2, 0.3, 0.5).unproject(c).project(c); console.log(JSON.stringify({ still, move: Math.hypot(g[0] - f[0], g[1] - f[1]), k, inv: [v.x, v.y] }));""", EXTRA)
    assert d["still"] and d["move"] < 1e-6 and max(d["k"]) - min(d["k"]) < 1e-6 and 1.03 < d["k"][0] < 1.05
    assert abs(d["inv"][0] - 0.2) < 1e-6 and abs(d["inv"][1] - 0.3) < 1e-6   # la inversa va con ella
    t = src("Toon3D.tsx")
    assert 'if (has("clean_frame")) flatPush(c, at, hero.bt, bd); else liveCamera(' in t and 'drawn && (move === "orbit" || move === "spin")' in t


@needs_node
def test_lo_torneado_redondo():
    """Un perfil de cinco puntos se ve redondo, pasando por esos mismos puntos y sin salirse; un escalón sigue siendo un escalón."""
    d = _node(CLEAN + """const { TI } = MOD, V = (L) => L.map(([x, y]) => new THREE.Vector2(x, y)), dome = [[0.42, 0], [0.42, 0.4], [0.36, 0.6], [0.2, 0.72], [0.001, 0.76]], step = [[0.3, 0], [0.3, 0.2], [0.2, 0.2], [0.2, 0.5]];
const g = new THREE.LatheGeometry(V(dome), 24), f = TI.fineTurn(g), P = f.parameters.points, has2 = dome.every(([x, y]) => P.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-3)), dir = P.slice(1).map((p, i) => Math.atan2(p.y - P[i].y, p.x - P[i].x)), bend = Math.max(...dir.slice(1).map((a, i) => Math.abs(Math.atan2(Math.sin(a - dir[i]), Math.cos(a - dir[i]))))), s = new THREE.LatheGeometry(V(step), 24), box = new THREE.BoxGeometry(1, 1, 1);
console.log(JSON.stringify({ n: P.length, has2, bend, wide: Math.max(...P.map((p) => p.x)), high: Math.max(...P.map((p) => p.y)), step: TI.fineTurn(s) === s, box: TI.fineTurn(box) === box, tiny: (() => { const t = new THREE.LatheGeometry(V(dome.map(([x, y]) => [x * 0.1, y * 0.1])), 12); return TI.fineTurn(t) === t; })() }));""", EXTRA)
    assert d["n"] > 12 and d["has2"] and d["bend"] < 0.3 and d["wide"] < 0.432 and d["high"] < 0.77
    assert d["step"] and d["box"] and d["tiny"]


@needs_node
def test_las_manos_corren_por_el_borde_del_carro():
    """Mirando de frente agarra donde siempre; al girarse hacia la cámara, cada mano se queda en su lado y delante de él (el brazo izquierdo le atravesaba la barriga)."""
    d = _node(CLEAN + """const { RI } = MOD, G = new THREE.Group(), torso = new THREE.Group(); G.add(torso); torso.position.y = 1.2; const grab = { l: [-0.22, 0.945, 0.46], r: [0.22, 0.945, 0.46], how: "over", rim: { x: 0.335, z: 0.46 } }, OUT = [];
for (const a of [0, 0.5, 1, 1.6, 2.4, -1.2]) { torso.rotation.y = a; G.updateMatrixWorld(true); OUT.push([-1, 1].map((s) => { const p = RI.rimPoint(G, torso, grab, s), q = torso.worldToLocal(p.clone()); return [q.x * s, q.z, Math.max(Math.abs(p.x) / 0.335, Math.abs(p.z) / 0.46), p.x, p.z]; })); } console.log(JSON.stringify(OUT));""", EXTRA)
    assert abs(d[0][0][3] + 0.22) < 0.01 and abs(d[0][1][3] - 0.22) < 0.01 and abs(d[0][1][4] - 0.46) < 0.01
    assert all(side[0] > 0.1 and side[1] > 0.2 and abs(side[2] - 1) < 1e-6 for turn in d for side in turn), d


@needs_node
def test_cada_uno_con_los_pies_en_su_ovalo():
    d = _node(CLEAN + """const { TI } = MOD, k = new R.Kit(), mk = R.crowdMaker(k.s, "casual", "stare", undefined, R.crowdFolk("toon_downtown", "casual", 4)), M = [0, 1, 2, 3].map((i) => mk(i * 3, i)); M.forEach((m, i) => m.root.position.set(2 * i - 3, 0, -i)); k.s.updateMatrixWorld(true);
const L = M.map((m) => TI.feetOf(m.root)); console.log(JSON.stringify(L.map((q, i) => q && [q.x - M[i].root.position.x, q.y, q.z - M[i].root.position.z])));""", EXTRA)
    assert all(q and abs(q[0]) < 0.12 and abs(q[1]) < 0.08 and abs(q[2]) < 0.2 for q in d), d


def test_fondo_liso():
    cd, ce, pa, sk, dr, gr = (src(f"{n}.ts") for n in ("ClayDepth", "Cel", "Paint", "Sky", "Dressing", "Ground"))
    assert "float ovals(vec3 p)" in cd and "vec3 calmer(vec3 c, vec3 p)" in cd and "if (id0 > 1.5 || id0 > 0.5 && id0 < 1.) return c;" in cd   # ni el reparto ni lo que da luz bajan de color
    assert "#elif defined( CEL_TIDY )" in ce and "CEL_THIN" in ce and "(1. - tidy) * (fine * 0.8" in pa and "uTidy" in sk
    assert 'if (has("clean_frame")) return;   // fondo limpio: ni motas ni grietas' in dr and "function tidyGround" in gr
    t = src("Toon3D.tsx")
    assert 'has("clean_frame") ? 0 : head && i.close ? 7' in t and "tidy > 0.5 ? 1. : 0.88" in t   # ni desenfoque ni viñeta
    c = src("ClayCaptions.tsx") + src("ClayTitles.tsx")
    assert "{on && !tidy && <span" in c and "[FLAT[tone],FLAT[tone]]" in c


@needs_node
def test_brazos_cruzados_con_la_mano_en_el_otro_brazo():
    """Una mano abierta posada en el otro brazo, por delante; la de debajo, encogida y detrás. Con dos puños delante del pecho parecía en guardia."""
    d = _node(CLEAN + """const { GS } = MOD, k = new R.Kit(), M = ["karen", "dad", "grandma"].map((w) => R.buildFamily3D(k, w)).filter(Boolean);
console.log(JSON.stringify(M.map((m) => { const { LA, RA } = m, T = LA.sh.parent; GS.crossArms(LA, RA, 1); m.root.updateMatrixWorld(true); const hand = (A) => { let h; A.el.children.forEach((c) => { if (c.userData.pin) h = c; }); return h; }, at = (o) => T.worldToLocal(o.getWorldPosition(new THREE.Vector3())), over = hand(RA), under = hand(LA), o = at(over), u = at(under), e = at(LA.el);
return { grip: over.userData.pin.to, big: [over.userData.pin.big, under.userData.pin.big], over: [o.x, o.y, o.z], under: [u.x, u.y, u.z], elbow: [e.x, e.y, e.z], sh: Math.abs(LA.sh.position.x) }; })));""", EXTRA + ' export * as GS from "./Gestures";')
    assert len(d) == 3
    for q in d:
        assert q["grip"] == "flat" and q["big"][0] > 0.9 and q["big"][1] < 0.5
        assert q["over"][0] < 0 < q["under"][0] and q["over"][2] > q["under"][2] + 0.05   # cada una en el lado contrario, y la de fuera delante
        assert abs(q["over"][0] - q["elbow"][0]) < 0.3 and abs(q["over"][1] - q["elbow"][1]) < 0.22, q   # sobre el otro brazo, no en el aire


@needs_node
def test_cada_sitio_con_lo_suyo_delante():
    """Bajo el agua, algas (salía un arbusto con flores); la bandera de dentro, de su altura; y el arco del concurso, más estrecho que el plano."""
    d = _node(CLEAN + """const { FO, PX } = MOD, box = (f, o = {}) => { const k = new R.Kit(), g = new THREE.Group(); k.s.add(g); f(k, g, o); k.s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), v = b.getSize(new THREE.Vector3()); return [v.x, v.y, b.min.y]; };
console.log(JSON.stringify({ sea: FO.foreKinds("under the water: fish stare at him", false), pond: FO.foreKinds("the park next to the pond", false), all: ["algas"].every((q) => FO.FORE_KINDS.includes(q)), flag: box((k, g) => PX.roomFlag(k, g, 1)) }));""", EXTRA + ' export * as PX from "./Pieces10";')
    assert d["sea"] == ["algas"] and "algas" not in d["pond"] and d["all"]
    assert d["flag"][0] < 0.75 and 2.3 < d["flag"][1] < 2.65 and abs(d["flag"][2]) < 0.02
    p = src("Pieces10.ts"); assert "hw = slim ? (tall ? 0.92 : 1.1) : 1.5" in p and "SEABED.test(text)" in src("Dressing.ts")


@needs_node
def test_lo_que_se_pasa_de_largo_se_ve():
    """«You pass a cow»: la vaca le espera delante, entera cuando se dice; no se mete dentro de otra cosa, y al fotograma siguiente vuelve a su sitio. Y se mueve la vaca entera, no solo la cabeza."""
    d = _node(CLEAN + """const { TI } = MOD, s = new THREE.Scene(), mk = (x, z, w, own = true) => { const g = new THREE.Group(); g.position.set(x, 0.6, z); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, 0.6), new THREE.MeshBasicMaterial())); s.add(g); g.updateMatrixWorld(true); return { kind: "cow", own, obj: g, box: new THREE.Box3().setFromObject(g) }; };
const cow = mk(1.35, -1.9, 1.9), far = mk(-0.6, -1.9, 1.9), L = [cow], walk = (t) => ({ X: 0.6 - 1.4 * t, Z: 0.6 }); TI.passBy(s, [cow], L, walk, 1.1); const a = cow.obj.position.x; TI.homeSigns(s); const home = cow.obj.position.x; TI.passBy(s, [cow], [cow, far], walk, 1.1); const blocked = cow.obj.position.x; TI.homeSigns(s);
TI.passBy(s, [cow], L, () => ({ X: 0.6, Z: 0.6 }), 1.1); const still = cow.obj.position.x; const set = R.SETS.toon_lccow(), g = set.s.children.find((o) => o.userData.kind === "animal"), all = new THREE.Box3().setFromObject(g), seen = new THREE.Box3(), b = new THREE.Box3(), top = new THREE.Layers();
g.traverse((o) => { if (o.isMesh && o.layers.test(top)) { o.geometry.computeBoundingBox(); seen.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); console.log(JSON.stringify({ a, home, blocked, still, m: walk(0.495).X, part: (seen.max.x - seen.min.x) / (all.max.x - all.min.x) }));""", EXTRA)
    assert d["a"] < d["m"] - 0.9 and d["home"] == 1.35 and d["blocked"] == 1.35 and d["still"] == 1.35
    assert d["part"] > 0.95   # el cuerpo cuelga de la vaca, no del montón de cosas fijas del sitio


@needs_node
def test_quien_habla_con_la_cara_arriba():
    """Sin titular, la cara de quien habla en su plano no se queda en media pantalla para abajo; y con medio suelo vacío, el dibujo se amplía sin cortar lo escrito."""
    d = _node(CLEAN + """const { FR } = MOD, cam = (f = 40) => { const c = new THREE.PerspectiveCamera(f, 9 / 16, 0.1, 900); c.position.set(0, 1.2, 6); c.lookAt(0, 1.2, 0); c.updateMatrixWorld(); return c; }, box = (x0, x1, y0, y1) => new THREE.Box3(new THREE.Vector3(x0, y0, -0.2), new THREE.Vector3(x1, y1, 0.2)), v = (c, x, y) => { const q = new THREE.Vector3(x, y, 0).project(c); return [q.x, q.y]; };
const c = cam(), y0 = v(c, 0, 0.9)[1]; FR.actorUp(c, { v: y0, r: 0.3 }); const up = v(c, 0, 0.9)[1], e = cam(54), man = box(-0.3, 0.3, 0, 1.7), f0 = v(e, 0, 0)[1]; FR.actorFill(e, [man], [box(-0.9, -0.4, 1.4, 1.9)]); const feet = v(e, 0, 0)[1], left = v(e, -0.9, 1.6)[0], k = e.projectionMatrix.elements[5] / cam(54).projectionMatrix.elements[5], g = cam(54); FR.actorFill(g, [man], [box(-1.9, -1.2, 1.4, 1.9)]);
console.log(JSON.stringify({ y0, up, f0, feet, left, k, cut: g.projectionMatrix.elements[5] === cam(54).projectionMatrix.elements[5] }));""", EXTRA)
    assert d["y0"] < 0 and abs(d["up"] - 0.22) < 0.01 and d["k"] > 1.04 and d["feet"] >= -0.56 and d["left"] >= -0.96 and d["cut"], d


def test_el_ensayo_avisa_de_lo_que_se_nombra_y_no_se_ve():
    from cutaway.engine import ensayo as E
    beats = [(0, 30, "cow", {"head": "YOU PASS", "hi": "A COW"}), (30, 60, "dog", {"hi": "A DOG"}), (60, 90, "tv", {"hi": "THE TV"})]
    row = lambda f, nom, i=False: {"f": f, "i": i, "nom": nom}
    rows = [row(0, [["cow", 0.0, "animal"]]), row(12, [["cow", 0.2, "animal"]]), row(36, [["dog", 0.1, "animal"]]), row(48, [["dog", 0.9, "animal"]]), row(66, [["tv", 0.0, "tv"]], True)]
    assert E.unseen(rows, beats) == [(0, "cow", "YOU PASS A COW", 0.2, "animal")]   # el perro llega a verse, y la tele es un plano de detalle
    t = src("Ensayo.ts") + src("Toon3D.tsx")
    assert "export function namedSeen(" in t and "nom: Math.round(VOICE.now * 30) % 6 ? undefined : namedSeen(" in t


def test_al_sacudirse_no_asoma_el_negro():
    i = src("InfoScene.tsx"); assert "scale(${(1 + (2 * jolt + 1) / SW).toFixed(5)})" in i
    assert 'tidy ? [CREAM, "#ffffff", CREAM, "#ffffff"]' in src("Transitions.tsx")   # barrido sin rayas negras


@needs_node
def test_poses_que_se_sostienen():
    """Pone la pose, la sostiene y cambia de golpe en la palabra fuerte: sin saltos (30 imágenes por segundo), mucho más quieta que sin sostener, y al pasar a otro gesto sale de donde estaba."""
    d = _node(CLEAN + """const { KY, NA } = MOD, k = new R.Kit(), e = R.buildEarl3D(k), V = new THREE.Vector3(); let H; e.root.traverse((o) => { if (!H && o.userData.head) H = o; });
NA.VOICE.start = 0; NA.VOICE.list = [[0.4, 0.9], [1.0, 0.7], [1.7, 1.0], [2.3, 0.75], [2.9, 0.9]]; const keys = [...Array(120)].map((_, i) => KY.poseKeys(0.55 + i / 30, 40)).map(([a, b]) => [a.at, b.at]);
const at = (p, bt, x = {}) => { NA.VOICE.now = NA.VOICE.start + bt; e.pose({ pose: p, mood: "neutral", bt, bd: 3, fx: 0.4, ...x }, 12.3 + NA.VOICE.start + bt, 0.2 * Math.abs(Math.sin(bt * 19)), 0, 0); e.root.updateMatrixWorld(true); H.localToWorld(V.set(0, 0.26, 0)); return [V.x * 520, V.y * 520]; };
const run = (hold) => [...Array(90)].map((_, i) => at("cross_arms", i / 30, hold ? { hold: 0.3 } : {})), step = (P) => P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), A = step(run(false)), B = step(run(true)); const end = at("cross_arms", 2.0 - 1 / 30, { hold: 0.3 });
NA.VOICE.start = 2; const next = at("point", 0, { hold: 0.3, holdFrom: 0.3, from: "cross_arms", fromBt: 2.0 }); const still = (S) => S.slice(17).filter((q) => q < 0.6).length / S.slice(17).length;
console.log(JSON.stringify({ keys, a: still(A), b: still(B), most: Math.max(...B.slice(12)), cut: Math.hypot(next[0] - end[0], next[1] - end[1]), over: KY.arrive(0.2), end: KY.arrive(1), zero: KY.arrive(0) }));""", EXTRA + ' export * as KY from "./Keys"; export * as NA from "./Natural";')
    assert all(b >= a for a, b in d["keys"]) and all(b - a >= 0.41 or a == b for a, b in d["keys"]) and all(b - a <= 1.81 for a, b in d["keys"])
    assert {round(b, 2) for _, b in d["keys"]} >= {1.0, 1.7, 2.3, 2.9}   # en las palabras fuertes
    assert d["a"] < 0.3 and d["b"] > d["a"] + 0.1 and d["most"] < 45 and d["cut"] < 14, d   # con cinco palabras fuertes en tres segundos; con una voz de verdad, quieta más de la mitad (test_animacion_27dic)
    assert d["zero"] == 0 and 1.05 < d["over"] < 1.1 and d["end"] == 1
    t = src("Toon3D.tsx"); assert "...held3," in t and "...held2," in t and 's !== "nod" && s !== "shake_head" && HOLD_POSES.has(aliasOf(s))' in t


def test_el_encuadre_con_la_cabeza_donde_va_a_estar():
    """La barbacoa: al ponerle la mano en el hombro, la imagen se abría en el tercer fotograma y aparecían dos vecinos."""
    t, f = src("Toon3D.tsx"), src("Framing.ts")
    assert "export function holdMain(" in f and "holdMain(e3.root, `${shotKey}|" in t and "holdMain(e2.root, `${shotKey}|" in t
    assert t.count("; hatPass(e3.root, hero!.hat ??") >= 1 and "body2(p2.bt - q); hatPass(e2.root, p2.hat, q);" in t   # con el sombrero ya puesto: medido antes, el cuadro subía 163 px según por qué fotograma empezara cada máquina
    assert "openFrame(c, mains, castE, own," in t and "q.obj.userData.nearX === undefined ? 0 : goes" in t
    i = t.index("    mine();   // en una transición"); assert i < t.index('    if (has("clean_frame")) homeSigns(b.s);')
