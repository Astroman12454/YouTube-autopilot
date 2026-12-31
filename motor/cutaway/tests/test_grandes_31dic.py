"""31-12-2026 (Luis: «hay que seguir mejorando los gráficos, escenarios y personajes y cómo se ven los vídeos»): lo que llena la pantalla. Dibujos siempre nítidos (`Sharp.ts`), el decorado con línea de fondo
(`Tidy.backdrops`), el mantel, la casa, la puerta y el morro del coche (`Fronts.ts`), el supermercado, la ciudad y el mar (`Vistas.ts`), lo que se ve por la ventana (`Outlook.ts`) y la noche con luz en la acera."""
import json
import re

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, SRC, rig
from cutaway.tests.test_manos_jardin_31dic import KIT

HAND = {n: p for n, p in PLACES.items() if any(q[0] == "plano" for q in p.get("props", []))}
SCENE = """const flags = (n) => { const { b } = site(n); return Object.fromEntries(b.s.children.filter((o) => o.userData.pieza && !["actor", "fondo"].includes(o.userData.pieza)).map((o) => [o.userData.pieza, o.userData.story ? !!o.userData.celSet : null])); };
"""


def have(*names):
    L = [n for n in names if n in PLACES]
    if not L:
        pytest.skip("sin esos sitios")
    return L


# ---------------------------------------------------------------------------------------------- nítido
def test_a_drawing_has_as_many_dots_as_it_takes_on_screen():
    """Uno de cinco metros, uno de cerca y uno que aparece de golpe (a escala 0,001) se pintan más finos; el lejano se queda; nunca más de lo que aguanta la máquina; la copia de una textura va con la suya."""
    r = rig(KIT + """
      Vw.lookFrom([["actor", 0, 0], ["plano", 0, 0, 0, { d: 5, y: 1.4 }]]); let calls = 0;
      const tex = (w, h) => { const cv = { width: w, height: h, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }; return Sh.repaintable(new THREE.CanvasTexture(cv), w, h, () => { calls++; }); };
      const put = (w, h, z, t, s = 1, x = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, 1.4, z); m.scale.setScalar(s); S.add(m); return t; }; const S = new THREE.Scene();
      const wall = put(5, 0.4, 0, tex(384, 31)), near = put(0.4, 0.4, 3, tex(200, 200)), pop = put(3, 1, 0, tex(384, 128), 0.001), far = put(0.5, 0.5, -20, tex(384, 384)), huge = put(9, 9, 1, tex(384, 384)), src = tex(384, 128), copy = src.clone(); put(4, 1, 0, copy);
      out.n = Sh.sharpen(S); out.w = Object.fromEntries(Object.entries({ wall, near, pop, far, huge, src }).map(([k, t]) => [k, [t.image.width, t.image.height]])); out.again = Sh.sharpen(S); out.calls = calls; out.v = [copy.version, far.version]; out.most = Sh.MOST;""")
    w = r["w"]
    assert w["wall"][0] > 2000 and w["near"][0] > 380 and w["pop"][0] > 1200 and w["src"][0] > 1500, w
    assert w["far"] == [384, 384] and max(w["huge"]) <= r["most"]["side"] and w["huge"][0] * w["huge"][1] <= 1.02 * r["most"]["area"], w
    assert r["n"] == r["calls"] == 5 and r["again"] == 0 and r["v"][0] > 0, r


