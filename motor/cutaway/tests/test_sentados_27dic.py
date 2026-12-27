"""LOS SENTADOS TAMBIÉN ACTÚAN (27-12-2026; Luis: «sí» a que los animales y los sentados también actúen).

Sofá, silla, sala de espera, avión: cada ánimo se sentaba a su manera y ahí se quedaba el plano entero, casi siempre con las manos en las rodillas y, de cerca, hundidas en el pantalón."""
import json

from .test_actores_27dic import MODS, RUN
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import src

MOODS = ["neutral", "happy", "love", "smug", "angry", "sad", "cry", "scared", "shock", "confused", "disgust", "evil", "stoned"]
EXTRA = MODS + ' export * as LI from "./Limbs"; export * as GE from "./Gestures"; export * as AT from "./Attitudes";'
# `sienta(quien, ánimo, más)`: el personaje sentado en un plano normal, con la voz de `VOZ`; por fotograma, las manos (`m`, medidas del tronco; `w`, del sitio), la cara, cuánto les falta para tocar el muslo y la forma de las manos
SIT = RUN + """const { LI, GE, AT } = MOD, buildW = (w) => { const k = new R.Kit(); return w === "earl" ? R.buildEarl3D(k) : w === "rocco" ? R.buildRocco3D(k) : R.buildFamily3D(k, w); };
const filma = (step, root, n = 100) => { const S = []; for (let i = 0; i < n; i++) { step(i / 30); root.updateMatrixWorld(true); let H; root.traverse((x) => { if (!H && x.userData.head) H = x; }); const A = root.userData.arms, T = A[0].sh.parent, hands = A.map((a) => a.el.children.find((c) => c.userData.handRig).getWorldPosition(V3()));
  let gap = 9; for (const p of hands) for (const L of root.userData.legs) { const a = L.hip.getWorldPosition(V3()), b = L.knee.getWorldPosition(V3()), d = b.sub(a), len = d.length(); d.divideScalar(len); const u = p.clone().sub(a).dot(d) / len; if (u < 0.12 || u > 1) continue; gap = Math.min(gap, p.distanceTo(a.clone().addScaledVector(d, u * len)) - (LI.girth(L.hip, u) ?? 0.11)); }
  S.push({ h: H.localToWorld(V3(0, 0.26, 0.27)), m: hands.map((p) => T.worldToLocal(p.clone())), w: hands, gap }); } return S; };
const sienta = (w, mood, o = {}, n = 100) => { NA.VOICE.start = 0; NA.VOICE.list = VOZ; const e = buildW(w); return filma((bt) => { NA.VOICE.now = bt; BT.BEAT.bt = bt; e.pose({ pose: "sit", mood, fx: 0.5, bt, hold: 0.3, ...o }, 10 + bt, 0.2, 0, 0); }, e.root, n); };
// `posturas`: cuántas maneras distintas de tener las manos sostiene (cuatro fotogramas quieto, y a más de 9 cm de las anteriores)
const posturas = (S) => { const P = []; for (let i = 21; i < S.length; i++) { const quiet = [1, 2, 3].every((k) => S[i].m.every((p, j) => p.distanceTo(S[i - k].m[j]) < 0.012)); if (quiet && P.every((q) => q.some((p, j) => p.distanceTo(S[i].m[j]) > 0.09))) P.push(S[i].m); } return P.length; };
"""


@needs_node
def test_cambian_de_postura_en_la_palabra_fuerte_y_la_sostienen():
    d = _node(SIT + f"const OUT = []; for (const w of ['earl', 'rocco']) for (const mood of {json.dumps(MOODS)}) {{ const S = sienta(w, mood); let top = 0; for (let i = 18; i < S.length; i++) top = Math.max(top, ...S[i].w.map((p, j) => p.distanceTo(S[i - 1].w[j]))); OUT.push([w, mood, posturas(S), +top.toFixed(3)]); }} console.log(JSON.stringify(OUT));", EXTRA)
    for w, mood, n, top in d:
        assert n >= 2 and top < 0.22, (w, mood, n, top)   # eran una; y al pasar de una a otra, ni un salto


@needs_node
def test_la_mano_se_apoya_en_el_muslo_no_dentro():
    d = _node(SIT + f"const OUT = []; for (const w of ['earl', 'rocco', 'mom', 'grandma']) for (const mood of {json.dumps(MOODS)}) {{ const S = sienta(w, mood, {{}}, 60); OUT.push([w, mood, +Math.min(...S.map((s) => s.gap)).toFixed(3), +S[19].gap.toFixed(3)]); }} console.log(JSON.stringify(OUT));", EXTRA)
    for w, mood, worst, rest in d:
        assert worst > -0.04 and rest > -0.012, (w, mood, worst, rest)   # se hundían hasta 8 cm: de cerca, los dedos salían a trozos por la tela


