"""CIELO, TIEMPO, SUELOS Y FONDOS DE SERIE (25-12-2026; Luis: «cómo se ven los objetos, los fondos, los suelos, el cielo, las nubes, el sol, la luna»).

Cada prueba guarda algo que se vio en pantalla: garabatos dentro de los árboles lejanos, hierba que eran pinchos con falda, flores que parecían huevos fritos, pinos verdes en
la nieve, dos lunas, charcos en la arena, céspedes de neón, la oreja hecha un borrón y dos planos seguidos iguales en el mismo sitio."""
import json
import re
from pathlib import Path

from .test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render/src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")   # noqa: E731


@needs_node
def test_los_fondos_lejanos_se_pintan_por_orden():
    """A 150 m la profundidad no distingue milímetros: las piezas de una capa no se comparan entre sí, y las capas van de la más lejana a la más cercana."""
    d = _node("""const res = {}; for (const k of ["hills", "city", "desert", "sea"]) { const g = MOD.CS.farBackdrop(k, 0x7cc95a, 0xdff1ff, 5); const paint = [], depth = []; g.children.forEach((m) => { if (m.userData.fondo) depth.push(m); else paint.push(m); });
  const far = (m) => { const p = m.geometry.attributes.position; let r = 0; for (let i = 0; i < p.count; i += 7) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return r; }, layers = paint.filter((m) => !m.userData.luces);
  res[k] = { n: layers.length, writes: paint.some((m) => m.material.depthWrite), order: layers.map((m) => [Math.round(far(m)), m.renderOrder]), depth: depth.map((m) => [m.material.colorWrite, m.material.depthWrite, m.renderOrder]), tri: layers.reduce((q, m) => q + m.geometry.index.count / 3, 0) }; }
console.log(JSON.stringify(res));""", 'export * as CS from "./ClaySky";')
    for k, q in d.items():
        assert not q["writes"], k
        assert len(q["depth"]) == q["n"] and all(not c and w and o > -1 for c, w, o in q["depth"]), k   # y luego apuntan lo lejos que están, después de pintar
        o = [b for _, b in sorted(q["order"], reverse=True)]
        assert o == sorted(o) and max(o) < -1, (k, q["order"])   # la más lejana, primero
        assert 200 < q["tri"] < 40000, (k, q["tri"])


@needs_node
def test_en_el_desierto_se_ve_cielo_entre_los_cerros():
    d = _node("""const g = MOD.CS.farBackdrop("desert", 0xe0b878, 0xfff0d8, 9), near = g.children.filter((m) => !m.userData.fondo && !m.userData.luces).sort((a, b) => b.renderOrder - a.renderOrder)[0], p = near.geometry.attributes.position, H = new Array(360).fill(0);
for (let i = 0; i < p.count; i++) { const a = (Math.floor((Math.atan2(p.getX(i), -p.getZ(i)) * 180) / Math.PI) + 360) % 360; H[a] = Math.max(H[a], p.getY(i)); } console.log(JSON.stringify({ tall: Math.max(...H), high: H.filter((h) => h > 7).length, low: H.filter((h) => h < 4).length }));""", 'export * as CS from "./ClaySky";')
    assert d["tall"] > 11 and d["high"] >= 25 and d["low"] >= 120, d   # torres altas, y buena parte del horizonte libre


@needs_node
def test_la_hierba_se_abre_en_abanico_y_los_pinos_llevan_su_manto():
    d = _node("""const w = (g, f) => { const p = g.attributes.position; let a = 9, b = -9; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) - y0) / (y1 - y0); if (f(u)) { a = Math.min(a, p.getX(i)); b = Math.max(b, p.getX(i)); } } return b - a; };
const t = MOD.FX.grassTuft(), G = { foot: w(t, (u) => u < 0.08), half: w(t, (u) => u > 0.4 && u < 0.7), fir: [] };
for (const j of [0, 1, 2]) for (const v of [0, 1, 2]) { const a = MOD.FX.firTier(j, v), b = MOD.FX.firSnow(j, v); a.computeBoundingBox(); b.computeBoundingBox(); G.fir.push([JSON.stringify(a.userData.fir) === JSON.stringify([j, v]), a.boundingBox.max.y, b.boundingBox.min.y, b.boundingBox.max.y, a.boundingBox.max.x, b.boundingBox.max.x]); }
console.log(JSON.stringify(G));""", 'export * as FX from "./FxShapes";')
    assert d["half"] > 1.8 * d["foot"], d   # estrecha abajo, ancha arriba
    for same, top, lo, hi, w, ws in d["fir"]:
        assert same and hi > top and 0.05 * top < lo < 0.55 * top and ws < 1.12 * w
    assert "userData?.fir" in read("Snow.ts") and "firSnow(" in read("Snow.ts")


