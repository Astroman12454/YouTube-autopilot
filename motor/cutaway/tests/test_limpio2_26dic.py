"""PANTALLA LIMPIA, SEGUNDA PASADA (26-12-2026, noche): lo que se vio al repasar once guiones con el aspecto de serie. Letras borrosas o cortadas, el ticket que decía otra cifra, la tele del salón en
medio del campo de fútbol, la gente de atrás meciéndose sin parar, manos y regalos cortados por el borde, la moto de agua que se paraba a mitad del plano y las bodas pequeñas con media pantalla de suelo."""
import json

from .test_grupos_25dic import SRC, _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src


@needs_node
def test_letras_nitidas():
    """El lienzo tiene el doble de puntos y se dibuja con las mismas cuentas; sin la pantalla limpia, como siempre."""
    d = _node(CLEAN + """const { HD } = MOD, mk = () => { const log = []; return { width: 512, height: 100, log, getContext: () => ({ scale: (a, b) => log.push([a, b]) }) }; }, a = HD.fine(mk()), px = [0.5, 2, 5].map(HD.signPx); setUpgrades(["cel_look"]); const b = HD.fine(mk());
console.log(JSON.stringify({ a: [a.width, a.height, a.log], b: [b.width, b.height, b.log], px, old: HD.signPx(5) }));""", EXTRA + ' export * as HD from "./Hd";')
    assert d["a"] == [1024, 200, [[2, 2]]] and d["b"] == [512, 100, []] and d["px"] == [1024, 1024, 2048] and d["old"] == 512
    t = src("Toon3D.tsx"); assert "px = signPx(w); cv.width = px" in t and "(900 * px) / 512" in t   # las letras, del mismo tamaño que antes
    for f in ("TvSet.ts", "ScreenShows.ts", "Props26.ts", "Props28.ts", "Outfits.ts", "StageCast.ts", "WallArt.ts", "HandProps.ts"):
        assert "fine(cv)" in src(f), f
    assert "setTransform" not in src("Outfits.ts") + src("StageCast.ts")   # borraba la escala del lienzo fino


def test_el_ticket_dice_lo_que_dice_el_guion():
    b = src("BandCards.tsx"); assert "const its = billRows(items)" in b and 'A.lastIndexOf(" ", 12)' in b and "toUpperCase().slice(0, 12), B" not in b
    i = src("InfoScene.tsx"); assert "stamp: undefined, receipt: undefined" in i
    assert 'const PLATES = new Set(["mission", "boss"])' in i and "transform: plate ? `translateY(${-STRIP_UP}px)`" in i   # la barra del jefe final no tapa los ojos


@needs_node
def test_en_la_calle_no_hay_mueble_de_salon():
    """La pantalla del estadio, en un pie de evento; en casa, su mueble de siempre."""
    d = _node(CLEAN + """const { TV } = MOD, go = (out) => { const k = new R.Kit(), g = new THREE.Group(); k.s.add(g); TV.tvSet(k, g, "EARL ON SCREEN", out); k.s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), C = new Set(); let sign; g.traverse((o) => { if (o.isMesh && o.material.color) C.add(o.material.color.getHex()); if (o.userData.sign) sign = o.getWorldPosition(new THREE.Vector3()).y; });
return { w: b.max.x - b.min.x, y0: b.min.y, y1: b.max.y, wood: C.has(0x9a5c30), sign }; }; console.log(JSON.stringify({ home: go(false), out: go(true) }));""", EXTRA + ' export * as TV from "./TvSet";')
    assert d["home"]["wood"] and not d["out"]["wood"] and abs(d["out"]["y0"]) < 0.03 and d["out"]["w"] < 1.3 and d["out"]["sign"] > d["home"]["sign"] + 0.1
    assert "!INDOOR.has(toonBase(name))" in src("Toon3D.tsx")
    assert src("Dressing.ts").index("goalposts|yard lines") < src("Dressing.ts").index("keys: /concourse|stadium|arena")   # el césped antes que el pasillo: ni macetas ni papeleras en el campo


