"""LO QUE SE REPETÍA EN TODOS LOS VÍDEOS (26-12-2026, tarde; Luis: «hay que seguir las mejoras visuales»; los 12 vídeos del día, plano a plano).

La misma zapatería verde en ocho de doce, el cuarto de abajo de todos los planos vacío, la gente de los grupos con otro acabado que los demás, una cama que era un cajón, las mismas dos
franjas de sol en todas las paredes, el mismo globo en todos los cielos y quien empuja el carro metido siempre dentro."""
import json
import re
import zlib

from cutaway.engine import catalogo, run
from cutaway.engine import validate as V

from .test_grupos_25dic import SRC, _node, needs_node

EXTRA = 'export * as TW from "./Town"; export * as FO from "./Fore"; export * as SG from "./SkyGuests"; export * as PU from "./Push"; export * as RI from "./Rides"; export * as BD from "./Bedding"; export * as PA from "./Paint"; export * as CE from "./Cel"; export * as SA from "./Same";'
PLACES = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]


def src(n: str) -> str:
    return (SRC / n).read_text(encoding="utf-8")


def test_cada_video_su_barrio():
    a, b = run.town({"format": "humor", "episode_id": "2026-12-26-left-cart-01-en"}), run.town({"format": "humor", "episode_id": "2026-12-26-what-day-01-en"})
    assert a != b and a == zlib.crc32(b"2026-12-26-left-cart-01-en") % 999983 + 1 and run.town({"format": "case", "episode_id": "x"}) == 0
    for f in ("run.py", "preview.py"):
        assert '"town": town(ep)' in (SRC.parents[1] / "engine" / f).read_text(encoding="utf-8") or "town(ep)" in (SRC.parents[1] / "engine" / f).read_text(encoding="utf-8"), f


@needs_node
def test_tiendas_y_casas_distintas_en_cada_video():
    """Los tres colores de catálogo que se copian de guion en guion ya no son siempre las mismas tres tiendas; lo que el guion pide con un rótulo no se toca; y sin semilla, todo como estaba."""
    d = _node("""const { TW } = MOD, C = [0x6a8ab8, 0xc8a85a, 0x8a9a6a], OUT = { off: C.map((c) => TW.shopOf(c, "")), by: [], sign: [], perm: true };
for (let s = 1; s <= 40; s++) { TW.setTown(s * 7919); const S = C.map((c) => TW.shopOf(c, "")); OUT.by.push(S.map((q) => q ? q.goods ?? q.kind ?? JSON.stringify(q).slice(0, 60) : null)); OUT.sign.push(TW.shopOf(C[0], "JOE'S GARAGE")); const p = TW.deal(18, 3); OUT.perm &&= new Set(p).size === 18 && p.every((v) => v >= 0 && v < 18); }
TW.setTown(0); console.log(JSON.stringify(OUT));""", EXTRA)
    assert d["off"] == [None] * 3 and d["perm"] and all(q is None for q in d["sign"])
    assert all(len(set(map(str, q))) == 3 for q in d["by"]), "dos puestos de la misma calle, la misma tienda"
    assert len({str(q) for q in d["by"]}) > 30, "casi todos los vídeos con las mismas tiendas"


