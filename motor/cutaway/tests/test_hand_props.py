"""Objetos de mano (24-12-2026): `phone_light` y `phone_dead` se crearon sin registrarlos y salían en las DOS manos de TODOS los
personajes de todos los vídeos. Todo lo que hay en `HandThings.THINGS` está en `COMMON_PROPS` o es un trozo o un cubierto de los que solo
salen al comer; empieza escondido y sin dibujar, y se dibuja la primera vez que se enseña (25-12-2026)."""
import re
from pathlib import Path

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = (Path(__file__).parents[1] / "render/src/Toon3D.tsx").read_text(encoding="utf-8")
LISTED = set(re.findall(r'"(\w+)"', re.search(r"export const COMMON_PROPS = \[(.*?)\] as const", SRC, re.S).group(1)))


@needs_node
def test_every_hand_prop_is_registered_so_it_starts_hidden():
    d = _node("""
const k = new R.Kit(), e = R.buildEarl3D(k), count = () => { let n = 0; e.root.traverse(() => n++); return n; }, names = Object.keys(MOD.HT.THINGS), held = []; e.root.traverse((o) => { if (o.userData.propName) held.push(o); });
const res = { names, hidden: held.every((o) => !o.visible && !o.children.length), n0: count(), empty: [] }; for (const o of held) { o.visible = true; if (o.children.length < 2) res.empty.push(o.userData.propName); o.visible = false; if (o.visible) res.empty.push("no se esconde"); }
res.perName = held.length / names.length; e.root.visible = true; console.log(JSON.stringify(res));""", 'export * as HT from "./HandThings";')
    pieces = set(re.findall(r'"(\w+)"', re.search(r"const IN_FINGERS = \[(.*?)\]", SRC).group(1)))
    assert LISTED <= set(d["names"]) and set(d["names"]) - LISTED <= pieces, (LISTED - set(d["names"]), set(d["names"]) - LISTED - pieces)
    assert d["hidden"] and not d["empty"], d["empty"]
    assert d["n0"] < 1200, ("el personaje vuelve a cargar con todos los objetos escondidos", d["n0"])
    assert {"phone_light", "phone_dead"} <= LISTED