@needs_node
def test_la_gente_de_alrededor_quieta():
    """Los de atrás ponen una postura y la sostienen, cada uno con su reloj; los que bailan o animan siguen moviéndose."""
    d = _node(CLEAN + """const { KY, NA } = MOD; NA.VOICE.list = [[1.0, 1.0], [1.8, 1.0]]; const cambios = (who) => [...new Set([...Array(420)].map((_, i) => KY.asideKeys(0.55 + i / 30, who)[1].at))], A = cambios(3), B = cambios(4);
const k = new R.Kit(), m = R.buildFamily3D(k, "karen") ?? R.buildFamily3D(k, "dad"); let H; m.root.traverse((o) => { if (!H && o.userData.head) H = o; }); H ??= m.head; const V = new THREE.Vector3(), run = (x) => [...Array(120)].map((_, i) => { const bt = 1 + i / 30; m.pose({ pose: "stand", mood: "neutral", fx: 0.5, bt, ...x }, 5 + bt, 0, 0, 0); m.root.updateMatrixWorld(true); H.localToWorld(V.set(0, 0.26, 0)); return [V.x * 400, V.y * 400]; }), still = (P) => P.slice(1).filter((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < 0.35).length / 119;
console.log(JSON.stringify({ A, B, free: still(run({})), held: still(run(KY.calmly("stand", 3))), dance: KY.calmly("dance", 3), cheer: KY.calmly("cheer", 3), sit: KY.calmly("sit", 3) }));""", EXTRA + ' export * as KY from "./Keys"; export * as NA from "./Natural";')
    for q in (d["A"], d["B"]):
        gaps = [b - a for a, b in zip(q[1:], q[2:])]; assert gaps and all(1.45 <= g <= 3.25 for g in gaps), q
    assert d["A"][1:] != d["B"][1:] and d["dance"] == {} and d["cheer"] == {} and d["sit"] == {"hold": 0, "aside": 3}
    assert d["held"] > 0.75 and d["held"] > d["free"] + 0.3, d
    assert src("Toon3D.tsx").count("...calmly(") == 4   # el grupo, los figurantes, las caricaturas y los personajes puestos en el sitio


@needs_node
def test_manos_y_lo_que_lleva_enteros():
    """El regalo que levanta sale entero o no sale: el corte de cerca se abre hasta que cabe; si ya cabía o estaba fuera del todo, no cambia."""
    d = _node(CLEAN + """const { FR } = MOD, k = new R.Kit(), e = R.buildEarl3D(k); e.pose({ pose: "cheer", mood: "happy", bt: 1, bd: 3, fx: 0.5 }, 3, 0, 0, 0); e.root.updateMatrixWorld(true); const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.3, 7); c.lookAt(0, 1.2, 0); c.updateMatrixWorld(); FR.setClean(true);
const gift = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshBasicMaterial()); m.position.set(x, 1.45, 0.1); k.s.add(m); m.updateMatrixWorld(true); return m; }, go = (x, must = false) => { FR.keepReach(e.root, null, true); FR.keepReach(e.root, gift(x), false); return FR.zoomSeeing(c, e.root, null, 1.9, undefined, undefined, { box: FR.reachOf(e.root).thing, must }); };
const near = go(0.1), half = go(0.5), off = go(2.6), r = FR.reachOf(e.root), w = r.hands.max.x - r.hands.min.x; FR.freeMain(e.root); console.log(JSON.stringify({ near, half, out: off, w, gone: Object.keys(FR.reachOf(e.root)).length })); FR.setClean(false);""", EXTRA)
    assert d["near"] == 1.9 and d["half"] < 1.85 and d["out"] == 1.9 and d["w"] > 0.8 and d["gone"] == 0, d
    t = src("Toon3D.tsx"); assert t.count("keepReach(") >= 2 and "if (r.hands) edge(r.hands); if (r.thing) edge(r.thing);" in t