@needs_node
def test_algo_del_sitio_por_delante():
    """Cada sitio sabe qué lleva en primer término, cada pieza se construye y cabe en su esquina, y se elige con un hueco fijo por persona (no con la postura: dos máquinas darían esquinas distintas)."""
    d = _node("""const { FO } = MOD, P = """ + json.dumps([[p["name"], p.get("desc", ""), bool(p.get("indoor"))] for p in PLACES]) + """, K = new Set(FO.FORE_KINDS), bad = [], used = {};
for (const [n, t, i] of P) { const L = FO.foreKinds(`${n} ${t}`, i); if (!L.length || L.some((q) => !K.has(q))) bad.push(n); L.forEach((q) => { used[q] = (used[q] ?? 0) + 1; }); }
const box = {}; for (const [n, t, i] of P.filter((_, j) => j % 9 === 0)) { const k = new R.Kit(); FO.buildFore(k, n, t, i); for (const m of k.s.userData.fore.made) { const q = (box[m.k] ??= [0, 0]); q[0] = Math.max(q[0], m.w); q[1] = Math.max(q[1], m.h); if (!Number.isFinite(m.w + m.h)) bad.push(n + " NaN"); } }
const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 9); c.lookAt(0, 1, 0); c.updateMatrixWorld(); console.log(JSON.stringify({ bad, kinds: Object.keys(used).length, box, rect: FO.standRect(0, 0, c) }));""", EXTRA)
    assert not d["bad"] and d["kinds"] >= 35, d["bad"][:8]
    assert all(0.1 < w < 0.62 and 0.08 < h < 0.9 for w, h in d["box"].values()), {k: v for k, v in d["box"].items() if not (0.1 < v[0] < 0.62 and 0.08 < v[1] < 0.9)}
    x0, y0, x1, y1 = d["rect"]
    assert x0 < 540 < x1 and y1 - y0 > 300
    t = src("Toon3D.tsx")
    assert "placeFore(b.s, c, PRE_CAM, stKey" in t and "const stKey = stS ? `${shotKey}|${stS.step.n}` : shotKey" in t and "standRect(w1.X, w1.Z, PRE_CAM" in t and t.index("PRE_CAM.copy(c, false)") < t.index("const boomShake") < t.index("placeFore(b.s, c, PRE_CAM")


@needs_node
def test_la_gente_de_los_grupos_lleva_el_acabado_del_reparto():
    d = _node("""const s = new THREE.Scene(), mk = R.crowdMaker(s, "casual", "stare", undefined, R.crowdFolk("toon_downtown", "casual", 6)), M = [0, 1, 2, 3].map((i) => mk(i * 3, i)); console.log(JSON.stringify(M.map((m) => !!m.root.userData.celActor)));""")
    assert d == [True] * 4
    # la doble línea del pelo: lo que va pegado y paralelo al contorno no se repasa; y las gotas de los fuegos se van antes de quedar en puntos negros
    assert "float alone(vec2 q, float z0)" in src("Cel.ts") and "u < 0.84" in src("CelFx.ts") and "ruddy(SK)" in src("Toon3D.tsx")


@needs_node
def test_la_cama_tiene_colcha():
    """La colcha tapa el colchón, cae sin tocar el suelo, marca a quien está dentro y le asoman los pies; ningún punto raro; y la almohada, cerrada y con sus picos."""
    d = _node("""const { BD, TW } = MOD, OUT = {}; for (const seed of [0, 11, 7777]) for (const style of [0, 1, 2]) { TW.setTown(seed); const k = new R.Kit(), g = k.group(0, 0, 0), o = { w: 2.4, z0: -0.4, z1: 0.98, y0: 0.79, y1: 0.55, low: 0.2, c: 0x3a7ac0, bodies: [[-0.5, 1]], style }, Y = BD.quilt(k, g, o); BD.fold(k, g, 2.4, -0.33, Y); k.ups.forEach((u) => u(1.3)); g.updateMatrixWorld(true);
  let nan = 0; g.traverse((m) => { if (m.isMesh) for (const v of m.geometry.attributes.position.array) if (!Number.isFinite(v)) nan++; }); const b = new THREE.Box3().setFromObject(g); let foot = 0, flat = 0; for (let x = -0.9; x < 0; x += 0.02) foot = Math.max(foot, Y(x, 0.67)); flat = Y(0.6, 0.67); const cols = new Set(); g.traverse((m) => { if (m.isMesh && m.material.color && !m.material.transparent) cols.add(m.material.color.getHex()); });
  OUT[`${seed}-${style}`] = { nan, low: b.min.y, w: b.max.x - b.min.x, z: b.max.z, foot: foot - flat, chest: Y(-0.5, -0.2) - Y(0.6, -0.2), cols: cols.size }; } TW.setTown(0);
const p = BD.pillowGeo(1, 0.5, 0.26); p.computeBoundingBox(); OUT.pillow = [p.boundingBox.max.x, p.boundingBox.max.y, p.boundingBox.max.z]; const k = new R.Kit(), g = k.group(0, 0, 0); PIECES.bed({ THREE, T: (c) => new THREE.MeshToonMaterial({ color: c }) }, k, 0, 0, 0, {}); let tuck = null; k.s.traverse((o) => { if (o.userData.tuck) tuck = o.userData.tuck; }); OUT.tuck = !!tuck && !!tuck.quilt && tuck.quilt.children.length > 0; console.log(JSON.stringify(OUT));""", EXTRA)
    assert d.pop("tuck") and max(abs(a - b) for a, b in zip(d.pop("pillow"), (0.5, 0.25, 0.13))) < 0.03
    for n, q in d.items():
        assert q["nan"] == 0 and 0.12 < q["low"] < 0.21 and 2.45 < q["w"] < 2.85 and q["z"] < 1.2, (n, q)
        assert q["foot"] > 0.12 and q["chest"] > 0.08 and q["cols"] >= 3, (n, q)


