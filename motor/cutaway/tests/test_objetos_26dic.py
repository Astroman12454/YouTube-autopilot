"""Treinta y dos objetos de mano de todos los días (26-12-2026, `Props27.ts`): papeles, Nochevieja, casa y garaje. Antes, «le llega una carta» o «no tiene el recibo» salía con la mano vacía."""
import json
import re
from pathlib import Path

from cutaway.engine import catalogo as C
from cutaway.engine import validate as V

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")
NEW = ("note receipt letter ticket list champagne champagne_bottle sparkler party_horn parcel car_keys controller laptop flashlight plunger toilet_paper frying_pan spatula tongs bouquet teddy dumbbell wrench drill broom "
       "snow_shovel leaf_blower umbrella briefcase tumbler scissors tissues").split()


def test_estan_en_la_lista_y_se_pueden_pedir():
    assert len(NEW) == 32 and set(NEW) <= set(C.hand_props()); src = read("HandThings.ts"); assert all(re.search(rf"\b{n}: t\(", src) for n in NEW)
    for alias, real in (("package", "parcel"), ("mail", "letter"), ("flowers", "bouquet"), ("keys", "car_keys"), ("bill", "receipt")): assert f'{alias}: "{real}"' in read("Body.ts") and alias in C.any_hand_prop()
    for n in ("parcel", "laptop", "controller"): assert f'"{n}"' in re.search(r"export const TWO_HANDS = new Set\((.*?)\);", read("Toon3D.tsx"), re.S).group(1) and f"{n}: [" in read("Hold2.ts")
    assert any(q[1] == "parcel" for q in C.find("a package at the door", sites=False)) and any(q[1] == "letter" for q in C.find("you got mail", sites=False))


@needs_node
def test_la_frase_elige_el_objeto():
    T = {("give", "SHE HANDS YOU A LETTER"): "letter", ("give", "THE WRONG PACKAGE"): "parcel", ("drink", "CHAMPAGNE AT MIDNIGHT"): "champagne", ("throw", "ALL THE TOILET PAPER"): "toilet_paper", ("give", "HE BRINGS FLOWERS"): "bouquet", ("give", "THE WAITER BRINGS THE BILL"): "receipt",
         ("give", "A TWENTY DOLLAR BILL"): "cash", ("give", "A GIFT CARD"): "card", ("drink", "A GLASS OF WINE"): "wine", ("give", "THE CAR KEYS"): "car_keys", ("give", "PIZZA DELIVERY"): "pizza_slice", ("give", "A SPEEDING TICKET"): "ticket"}
    d = _node("const T = %s; console.log(JSON.stringify(T.map(([p, s]) => MOD.FP.propFromText(p, s) ?? null)));" % json.dumps([list(k) for k in T]), 'export * as FP from "./FoodProps";')
    assert d == list(T.values()), [(k, v, w) for (k, v), w in zip(T.items(), d) if v != w]


@needs_node
def test_apuntan_hacia_fuera_y_se_mueven_solos():
    """El taladro le apuntaba al pecho y la linterna le cruzaba la cara. Y lo que se mueve (chispas, burbujas, corcho) es función del tiempo: el mismo instante, el mismo dibujo."""
    d = _node(r"""const T3 = MOD.THREE, RT = MOD.TT.__rigTest, make = (n, sd) => { const k = new RT.Kit(), g = k.group(0, 0, 0); MOD.HT.THINGS[n].make(k, g, sd, { bill: () => new T3.MeshBasicMaterial(), screw: () => {} }); g.updateMatrixWorld(true); return g; };
const mid = (n, sd) => { const g = make(n, sd); g.children.forEach((c) => c.userData.live?.(0.31, 0.31)); g.updateMatrixWorld(true); const b = new T3.Box3().setFromObject(g); return (b.min.x + b.max.x) / 2; };
const out27 = { side: ["drill", "leaf_blower", "party_horn", "flashlight"].map((n) => [n, mid(n, 1), mid(n, -1)]), live: {} };
for (const n of ["sparkler", "champagne", "champagne_bottle", "party_horn", "tongs", "drill", "leaf_blower"]) { const g = make(n, 1), L = g.children.filter((c) => c.userData.live), shot = (t) => { L.forEach((c) => c.userData.live(t, t)); const out = []; g.traverse((o) => out.push(...o.position.toArray(), o.rotation.x, o.rotation.z, o.scale.x)); return JSON.stringify(out.map((v) => +v.toFixed(5))); }; const a = shot(0.5), b = shot(0.62), c = shot(0.5); out27.live[n] = [L.length, a !== b, a === c]; }
console.log(JSON.stringify(out27));""", 'export * as TT from "./Toon3D"; export * as HT from "./HandThings";')
    for n, right, left in d["side"]: assert right > 0.02 and left < -0.02, (n, right, left)
    for n, (k, moves, same) in d["live"].items(): assert k == 1 and moves and same, n


def test_lo_que_lleva_en_la_mano_cuenta_como_visto():
    v = {"bg": "toon_nada"}; W = lambda p: V._visible_words(v, [{"graphic": [{"type": "mascot", "who": "earl", "prop": p}]}])
    assert "package" in W("parcel") and "flowers" in W("bouquet") and "mail" in W("letter") and "package" not in W("letter")
