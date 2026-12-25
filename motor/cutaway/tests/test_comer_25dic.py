"""Comer del plato, el objeto que nombra la frase y el calendario (25-12-2026, Luis: «cómo coge las cosas, cómo interactúa, cómo se los come, todo»). Cada prueba guarda un fallo visto en pantalla."""
import json
import re
from pathlib import Path

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")
EXTRA = 'export * as FP from "./FoodProps"; export * as PL from "./FoodPlates"; export * as ET from "./Eating"; export * as TT from "./Toon3D"; export * as IS from "./InfoScene";'


@needs_node
def test_la_frase_nombra_lo_que_come():
    """«GRANDMA EATS YOUR CEREAL» y mordía una hamburguesa; «HALF OF HIS TUNA» y daba billetes."""
    T = {("eat", "GRANDMA JUNE EATS YOUR CEREAL"): "cereal", ("give", "HALF OF HIS TUNA"): "tuna", ("eat", "CAT FOOD"): "tuna", ("eat", "DOG FOOD"): "kibble", ("eat", "THEIR SIDE HASH BROWNS"): "hash_browns", ("eat", "AND ONE REMOTE CONTROL"): "tv_remote", ("eat", "HE EATS THE MICROPHONE"): "mic",
         ("eat", "ONE POTATO CHIP"): "chips", ("eat", "THE LAST SLICE OF CAKE"): "cake_slice", ("eat", "THE FRUITCAKE FIGHTS BACK"): "fruitcake", ("eat", "A CUPCAKE"): "cupcake", ("eat", "PANCAKES AT 3 A.M."): "pancakes", ("eat", "THE CHEESEBURGER"): "burger", ("eat", "MAC AND CHEESE"): "spaghetti", ("eat", "ALL THE CHEESE"): "cheese", ("eat", "MASHED POTATOES"): "mash",
         ("eat", "POPCORN FOR DINNER"): "popcorn", ("eat", "CORN ON THE COB"): "corn", ("eat", "A CORN DOG"): "hotdog", ("eat", "TORTILLA CHIPS"): "nacho", ("eat", "A CANDY BAR"): "chocolate", ("drink", "FREE SMOOTHIES"): "smoothie", ("drink", "AN ENERGY DRINK"): "energy", ("drink", "ORANGE JUICE"): "juice", ("eat", "PUMPKIN PIE"): "pie_slice", ("eat", "CHEESECAKE"): "cake_slice"}
    d = _node("const T = %s; console.log(JSON.stringify(T.map(([p, s]) => MOD.FP.propFromText(p, s) ?? null)));" % json.dumps([list(k) for k in T]), EXTRA)
    assert d == list(T.values()), [(k, v, w) for (k, v), w in zip(T.items(), d) if v != w]


@needs_node
def test_si_no_se_dice_se_come_lo_que_va_el_video():
    """«GRANDMA TAKES ONE BITE» en el vídeo del pavo: lo último que se ha nombrado; si aún no se ha nombrado nada, lo primero que se vaya a nombrar."""
    d = _node("""const S = ["THE TURKEY EXPLODED", "GRANDMA TAKES ONE BITE", "ONE REMOTE CONTROL", "SHE LIKES IT", "WITH PIE"], f = MOD.FP.foodInMind; console.log(JSON.stringify([f("eat", S, 1), f("eat", S, 3), f("eat", S, 4), f("eat", ["HE IS HUNGRY", "PIZZA TIME"], 0), f("eat", ["HE IS HUNGRY"], 0) ?? null, f("drink", S, 1) ?? null, f("stand", S, 1) ?? null]));""", EXTRA)
    assert d == ["drumstick", "drumstick", "pie_slice", "pizza_slice", None, None, None], d
    assert "?? \"burger\"" in read("InfoScene.tsx") and "_mind: foodInMind(" in read("InfoScene.tsx")