@needs_node
def test_la_raya_de_la_calzada_por_debajo_del_subtitulo():
    d = _node(CLEAN + """const { TI } = MOD, s = new THREE.Scene(), o = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.17), new THREE.MeshBasicMaterial()); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.02, 3.4); o.userData.stripe = true; s.add(o); o.updateMatrixWorld(true);
const px = (c) => (1 - new THREE.Vector3(0, 0.02, o.position.z).project(c).y) / 2 * 1920, L = [6.6, 8.2].map((z) => { TI.homeSigns(s); const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.7, z); c.lookAt(0, 1.0, 0); c.updateMatrixWorld(); const was = px(c); TI.lowStripe(s, c); return [was, px(c)]; }); TI.homeSigns(s); console.log(JSON.stringify({ L, home: o.position.z }));""", EXTRA)
    assert all(abs(b - 1735) < 12 for _, b in d["L"]) and d["home"] == 3.4, d
    assert "if (top !== m && (top.userData.stripe || top.userData.loose)) return top;" in src("Toon3D.tsx") and "stripe: true" in src("Dressing.ts") and "stripe: true" in src("Pieces12.ts")


@needs_node
def test_montado_no_se_para_a_mitad_del_plano():
    """La moto de agua: en marcha hasta el corte, empieza donde empieza la cámara, y sale entera y centrada, con más sitio por delante que por detrás."""
    d = _node(CLEAN + """const { T3, FR, RI } = MOD, P = { pose: "run", mood: "happy", fx: 0.5, path: [[0.85, -0.6], [0.15, -1.0]], dur: 2.9 }, at = (x, bt) => T3.travelWorld("toon_frozenlake", { ...P, ...x, bt }, undefined, 0), A = [0, 1, 2, 2.85].map((t) => at({ ride: "jetski" }, t)), B = at({}, 2.85);
const k = new R.Kit(), r = RI.celRide(k, "jetski"), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(1.4, 1.6, 7.4); c.lookAt(0.9, 1.1, 0); c.updateMatrixWorld(); r.update(true, 0.2, 0, -Math.PI / 2, 3, 1, true); FR.rideFrame(c, r.hull, r.g, -1); let u = [9, -9]; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? r.hull.max.x : r.hull.min.x, i & 2 ? r.hull.max.y : r.hull.min.y, i & 4 ? r.hull.max.z : r.hull.min.z).applyMatrix4(r.g.matrixWorld).project(c).x; u = [Math.min(u[0], v), Math.max(u[1], v)]; }
console.log(JSON.stringify({ x: A.map((q) => q.X), end: A.map((q) => q.arrived), shift: A[0].shift, foot: [B.arrived, B.shift], u }));""", EXTRA + ' export * as T3 from "./Toon3D";')
    x = d["x"]; assert not any(d["end"]) and x[0] > x[1] > x[2] > x[3] and x[0] - x[3] > 5 and d["shift"] > 1.5
    assert d["foot"][0] is True and d["foot"][1] == 0   # a pie, lo de siempre
    assert d["u"][0] > -0.95 and d["u"][1] < 0.95 and abs(sum(d["u"]) / 2 - 0.05) < 0.02, d
    i = src("InfoScene.tsx"); assert 'const rolls = !!shotNow?.extra && has("clean_frame")' in i