def test_no_shelf_nor_cloth_is_blown_up_any_more():
    """Medido en 590 sitios: las baldas salían ampliadas tres veces y el mantel, hasta cuatro. (Un mantel de tres metros o una alfombra entera, vistos de cerca, llegan al tope del lienzo: ahí se deja un cuarto de más.)"""
    names = have("fcadult", "avin", "hbover", "mdcass", "nkone", "wcplate")
    r = rig(f"""const P = {json.dumps({n: PLACES[n]["props"] for n in names})}; for (const n of {json.dumps(names)}) {{ const {{ b, turn }} = site(n); Vw.lookFrom(P[n]); if (turn) Vw.VIEW.at.forEach((v) => {{ v.ry = turn; }}); let worst = 0; b.s.traverse((o) => {{ const m = o.isMesh && o.material?.map; if (m?.image?.hd > 2) worst = Math.max(worst, Sh.blur(o, m).near - (m.image.width >= Sh.MOST.side || m.image.width * m.image.height > 0.98 * Sh.MOST.area ? 0.25 : 0)); }}); out[n] = worst; }}""")
    assert all(0 < v < 1.13 for v in r.values()), r


# ---------------------------------------------------------------------------------------------- el fondo es un fondo
def test_walls_houses_and_aisles_have_background_lines():
    """La fachada, la pared del banco y las estanterías, con línea de fondo; el coche, el sofá, la mesa puesta, la tarta y quien sale, con la suya."""
    names = have("ndrock", "gbbye", "fcadult", "nkone", "gzjudge", "pksee", "hbover", "ocguy", "xgnofly", "dtshow")
    r = rig(SCENE + f"for (const n of {json.dumps(names)}) out[n] = flags(n);")
    flat = {(n, k): v for n, q in r.items() for k, v in q.items()}
    big = [v for (n, k), v in flat.items() if k in ("front_porch", "aisle_wall", "bank_room", "court_wall") and v is not None]   # `null`: ya iba de fondo (`bg`)
    assert len(big) >= 3 and all(big), flat
    assert not any(v for (n, k), v in flat.items() if k in ("car_face", "striped_couch", "dine_table", "bday_cake", "bar_front", "recliner", "boss_desk", "big_check")), flat


def test_the_script_can_say_otherwise_and_what_acts_is_never_scenery():
    r = rig("""
      const scene = (kind, w, h, d, z, extra = {}) => { const s = new THREE.Scene(), g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial()); m.position.y = h / 2; g.add(m); g.position.z = z; Object.assign(g.userData, { pieza: kind, story: true, ...extra }); s.add(g); backdrops(s, { x: 0, z: 0, ry: 0 }); return !!g.userData.celSet; };
      out.wall = scene("brick_side", 6, 3, 0.2, -2); out.tale = scene("brick_side", 6, 3, 0.2, -2, { tale: true }); out.truck = scene("fire_truck", 8, 3, 2.4, -3); out.rex = scene("t_rex", 6, 5, 3, -3); out.front = scene("window_frame", 6, 3, 0.2, 1.5); out.lamp = scene("lamp", 0.4, 1.7, 0.4, -2.2); out.far = scene("market_stall", 2.6, 2.4, 1.2, -3.4); out.near = scene("market_stall", 2.6, 2.4, 1.2, -0.9);
      const g = scene("x", 1, 1, 1, 0); void g; const s = new THREE.Scene(), q = new THREE.Group(), a = new THREE.Group(), big = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.2)); a.userData.celActor = true; a.add(big); q.add(a); Object.assign(q.userData, { pieza: "stage_show", story: true }); q.position.z = -2; s.add(q); backdrops(s, { x: 0, z: 0, ry: 0 }); out.person = !!q.userData.celSet;""")
    assert r["wall"] and r["far"] and not any(r[k] for k in ("tale", "truck", "rex", "front", "lamp", "near", "person")), r


def test_a_painted_board_a_centimetre_thick_has_no_broken_line():
    """Los listones de una fachada levantan un centímetro y se ven a seis metros (0,0015 de la distancia): por debajo de eso no hay línea, y la que hay nace fina."""
    s = (SRC / "Cel.ts").read_text(encoding="utf-8")
    lo, hi = map(float, re.search(r"float rise = smoothstep\(paint \? ([\d.]+) : [\d.]+, paint \? ([\d.]+) : [\d.]+, jump\)", s).groups())
    some = float(re.search(r"paint \? \(who \? [\d.]+ : ([\d.]+)\)", s).group(1))
    assert 0.0015 < lo < hi < 0.005 and some > 0.0015