@needs_node
def test_la_luz_de_la_pared_cambia_de_un_sitio_a_otro():
    d = _node("""const { PA } = MOD, P = """ + json.dumps([[p["name"], p.get("desc", "")] for p in PLACES if p.get("indoor")]) + """, L = P.map(([n, t]) => PA.wallLight([`${n} ${t}`], 4242, 3.2)), kinds = [0, 0, 0, 0]; L.forEach((q) => kinds[q.kind]++); const bad = L.filter((q) => q.kind === 1 || q.kind === 2).filter((q) => !(q.y0 >= 0.7 && q.y1 <= 3.2 && q.y1 - q.y0 > 0.9 && Math.abs(q.x + (3.2 - (q.y0 + q.y1) / 2) * q.slope + q.w / 2) < 1.6));
console.log(JSON.stringify({ kinds, bad: bad.length, same: JSON.stringify(PA.wallLight(["toon_x a bedroom"], 5, 3)) === JSON.stringify(PA.wallLight(["toon_x a bedroom", "otro plano"], 5, 3)), off: PA.wallLight(["a bedroom"], 0, 3), shop: PA.wallLight(["a supermarket aisle"], 99, 3).kind, one: PA.wallLight(["a living room", "a bag from the store on the sofa", "the sofa", "he sleeps"], 99, 3).kind, blinds: PA.wallLight(["he sits", "a detective's office with blinds light"], 99, 3).kind, glazed: [1, 2, 3, 4, 5, 6, 7, 8].map((s) => PA.wallLight(["a kitchen"], s, 3, true).kind) }));""", EXTRA)
    assert min(d["kinds"]) > 12 and d["bad"] == 0 and d["same"] and d["shop"] == 3 and d["one"] != 3 and d["blinds"] == 2 and set(d["glazed"]) == {0}
    assert d["off"]["kind"] == 0 and d["off"]["x"] == -1.6
    g = src("Paint.ts")
    assert "wallBeam(p0) * beam.w * beamC" in g and not re.search(r"float (?:flat|sample|input|output)\b", g)


@needs_node
def test_no_siempre_el_mismo_globo():
    """Siete cosas cruzan el cielo, repartidas, con sitios sin nada; se colocan entre el borde de arriba y el titular, y si el sol está de ese lado se van al otro."""
    d = _node("""const { SG, TW } = MOD, seen = {}; for (let v = 1; v <= 30; v++) { TW.setTown(v * 104729); for (let s = 0; s < 40; s++) { const q = SG.skyGuest(s * 31 + v, TW.TOWN.seed, s % 2 === 0); seen[q] = (seen[q] ?? 0) + 1; } } TW.setTown(0);
const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); c.position.set(0, 1.6, 9); c.lookAt(0, 2.2, 0); c.updateMatrixWorld(); const at = {}, sun = new THREE.Vector3(-0.6, 0.85, 0.5).unproject(c).sub(c.position).normalize(); for (const w of ["globo", "globos", "dirigible", "avioneta", "cometa", "parapente", "avion", "patos"]) { const k = new R.Kit(); SG.buildGuest(k, w, 5, -1, c); const pos = (s) => { k.s.userData.guest(c, 2.2, s); k.s.updateMatrixWorld(true); return k.s.children.map((g) => { const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new THREE.Vector3()).project(c); return [m.x, g.position.clone().project(c).y]; }); }; at[w] = [pos(null), pos(sun)]; }
console.log(JSON.stringify({ seen, at }));""", EXTRA)
    s = d["seen"]
    assert len([k for k in s if k != "null"]) == 8 and 0.25 < s["null"] / sum(s.values()) < 0.5 and max(v for k, v in s.items() if k != "null") < 0.2 * sum(s.values()), s
    for w, (day, sun) in d["at"].items():
        assert all(0.68 < y < 1.0 for _, y in day), (w, day)
        if w in ("globo", "dirigible", "parapente"):
            assert day[0][0] < -0.3 < sun[0][0], (w, day, sun)


