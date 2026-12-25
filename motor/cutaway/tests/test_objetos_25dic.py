"""LO QUE LLEVAN EN LA MANO (25-12-2026; Luis: «cómo se ven los objetos», «cómo cogen las cosas»).

Cada prueba guarda algo que se vio en pantalla: un móvil que era una tablilla negra escondida en el puño, la caña de pescar encima de la cara, la albóndiga congelada dentro de una
jaula de tinta, la ristra de luces de lado y el objeto recién cogido fuera del plano de cerca."""
import re
from pathlib import Path

from .test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render/src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")   # noqa: E731
KIT = 'export * as HP from "./HandProps"; export * as BD from "./Body"; export { Kit } from "./Toon3D";'


@needs_node
def test_lo_que_acaba_de_coger_cabe_en_el_plano():
    """El plano de cerca se cierra solo hasta donde se ve el objeto nuevo; si no cabe de ninguna manera, se queda abierto."""
    d = _node("""const root = new THREE.Group(), head = new THREE.Group(); head.userData.head = true; head.position.set(0, 1.25, 0); head.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12))); root.add(head); root.updateMatrixWorld(true);
const cam = () => { const c = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.1, 100); c.position.set(0, 1.2, 6.4); c.lookAt(0, 1.0, 0); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; };
const obj = (w, h, x, y) => { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05)); o.add(m); o.position.set(x, y, 0.3); o.updateMatrixWorld(true); return o; };
const z = (o) => F.zoomSeeing(cam(), root, o, 1.68); console.log(JSON.stringify({ taza: z(obj(0.14, 0.16, 0.25, 0.92)), cana: z(obj(0.4, 0.9, 0.62, 1.05)), bolsa: z(obj(0.4, 0.5, 0.45, 0.25)), lejos: z(obj(0.4, 0.4, 2.4, 0.5)) }));""")
    assert d["taza"] == 1.68, d
    assert 1.1 < d["cana"] < 1.6, d
    assert d["bolsa"] < 1.68 and d["lejos"] == 0, d
    s = read("Toon3D.tsx")
    assert "zoomSeeing(c, me, heldObj, z0)" in s and "newProp: !!hero0.prop && (hero0.prop !== heldBefore" in read("InfoScene.tsx")


def test_el_movil_se_ve_en_la_mano_y_en_la_oreja():
    s, h = read("Toon3D.tsx"), read("HandProps.ts")
    m = re.search(r"k\.box\(([\d.]+), ([\d.]+), [\d.]+, body", h)
    assert float(m.group(1)) >= 0.1 and float(m.group(2)) >= 0.2   # casi media cara: a la distancia del plano medio, una pantalla
    assert s.count('HP.phone(k, phone, "on")') == 3 and "k.box(0.075, 0.15, 0.01, 0x1d1d22" not in s   # en los tres cuerpos con objetos propios
    assert 'phone: "smartphone"' in read("Body.ts") and "p.prop && SAME_PROP[p.prop]" in read("Body.ts")   # los dos nombres, el mismo objeto
    assert "UP_E.set(0, side * 1.0 + Math.PI, side * 0.22" in s   # al hablar, la pantalla en la oreja y la espalda con sus cámaras hacia fuera


def test_la_cana_y_la_red_van_hacia_fuera_y_lo_que_cuelga_cuelga():
    s, h, g = read("Toon3D.tsx"), read("HandProps.ts"), read("Gestures.ts")
    assert s.count("A === LA ? -1 : 1)") == 3 and "HP.fishingRod(k, fishing_rod, sd)" in s and "HP.catchNet(k, catch_net, sd)" in s
    assert h.count("g.scale.x = sd") == 2
    follow = re.search(r"FOLLOW_HAND = new Set\(\[(.*?)\]\)", s, re.S).group(1)
    low = re.search(r"HANG_LOW = new Set\(\[(.*?)\]\)", g, re.S).group(1)
    assert '"string_lights"' not in follow and '"string_lights"' not in low   # derecha y a la altura del pecho: por debajo la tapan los subtítulos
    assert '"catch_net"' in low


