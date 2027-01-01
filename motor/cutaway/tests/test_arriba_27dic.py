"""NIVEL DE ESTUDIO, TERCERA PARTE (27-12-2026; Luis: «sigue mejorando»). El tercio de arriba de los interiores era pared lisa, la carta de la panadería estaba metida dentro de la pared, un letrero se
colocaba encima de otro, la palmada en el hombro le tapaba la cara al que lloraba y, al llegar andando, el cuadro daba un salto."""
import json
import re

from .test_grupos_25dic import SRC, _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src

UP = EXTRA + ' export * as UP from "./Upper"; export * as SA from "./Same";'


@needs_node
def test_cada_sitio_cuelga_lo_suyo():
    """Todos los interiores del kit: piezas que existen, y las que tocan. En una misma habitación, siempre la misma."""
    d = _node(CLEAN + """const { UP, SA } = MOD; const { readFileSync } = await import("node:fs"); const P = JSON.parse(readFileSync("src/kit_places.json", "utf8")).places.filter((p) => p.indoor), W = {};
for (const p of P) W[p.name] = UP.upperKinds(`${p.name} ${p.desc ?? ""}`, SA.sameSpot(p.name, p.desc).map(SA.saysOf), UP.roomSeed(p.name, p.desc)); console.log(JSON.stringify({ out: W, kinds: UP.UPPER_KINDS, rooms: P.filter((p) => p.life !== false && p.stage !== false).map((p) => p.name), spots: P.map((p) => [p.name, SA.spotSeed(p.name)]) }));""", UP)
    out, known = d["out"], set(d["kinds"]); assert all(set(v) <= known for v in out.values())
    assert sum(1 for n in d["rooms"] if out[n]) > 0.75 * len(d["rooms"]) > 1200   # 0,8 hasta el 30-12-2026: cada vídeo trae 30 sitios de un solo plano, y en los que son una cosa de cerca no cuelga nada. Desde el 1-1-2027 no cuentan los que piden la sala limpia (`life` o `stage` en false: el montaje ya la trae entera)
    first = {n: (out[n] or [""])[0] for n in ("drylaundry", "napbaby", "classroom", "nodcell", "bakery", "barbershop", "cnkid", "grocery", "planecabin", "elevator", "dryspin")}
    assert first["drylaundry"] == "tendedero" and first["napbaby"] == "movil" and first["classroom"] == "planetas" and first["nodcell"] == "bombilla" and first["cnkid"] == "globos" and first["grocery"] == "l-carro", first
    assert first["planecabin"] == first["elevator"] == first["dryspin"] == ""   # ahí no cuelga nada
    room = {}
    for n, seed in d["spots"]:
        if out[n]:
            room.setdefault(seed, set()).add(out[n][0])
    assert all(len(v) == 1 for v in room.values()), [v for v in room.values() if len(v) > 1]
    homes = {out[n][0] for n, _ in d["spots"] if out[n] and set(out[n]) == {"pantalla", "ventilador", "maceta", "globos"}}
    assert len(homes) >= 3   # no todas las casas tienen la misma lámpara


@needs_node
def test_las_piezas_miden_lo_que_dicen():
    """La medida con la que se busca hueco es la de verdad: ni se salen por los lados ni por abajo, y ninguna saca una raya hasta el suelo (el bisel de una tira de un centímetro la volvía del revés)."""
    d = _node(CLEAN + """const { UP } = MOD, bad = [], W = {}; for (const kind of UP.UPPER_KINDS) for (const seed of [0, 1, 2]) { const k = new R.Kit(), q = UP.upperPiece(k, kind, seed); k.ups.forEach((f) => f(1.3)); q.g.updateMatrixWorld(true); const b = new THREE.Box3(), one = new THREE.Box3();
q.g.traverse((o) => { if (!o.isMesh) return; one.setFromObject(o); if (one.max.y < 0.2 && one.max.x - one.min.x > 0.06) b.union(one); });   // sin las cuerdas (suben) ni la gota que cae
 if (![b.min.x, b.max.x, b.min.y].every(Number.isFinite)) bad.push(kind); W[kind] = [q.wide ? 1 : 0, Math.max(-b.min.x, b.max.x) / (q.w / 2), -b.min.y / q.h, one.min.x]; }
console.log(JSON.stringify({ bad, out: W }));""", UP)
    assert not d["bad"], d["bad"]
    for kind, (wide, x, y, _) in d["out"].items():
        assert y < 1.13, (kind, y)
        assert wide or x < 1.12, (kind, x)
        assert not wide or x > 1.35, (kind, x)   # las de lado a lado se salen del cuadro: al moverse la cámara no se les ve el final