@needs_node
def test_lo_que_crece_delante_no_llega_a_sus_zapatos():
    """Matas y flores de primer término: de pie, y en pantalla siempre por debajo de los pies del protagonista."""
    d = _node("""const res = {}; for (const n of ["farm", "backyard", "park", "hikingtrail", "golf", "drvshop", "gtvgov", "lateroad", "cancurb", "drivethru", "cannight"]) { const name = "toon_" + n, b = R.SETS[name](), c = b.cam ?? null, P = new THREE.PerspectiveCamera(), V = new THREE.Vector3(), M = new THREE.Matrix4(), f = R.fitPerson(name, 0.33), S = R.camDef(name); R.poseCamera(P, S, 0, f.dy, 0); P.updateMatrixWorld();
  const feet = V.set(0, 0, f.Z).project(P).y; let n2 = 0, worst = -9; b.s.traverse((o) => { if (!o.isInstancedMesh || !o.userData.decor) return; o.geometry.computeBoundingBox(); const top = o.geometry.boundingBox.max.y; if (top < 0.1) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const p = new THREE.Vector3().setFromMatrixPosition(M), k = new THREE.Vector3().setFromMatrixScale(M).y; if (p.z < f.Z + 0.6 || p.z > f.Z + 4 || Math.abs(p.x) > 2.7) continue; n2++; worst = Math.max(worst, new THREE.Vector3(p.x, top * k, p.z).project(P).y - feet); } }); res[n] = [n2, worst]; } console.log(JSON.stringify(res));""")
    assert d["farm"][0] >= 6 and d["golf"][0] <= 8, d   # en un campo de juego, casi nada
    assert all(d[n][0] == 0 for n in ("drvshop", "gtvgov", "lateroad", "cancurb", "drivethru", "cannight")), d   # ni una flor en el asfalto, aunque alrededor haya campo
    for n, (k, worst) in d.items():
        assert not k or worst < 0.045, (n, worst)   # como mucho, a la altura de la suela


@needs_node
def test_ningun_cesped_de_neon():
    d = _node("""const h = (c) => { const q = { h: 0, s: 0, l: 0 }; new THREE.Color(c).getHSL(q, THREE.SRGBColorSpace); return [q.h * 360, q.s, q.l]; }; console.log(JSON.stringify([0x5ac04a, 0x4aa84a, 0x3aa04a, 0x4ac84a, 0x7cc95a, 0x8cba5a, 0x3a5a4a, 0xe8d8a8, 0x9a9a9e].map((c) => [c, MOD.GR.softGreen(c), ...h(MOD.GR.softGreen(c)), MOD.GR.groundKind(MOD.GR.softGreen(c))])));""", 'export * as GR from "./Ground";')
    for c, q, hue, sat, _, kind in d[:4]:
        assert q != c and 96 <= hue <= 112 and sat <= 0.44 and kind == "grass", (hex(c), hue, sat)
    assert all(q == c for c, q, *_ in d[5:]), d[5:]   # los que ya estaban bien, y lo que no es hierba, no se tocan