def test_el_hielo_de_la_albondiga_no_es_una_jaula_de_tinta():
    h = read("HandProps.ts")
    i = h.index("export function frozenMeatball")
    body = h[i:h.index("\n}\n", i)]
    assert "opacity" not in body and "m.transparent = false" in body


@needs_node
def test_cada_uno_mide_lo_que_mide_lleve_lo_que_lleve():
    """La punta de la caña guardada en la mano encogía a media familia: el jefe medía 1,63 m hablando y 1,80 en el grupo."""
    d = _node("""const res = {}; for (const [who, h] of [["dad", 1.8], ["boss", 1.8], ["girlfriend", 1.7], ["mom", 1.68], ["sister", 1.64]]) { const k = new R.Kit(), m = R.buildFamily3D(k, who), skip = new Set([...Object.values(m.props), m.paddle]);
const box = new THREE.Box3(), one = new THREE.Box3(); m.root.updateMatrixWorld(true); const walk = (o) => { if (skip.has(o)) return; if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } o.children.forEach(walk); }; walk(m.root);
res[who] = [h, box.max.y]; } console.log(JSON.stringify(res));""")
    for who, (h, real) in d.items():
        assert abs(h - real) < 0.02, (who, d)


@needs_node
def test_los_sentados_tambien_reaccionan():
    d = _node("""const arm = (sd) => { const sh = new THREE.Group(), el = new THREE.Group(); sh.position.set(0.24 * sd, 0.52, 0); el.position.y = -0.3; sh.add(el); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06)); hand.position.y = -0.3; el.add(hand); return { sh, el, hand }; }, res = {};
for (const role of ["cheer", "dance", "clap", "laugh", "panic", "dance_cup", "notes", "stand"]) { const torso = new THREE.Group(), L = arm(-1), Q = arm(1); torso.add(L.sh, Q.sh); const r = MOD.GS.seatedAct(role, [L, Q], 1.3, 1, 0); torso.updateMatrixWorld(true); const a = L.hand.getWorldPosition(new THREE.Vector3()), b = Q.hand.getWorldPosition(new THREE.Vector3()); res[role] = [!!r, a.y, b.y, a.distanceTo(b)]; }
console.log(JSON.stringify(res));""", 'export * as GS from "./Gestures";')
    assert d["cheer"][1] > 0.95 and d["cheer"][2] > 0.95 and d["dance"][1] > 0.95, d   # brazos arriba
    assert d["clap"][3] < 0.45 and d["panic"][1] > 1.0, d   # palmas juntas; manos a la cabeza
    assert not d["notes"][0] and not d["stand"][0], d   # quien escribe, sigue escribiendo
    s = read("Toon3D.tsx")
    assert '(seated ? "sit" : BASE[role])' in s and "seatedAct(role, [LA, RA]" in s   # nadie baila tumbado encima de la mesa


@needs_node
def test_se_come_lo_que_dice_la_frase():
    """«SIX THOUSAND COOKIES» y mordía una hamburguesa: quien come, bebe, da o lanza sin que el guion diga qué, lleva lo que nombra la frase."""
    d = _node("""const T = [["eat", "SIX THOUSAND COOKIES"], ["eat", "Your boss eats a pizza in your car"], ["eat", "ONE MORE HOT DOG"], ["eat", "IT IS DELICIOUS"], ["drink", "YOUR THIRD COFFEE"], ["drink", "SANTA DRINKS THE MILK"], ["drink", "ONE BEER"], ["drink", "SO THIRSTY"], ["give", "YOU GIVE HER A CANDLE"], ["give", "THE LAST PRESENT"], ["give", "YOU TIP 40 PERCENT"], ["throw", "A SNOWBALL FIGHT"], ["stand", "COOKIES EVERYWHERE"], ["eat", "THE FRUITCAKE FIGHTS BACK"], ["eat", "PIZZA? NO. A SALAD"], ["give", "a paycheck"], ["give", "ROCCO OFFERED A NACHO"]];
console.log(JSON.stringify([...T.map(([p, s]) => MOD.FP.propFromText(p, s) ?? null), MOD.FP.carried("give", "HE SHARES IT", "mug") ?? null, MOD.FP.carried("give", "HE PAYS", "mug") ?? null, MOD.FP.carried("give", "HE SMILES", "mug") ?? null, MOD.FP.carried("stand", "HE SHARES IT", "mug") ?? null]));""", 'export * as FP from "./FoodProps";')
    assert d == ["cookie", "pizza_slice", "hotdog", None, "coffee", "milk", "beer_mug", None, "candle", "gift", "cash", "snowball", None, "fruitcake", "apple", "cash", "nacho", "mug", "cash", None, None], d
    s = read("InfoScene.tsx")
    assert "_prop: carry(g, b as Record<string, unknown>)" in s and "carried(String(g.pose), saysOf(b), held[who])" in s and "?? (g._prop as string | undefined) ??" in s