@needs_node
def test_lo_que_se_empuja():
    """Va delante de él (nada se le mete en el cuerpo), rueda por el suelo, y el asa está de verdad donde pone las manos."""
    d = _node("""const { PU, RI } = MOD, OUT = {}; for (const kind of PU.PUSH_KINDS) { const k = new R.Kit(), q = RI.celRide(k, kind); q.update(true, 0, 0, 0, 0.7, 1.1, false); k.s.updateMatrixWorld(true); const b = new THREE.Box3(); let near = 9; const g = q.grab, H = [g.l, g.r].map((p) => (q.hold ?? q.g).localToWorld(new THREE.Vector3(...p))), gap = [9, 9], V = new THREE.Vector3();
  q.g.traverse((m) => { if (!m.isMesh || !m.visible || m.material.transparent || m.material.side === THREE.BackSide) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); b.expandByPoint(V); if (V.y > 0.25 && V.y < 1.2 && Math.abs(V.x) < 0.3) near = Math.min(near, V.z); H.forEach((h, j) => { gap[j] = Math.min(gap[j], V.distanceTo(h)); }); } });
  OUT[kind] = { floor: b.min.y, near, gap, hands: H.map((h) => [h.y, h.z]), reach: q.reach, front: b.max.z, push: q.push, lift: q.lift }; } console.log(JSON.stringify(OUT));""", EXTRA)
    assert set(d) == {r for r in V.RIDES if r.startswith("push_")} and len(d) == 6
    for n, q in d.items():
        assert q["push"] and q["lift"] == 0 and -0.03 < q["floor"] < 0.03, (n, q)
        assert q["near"] > 0.24, (n, "se le mete en la barriga", q["near"])
        assert max(q["gap"]) < 0.07 and all(0.75 < y < 1.12 and 0.25 < z < 0.55 for y, z in q["hands"]), (n, q)
        assert q["front"] < q["reach"] + 0.75, (n, "se sale del plano", q)
    got = re.search(r"export const RIDES = \[(.*?)\]", src("Cartoon.ts")).group(1)
    assert tuple(re.findall(r'"(\w+)"', got)) == V.RIDES
    assert all(r in catalogo.RIDE_IS for r in V.RIDES)


def _ep(text: str, mascot: dict, day: str = "2026-12-29") -> dict:
    return {"format": "humor", "episode_id": f"{day}-x-01-en", "scenes": [{"id": "s1", "narration": text, "visual": {"kind": "info", "bg": "toon_checkout", "beats": [
        {"at": 0, "bg": "toon_checkout", "graphic": [{"type": "mascot", "who": "earl", "x": 0.5, **mascot}]}]}}]}


def test_si_dice_que_lo_empuja_se_ve():
    for text, ride in (("You push the shopping cart.", "push_cart"), ("He mows the lawn at six a.m.", "push_mower"), ("She pushes a stroller through the mall.", "push_stroller"), ("You roll the trash can to the curb.", "push_bin")):
        errs: list[str] = []
        V._seen_rules(_ep(text, {"pose": "stand"}), errs)
        assert any("push_" in e for e in errs), (text, errs)
        errs = []
        V._seen_rules(_ep(text, {"pose": "walk", "ride": ride}), errs)
        assert not any("push_" in e for e in errs), (text, errs)
    errs = []
    V._seen_rules(_ep("You push the shopping cart.", {"pose": "stand"}, "2026-12-27"), errs)
    assert not any("push_" in e for e in errs)   # los guiones ya hechos no se tocan