@needs_node
def test_el_cielo_de_cada_sitio():
    """Todo exterior lleva su cielo dibujado; donde ya hay luna o Tierra hechas a mano, no sale otra; y `ownMode` lee la hora del propio sitio."""
    d = _node("""const names = Object.keys(R.SETS).filter((n) => !n.startsWith("toon_ringwall")), res = { sin: [], modos: {} }; for (const n of ["toon_beach", "toon_park", "toon_desert", "toon_campsite", "toon_cemetery", "toon_moon", "toon_catmoon", "toon_forest", "toon_suburb", "toon_whitehouse"]) { const b = R.SETS[n](); if (!b.s.userData.skyC) res.sin.push(n); else res.modos[n] = MOD.SK.ownMode(b.s.userData.skyC.top, b.s.userData.skyC.bottom); } console.log(JSON.stringify(res));""", 'export * as SK from "./Sky";')
    assert not d["sin"], d["sin"]
    assert d["modos"]["toon_park"] == "day" and d["modos"]["toon_campsite"] in ("sunset", "night") and d["modos"]["toon_cemetery"] in ("sunset", "night")
    sky = read("Sky.ts")
    assert "NO_ASTRO" in sky and "xyww" in sky   # al fondo del todo: no estorba ni cuesta donde no se ve
    assert "skyC" in read("Toon3D.tsx") and "SKY_CAM" in read("Toon3D.tsx")   # el sol y la luna, según el plano al empezar: no bailan con la cámara


@needs_node
def test_si_nieva_el_sitio_entero_esta_nevado():
    d = _node("""const res = {}; for (const n of ["toon_park", "toon_suburbstreet"]) { const w = []; for (const on of [false, true]) { MOD.KS.setSnowfall(on); let b; try { b = R.SETS[n](); } finally { MOD.KS.setSnowfall(false); } let k = 0; b.s.traverse((o) => { if (o.isMesh && o.material.color?.getHex?.() === 0xf8fbff) k += o.geometry.attributes.position.count; }); w.push(k); } res[n] = w; } console.log(JSON.stringify(res));""", 'export {setSnowfall} from "./KitSets"; export * as KS from "./KitSets";')
    for n, (dry, snow) in d.items():
        assert dry == 0 and snow > 2000, (n, dry, snow)


def test_los_charcos_solo_donde_se_hacen():
    wet = read("Wet.ts")
    assert 'const DRY = new Set(["sand", "snow"' in wet and "crown" in wet   # ni en la arena ni en la nieve; con salpicones
    assert "userData.suelo" in read("Dressing.ts") or "userData.suelo" in read("KitSets.ts")


@needs_node
def test_la_oreja_no_asoma_por_fuera_de_su_contorno():
    """La «C» de dentro iba pintada pero sobresalía: partía la línea del borde y la oreja salía como un garabato."""
    d = _node("""const k = new R.Kit(), h = new THREE.Group(); k.s.add(h); const res = []; for (const x of [-0.29, 0.29]) { const e = MOD.HB.cartoonEar(k, h, x, 0.29, 0.06, 0xf2b88f), c = e.children[0], p = c.geometry.attributes.position; let far = 0, side = 0, front = 9; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); far = Math.max(far, v.length() / 0.06); side = Math.max(side, Math.abs(v.x) / 0.06); front = Math.min(front, v.z / 0.06); } res.push({ far, side, front, d: Object.keys(c.material.defines) }); } console.log(JSON.stringify(res));""", 'export * as HB from "./HeadBits";')
    for q in d:
        assert q["far"] < 1.03 and q["side"] < 0.97 and q["front"] > 0.2, q   # pegada a la piel, por dentro de la silueta de frente
        assert {"CEL_PAINT", "CEL_CAST"} <= set(q["d"]), q
    assert "#if defined( OPAQUE ) && ! defined( CEL_PAINT )" in read("Cel.ts")   # lo pintado, sin línea también en un material opaco


