"""LOS ANIMALES ACTÚAN (27-12-2026; Luis: «sí» a que los animales y los sentados también actúen).

Caballos, ciervo, vaca, pato con corbata, el perro del jardín: movían la cabeza de un lado a otro sin parar, con un seno, o eran estatuas. Ahora se quedan quietos y, de golpe, cambian (`Beast.ts`)."""
import json
import re

from .test_actores_27dic import MODS, RUN
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import SRC, src

EXTRA = MODS + ' export * as BE from "./Beast";'
KIT = RUN + """const { BE } = MOD, A = { THREE, T: (c) => new THREE.MeshToonMaterial({ color: c }), shade: (c) => c, label: () => new THREE.Mesh(), flat: (c) => new THREE.MeshBasicMaterial({ color: c }) };
const monta = (n, o = {}) => { const k = new R.Kit(); PIECES[n](A, k, 0.4, -1, 0, o); return k; };
const pasa = (k, t) => { NA.VOICE.list = VOZ; NA.VOICE.start = 0; NA.VOICE.now = t; BT.BEAT.bt = t; BT.BEAT.on = false; k.ups.forEach((u) => u(t)); k.ups.forEach((u) => { if (u.near) u(t); }); k.s.updateMatrixWorld(true); };
// la cabeza: la pieza que más gira de todas las que cuelgan del animal
const giros = (k, n = 300) => { const G = []; k.s.traverse((o) => { if (o.isGroup && o !== k.s) G.push(o); }); const Q = G.map(() => []); for (let i = 0; i < n; i++) { pasa(k, 1 + i / 30); G.forEach((g, j) => Q[j].push(g.getWorldQuaternion(new THREE.Quaternion()))); } return Q; };
"""


@needs_node
def test_se_quedan_quietos_y_cambian_de_golpe():
    d = _node(KIT + """const OUT = []; NA.VOICE.list = VOZ; for (const temper of ["calm", "curious", "bird", "stern"]) for (const seed of [3, 11, 40]) { const S = [...Array(600)].map((_, i) => { NA.VOICE.now = i / 30; return BE.wild(i / 30, seed, temper); }), m = (a, b) => Math.max(Math.abs(a.yaw - b.yaw), Math.abs(a.tilt - b.tilt), Math.abs(a.pitch - b.pitch)); let quiet = 0, top = 0; for (let i = 1; i < S.length; i++) { const v = m(S[i], S[i - 1]); quiet += v < 0.003 ? 1 : 0; top = Math.max(top, v); }
      OUT.push([temper, seed, +(quiet / 599).toFixed(2), +top.toFixed(3), +(Math.max(...S.map((s) => s.yaw)) - Math.min(...S.map((s) => s.yaw))).toFixed(2), +Math.max(...S.map((s) => Math.abs(s.tilt))).toFixed(2)]); } console.log(JSON.stringify(OUT));""", EXTRA)
    for temper, seed, quiet, top, yaw, tilt in d:
        assert quiet > 0.55 and top < (0.5 if temper == "bird" else 0.3), (temper, seed, quiet, top)   # con el seno, 0 % quietos
        assert yaw > (0.15 if temper == "stern" else 0.35) and tilt > 0.02, (temper, yaw, tilt)


@needs_node
def test_dos_iguales_no_giran_a_la_vez_y_sale_lo_mismo_en_todas_las_maquinas():
    d = _node(KIT + """NA.VOICE.list = VOZ; const at = (seed) => { const T = new Set(); for (let i = 0; i < 600; i++) T.add(BE.beastKeys(i / 30, seed, "calm")[1].at); return [...T].filter((v) => v > 0); }, a = at(5), b = at(48); const junto = a.filter((x) => b.some((y) => Math.abs(x - y) < 0.04)).length;
      NA.VOICE.now = 7.3; const x = JSON.stringify(BE.wild(7.3, 5)); NA.VOICE.now = 2; BE.wild(2, 5); NA.VOICE.now = 7.3; const y = JSON.stringify(BE.wild(7.3, 5)); console.log(JSON.stringify({ n: a.length, junto, same: x === y }));""", EXTRA)
    assert d["n"] >= 6 and d["junto"] <= 1 and d["same"]


@needs_node
def test_cada_animal_del_kit_mueve_la_cabeza_a_golpes_y_no_se_le_acumula():
    """La pieza de siempre pone su giro y `acts` lo suma: dibujar los fotogramas en otro orden tiene que dar lo mismo."""
    d = _node(KIT + """const L = { horse: {}, cow: {}, reindeer: {}, deer_pal: {}, kangaroo: {}, dog: { act: "sit" }, big_dog: {}, seagull: {}, suit_duck: { tie: true }, camel: {}, moose: {}, real_bull: {}, city_cat: { calm: true } }, OUT = [];
      for (const [n, o] of Object.entries(L)) { const Q = giros(monta(n, o)), R0 = Q.map((q) => Math.max(...q.map((v) => v.angleTo(q[0])))), j = Q.map((q, i) => [R0[i], q]).filter(([r]) => r > 0.12 && r < 1.6), quiet = j.map(([, q]) => q.slice(1).filter((v, i) => v.angleTo(q[i]) < 0.004).length / (q.length - 1));
        const k1 = monta(n, o), k2 = monta(n, o); [3, 9, 1.2, 6.4].forEach((t) => pasa(k1, t)); pasa(k2, 6.4); let off = 0; const a = [], b = []; k1.s.traverse((x) => a.push(x)); k2.s.traverse((x) => b.push(x)); a.forEach((x, i) => { const e = x.matrixWorld.elements, f = b[i].matrixWorld.elements; for (let c = 0; c < 16; c++) off = Math.max(off, Math.abs(e[c] - f[c])); });
        OUT.push([n, +Math.max(0, ...j.map(([r]) => r)).toFixed(2), +Math.max(0, ...quiet).toFixed(2), +off.toFixed(5)]); } console.log(JSON.stringify(OUT));""", EXTRA)
    for n, turn, quiet, off in d:
        assert turn > 0.12 and quiet > 0.45 and off < 1e-4, (n, turn, quiet, off)


def test_los_animales_nuevos_pasan_por_aqui():
    """Todo el que mueve la cabeza llama a `acts` (o a `turnsTo`, que actúa solo)."""
    for f, names in {"Pieces.ts": ["cow", "moose", "gator", "pigeon"], "Pieces2.ts": ["dog", "bull"], "Pieces10.ts": ["goose"], "Pieces13.ts": ["kangaroo"], "Pieces15.ts": ["deerPal"], "Pieces19.ts": ["horse", "bigDog"], "Pieces20.ts": ["realBull"], "Pieces21.ts": ["suitDuck"], "Pieces22.ts": ["seagull"], "Pieces4.ts": ["cityCat"]}.items():
        t = src(f)
        for n in names:
            i = t.index(f"export function {n}("); j = re.search(r"\n(?:/\*\*|export |// -)", t[i + 10:]); body = t[i:i + 10 + j.start()] if j else t[i:]
            assert "acts(k, " in body or "turnsTo(k, " in body, (f, n)
    assert "wild(t, seed, o.temper)" in src("FaceLife.ts") and "acts(k, cabeza" in src("Beast.ts")