def test_lo_que_rueda_o_lleva_motor_suena():
    """El carro, el cortacésped y los vehículos iban mudos."""
    import numpy as np
    from cutaway.engine import foley as F, heard as H
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(np.asarray(x) ** 2)))
    assert {r for r in V.RIDES if r.startswith("push_")} <= set(F.WHEELS) and set(F.WHEELS) <= set(V.RIDES)
    for r, (_, _, on, idle, _) in F.WHEELS.items():
        x = F.wheels(r, "walk", 2.0, 5); assert abs(db(x) - on) < 1.5 and np.abs(x).max() < 0.6, r   # siempre por debajo de la voz
        y = F.wheels(r, "stand", 2.0, 5); assert (y is None) == (idle is None) and (y is None or db(y) < db(x) - 1.5), r   # parado: callado, o el motor al ralentí
    scene = {"start": 0, "frames": 90, "visual": {"bg": "toon_kitstore", "beats": [{"at": 0.0, "graphic": [{"type": "mascot", "who": "earl", "look": "3d", "pose": "walk", "ride": "push_cart"}]}]}}
    buf = np.zeros((48000 * 4, 2)); done = F.place(buf, scene, 0, 30); assert ("roll_cart" in {n for _, n in done}) and np.abs(buf[48000: 96000]).max() > 0.02
    scene["visual"]["beats"][0]["graphic"][0].update(pose="wave", ride="cart"); assert not [n for _, n in F.place(buf, scene, 0, 30) if n == "roll_cart"]   # quieto en la tienda, callado…
    scene["visual"]["bg"] = "toon_lcgo"; assert [n for _, n in F.place(buf, scene, 0, 30) if n == "roll_cart"]   # …y con las estanterías pasando, rueda
    words = [{"w": w, "s": i * 9, "e": i * 9 + 8} for i, w in enumerate("he mows the lawn at midnight".split())]
    assert [q["sound"] for q in H.heard(words, 30)] == ["mower"] and "roll_cart" not in H.kin("mower") and "vacuum" in H.kin("mower")


@needs_node
def test_el_mismo_sitio_no_cambia_de_un_plano_a_otro():
    """El mostrador de las devoluciones salía en doce planos con cuatro luces distintas, y la entrada de casa con otro cielo en cada corte: cada plano de una historia es un sitio aparte en la lista."""
    d = _node("""const { SA, FO, SG, TW, PA } = MOD, P = """ + json.dumps([[p["name"], p.get("desc", ""), bool(p.get("indoor"))] for p in PLACES]) + """; TW.setTown(271828); const G = new Map(), OUT = { shops: SA.sameSpot("grlmgr").map((q) => q.name), roads: SA.sameSpot("rpflock").map((q) => q.name), alone: SA.sameSpot("no_such_place", "x").length, toon: SA.sameSpot("toon_grlask").length === SA.sameSpot("grlret").length, many: 0, bad: [], pass: [] };
for (const [n, t, i] of P) { const L = SA.sameSpot(n, t), k = L[0].name; if (!L.some((q) => q.name === n)) OUT.bad.push(n); if (!G.has(k)) G.set(k, []); G.get(k).push(JSON.stringify([SA.spotSeed(n), i ? PA.wallLight(L.map(SA.saysOf), 4242, 3.2) : SG.skyGuest(SA.spotSeed(n) % 9973, 5, true)])); }
for (const [k, v] of G) { if (v.length > 1) OUT.many++; if (new Set(v).size > 1) OUT.bad.push(k); }
OUT.pass = [...G.keys()].filter((k) => SA.sameSpot(k).length > 1 && !SA.sameSpot(k)[0].indoor).map((k) => { const L = SA.sameSpot(k), n = L.filter((q) => SA.passesHere(q.name, 5)).length; return n >= 1 && n <= Math.ceil(L.length / Math.min(4, L.length)); });
OUT.fore = [FO.foreKinds("grlask the returns counter, the cashier asks for the receipt", true, SA.sameSpot("grlask").map(SA.saysOf)), FO.foreKinds("grlret a store returns counter", true)]; TW.setTown(0); console.log(JSON.stringify(OUT));""", EXTRA)
    assert {"grlret", "grlask", "grlown"} <= set(d["shops"]) and "grlcourt" not in d["shops"] and {"rpfcan", "rpfopen"} <= set(d["roads"]) and "rpfnice" not in d["roads"] and d["alone"] == 1 and d["toon"]
    assert d["bad"] == [] and d["many"] > 100 and all(d["pass"]) and d["fore"][0] == d["fore"][1], d