@needs_node
def test_letrero_que_no_queda_detras_de_un_mueble():
    """«GIFT SWA…»: tapado por la chimenea, se corre a donde se lee; cortado por arriba, baja; y si no hay sitio, no sale (salvo el que nombra la frase)."""
    d = _node(CLEAN + """const { TI } = MOD, cam = () => { const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 8); c.lookAt(0, 1.6, 0); c.updateMatrixWorld(); return c; }, c = cam(); const box = (x, y, z, w, h, dz, data) => { const g = new THREE.Group(); g.position.set(x, y, z); Object.assign(g.userData, data); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dz), new THREE.MeshBasicMaterial()); m.userData.texto = data.t; g.add(m); g.updateMatrixWorld(true); return g; };
const go = (parts, said = "") => { const s = new THREE.Scene(); parts.forEach((p) => s.add(p)); TI.wholeSigns(s, c, null, said); const o = parts[0]; return { x: +o.position.x.toFixed(3), y: +o.position.y.toFixed(3), k: +o.scale.x.toFixed(2), on: o.visible }; }, sign = (x, y, w = 1) => box(x, y, -1, w, 0.4, 0.05, { wallSign: true, t: "GIFT SWAP" }), chim = (x, w) => box(x, 1.6, -0.4, w, 3.4, 0.7, { kind: "furniture" });
const top = new THREE.Vector3(0, 0, -1).project(c), v = (y) => new THREE.Vector3(0, y, -1).project(c).y; console.log(JSON.stringify({ free: go([sign(0.2, 2.2)]), hid: go([sign(0.2, 2.2), chim(0.9, 0.9)]), high: go([sign(0, 3.95)]), full: go([sign(0.5, 2.2, 1.2), chim(0, 1.5)]), told: go([sign(0.5, 2.2, 1.2), chim(0, 1.5)], "the gift swap is on") , v1: v(3.95 + 0.2) }));""", EXTRA)
    assert d["free"] == {"x": 0.2, "y": 2.2, "k": 1, "on": True}
    assert d["hid"]["on"] and d["hid"]["x"] < 0.1 and d["v1"] > 1 and d["high"]["on"] and d["high"]["y"] < 3.95, d
    assert d["full"]["on"] is False and d["told"]["on"] is True, d
    assert 'wholeSigns(b.s, PRE_CAM, shownPiece, named ?? "", heads, INDOOR.has(toonBase(name)), ' in src("Toon3D.tsx")


@needs_node
def test_letrero_por_encima_de_las_cabezas():
    """«EARL'S RET···NS» con su padre delante: en una habitación el cartel sube por la pared hasta que se lee entero; en la calle, no (el rótulo es de la fachada). La pizarra con patas no se levanta: si no se lee, no sale."""
    d = _node(CLEAN + """const { TI } = MOD, c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 9); c.lookAt(0, 1.6, 0); c.updateMatrixWorld(); const v = (y) => new THREE.Vector3(0, y, -1).project(c).y, go = (y0, h, heads, indoor) => { const s = new THREE.Scene(), g = new THREE.Group(); g.position.set(0, y0, -1); g.userData.wallSign = true; const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, h, 0.05), new THREE.MeshBasicMaterial()); m.userData.texto = "EARL'S RETURNS"; g.add(m); s.add(g); g.updateMatrixWorld(true); TI.wholeSigns(s, c, null, "", heads, indoor); return { x: +g.position.x.toFixed(2), y: +g.position.y.toFixed(2), on: g.visible, low: +v(g.position.y - (h / 2) * g.scale.y).toFixed(3) }; };
const H = [{ u: -0.3, r: 0.22, v: 0.3 }, { u: 0.35, r: 0.24, v: 0.36 }]; console.log(JSON.stringify({ none: go(2.1, 0.4, [], true), up: go(2.1, 0.4, H, true), out: go(2.1, 0.4, H, false), legs: go(1.2, 2.2, H, true) }));""", EXTRA)
    assert d["none"] == {"x": 0, "y": 2.1, "on": True, "low": d["none"]["low"]} and d["none"]["low"] < 0.3
    assert d["up"]["on"] and d["up"]["y"] > 2.3 and d["up"]["low"] > 0.3 and d["out"]["y"] == 2.1 and d["out"]["on"], d
    assert d["legs"]["on"] is False, d


def test_la_llamada_no_lo_encoge():
    """«INCOMING CALL»: él a la izquierda, a su tamaño; el móvil a la derecha. Y en el corte de reacción no queda flotando la mano gigante del plano de detalle."""
    i = src("InfoScene.tsx"); assert "export const CALL_X = 0.33;" in i and "(!overlay2d(cur.b) || callOnly(cur.b)) && !plate" in i and "wide={overlay2d(cur.b) && !strip && !bare}" in i and "<IncomingCall aside={bare}" in i
    assert "react={reactCut}" in i and "if (react && cleanShot() && b.focus && !b.focus.userData.plano)" in src("Toon3D.tsx")