def test_the_shadow_of_a_far_hand_is_not_a_stain_on_the_shirt():
    """La sombra propia solo cuenta si lo que la hace está pegado (la visera, la barbilla, un brazo apoyado)."""
    s = (SRC / "Cel.ts").read_text(encoding="utf-8")
    gap = float(re.search(r"OWN_GAP = ([\d.]+)", s).group(1))
    assert 0.12 < gap < 0.26 and "step( celGap, z - m )" in s and "sh.uniforms.celGap = OWN.gap" in s


# ---------------------------------------------------------------------------------------------- mantel, puerta, casa y coche
def test_the_cloth_hangs_with_folds_and_the_top_does_not_move():
    """Lo que va encima se apoya igual que antes; el mantel cae lo que pide el sitio, hace pliegues y tapa también los lados."""
    r = rig(KIT + """
      const k = kit(), g = k.group(0, 0, 0); Ft.tablecloth(k, g, 2.6, 0.74, 0.95, 0.4, 0xd6262e); k.s.updateMatrixWorld(true); const cloth = g.children.find((m) => m.geometry.type === "BufferGeometry"), P = cloth.geometry.attributes.position, hem = [], top = []; for (let i = 0; i < P.count; i++) { if (P.getY(i) < 0.4) hem.push([P.getX(i), P.getZ(i)]); if (P.getY(i) > 0.74) top.push(P.getY(i)); }
      const b = box(g), front = hem.filter(([x, z]) => Math.abs(x) < 1.1 && z > 0.4).map(([, z]) => z), waves = front.filter((z, i) => i && i < front.length - 1 && z > front[i - 1] && z >= front[i + 1]).length;
      out.box = [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; out.waves = waves; out.deep = Math.max(...front) - Math.min(...front); out.sides = [hem.filter(([x, z]) => x < -1.28 && z < 0).length, hem.filter(([x, z]) => x > 1.28 && z < 0).length];
      const w = k.group(5, 0, 0); Ft.plankTop(k, w, 1.8, 0.74, 0.8, 0x9a6638); k.s.updateMatrixWorld(true); out.wood = box(w).max.y;""")
    x0, x1, y0, y1, z0, z1 = r["box"]
    assert 0.74 <= y1 < 0.755 and 0.26 < y0 < 0.36 and 0.74 <= r["wood"] < 0.755                  # el tablero, donde estaba
    assert -1.42 < x0 < -1.3 and 1.3 < x1 < 1.42 and z1 < 0.6
    assert r["waves"] >= 6 and 0.03 < r["deep"] < 0.09 and min(r["sides"]) > 4, r


def test_every_dressed_table_uses_it():
    names = [n for n in have("hbover", "lstable", "xcdinner", "ffdinner", "ytsits")]
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); const g = kin(b, "dine_table")[0]; out[n] = [g.children.filter((m) => m.isMesh).length, box(g).max.y]; }}""")
    assert all(n >= 3 for n, _ in r.values()), r


def test_the_house_has_a_roof_that_goes_up_and_nothing_overlaps():
    """Tejado hacia arriba y hacia atrás, el número en su placa por delante de las tablas y ninguna contraventana encima del farol ni de la puerta."""
    names = have("ndrock", "gbbye", "wjgary", "twsun", "nbneed", "xxau")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), g = kin(b, "front_porch")[0]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const L = []; g.traverse((m) => {{ if (m.isMesh && m.visible && m.material.side !== THREE.BackSide) L.push([m, box(m)]); }}); const roof = L.filter(([, q]) => q.max.x - q.min.x > 5.8 && q.max.y - q.min.y > 0.8).map(([, q]) => q)[0], eave = 3.46;
      const sh = L.filter(([, q]) => {{ const w = q.max.x - q.min.x, h = q.max.y - q.min.y; return Math.abs(w - 0.3) < 0.02 && Math.abs(h - 1.24) < 0.03; }}).map(([, q]) => [q.min.x, q.max.x]), lamp = L.filter(([, q]) => Math.abs(q.max.y - q.min.y - 0.19) < 0.02 && q.max.x - q.min.x < 0.13).map(([, q]) => (q.min.x + q.max.x) / 2), num = L.filter(([m]) => m.userData.letras && m.position.x === 0).map(([m, q]) => q.min.z);
      out[n] = {{ roof: roof && [roof.min.y, roof.max.y, roof.min.z, roof.max.z], sh, lamp, num: Math.min(...num, 9) }}; }}""")
    for n, q in r.items():
        assert q["roof"] and q["roof"][0] > 3.3 and q["roof"][1] > 4.4 and q["roof"][2] < -1, (n, q)   # sube hacia atrás
        assert q["sh"] and all(abs((a + b) / 2 - x) > 0.24 for a, b in q["sh"] for x in q["lamp"]), (n, q)