@needs_node
def test_dos_planos_en_el_mismo_sitio_no_se_encuadran_igual():
    d = _node("""const K = MOD.KN; console.log(JSON.stringify({ a: K.kin("toon_icelake", "toon_icelakebite"), b: K.kin("toon_kitchen", "toon_office"), c: K.kin("toon_park", "toon_park"), face: [K.heady("you have a beard now", false), K.heady("the car is gone", true), K.heady("a bird lives on you", true), K.heady("a bird lives there", false)] }));""", 'export * as KN from "./Kin";')
    assert d["a"] and d["c"] and not d["b"], d
    assert d["face"] == [True, False, True, False], d   # la barba, siempre; el pájaro, solo si lo lleva encima
    assert "kin(" in read("InfoScene.tsx") and "near1" in read("Toon3D.tsx")


def test_la_puerta_se_agarra_por_el_tirador():
    """HOLD (la mano) y el tirador de `Pieces4.heldDoor` están en el mismo sitio."""
    g, p = read("Gestures.ts"), read("Pieces4.ts")
    hold = [float(v) for v in re.search(r"export const HOLD: \[number, number, number\] = \[([^\]]+)\]", g).group(1).split(",")]
    assert 0.5 < hold[0] < 0.62 and 0.9 < hold[1] < 1.05
    assert "export function heldDoor" in p and "if (HOLD.has(p.pose)" in read("Cartoon.ts")   # y la mano se cierra
    assert re.search(r"handTo\(q\.RA, near\(q, HOLD\[0\]", g)


@needs_node
def test_los_del_fondo_tambien_usan_las_manos():
    toon = read("Toon3D.tsx")
    assert toon.count("cartoonPass(m.root") >= 4 and 'MOOD[role] ?? p.mood, fx: seed, prop: undefined } as Person3D, t, rigFor)' in toon   # la gente del fondo pasa por las mismas manos que el reparto
    places = json.loads(read("kit_places.json"))["places"]
    assert len(places) > 600


@needs_node
def test_el_lado_lejano_de_la_cara_es_una_sola_linea():
    """Al girar la cara, la oreja y la patilla de aquel lado asomaban como una esquirla con su propia línea. De frente no cambia nada, y al acabar de dibujar la oreja vuelve a su sitio."""
    d = _node("""const H = MOD.HB, res = {}; for (const deg of [0, 6, 24, -24]) { const h = new THREE.Group(), k = new R.Kit(); k.s.add(h); [-0.29, 0.29].forEach((x) => H.cartoonEar(k, h, x, 0.29, 0.06, 0xf2b88f)); const chin = new THREE.Mesh(H.chinBeard(0.306), new THREE.MeshBasicMaterial()); chin.position.set(0, 0.29, 0.02); h.add(chin); h.rotation.y = deg * Math.PI / 180; k.s.updateMatrixWorld(true);
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 0.3, 5); cam.updateMatrixWorld(true); H.farSide(h, cam); const e = h.children.filter((o) => o.userData.ear === true).map((o) => o.position.x), p = chin.geometry.attributes.position; let l = -9, r = -9; for (let i = 0; i < p.count; i++) { if (p.getX(i) < -0.2) l = Math.max(l, p.getY(i)); if (p.getX(i) > 0.2) r = Math.max(r, p.getY(i)); }
  H.sidesBack(h); res[deg] = { e, l, r, back: h.children.filter((o) => o.userData.ear === true).map((o) => o.position.x) }; } console.log(JSON.stringify(res));""", 'export * as HB from "./HeadBits";')
    assert d["0"]["e"] == [-0.29, 0.29] and abs(d["0"]["l"] - d["0"]["r"]) < 1e-3 and d["0"]["l"] > 0.05   # de frente, las dos orejas y las dos patillas
    assert d["24"]["e"][1] < 0.24 and d["24"]["e"][0] == -0.29 and d["24"]["r"] < d["24"]["l"] - 0.08, d["24"]   # mira hacia +x: ese lado es el que se esconde
    assert d["-24"]["e"][0] > -0.24 and d["-24"]["l"] < d["-24"]["r"] - 0.08, d["-24"]
    assert all(q["back"] == [-0.29, 0.29] for q in d.values())
    toon = read("Toon3D.tsx")
    assert "heads.forEach((h) => farSide(h, c))" in toon and toon.index("heads.forEach((h) => farSide(h, c))") < toon.index("heads.forEach(sidesBack)")