@needs_node
def test_cada_sitio_con_lo_suyo_delante_2():
    d = _node(CLEAN + """const { FO } = MOD, f = (t, i = true) => FO.foreKinds(t, i); console.log(JSON.stringify({ hall: f("stadium concourse: food stands, fans lining up"), cell: f("a prison cell with bars and a bunk bed"), cops: f("police station: front desk, wanted board, holding cell bars"), arena: f("a basketball arena, packed"), kinds: ["cubo", "bandeja"].every((q) => FO.FORE_KINDS.includes(q)) }));""", EXTRA)
    assert "publico" not in d["hall"] and d["cell"] == ["bandeja", "cubo"] and d["cops"] == ["donuts", "escritorio"] and d["arena"][0] == "balones" and d["kinds"]


@needs_node
def test_al_cuchichear_no_le_tapa_la_cara():
    """La mano de pantalla, junto a su propia boca: lejos de la cara del otro (que está a 84 cm y mide 33 de radio)."""
    d = _node(CLEAN + """const k = new R.Kit(), m = R.buildFamily3D(k, "dad"); m.pose({ pose: "whisper", mood: "neutral", bt: 1.4, bd: 3, fx: 0.7, pair: -1, gap: 0.84, wrap: 0.27 }, 4, 0.2, 0, 0); m.root.updateMatrixWorld(true); const P = [m.LA, m.RA].map((A) => A.el.localToWorld(new THREE.Vector3(0, -0.36, 0))); console.log(JSON.stringify(P.map((p) => [p.x, p.y, p.z])));""", EXTRA)
    up = max(d, key=lambda p: p[1]); assert up[1] > 1.0 and -0.45 < up[0] < 0.05, d
    assert "{ whisper: 0.84, pat: 0.94 }" in src("Toon3D.tsx")


@needs_node
def test_las_acciones_con_mucha_gente_pisan_encima_del_subtitulo():
    """Boda, juicio, noticias: el grupo entero, con los pies justo encima del subtítulo y el sitio por arriba (antes, media pantalla de suelo vacío)."""
    d = _node(CLEAN + """const { FR } = MOD, k = new R.Kit(), L = [-1.1, 0, 1.1].map((x) => { const e = R.buildEarl3D(k); e.pose({ pose: "stand", mood: "happy", bt: 1, bd: 3, fx: 0.5 }, 3, 0, x, 0); e.root.visible = true; e.root.updateMatrixWorld(true); return e.root; }), c = new THREE.PerspectiveCamera(34, 9 / 16, 0.1, 900); c.position.set(0, 1.5, 10); c.lookAt(0, 0.4, 0); c.updateMatrixWorld(); const feet = () => (1 - new THREE.Vector3(0, 0, 0).project(c).y) / 2 * 1920, was = feet(); FR.setClean(true);
const z = FR.openFrame(c, L, [{ X: 0, Z: 0 }], [], 1.7, false, 1920, FR.STAGE_FEET); console.log(JSON.stringify({ was, now: feet(), z, u: L.map((r) => FR.headAt(c, r).u) })); FR.setClean(false);""", EXTRA)
    assert d["was"] < 1300 and abs(d["now"] - 1392) < 3 and d["z"] >= 1 and all(abs(u) < 0.96 for u in d["u"]), d
    assert "stS && !trav && !move ? STAGE_FEET : 0" in src("Toon3D.tsx")


def test_pantalla_gigante_con_sus_letras_a_la_vista():
    """El «GAME DAY» del estadio medía 40 m y se leía «AME D»; los arcos de meta, lo mismo."""
    k = src("KitSets.ts"); assert 'wide = has("clean_frame") && w > 14' in k and "Math.min(w * 0.8, 4.3)" in k
    places = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]
    assert any(p["name"] == "tailgate" for p in places)