def test_lo_que_nombra_la_frase_existe():
    """Todo lo que puede salir de `propFromText` y los alias son objetos de verdad, y con dos en plano no se corta a la mano."""
    s, f, b = read("Toon3D.tsx"), read("FoodProps.ts"), read("Body.ts")
    have = set(re.findall(r'"([a-z0-9_]+)"', re.search(r"COMMON_PROPS = \[(.*?)\]", s, re.S).group(1)))
    out = set(re.findall(r"const out = \{(.*?)\};", s, re.S)[-1].replace("cup: solo", "cup").replace(" ", "").split(","))
    named = set(re.findall(r'/, "([a-z_]+)"\]', f))
    assert len(named) > 25 and named <= have, named - have
    assert set(re.findall(r': "([a-z_]+)"', re.search(r"SAME_PROP[^=]*= \{(.*?)\}", b).group(1))) <= have
    assert {"donut", "beer_mug", "steak", "candy_cane"} <= out
    assert "!bigProp && !duoNow && !overlay2d(cur.b)" in read("InfoScene.tsx")


@needs_node
def test_cada_uno_se_sienta_en_lo_que_toca():
    """«HE BRINGS HIS RECLINER» y salía una sillita de comedor: el asiento es el que nombra la frase o, si no nombra ninguno, el del sitio."""
    d = _node("""const Q = MOD.SE, M = (c) => new THREE.MeshToonMaterial({ color: c }), box = (o) => new THREE.Box3().setFromObject(o, true), res = { say: [["HE BRINGS HIS RECLINER", "tvroom"], ["YOU SIT", "bar"], ["YOU SIT", "garden"], ["ON YOUR COUCH", "office"], ["YOU SIT", "office"], ["YOU SIT", "classroom"], ["THE NEW KING", "office"], ["A KING SIZE BED", "motel"], ["YOU SIT", "park"]].map(([t, p]) => Q.seatKind(Q.seatNamed(t), "toon_" + p)), crowd: ["park", "office", "tvroom", "backyard"].map((p) => Q.seatKind(undefined, "toon_" + p, true)), kinds: {} };
for (const k of Q.SEAT_KINDS) { const g = Q.buildSeat(M, k), b = g.userData.back, sit = new THREE.Raycaster(new THREE.Vector3(0, 0.7, 0.04), new THREE.Vector3(0, -1, 0)); g.visible = true; g.updateMatrixWorld(true); const hit = sit.intersectObject(g, true)[0], B = box(g); res.kinds[k] = [hit ? 0.7 - hit.distance : -1, B.min.y, B.max.y, b.position.y, B.max.x - B.min.x]; }
console.log(JSON.stringify(res));""", 'export * as SE from "./Seats";')
    assert d["say"] == ["recliner", "stool", "lawn", "armchair", "office", "chair", "throne", "chair", "bench"], d["say"]
    assert d["crowd"] == ["chair", "office", "chair", "lawn"], d["crowd"]   # en grupo, solo asientos estrechos
    for k, (top, lo, hi, back, w) in d["kinds"].items():
        assert 0.36 < top < 0.52, (k, top)   # el culo, a la altura del asiento
        assert -0.03 < lo < 0.03 and back == 0.74 and w < 1.35, (k, lo, back, w)   # en el suelo, y el respaldo donde lo busca fitSeat
        assert k in ("stool", "log", "toilet", "beanbag") or hi > 0.9, (k, hi)
    s = read("InfoScene.tsx")
    assert "seatSaid = seatNamed(" in s and "kin(st[j].bg, cur.bg); j--) seatSaid" in s   # el sillón sigue siendo el sillón dos frases después