@needs_node
def test_cada_interior_lleva_la_pared_de_lo_que_es():
    """RoomPaint.ts: papel en las casas, ladrillos en un bar o un garaje, franja pintada en una clínica o un colegio; y el mismo sitio, siempre la misma."""
    d = _node("""const W = (a, s = 5) => MOD.RP.wallStyle(a, s); console.log(JSON.stringify({ casa: [0, 1, 2].map((s) => W("den cozy living room", s)), bar: W("bar dive bar"), clinica: W("dentist office"), cole: W("classroom school"), oficina: W("office open plan"), otra: W("den cozy living room", 1) }));""", 'export * as RP from "./RoomPaint";')
    assert set(d["casa"]) == {"stripes", "diamonds", "plain"} and d["bar"] == "bricks" and d["clinica"] == d["cole"] == "band" and d["oficina"] == "plain" and d["otra"] == d["casa"][1]
    rp, gr, kit, toon = read("RoomPaint.ts"), read("Ground.ts"), read("KitSets.ts"), read("Toon3D.tsx")
    assert "S = 2048" in rp and "ROOM_M = 4, WALL_M = 5" in rp and "ClampToEdgeWrapping" in rp   # nítido a la distancia del personaje; por encima de 5 m, lisa
    assert 'has("cel_look") ? drawnFloor(kind) : floorTexture(kind)' in gr
    assert kit.count("finishWall(back") == 2   # también las salas con su propio suelo de tablas o de cuadros
    assert "indoorFloors(k, name)" in toon and "/garage|carwash|stash/" in toon   # y los interiores hechos a mano: ninguna cafetería con losas de la calle


@needs_node
def test_la_luna_de_la_historia_no_se_repite_en_el_cielo():
    """Rocco salva la luna que empujaba el gato y en el plano siguiente había otra en el cielo; y «con una pata en la luna» llenaba de cráteres la azotea."""
    d = _node("""const K = MOD.KN, S = MOD.DR.surfaceOf; const st = MOD.SK, sky = (on) => { K.setStoryMoon(on); return K.storyMoon(); };
console.log(JSON.stringify({ own: ["toon_catmoon", "toon_catdark", "toon_catyawn", "toon_moon", "toon_campsite", undefined].map((n) => K.ownsMoon(n)), flag: [sky(true), sky(false)], suelo: [S("catmoon a rooftop at night, the cat sits on the ledge with one paw on the moon", false, 0x2a2e48, 0x4a4e62), S("moon surface of the Moon: grey dust with craters", false, 0xa8a8ae), S("toon_moon", false, 0xa8a8ae), S("cdlmoon surface of the Moon with a lunar lander", false, 0xb8bcc4)] }));""", 'export * as KN from "./Kin"; export * as DR from "./Dressing"; export * as SK from "./Sky";')
    assert d["own"] == [True, True, False, False, False, False] and d["flag"] == [True, False]
    assert d["suelo"] == ["roof", "moon", "moon", "moon"]
    assert "setStoryMoon(p.scenes.some(" in read("Episode.tsx") and '!(mode === "night" && storyMoon())' in read("Sky.ts")


@needs_node
def test_ninguna_torre_lisa_detras_del_titular():
    d = _node("""const b = R.SETS.toon_catyawn(); let lit = 0; b.s.traverse((o) => { if (o.isMesh && o.material?.color?.getHex && [0xffe2a0, 0xffc870].includes(o.material.color.getHex())) lit += o.geometry.attributes.position.count; }); console.log(JSON.stringify({ lit }));""")
    assert d["lit"] > 1500, d
    assert "front = false" in read("Pieces3.ts") and "?.length === 0)" in read("KitSets.ts")