@needs_node
def test_caras_nitidas():
    """Ojos, cejas, gafas y boca, en un lienzo de 768 puntos los dos protagonistas y de 512 los demás (antes, 256: blandos al lado de la línea); y se leen un escalón más fino."""
    d = _node(CLEAN + """const { HD } = MOD, size = (m) => { let n = 0; m.root.traverse((o) => { const t = o.material?.map?.image; if (o.geometry?.userData.face && t) n = Math.max(n, t.width); }); return n; }, k = new R.Kit(), A = size(R.buildEarl3D(k)), B = size(R.buildFamily3D(k, "mom")), m = HD.crisp(new THREE.MeshBasicMaterial()), sh = { fragmentShader: "#include <map_fragment>" }; m.onBeforeCompile(sh); const own = () => 1, w = new THREE.MeshBasicMaterial(); w.onBeforeCompile = own; HD.crisp(w);
setUpgrades(["cel_look", "clay_depth"]); const C = size(R.buildEarl3D(new R.Kit())), z = HD.crisp(new THREE.MeshBasicMaterial()); console.log(JSON.stringify({ A, B, C, bias: sh.fragmentShader.includes("texture2D( map, vMapUv, -0.8 )"), kept: w.onBeforeCompile === own, off: z.onBeforeCompile === THREE.Material.prototype.onBeforeCompile }));""", EXTRA + ' export * as HD from "./Hd";')
    assert d == {"A": 768, "B": 512, "C": 256, "bias": True, "kept": True, "off": True}, d
    assert "crisp(m); m.defines = { CEL_PAINT" in src("Cel.ts")   # y la máscara de lo pintado, igual de fina
    t = src("Toon3D.tsx"); g = t[t.index("function buildGary3D"):t.index("function buildGary3D") + 14000]
    assert "drawEyes(c, eyes," in g and 'drawLips(c, "beard", open, mood)' in g and "const fm = faceOf(p).mood, fo = chew(p, open); drawFace(fm, fo, t, p);" in g   # el vecino también: era el único con ojos de dos círculos


@needs_node
def test_la_cara_limpia_de_sombras():
    """La luz del reparto, más de frente: bajo la visera, una franja; antes la sombra cruzaba los ojos en zigzag. Y las cejas llevan su línea, como el pelo y la barba."""
    d = _node(CLEAN + """const { CE } = MOD, log = [], c = new Proxy({}, { get: (_, p) => p === "lineWidth" || p === "strokeStyle" ? c0[p] : (...a) => { if (p === "stroke") log.push([c0.strokeStyle, c0.lineWidth]); return undefined; }, set: (_, p, v) => { c0[p] = v; return true; } }), c0 = {}; const E = { x: 92, y: 100, rx: 25, ry: 28, iris: "#475465", brow: "#7a4a22", thickness: 11 }, run = (e, m = "neutral") => { log.length = 0; CE.drawEyes(c, e, { pose: "stand", mood: m, bt: 2, fx: 0.5 }, 2, 0); return log.slice(); };
const A = run(E), i = A.findIndex((q) => q[0] === "#7a4a22"), L = run({ ...E, lashes: true }); setUpgrades(["cel_look", "clay_depth"]); const old = run(E); console.log(JSON.stringify({ under: A[i - 1], over: A[i], more: L.length - A.length, old: old[old.findIndex((q) => q[0] === "#7a4a22") - 1][0] === "#191722" && old.length < A.length }));""", EXTRA + ' export * as CE from "./ClayEyes";')
    assert d["under"] == ["#191722", 17] and d["over"] == ["#7a4a22", 11] and d["more"] == 6 and d["old"], d
    assert 'has("clean_frame") ? key.set(0.5 * side, 0.26, 0.83)' in src("Cel.ts")
    t = src("Toon3D.tsx"); assert "if (sp.lashes && !eyes.lashes) {" in t and 'if (has("clean_frame")) lash();' in t   # en los mapaches, por debajo de la ceja


