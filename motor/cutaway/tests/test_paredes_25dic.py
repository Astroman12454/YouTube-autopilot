"""PAREDES CON VIDA Y CORTES A LO QUE PASA AL LADO (25-12-2026; Luis: «los escenarios… hasta el más mínimo detalle»).

Dos fallos que se veían en casi todos los vídeos y que ninguna prueba miraba:
- los cuadros colgaban con el borde de arriba a 2,17 m, justo detrás del titular, y el motor los quitaba SIEMPRE: ninguna habitación enseñaba ni uno;
- el corte de relleno se acercaba a él aunque la frase hablara de lo que tiene al lado: en «your cat pushes a glass off the table», el vaso se salía del plano."""
import json
import re
from pathlib import Path

from .test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render/src"
WALL, ART, NAMED, TOON, DRESS = ((SRC / n).read_text(encoding="utf-8") for n in ("WallLife.ts", "WallArt.ts", "Named.ts", "Toon3D.tsx", "Dressing.ts"))


def test_lo_que_cuelga_queda_a_la_vista_debajo_del_titular():
    band = [int(q) for q in re.search(r"SIGN_BAND: \[number, number\] = \[(\d+), (\d+)\]", TOON).groups()]
    pic = int(re.search(r"PICTURE_BAND = (\d+)", TOON).group(1))
    # wallView: con el plano lleno, la altura de la cámara (2,6 m) cae en el píxel 383 y a 11,53 m un metro son 348 px
    base, k0, d0 = 383, 348, 11.53
    for z0, stand in ((-3.2, 0.8), (-4.5, 0.8), (-6.0, 0.8)):
        k = k0 * d0 / (stand + 7.7 - z0 - 0.17)
        top_px = base + (2.6 - (2.6 - 251 / k)) * k
        assert pic < top_px < band[1] + 40, (z0, top_px)   # por debajo de las letras, sin bajar hasta los hombros
    assert "wallView(b).top" in DRESS and "seen.top - 0.385" in (SRC / "KitSets.ts").read_text(encoding="utf-8")


def test_los_cuadros_llevan_linea_de_tinta_y_ninguna_letra():
    a = ART[ART.index("const lake"):ART.index("const PAINTINGS")]
    assert "fillText" not in a and "strokeText" not in a   # no compiten con el titular
    assert len(re.findall(r"^const \w+: Draw = ", ART, re.M)) >= 8
    assert not re.search(r"mickey|mario|simpson|nemo|garfield|snoopy|homer", ART + WALL, re.I)


@needs_node
def test_cada_habitacion_lleva_lo_suyo():
    names = ["neighborhall", "napbaby", "drylaundry", "turkeybed", "dentist", "lbscounter", "chirphotel"]
    d = _node("const res = {}; for (const n of " + json.dumps(names) + """) { const b = R.SETS["toon_" + n](), L = b.s.children.filter((o) => o.name === "cuadro" && new THREE.Box3().setFromObject(o).max.z < -2.4); b.s.updateMatrixWorld(true);
  const bx = L.map((o) => new THREE.Box3().setFromObject(o)); let hit = 0; bx.forEach((p, i) => bx.forEach((q, j) => { if (i < j && p.clone().expandByScalar(-0.03).intersectsBox(q)) hit++; }));
  res[n] = { n: L.length, sign: L.every((o) => o.userData.wallSign && o.userData.air), top: Math.max(...L.map((o) => o.position.y + o.userData.signH)), low: Math.min(...L.map((o) => o.position.y - o.userData.signH)), hit }; }
console.log(JSON.stringify(res));""")
    for n, q in d.items():
        assert q["n"] >= 2 and q["sign"], (n, q)
        assert q["top"] < 2.0 and q["low"] > 0.7, (n, q)   # a la vista, y sin llegar al rodapié
        assert q["hit"] == 0, (n, q)   # nada encima de nada


@needs_node
def test_el_reloj_anda_y_el_pez_se_sacude():
    d = _node("""const k = new R.Kit(), g = k.group(0, 1.5, -3), f = k.group(1, 1.5, -3); WL.HANGS.clock.make(k, g, 2); WL.HANGS.fish.make(k, f, 3);
const snap = (o, t) => { k.ups.forEach((u) => u(t)); o.updateMatrixWorld(true); const m = []; o.traverse((q) => m.push(...q.matrix.elements)); return m; }, far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
let fish = 0; const f0 = snap(f, 0); for (let t = 0; t < 9; t += 0.05) fish = Math.max(fish, far(f0, snap(f, t)));
console.log(JSON.stringify({ clock: far(snap(g, 1), snap(g, 6)), same: far(snap(g, 3.2), snap(g, 3.2)), fish }));""")
    assert d["clock"] > 0.3 and d["same"] == 0 and d["fish"] > 0.2