def test_an_open_door_shows_a_hall_and_has_its_panels():
    r = rig(KIT + """
      const k = kit(), l = k.group(0, 0, 0); Ft.doorLeaf(k, l, 0.96, 2.08, 0.05, 0x2f7a6a); k.s.updateMatrixWorld(true); const z = l.children.map((m) => box(m)); out.faces = [z.filter((b) => b.min.z > 0.02 && b.max.x - b.min.x > 0.2).length, z.filter((b) => b.max.z < -0.02 && b.max.x - b.min.x > 0.2).length]; const b = box(l); out.size = [b.min.x, b.max.x, b.max.y];""")
    assert min(r["faces"]) >= 8 and -0.05 < r["size"][0] and r["size"][1] < 1.0 and r["size"][2] < 2.12, r
    s = (SRC / "Pieces15.ts").read_text(encoding="utf-8")
    assert "hallway(c, w, h" in s and "corridor(c, w, h" in (SRC / "Pieces35.ts").read_text(encoding="utf-8")


def test_the_car_nose_is_in_the_old_place():
    """El que conduce, la matrícula y las ruedas siguen donde estaban: el morro nuevo no se sale del de antes ni sube por delante del parabrisas."""
    r = rig(KIT + """
      const k = kit(), q = k.group(0, 0, 0); Ft.carNose(k, q, 0xc8414a, {}); k.s.updateMatrixWorld(true); const b = box(q); out.box = [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; out.n = q.children.length;""")
    x0, x1, y0, y1, z0, z1 = r["box"]
    assert -1.06 < x0 and x1 < 1.06 and y0 > 0.12 and y1 < 1.0 and z0 > -0.35 and z1 < 1.0 and r["n"] > 25, r


# ---------------------------------------------------------------------------------------------- supermercado, ciudad y mar
SPY = """const spy = () => { const T = [[1, 0, 0, 1, 0, 0]], L = { rect: 0, fill: 0, colors: new Set(), out: 0, W: 0 }; let fs = "", mx = 0; const c = { canvas: {}, set fillStyle(v) { fs = v; if (typeof v === "string") L.colors.add(v); }, get fillStyle() { return fs; }, createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 10 }) }; return { L, c: new Proxy(c, { get: (t, k) => k in t ? t[k] : (...a) => { if (k === "fillRect" || k === "rect" || k === "roundRect") { L.rect++; mx = a[0] + a[2]; if (mx > L.W * 1.35) L.out++; } if (k === "fill") L.fill++; }, set: (t, k, v) => { t[k] = v; return true; } }) }; };
"""