@needs_node
def test_al_que_se_nombra_se_le_ve_y_saluda():
    """«AND YOUR BROTHER», y el hermano fuera del plano o detrás de la madre. Se cambia de sitio con el que está mejor puesto y saluda, lleve lo que lleve en la mano."""
    d = _node("""const s = new THREE.Scene(), k = R.crowdMaker(s, "home", "stare", ["mom", "dad", "brother", "grandma"]), c = R.buildCrowd(s, "stare:4", [], k), view = { id: "x", u: (x, y, z) => x / (1.55 + 0.33 * Math.max(0, 1 - z)) };
const at = (mark, t = 0.5) => { c.setMark(mark, t); c.update(true, -0.2, 0.6, 0, 2, 99, [], -1, view); s.updateMatrixWorld(true); return c.members.map((m) => { const h = []; m.root.traverse((o) => { if (o.userData.handRig) h.push(o.getWorldPosition(new THREE.Vector3()).y); }); return { u: view.u(m.root.position.x, 1.3, m.root.position.z), z: m.root.position.z, hand: Math.max(...h), low: Math.min(...h) }; }); };
console.log(JSON.stringify({ none: at(-1), named: [0, 1, 2, 3].map((i) => at(i)[i]), later: at(2, 2.5)[2] }));""")
    for i, q in enumerate(d["named"]):
        assert abs(q["u"]) < 0.8, (i, q)
        assert q["hand"] > d["none"][i]["hand"] and q["low"] > d["none"][i]["low"] + 0.2, (i, q, d["none"][i])   # con los dos brazos arriba
    assert d["later"]["low"] < d["named"][2]["low"] - 0.2, d["later"]   # y luego vuelve a lo suyo
    toon = read("Toon3D.tsx")
    assert "crowd?.setMark(castMark ?? -1, bt);" in toon and "if (down > 0.34) ar.visible = false;" in toon   # y la flecha, solo si cabe debajo del titular


@needs_node
def test_en_las_salas_hondas_lo_suyo_se_ve():
    """En el gimnasio, el museo o la sala de servidores lo propio del sitio estaba a ±4–6 m y el plano vertical enseña ±2,3 en medio: se veía la pared y un banco de relleno."""
    d = _node("""const res = {}; for (const n of ["petstore", "autoshop", "museum", "serverroom", "hallway", "backstage", "hrtrench", "tvstudio"]) { const b = R.SETS["toon_" + n](), stand = R.camDef("toon_" + n).stand, B = new THREE.Box3(); let seen = 0, own = 0;
b.s.updateMatrixWorld(true); for (const q of b.s.userData.piezas) { if (!q.own) continue; own++; const z = (q.box.min.z + q.box.max.z) / 2, lim = (1.6 * (8.45 + stand - z)) / 8.45, w = q.box.max.x - q.box.min.x, vis = Math.min(q.box.max.x, lim) - Math.max(q.box.min.x, -lim); if (vis > 0.45 * Math.min(w, 2 * lim)) seen++; } res[n] = [seen, own]; } console.log(JSON.stringify(res));""")
    for n, (seen, own) in d.items():
        assert seen >= 3 or seen >= 0.6 * own, (n, d)


@needs_node
def test_los_sitios_basicos_tienen_lo_suyo():
    """Aparcamiento, gasolinera, garaje, ferretería, aeropuerto, caravanas, cuarto del bebé y metro: eran paredes lisas con dos rectángulos azules."""
    want = {"lot": ["storefront", "car", "lamp"], "gas": ["gas_canopy", "storefront", "car"], "garage": ["tool_wall", "workbench", "kid_bike"], "hardware": ["lumber", "paint_cans", "ladder"], "airport": ["airliner", "control_tower"],
            "trailer": ["camper", "flamingo"], "nursery": ["crib", "teddy"], "museum": ["dino"]}
    places = {p["name"]: p for p in json.loads(read("kit_places.json"))["places"]}
    for n, kinds in want.items():
        have = [q[0] for q in places[n]["props"]]
        assert all(k in have for k in kinds), (n, have)
        assert n == "museum" or places[n]["remake"] is True
    assert places["subway"]["hx"] < 2.3 and places["subway"]["props"][0][0] == "subway_car"   # un vagón es estrecho: la cámara no se sale de él
    assert "own && !p.remake" in read("KitSets.ts") and "if (cam0) A.CAMS[name] = cam0" in read("KitSets.ts")