@needs_node
def test_el_corte_va_a_lo_que_cuenta_la_frase():
    ask = [["catglass", "YOUR CAT PUSHES A GLASS cat", {}, True], ["catvase2", "YOU SAY NO no", {}, False], ["catvase2", "SHE LOOKS AT YOU looks", {}, True], ["cattv2", "DON'T YOU DARE dare", {}, False], ["cattape", "SHE THINKS ABOUT IT thinks", {}, True],
           ["cattape", "YOU TAPE EVERYTHING tape", {"held": "duct_tape"}, False], ["scrden", "ONE SCREW LEFT screw", {"held": "screw"}, False], ["scrden", "WHERE IS IT FROM? where", {"held": "screw"}, False], ["scrchair0", "NOW IT'S A CHAIR chair", {"held": "screw"}, True],
           ["cdlburn", "SO YOU LIGHT IT light", {}, True], ["lbscounter", "ONE POUND OVER pound", {}, True], ["drvrocco", "THE TRASH CAN TALKS says", {}, True], ["drvcan", "YOU ORDER 40 NUGGETS order", {}, False], ["spychef", "THE CHEF chef", {"lone": True}, False],
           ["scrbox", "YOUR LITTLE SISTER sister", {}, True], ["gtvstreet", "THREE GRANDMAS three", {}, False], ["catmoon", "ON YOUR KNEES knees", {"whole": True}, False], ["dorfar", "HE'S TOO FAR AWAY far", {}, False]]
    d = _node("const memo = {}; console.log(JSON.stringify(" + json.dumps([q[:3] for q in ask]) + """.map(([n, text, o]) => { const s = (memo[n] ??= NM.starsOf(R.SETS["toon_" + n]().s)); return !!NM.starFor(s, text, o); })));""")
    bad = [(q[0], q[1], got) for q, got in zip(ask, d) if got != q[3]]
    assert not bad, bad


@needs_node
def test_lo_que_pasa_al_lado_sale_entero():
    d = _node("""const { closeOnBox } = F; const res = {};
for (const n of ["catglass", "catvase", "cattv", "scrchair0", "cdlburn", "lbscounter", "drvrocco", "gtvoff"]) { const b = R.SETS["toon_" + n](), s = NM.starsOf(b.s)[0], c = new THREE.PerspectiveCamera(33, 9 / 16, 0.1, 80); R.poseCamera(c, R.camDef("toon_" + n), 0, 0, 0, R.ROOMS["toon_" + n] ?? R.ROOMS.toon_living); R.frameCast(c, [R.personWorld("toon_" + n, 0.3, 0.42, 0, 0)], 1.98); c.updateMatrixWorld();
  const q = s.box.clone().translate(s.obj.position), ok = closeOnBox(c, q), P = []; for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) P.push(new THREE.Vector3(x, y, q.min.z).project(c)); res[n] = { ok, u: Math.max(...P.map((v) => Math.abs(v.x))), top: Math.min(...P.map((v) => (1 - v.y) * 960)), low: Math.max(...P.map((v) => (1 - v.y) * 960)) }; }
console.log(JSON.stringify(res));""")
    for n, q in d.items():
        assert q["ok"] and q["u"] <= 0.93 and q["top"] >= 640 and q["low"] <= 1360, (n, q)   # entero, entre el titular y los subtítulos


def test_el_cristal_roto_va_debajo_del_titular():
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert info.index("<ScreenCrack bt={bt - 0.1} />") < info.index("<Headline protect={protectTitle(cur.bg, cutFix()")