def test_every_shelf_is_different_and_has_many_products():
    r = rig(SPY + """
      const kinds = new Set(); out.w = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const { L, c } = spy(); L.W = 1e9; const w = Vi.product(c, k, 0, 100, 100, "#e0483a", "#2f86d8", 1); kinds.add(Math.round(w)); return [w, L.fill]; }); out.kinds = kinds.size;
      out.rows = [1, 2, 3, 4, 5].map((s) => { const { L, c } = spy(); L.W = 2300; Vi.shelfRow(c, 2300, 180, s); return [L.fill, L.colors.size, L.out]; });""")
    assert r["kinds"] >= 7 and all(20 < w < 70 and n >= 3 for w, n in r["w"]), r["w"]
    assert all(n > 60 and k >= 8 and o == 0 for n, k, o in r["rows"]) and len({tuple(q) for q in r["rows"]}) == 5, r["rows"]


def test_the_city_has_windows_at_any_hour():
    r = rig(SPY + """for (const k of Object.keys(Vi.SKIES)) { const { L, c } = spy(); L.W = 1e9; Vi.skyline(c, 800, 560, k, 3); out[k] = [L.rect, L.colors.size]; }""")
    assert set(r) == {"dawn", "day", "dusk", "night"} and all(n > 150 and k >= 5 for n, k in r.values()), r


def test_the_sea_has_crests_and_no_visible_end():
    """Filas anchas (no se ve el final), en pico por arriba y redondas por abajo, y que se repiten sin salto al moverse."""
    r = rig(KIT + """
      const k = kit(), g = k.group(0, 0, 0); Vi.seaRows(k, g, { n: 3, dz: 0.7, amp: 0.1 }); const top = (m) => { const P = m.geometry.attributes.position, n = P.count / 7, L = []; for (let i = 0; i < n; i++) L.push([P.getX(i), P.getY(i)]); return L; }; out.rows = g.children.length; const T = top(g.children[1]), y = T.map((p) => p[1]); out.span = [T[0][0], T[T.length - 1][0]]; out.amp = [Math.min(...y), Math.max(...y)];
      const hi = y.filter((v) => v > Math.max(...y) - 0.03).length, lo = y.filter((v) => v < Math.min(...y) + 0.03).length; out.peaky = lo / hi; k.ups.forEach((f) => f(0)); const x0 = g.children.map((m) => m.position.x); k.ups.forEach((f) => f(37.3)); out.move = g.children.map((m, i) => Math.abs(m.position.x - x0[i])); out.meets = typeof g.userData.meets;""")
    assert r["rows"] == 3 and r["span"][1] - r["span"][0] >= 26 and -0.08 < r["amp"][0] and r["amp"][1] < 0.08
    assert r["peaky"] > 2 and all(0 <= v < 2.2 for v in r["move"]) and r["meets"] == "function", r


def test_no_road_line_is_painted_on_the_sea():
    """Un suelo azul, morado o granate no es asfalto: al mar le salía una raya amarilla de carretera por delante (21 sitios)."""
    names = have("cksinks", "shocean", "shboss2", "ernews", "ddwake")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); let k = 0; b.s.traverse((o) => {{ if (o.name === "suelo_delante" || o.userData.stripe) k++; }}); out[n] = k; }}""")
    assert not any(r.values()), r


def test_open_water_reaches_the_camera():
    names = have("openocean", "shboss2")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); let z = -99; b.s.traverse((o) => {{ if (o.isMesh && o.userData.water) z = Math.max(z, box(o).max.z); }}); out[n] = z; }}""")
    assert all(z > 8 for z in r.values()), r


# ---------------------------------------------------------------------------------------------- por la ventana
def test_the_same_room_has_the_same_view_and_other_rooms_another():
    """La vista sale de cómo es la habitación, no de lo que se montó antes (cada trozo del vídeo lo dibuja una máquina distinta)."""
    r = rig("""
      const view = (n) => { const { b } = site(n), L = []; b.s.traverse((o) => { const m = o.isMesh && o.material?.map; if (m?.name?.startsWith("pared-calle-day") && o.visible) L.push(m.name); }); return [...new Set(L)].sort(); }, N = ["classroom", "dayoffice", "bedroom", "hospital", "kitchen"].filter((n) => R.SETS["toon_" + n]);
      out.a = Object.fromEntries(N.map((n) => [n, view(n)])); out.b = Object.fromEntries([...N].reverse().map((n) => [n, view(n)]));""")
    assert r["a"] == r["b"] and any(r["a"].values()), r