@needs_node
def test_se_cuelga_donde_hay_sitio():
    """Por detrás de él y por delante de la pared, sin tocar cabezas, cuadros ni letreros; si no cabe, nada; y lo decide la cámara quieta del plano."""
    d = _node(CLEAN + """const { UP, FO } = MOD, room = { hx: 5.5, z0: -3.2, ceil: 4 }, c = new THREE.PerspectiveCamera(24, 9 / 16, 0.1, 900); c.position.set(0, 1.9, 8.8); c.lookAt(0, 1.55, 0); c.updateMatrixWorld();
const go = (kinds, rects) => { const k = new R.Kit(); UP.buildUpper(k, kinds, ""); const F = k.s.userData.upper; UP.placeUpper(k.s, c, "a", { x: 0, z: 0.6 }, room, () => rects); const m = F.made.find((q) => q.g.visible); if (!F.root.visible || !m) return null; const p = F.root.position, b = new THREE.Box3(new THREE.Vector3(p.x - m.w * F.root.scale.x / 2, p.y - m.h * F.root.scale.x, p.z), new THREE.Vector3(p.x + m.w * F.root.scale.x / 2, p.y, p.z));
return { k: m.k, wide: m.wide, z: p.z, y: p.y, r: FO.boxRect(b, c) }; };
const head = [380, 470, 700, 1420], pic = [60, 300, 320, 520], sign = [120, 90, 960, 330]; console.log(JSON.stringify({ solo: go("a laundry room", [head]), cuadro: go("the living room", [head, pic]), cartel: go("a police station", [head, sign]), nada: go("the kitchen", [[0, 60, 1080, 900]]) }));""", UP)
    assert d["solo"] and d["solo"]["k"] == "tendedero" and d["cuadro"] and d["nada"] is None, d
    for q, busy in ((d["solo"], [[380, 470, 700, 1420]]), (d["cuadro"], [[380, 470, 700, 1420], [60, 300, 320, 520]])):
        assert -3.2 + 0.4 < q["z"] < 0.6 and q["y"] < 4.0, q
        x0, y0, x1, y1 = q["r"]
        for a, b, c, e in busy:
            assert q["wide"] and y1 < b or min(x1, c) <= max(x0, a) or min(y1, e) <= max(y0, b), (q, a)
    t = src("Toon3D.tsx"); assert "placeUpper(b.s, PRE_CAM, stKey" in t and "hideUpper(b.s)" in t and "buildUpper(k, toonBase(name)" in t


@needs_node
def test_la_carta_fuera_de_la_pared():
    d = _node(CLEAN + """const b = R.SETS.toon_bakery(); b.s.updateMatrixWorld(true); const g = b.s.children.find((o) => o.userData.carta), box = new THREE.Box3(), one = new THREE.Box3(); let text = null; g.traverse((o) => { if (o.isMesh && o.userData.texto) text = one.setFromObject(o).max.z; });
let wall = -99; b.s.traverse((o) => { if (!o.isMesh || o.userData.plane) return; box.setFromObject(o); if (box.max.x - box.min.x > 9 && box.max.x - box.min.x < 40 && box.max.y > 3 && box.max.z < 0 && box.max.z - box.min.z < 1) wall = Math.max(wall, box.max.z); }); console.log(JSON.stringify({ text, wall }));""")
    assert d["wall"] > -4 and d["text"] > d["wall"] + 0.02, d
    s = src("KitSets.ts"); m = re.search(r"hung \? ROOM!\.z0 \+ ([0-9.]+)", s); assert m and float(m.group(1)) >= 0.185   # la pared acaba en +0,15 y el tablero tiene 7 cm


@needs_node
def test_un_letrero_no_se_pone_encima_de_otro():
    """«PRETZELS $14», que no cabía, se corría hasta quedar delante de «GATE B12»: ahora busca un hueco libre o no sale; y ni una lamparita ni un corazón de adorno por delante de las letras."""
    d = _node(CLEAN + """const { TI } = MOD, c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 9); c.lookAt(0, 1.6, 0); c.updateMatrixWorld(); const sign = (x, y, z, w, h, t, place) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshBasicMaterial()); m.userData.texto = t; g.add(m); g.position.set(x, y, z); g.userData.wallSign = true; if (place) g.userData.placeSign = true; g.updateMatrixWorld(true); return g; };
const rect = (g) => { const b = new THREE.Box3().setFromObject(g), v = new THREE.Vector3(), r = [9, -9, 9, -9]; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c); r[0] = Math.min(r[0], v.x); r[1] = Math.max(r[1], v.x); r[2] = Math.min(r[2], v.y); r[3] = Math.max(r[3], v.y); } return r; };
const go = (y) => { const s = new THREE.Scene(), gate = sign(0.1, y, -3, 1.7, 0.4, "GATE B12", true), food = sign(1.6, y + 0.1, -2.7, 1.9, 0.4, "PRETZELS $14"), lamp = new THREE.Group(); lamp.name = "lámpara"; lamp.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshBasicMaterial())); lamp.position.set(0.1, y, -1.5); s.add(food, gate, lamp); s.updateMatrixWorld(true); TI.wholeSigns(s, c, null, "", [], true); s.updateMatrixWorld(true); const a = rect(gate), b = rect(food), hit = food.visible && Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.02 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.02; const lampOff = !lamp.visible; TI.homeSigns(s); return { gate: gate.visible, hit, lampOff, back: lamp.visible }; };
console.log(JSON.stringify({ a: go(2.4), b: go(3.1) }));""", UP)
    for q in (d["a"], d["b"]):
        assert q["gate"] and not q["hit"] and q["lampOff"] and q["back"], d
    assert 'g.userData.loose = true; g.name = "lámpara"' in src("KitSets.ts") and "top.userData.loose" in src("Toon3D.tsx")   # suelta: fundida con la pared no se podía quitar