@needs_node
def test_el_gorro_del_oficio_trae_su_chaqueta():
    d = _node("""const res = {}; CT.setHatKit(() => { const q = new R.Kit(); q.s = new THREE.Scene(); return q; });
const who = { earl: (k) => R.buildEarl3D(k), rocco: (k) => R.buildRocco3D(k), mom: (k) => R.buildFamily3D(k, "mom"), brother: (k) => R.buildFamily3D(k, "brother") };
const mats = (e) => { const l = []; e.root.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && o.material.color) l.push([o, o.material]); }); return l; };
for (const [n, mk] of Object.entries(who)) { const k = new R.Kit(); k.s = new THREE.Scene(); const e = mk(k); k.s.add(e.root); e.pose({ pose: "stand", mood: "neutral", bt: 2, fx: 0.5, from: "stand" }, 1, 0, 0, 0); e.root.visible = true; e.root.updateMatrixWorld(true); const was = mats(e); res[n] = {};
  for (const [h, c] of [["chef", 0xfbfcff], ["captain", 0x24386b], ["army", 0x6f7d46]]) { CT.hatPass(e.root, h, 9); res[n][h] = was.filter(([m, b]) => m.material !== b && m.material.color.getHex() === c).length; }
  CT.hatPass(e.root, undefined, 9); res[n].back = was.every(([m, b]) => m.material === b); }
console.log(JSON.stringify(res));""")
    for n, q in d.items():
        assert min(q["chef"], q["captain"], q["army"]) >= 2, (n, q)   # tronco y mangas
        assert q["back"], (n, q)   # sin el gorro, su ropa de siempre


@needs_node
def test_dentro_lampara_de_pie_y_fuera_farola():
    d = _node("""const top = (n) => { const b = R.SETS["toon_" + n](); b.s.updateMatrixWorld(true); const l = []; b.s.children.forEach((o) => { if (o.userData.kind === "lamp" || o.userData.kind === "pole") l.push([o.userData.kind, new THREE.Box3().setFromObject(o).max.y]); }); return l; };
console.log(JSON.stringify({ kid: top("kidroom"), street: top("busstop") }));""")
    assert d["kid"] and all(q[0] == "lamp" and q[1] < 1.9 for q in d["kid"]), d["kid"]
    assert any(q[0] == "pole" and q[1] > 3 for q in d["street"]) and all(q[0] != "lamp" for q in d["street"]), d["street"]


@needs_node
def test_la_noche_no_se_apaga_detras_de_el():
    """El cristal de noche no lleva `kind`: si lo llevara, al ponerse él delante se escondería y se vería el jardín a pleno sol."""
    d = _node("""const b = R.SETS.toon_kidroom(); const n = b.s.children.filter((o) => o.userData.air && !o.userData.kind && o.children.length === 1 && o.children[0].material?.map && Math.abs(o.position.z + 3.12) < 0.02);
console.log(JSON.stringify({ n: n.length }));""")
    assert d["n"] >= 1


def test_cada_tienda_vende_lo_suyo():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    rule = kit[kit.index("  display_case(A"):kit.index("PC.displayCase(A, k, G(k, x, z, ry, \"counter\"), { items")]
    pick = [(k, re.compile(r.replace("\\\\b", "\\b"), re.I)) for r, k in re.findall(r'/([^/]+)/i\.test\(PLACE\) \? "(\w+)"', rule)]
    assert [k for k, _ in pick] == ["cakes", "bottles", "phones", "comics"]
    places = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    want = {"bakery": "cakes", "donutshop": "cakes", "nailsalon": "bottles", "applestore": "phones", "comicshop": "comics", "tattooshop": "gems", "pawnshop": "gems"}
    for n, w in want.items():
        t = f"{n} {places[n].get('desc', '')}"
        assert next((k for k, r in pick if r.search(t)), "gems") == w, (n, t)


@needs_node
def test_si_nombra_a_los_de_los_lados_no_se_cierra_sobre_el():
    """«Three grandmas on your porch», con una a cada lado: el corte de relleno se iba a la cara de él y no quedaba ni una abuela (25-12-2026)."""
    d = _node("""const s = (n) => NM.starsOf(R.SETS["toon_" + n]().s); const p = s("gtvporch");
console.log(JSON.stringify({ three: NM.starsTold(p, "THREE GRANDMAS three"), n: p.length, other: NM.starsTold(p, "HUGE MISTAKE huge") }));""")
    assert d["three"] and d["n"] >= 2 and not d["other"]
    assert "!told && punch && calm && handy" in TOON and "punch && !told) punchIn(" in TOON


def test_el_bigote_es_de_una_pieza_y_la_gota_es_redonda():
    """Eran dos mechones montados: de cerca, en el cruce salía una elipse a puntos. Y las gotas, de 12 lados, parecían talladas."""
    hair, fx = ((SRC / n).read_text(encoding="utf-8") for n in ("Hair.ts", "FxShapes.ts"))
    body = hair[hair.index("export function mustache("):hair.index("export function stacheGeo(")]
    assert body.count("k.mesh(") == 1 and "stacheGeo(up)" in body
    drop = fx[fx.index("export function dropGeo("):]
    assert int(re.search(r"p\.y\)\), (\d+)\)", drop).group(1)) >= 24