def test_windows_of_one_story_show_the_same_place():
    names = have("mdlook", "mdcass", "mdburg", "mdyes", "mdotis")
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), L = new Set(); b.s.traverse((o) => {{ const m = o.isMesh && o.material?.map; if (m?.name?.startsWith("pared-calle-day")) L.add(m.name); }}); out[n] = [...L]; }}""")
    assert len({tuple(v) for v in r.values() if v}) == 1, r


def test_what_is_outside_fits_the_story():
    r = rig("""out.s = [["the beach house in Florida", ""], ["a cabin in the mountains", ""], ["the ranch kitchen in Texas", ""], ["his apartment, 4B", ""], ["mom's kitchen", "kitchen"], ["the office on a monday", "office"]].map(([t, k]) => Ol.sceneOf(t, k));
      out.kinds = new Set(Array.from({ length: 6 }, (_, i) => streetView("day", false, "suburb", i).name)).size; out.wrap = streetView("day", false, "suburb", 7).name === streetView("day", false, "suburb", 1).name;""")
    assert r["s"] == ["sea", "mountain", "country", "street", "suburb", "street"] and r["kinds"] == 6 and r["wrap"]


def test_something_told_outside_is_not_hidden_by_the_view():
    """Lo que el guion pone al otro lado del cristal se ve: ahí no hay vista dibujada."""
    s = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert 'q.name === "cristal_day"' in s and "B.max.z < z0 - 0.2" in s


# ---------------------------------------------------------------------------------------------- la noche
def test_lit_glass_lights_the_pavement():
    """Un escaparate, una puerta o una ventana encendida dejan su charco delante; un letrero de arriba, no; cuatro como mucho."""
    r = rig("""
      const s = new THREE.Scene(), g = new THREE.Group(), add = (w, h, x, y, z, m, d = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); Object.assign(q.userData, d); g.add(q); return q; }, lit = new THREE.MeshBasicMaterial({ color: 0xffdf90 }); g.userData.pieza = "shop_street"; s.add(g);
      add(2.1, 1.6, 0, 1.4, -3, lit); add(3, 0.7, 0, 3.4, -3, lit); add(0.8, 1.2, 2.2, 1.3, -3, new THREE.MeshBasicMaterial({ color: 0x223355 })); add(1.2, 1, -3, 1.4, -3, lit, { letras: 0.4 }); s.updateMatrixWorld(true); out.one = litPanes(s).map((v) => [v.x, v.z, v.w]); for (let i = 0; i < 9; i++) add(1, 1, i, 1.2, -3, lit); s.updateMatrixWorld(true); out.many = litPanes(s).length; g.userData.pieza = "tv_set"; out.none = litPanes(s).length;""")
    assert len(r["one"]) == 1 and abs(r["one"][0][0]) < 0.01 and -2.4 < r["one"][0][1] < -1.4 and r["one"][0][2] < -1, r
    assert r["many"] == 4 and r["none"] == 0


def test_a_plant_leaves_one_clean_shadow():
    r = rig(KIT + """const k = kit(), g = k.group(0, 0, 0); Ga.broadLeaves(k, g, { y0: 0.9, y1: 1.6 }); const S = []; g.traverse((m) => { if (m.isMesh && m.castShadow) S.push([m.name, m.material.colorWrite]); }); out.s = S;""")
    assert r["s"] == [["sombra", False]], r


def test_the_door_chain_does_not_hang_in_the_air():
    s = (SRC / "Pieces35.ts").read_text(encoding="utf-8")
    assert re.search(r"chain\.visible = Math\.abs\(L\.rotation\.y\) < 0\.1; loose\.visible = !chain\.visible", s)