@needs_node
def test_llanto_rubor_y_enfado_en_su_sitio():
    d = _node(CLEAN + """const { AC } = MOD, go = (m, ...a) => { const L = [], c = new Proxy({}, { get: (_, p) => (...q) => { L.push([p, ...q]); }, set: () => true }); AC.expression(c, m, 1.2, ...a); return L; }, n = (L, p) => L.filter((q) => q[0] === p).length, x = (L) => L.filter((q) => q[0] === "ellipse").map((q) => q[1]), tr = (L) => L.find((q) => q[0] === "translate").slice(1);
const cry = go("cry", true), old = (setUpgrades(["cel_look"]), go("cry", true)); setUpgrades(["clean_frame", "cel_look", "clay_depth"]); console.log(JSON.stringify({ rect: n(cry, "fillRect"), curve: n(cry, "bezierCurveTo"), old: n(old, "fillRect"), earl: x(go("happy", true)), fam: x(go("happy", true, false)), bald: tr(go("angry", false, false)), hair: tr(go("angry", true, false)) }));""", EXTRA + ' export * as AC from "./Acting";')
    assert d["rect"] == 0 and d["curve"] == 2 and d["old"] == 2, d   # dos chorros con forma, no dos tiras
    assert d["earl"] == [57, 199] and d["fam"] == [65, 191] and d["bald"] == [185, 42] and d["hair"] == [214, 86], d


@needs_node
def test_pelo_de_calvo_en_mechones():
    d = _node(CLEAN + """const { HA } = MOD, g = HA.tuftsGeo(), P = g.attributes.position; g.computeBoundingBox(); let ear = 9; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0.45) ear = Math.min(ear, P.getY(i)); console.log(JSON.stringify({ n: P.count, x: g.boundingBox.max.x, y: g.boundingBox.max.y, z: g.boundingBox.max.z, ear }));""", EXTRA + ' export * as HA from "./Hair";')
    assert 1.1 < d["x"] < 1.25 and d["y"] < 0.65 and d["z"] < 0.62 and d["n"] < 9000, d   # abulta por los lados, no sube a la coronilla ni invade la cara
    assert 'has("clean_frame") ? tuftsGeo() : fringeGeo()' in src("Hair.ts")


@needs_node
def test_plano_de_detalle_con_el_cartel_al_borde():
    """La cola que llega a Ohio: el cartel rozaba el borde, no se tocaba nada y quedaba media pantalla de césped. Ahora los pies bajan hasta el subtítulo."""
    d = _node(CLEAN + """const { FR } = MOD, cam = () => { const c = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 900); c.position.set(0, 1.3, 7); c.lookAt(0, 0.9, 0); c.updateMatrixWorld(); return c; }, B = (a, b, y0, y1) => new THREE.Box3(new THREE.Vector3(a, y0, -0.1), new THREE.Vector3(b, y1, 0.1)), y = (c) => new THREE.Vector3(0, 0, 0).project(c).y, u = (c, x) => new THREE.Vector3(x, 1, 0).project(c).x;
const a = cam(), b = cam(), z = cam(), w0 = u(cam(), 1); FR.actorFill(a, [B(0, 0.9, 0, 1.7)], [B(-1.52, -0.6, 0, 1.9)]); FR.actorFill(b, [B(0, 0.9, 0, 1.7)], [B(-3.4, -1.5, 0, 1.9)]); FR.actorFill(z, [B(-0.4, 0.4, 0, 1.7)], []); console.log(JSON.stringify({ was: y(cam()), open: [y(a), u(a, -1.52)], low: [y(b), u(b, 1) / w0], big: u(z, 1) / w0 }));""", EXTRA)
    assert d["was"] > -0.4 and d["open"][1] > -0.99 and d["open"][0] < d["was"] and abs(d["low"][0] + 0.45) < 0.03 and abs(d["low"][1] - 1) < 1e-6 and d["big"] > 1.05, d


@needs_node
def test_el_juzgado_no_cuelga_se_busca():
    d = _node("""const { AR } = MOD; console.log(JSON.stringify(["courtroom: the judge, the jury", "small claims court", "police station lobby", "basketball court, packed", "food court at the mall", "tennis court at noon"].map(AR.posterTheme)));""", 'export * as AR from "./Art";')
    assert d[:3] == ["law", "law", "police"] and d[3] == "gym" and d[4] != "law" and d[5] == "gym", d
    assert "if (m.parent?.userData.tag) m.parent.visible = k < 0.5;" in src("Toon3D.tsx") and "t.userData.tag = true;" in src("Pieces10.ts")   # etiqueta con el texto apagado: fuera entera