@needs_node
def test_en_un_plano_puesto_a_mano_empieza_como_lo_compusieron_y_la_cara_no_se_va():
    d = _node(SIT + f"""const OUT = []; for (const who of ["hero", "cop"]) for (const mood of {json.dumps(MOODS)}) {{ const A = mira(who, {{ seq: [{{ t: 0, pose: "sit", mood }}] }}), B = mira(who, {{ seq: [{{ t: 0, pose: "sit", mood }}], calm: true }}), D = A.map((s, i) => s.n.clone().sub(B[60].n)), q = D.slice(24);
      OUT.push([who, mood, +Math.max(...q.map((v) => Math.abs(v.x))).toFixed(3), +Math.max(...q.map((v) => v.z)).toFixed(3), +viaje(A, "a").toFixed(2), +viaje(B, "a").toFixed(2), +A[8].a[0].distanceTo(B[8].a[0]).toFixed(3)]); }} console.log(JSON.stringify(OUT));""", EXTRA)
    for who, mood, side, front, moves, calm, start in d:
        assert side < 0.125 and front < 0.16, (who, mood, side, front)   # ni media cara cortada por el borde, ni a través de la tarjeta del avión
        assert moves > 0.12 and calm < 0.1 and start < 0.05, (who, mood, moves, calm, start)


@needs_node
def test_quien_duerme_o_lleva_algo_no_lo_pierde():
    d = _node(SIT + """const S = (o) => mira("hero", o), dorm = S({ pose: "sit", mood: "bored", asleep: true, sync: true }), tele = sienta("earl", "happy", { prop: "soda" }), libre = sienta("earl", "happy");
      const mano = (Q) => { const r = [0, 1].map((j) => Math.max(...Q.slice(20).map((s) => s.m[j].distanceTo(Q[20].m[j])))); return [Math.min(...r), Math.max(...r)]; };
      console.log(JSON.stringify({ dorm: viaje(dorm, "a"), tele: mano(tele), libre: mano(libre), dozes: [KY.dozes("sit", "bored"), KY.dozes("sit", "bored", "soda"), KY.dozes("sit", "sad"), KY.dozes("stand", "bored")], nods: [1, 2, 3].map((w) => +GE.nodClock(4.4, w).toFixed(2)) }));""", EXTRA)
    assert d["dorm"] < 0.35 and d["dozes"] == [True, False, False, False]
    assert d["tele"][0] < 0.16 and d["libre"][1] > 0.2, d   # el refresco, delante; la otra mano sí actúa
    assert len(set(d["nods"])) == 3   # tres aburridos en una fila no se despiertan a la vez


@needs_node
def test_hay_posturas_para_todos_los_animos_y_caben_en_una_butaca():
    d = _node(SIT + """const K = AT.SEATS, T = AT.SEAT_TURNS; console.log(JSON.stringify({ moods: Object.keys(T), bad: Object.values(T).flat().filter((k) => k && !K[k]), near: Object.entries(T).map(([m, L]) => [m, L.filter((k) => k && !K[k].wide).length]), one: Object.entries(T).map(([m, L]) => [m, L.filter((k) => k && !K[k].joint).length]) }));""", EXTRA)
    assert set(d["moods"]) >= set(MOODS) | {"bored"} and d["bad"] == []
    assert all(n >= 1 for _, n in d["near"]), d["near"]   # con alguien al lado, sin abrir los codos
    assert sum(n >= 1 for _, n in d["one"]) >= 9, d["one"]   # y con una mano ocupada


@needs_node
def test_la_falda_se_queda_en_el_regazo_y_en_el_asiento():
    """Por detrás seguía colgando el cono de estar de pie, como la pantalla de una lámpara, y se metía 25 cm en el asiento; por delante, los muslos al aire."""
    d = _node(SIT + """const OUT = []; for (const w of ["mom", "grandma", "girlfriend"]) for (const mood of ["neutral", "smug", "stoned", "love", "sad"]) { const S = sienta(w, mood, {}, 1); void S; const e = buildW(w); e.pose({ pose: "sit", mood, fx: 0.5, bt: 1 }, 11, 0, 0, 0); e.root.updateMatrixWorld(true); let sk; e.root.traverse((o) => { if (o.userData.skirt) sk = o; }); const h = e.root.userData.legs[0].hip.getWorldPosition(V3()), k = e.root.scale.x || 1, P = sk.geometry.attributes.position, v = V3(); let low = 9, far = 0;
      for (let i = 0; i < P.count - 1; i++) { v.fromBufferAttribute(P, i); sk.localToWorld(v); low = Math.min(low, (v.y - h.y) / k); far = Math.max(far, (v.z - h.z) / k); } OUT.push([w, mood, +low.toFixed(3), +far.toFixed(3)]); } console.log(JSON.stringify(OUT));""", EXTRA)
    for w, mood, low, far in d:
        assert low > -0.115 and far > 0.27, (w, mood, low, far)


def test_sentarse_entra_en_las_poses_que_se_sostienen():
    k, t, b, g = src("Keys.ts"), src("Toon3D.tsx"), src("Body.ts"), src("Gestures.ts")
    assert '"give", "sit"]);' in k and 'dozes("sit", p.mood, p.prop)' in t
    assert "if (UPPER_ONLY.has(ps) && seatTurn(H, ps)) return;" in b and "settle: () => { seatLife(H as never); sitTight(q, p); }" in b
    i = g.index("  sit: ({ p, q"); assert g[i:g.index("/** DE RODILLAS", i)].count("settle();") == 9   # cada manera de sentarse: el cuerpo, la figura y, al final, las manos