@needs_node
def test_del_plato_a_la_boca():
    """Comiendo de un recipiente, la mano libre bajaba a la cadera y el trozo aparecía allí. Ahora va y viene entre el plato y la boca, y el cubierto toca los dos."""
    d = _node("""
const RES = {}, k = new R.Kit(), W = (o) => o.getWorldPosition(new THREE.Vector3());
for (const [who, make] of [["earl", () => R.buildEarl3D(k)], ["rocco", () => R.buildRocco3D?.(k) ?? R.buildEarl3D(k)], ["boss", () => R.buildFamily3D?.(k, "boss")], ["grandma", () => R.buildFamily3D?.(k, "grandma")]]) { const e = make(); if (!e) continue; let H = null; e.root.traverse((o) => { if (!H && o.userData.head) H = o; });
  for (const prop of ["cereal", "noodles", "cake_slice", "popcorn"]) { const row = {}; for (const [n, bt] of [["plato", 1.58], ["boca", 0.62]]) { e.pose({ pose: "eat", mood: "happy", bt, prop, fx: 0.4 }, 20 + bt, 0, 0, 0); e.root.visible = true; MOD.TT.uprightProps(e.root, 20 + bt); e.root.updateMatrixWorld(true);
      let c = null, tool = null; e.root.traverse((o) => { if (o.userData.propName === prop && o.visible) c = o; if (o.userData.fed && o.visible) tool = o; }); const [LA, RA] = e.root.userData.arms, hand = (A) => { let q = null; A.el.traverse((o) => { if (o.userData.handRig) q = o; }); return W(q ?? A.el); };
      const tip = tool ? tool.localToWorld(new THREE.Vector3(0, ["spoon", "fork", "sticks"].includes(tool.userData.propName) ? 0.142 : 0, 0)) : null, m = H.localToWorld(new THREE.Vector3(0.012, 0.1, 0.36)), s = e.root.scale.x; row[n] = { tip: !!tip, mouth: tip ? +(tip.distanceTo(m) / s).toFixed(2) : 9, bowl: tip && c ? +(tip.distanceTo(W(c)) / s).toFixed(2) : 9, hold: c ? +(hand(LA).distanceTo(W(c)) / s).toFixed(2) : 9, chin: c ? +((H.localToWorld(new THREE.Vector3(0, 0.05, 0.2)).y - W(c).y) / s).toFixed(2) : 9 }; }
    RES[who + " " + prop] = row; } }
console.log(JSON.stringify(RES));""", EXTRA)
    assert len(d) >= 8, list(d)
    for n, r in d.items():
        assert r["plato"]["tip"] and r["boca"]["tip"], (n, "no lleva nada a la boca", r)
        assert r["boca"]["mouth"] < 0.14, (n, "no llega a la boca", r)
        assert r["plato"]["bowl"] < 0.3 and r["plato"]["mouth"] > 0.15, (n, "no vuelve al plato", r)
        assert all(q["hold"] < 0.36 for q in r.values()), (n, "la otra mano no sujeta el plato", r)
        assert all(q["chin"] > 0.03 for q in r.values()), (n, "el plato le tapa la cara", r)


@needs_node
def test_el_calendario_lleva_el_dia_de_la_frase():
    """«DAY SIX» en el titular y MON en la hoja."""
    d = _node("""const c = MOD.IS.calendarPages, D = ["MON", "TUE", "WED"], f = (s, x = D) => c(x, s).map((p) => (p.top + " " + p.big).trim()); console.log(JSON.stringify([f("DAY SIX"), f("Day 2"), f("TWO WEEKS LATER"), f("THIRTY WAYS"), f("FOR 20 YEARS"), f("nothing", ["DAY 1", "DAY 2"])]));""", EXTRA)
    assert d == [["DAY 4", "DAY 5", "DAY 6"], ["DAY 1", "DAY 2"], ["WEEK 1", "WEEK 2"], ["MON", "TUE", "WED"], ["YEAR 1", "YEAR 6", "YEAR 11", "YEAR 15", "YEAR 20"], ["DAY 1", "DAY 2"]], d


def test_todo_plato_existe_y_se_lleva_encima_de_la_mano():
    s, f, c = read("Toon3D.tsx"), read("FoodPlates.ts"), read("Cartoon.ts")
    have = set(re.findall(r'"([a-z0-9_]+)"', re.search(r"COMMON_PROPS = \[(.*?)\]", s, re.S).group(1)))
    dishes = dict(re.findall(r'^  ([a-z_]+): \{ tool: "\w+", way: "(\w+)"', f, re.M))
    made = set(re.findall(r"([a-z_]+)(?::|,| \})", re.search(r"PLATE_FOOD = \{(.*?)\} satisfies", f, re.S).group(1) + " }"))
    assert len(dishes) >= 17 and set(dishes) <= have and set(dishes) <= made, (set(dishes) - have, set(dishes) - made)
    plat = set(re.findall(r'"([a-z_]+)"', re.search(r"PLATTERS = new Set\(\[(.*?)\]", c).group(1)))
    assert {n for n, w in dishes.items() if w == "under"} <= plat, "lo que va encima de la palma, con la mano plana"