@needs_node
def test_la_palmada_en_el_hombro():
    """La mano, en el hombro del otro y por debajo de la barbilla, y las cabezas sin tocarse aunque el sitio los ponga pegados."""
    d = _node(CLEAN + """const { FR, LI, nearOne } = MOD, k = new R.Kit(), e = R.buildEarl3D(k), s = new THREE.Scene(), o = R.buildFamily3D(new R.Kit(), "dad").root; o.userData.nearX = 0.86; o.userData.kind = "person"; o.position.x = 0.86; s.add(o); s.updateMatrixWorld(true); const q = nearOne(s, "pat", 2);
e.pose({ pose: "pat", mood: "sad", bt: 2, bd: 4, fx: 0.5, pair: 1, gap: q.gap, sh: q.sh }, 2, 0, 0, 0); e.root.updateMatrixWorld(true); const v = new THREE.Vector3(); let y = -9, x = 0; e.root.traverse((m) => { if (LI.HANDS.has(m)) { m.getWorldPosition(v); if (v.x > x) { x = v.x; y = v.y; } } });
o.position.x = q.gap; o.updateMatrixWorld(true); console.log(JSON.stringify({ gap: q.gap, sh: q.sh, hand: [x, y], hug: nearOne(s, "hug", 2)?.gap }));""", UP + ' export * as LI from "./Limbs"; export { nearOne } from "./Toon3D";')
    assert d["gap"] >= 0.9 and d["sh"] and abs(d["hand"][1] - d["sh"]) < 0.17 and 0.4 < d["hand"][0] < d["gap"], d
    t = src("Toon3D.tsx"); assert "pat: 0.94" in t and "...(q.sh ? { sh: q.sh } : {})" in t and "sh: ((touched.o.userData.shY" in t


@needs_node
def test_quien_mira_entra_en_el_cuadro_y_al_llegar_no_salta():
    d = _node(CLEAN + """const { TI, FR } = MOD, man = (x, z, near) => { const g = new THREE.Group(); g.position.set(x, 0, z); if (near) g.userData.nearX = x; return g; };
const mom = man(0.86, -0.4), a = TI.stepIn([mom], -0.15, -0.16, [-2.5, 0.1]), x = mom.position.x, far = man(3.4, -0.4), b = TI.stepIn([far], -0.15, -0.16, [-2.5, 0.1]), own = man(0.9, 0, true), two = [man(1.1, 0), man(-1.2, 0)], c2 = TI.stepIn(two, 0, 0, [-2, 0.1]); TI.stepIn([own], 0, 0, [-2, 0.1]);
const cam = () => { const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.54, 9.05); c.lookAt(0, 1.2, 0); c.updateMatrixWorld(); return c; }, k = new R.Kit(), e = R.buildEarl3D(k); FR.setClean(true);
const z = (pose, tall) => { e.pose({ pose, mood: "happy", bt: 0.3, bd: 2, fx: 0.5 }, 0.3, 0, 0, 0); e.root.visible = true; e.root.updateMatrixWorld(true); return FR.openFrame(cam(), [e.root], [{ X: 0, Z: 0 }], [], 1.4, true, 1920, 0, tall); }; const r = { a, x, b, far: far.position.x, own: own.position.x, c2, z: [z("walk", 1.72), z("stand", 1.72), z("hands_up", 1.72)] }; FR.setClean(false); console.log(JSON.stringify(r));""", UP)
    assert -0.21 <= d["a"] < -0.05 and 0.75 < d["x"] < 0.86 and d["b"] == 0 and d["far"] == 3.4 and d["own"] == 0.9 and d["c2"] == 0, d
    assert max(d["z"]) - min(d["z"]) < 1e-6 and d["z"][0] > 1.2, d["z"]   # andando o ya parado, el mismo cuadro
    t = src("Toon3D.tsx"); assert "WALK_TALL * giantK(hero)" in t and "elements[8] -= slide" in t
