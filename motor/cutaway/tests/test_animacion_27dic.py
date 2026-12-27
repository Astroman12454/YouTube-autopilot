"""CÓMO SE MUEVEN (27-12-2026, Luis: «sigue mejorando animaciones»).

Con las poses que se sostienen (C-118), un plano de dos segundos era una foto que movía la boca: la pose «nueva» de la palabra fuerte era casi igual que la de antes, todo el cuerpo llegaba a la vez y quien
escuchaba no cambiaba nunca. Y los ojos que se salen se quedaban fuera todo el plano. Cada prueba guarda una de esas cosas."""
import re

from cutaway.engine import foley, sfx2

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src

MODS = EXTRA + ' export * as KY from "./Keys"; export * as NA from "./Natural"; export * as CE from "./ClayEyes"; export * as AT from "./Attitudes";'
# el personaje en marcha: dónde tiene la cabeza, las manos y los pies en cada fotograma, con la voz `L`
RUN = CLEAN + """const { KY, NA, CE, AT } = MOD, V3 = (x, y, z) => new THREE.Vector3(x, y, z), VOZ = [[0.3, 0.9], [1.5, 0.8], [2.6, 0.9]];
const quien = (mk) => { const e = mk(new R.Kit()); let H; e.root.traverse((o) => { if (!H && o.userData.head) H = o; }); return { e, H }; };
const pasa = ({ e, H }, p, n = 90, L = VOZ, t0 = 12.3) => { NA.VOICE.start = 0; NA.VOICE.list = L; return [...Array(n)].map((_, i) => { const bt = i / 30; NA.VOICE.now = bt; e.pose({ mood: "neutral", bd: 3, fx: 0.4, vs: 0, nth: 0, ...p, bt }, t0 + bt, 0, 0, 0); e.root.updateMatrixWorld(true);
  return { h: H.localToWorld(V3(0, 0.26, 0)), a: e.root.userData.arms.map((q) => q.el.localToWorld(V3(0, -0.3, 0))), f: e.root.userData.legs.map((q) => q.knee.localToWorld(V3(0, -0.35, 0))) }; }); };
const most = (S, k, from = 19) => { let m = 0; for (let i = from; i < S.length; i++) [].concat(S[i][k]).forEach((v, j) => { m = Math.max(m, v.distanceTo([].concat(S[i - 1][k])[j])); }); return +m.toFixed(3); };
"""


@needs_node
def test_la_curva_coge_impulso_se_pasa_y_se_asienta():
    d = _node(RUN + "const X = [...Array(140)].map((_, i) => i / 100 - 0.2); console.log(JSON.stringify(X.map((x) => [x, KY.swing(x, 0.1, 0.12)])));", MODS)
    before = [v for x, v in d if x < -0.095]
    antic = [v for x, v in d if -0.05 < x < 0]
    assert all(abs(v) < 0.01 for v in before) and min(antic) < -0.05   # se echa para el lado contrario
    top = max(v for _, v in d)
    assert 1.08 < top <= 1.121 and all(abs(v - 1) < 1e-6 for x, v in d if x > 0.52)   # se pasa, vuelve y se queda clavado


@needs_node
def test_ningun_plano_se_queda_en_una_foto():
    """Con palabras fuertes, flojas o sin ninguna: antes de segundo y medio ya ha cambiado de postura, y nunca dos cambios pegados."""
    d = _node(RUN + """const OUT = []; for (const L of [[], [[0.3, 0.9]], [[0.9, 0.35], [1.7, 0.4]], [[0.2, 0.5], [2.4, 1]], VOZ]) for (let seed = 0; seed < 97; seed += 7) for (const mute of [false, true]) { NA.VOICE.start = 0; NA.VOICE.list = L; const at = new Set(); let v = 0;
      for (let i = 0; i < 130; i++) { const k = KY.poseKeys(i / 30, seed, mute); if (k) { if (k[1].n) at.add(k[1].at); v = Math.max(v, k[1].v); } } OUT.push([[...at].sort((a, b) => a - b), v]); } console.log(JSON.stringify(OUT));""", MODS)
    for at, v in d:
        assert at[0] <= 1.5 and v >= 1, at   # también quien escucha pasa a otra manera de hacer el gesto
        assert all(b - a >= 0.57 for a, b in zip(at, at[1:])) and all(b - a <= 1.75 for a, b in zip(at, at[1:])), at


@needs_node
def test_cada_cambio_es_otra_figura():
    """Echarse adelante, de frente, no se ve en el móvil: cada cambio se va a un lado, se hunde o ladea la cabeza, y nunca dos iguales seguidos."""
    d = _node(RUN + """let worst = 9, turns = 0; for (const m of ["neutral", "shock", "happy", "angry", "sad", "confused", "smug", "scared"]) for (const pair of [false, true]) for (let s = 0; s < 97; s += 5) for (let n = 1; n < 6; n++) { const a = KY.lineOf(n, s, m, pair), b = KY.lineOf(n + 1, s, m, pair);
      worst = Math.min(worst, Math.abs(a.dx - b.dx) * 6 + Math.abs(a.dy - b.dy) * 6 + Math.abs(a.tilt - b.tilt) + Math.abs(a.roll - b.roll)); if (pair && a.turn) turns++; } console.log(JSON.stringify({ worst, turns, zero: KY.lineOf(0, 4, "happy") }));""", MODS)
    assert d["worst"] > 0.35 and d["turns"] == 0 and d["zero"] is None, d   # con alguien al lado no le quita la cara


@needs_node
def test_se_mueve_deprisa_pero_sin_tirones():
    """Por fotograma: ni la mano, ni la cabeza ni el pie saltan; entre cambio y cambio, quieto más de la mitad del tiempo."""
    d = _node(RUN + """const E = quien((k) => R.buildEarl3D(k)), O = quien((k) => R.buildRocco3D(k)), OUT = [];
      for (const [who, q] of [["earl", E], ["rocco", O]]) for (const pose of ["stand", "talk", "recoil", "cross_arms", "facepalm", "think", "plead", "point", "give", "cover"]) for (const mood of ["shock", "happy"]) for (const x of [{}, { pair: 1, gap: 0.95, turn: 0.4 }]) { const S = pasa(q, { pose, mood, hold: 0.3, ...x });
        const st = S.slice(18).filter((s, i) => s.h.distanceTo(S[17 + i].h) < 0.0025).length / (S.length - 18); OUT.push([who, pose, mood, most(S, "a"), most(S, "h"), most(S, "f"), +st.toFixed(2)]); }
      for (const pose of KY.SWAPS) for (const prop of [undefined, "coffee"]) { const S = pasa(E, { pose, mood: "happy", swap: true, prop }); OUT.push(["mueve", pose, prop ?? "-", most(S, "a"), most(S, "h"), most(S, "f"), 1]); } console.log(JSON.stringify(OUT));""", MODS)
    for r in d:
        assert r[3] < 0.36 and r[4] < 0.15 and r[5] < 0.18, r
    still = [r[6] for r in d if r[0] != "mueve"]
    assert sum(still) / len(still) > 0.5, still


@needs_node
def test_la_cabeza_llega_antes_que_las_manos_y_el_pie_se_levanta():
    d = _node(RUN + """const E = quien((k) => R.buildEarl3D(k)), S = pasa(E, { pose: "recoil", mood: "shock", hold: 0.3 }, 60), at = (k, j) => { const a = S[38][k][j] ?? S[38][k], b = S[58][k][j] ?? S[58][k], d0 = a.distanceTo(b); for (let i = 38; i < 59; i++) if ((S[i][k][j] ?? S[i][k]).distanceTo(b) < 0.25 * d0) return [i, d0]; return [99, d0]; };
      let lift = 0, slide = 0; for (const q of [E]) for (const mood of ["shock", "happy", "sad"]) { const T = pasa(q, { pose: "stand", mood, hold: 0.3 }); for (let i = 20; i < 88; i++) T[i].f.forEach((v, j) => { const w = T[i - 1].f[j], h = Math.hypot(v.x - w.x, v.z - w.z), y0 = Math.min(...T.map((s) => s.f[j].y)); if (h > 0.045) { const up = Math.max(v.y, w.y) - y0; if (up > 0.012) lift++; else slide++; } }); }
      console.log(JSON.stringify({ head: at("h"), hands: [at("a", 0), at("a", 1)], lift, slide }));""", MODS)
    moved = [h for h in d["hands"] if h[1] > 0.12]
    assert moved and all(h[0] >= d["head"][0] for h in moved), d   # las manos, las últimas
    assert d["slide"] <= d["lift"], d   # el pie que cambia de sitio da un pasito, no resbala


@needs_node
def test_la_reaccion_exagerada_en_cuatro_tiempos():
    """Aprieta los ojos, ¡fuera!, lo sostiene y vuelve a su sitio; en un plano corto el corte llega con los ojos fuera."""
    d = _node(RUN + """const at = (bt, bd, k) => { const q = KY.takeTimes(bt, bd, k); return [q.out, q.shut, q.y]; }, r = { a: at(0.067, 2.5, "eyes_pop"), b: at(0.35, 2.5, "eyes_pop"), hold: at(1.0, 2.5, "eyes_pop"), back: at(1.35, 2.5, "eyes_pop"), short: at(1.1, 1.2, "eyes_pop"), heart: at(1.4, 2.5, "heart_eyes"), nobd: at(9, undefined, "jaw_drop"), times: [KY.takeBack(2.5), KY.takeBack(1.5), KY.takeBack(1.2) === Infinity] };
      const { e } = quien((k) => R.buildEarl3D(k)), seen = [], n = []; for (const bt of [0.02, 0.3, 0.9, 1.4]) { MOD.CT.takePass(e.root, "eyes_pop", bt, 5 + bt, 2.5); let s = 0; e.root.traverse((o) => { if (o.userData.st && o.visible && o.parent.visible) s++; }); seen.push(s); n.push(+e.root.scale.y.toFixed(3)); }
      setUpgrades(["cel_look"]); r.old = at(0, 2.5, "eyes_pop"); r.old2 = at(2.4, 2.5, "eyes_pop"); console.log(JSON.stringify({ ...r, seen, n }));""", MODS)
    assert d["a"][0] == 0 and d["a"][1] == 1 and d["a"][2] < 0.9   # encogido y con los ojos apretados
    assert d["b"][0] > 1.05 and d["b"][1] == 0 and abs(d["hold"][0] - 1) < 0.01   # salen, se pasan y se quedan
    assert d["back"][0] == 0 and d["short"][0] > 0.95 and d["heart"][0] > 0.95 and d["nobd"][0] == 1
    assert d["seen"] == [0, 2, 2, 0], d["seen"]   # los ojos de fuera, solo mientras están fuera
    assert d["old"][0] == 0 and d["old"][1] == 0 and d["old2"][0] == 1   # sin la norma, como siempre
    assert abs(sfx2.take_back(2.5) - d["times"][0]) < 1e-9 and abs(sfx2.take_back(1.5) - d["times"][1]) < 1e-9 and sfx2.take_back(1.2) is None and d["times"][2]   # el sonido vuelve con ellos
    e = src("ClayEyes.ts")
    assert 'took === "eyes_pop"' in e and "tk?.shut ? 1" in e   # y debajo, los suyos: nunca cuatro ojos


@needs_node
def test_quien_escucha_tambien_actua():
    """«The cops say it when they give you a ticket»: dos segundos con el policía clavado, porque dar algo a quien se tiene al lado no llevaba figura."""
    d = _node(RUN + """const E = quien((k) => R.buildEarl3D(k)), S = pasa(E, { pose: "give", mood: "love", prop: "notepad", hold: 0, mute: true, pair: -1, gap: 0.95, wrap: 0, turn: -0.4 }), T = pasa(E, { pose: "stand", mood: "happy", hold: 0.3, pair: 1, gap: 0.95, turn: 0.4 });
      const far = (Q, k, j) => Math.max(...Q.slice(19).map((s) => (s[k][j] ?? s[k]).distanceTo(Q[18][k][j] ?? Q[18][k]))); const over = Math.max(...T.slice(19).map((s) => s.h.x)) - Math.min(...T.slice(19).map((s) => s.h.x));
      const us = (q) => CE.usLook({ pose: "stand", mood: "neutral", bt: 1, fx: 0.4, glance: "right", ...q }); console.log(JSON.stringify({ head: far(S, "h"), hands: [far(S, "a", 0), far(S, "a", 1)], over, us: [us({ kn: 1, pair: 1 }), us({ kn: 2, pair: 1 }), us({ kn: 1, pair: 1, mute: true }), us({ kn: 1 })] }));""", MODS)
    assert d["head"] > 0.05 and max(d["hands"]) > 0.15, d
    assert d["us"][0] < 0.2 and d["us"][1:] == [1, 1, 1]   # solo el que habla se vuelve hacia el público, y vuelve


@needs_node
def test_los_gestos_que_se_mueven_cambian_de_manera():
    """Celebrar tres segundos y medio era el mismo bote sin parar."""
    d = _node(RUN + """const E = quien((k) => R.buildEarl3D(k)), OUT = {}; for (const pose of ["cheer", "shrug", "flex", "scream"]) { const A = pasa(E, { pose, mood: "happy", swap: true }, 80), B = pasa(E, { pose, mood: "happy" }, 80), df = (i) => Math.max(...[0, 1].map((j) => A[i].a[j].distanceTo(B[i].a[j]))); OUT[pose] = [Math.max(...[...Array(12)].map((_, i) => df(i))), Math.max(...[...Array(18)].map((_, i) => df(60 + i)))]; }
      OUT.same = [...KY.SWAPS].every((q) => (AT.CYCLE[q] ?? []).length > 1 && !KY.HOLD_POSES.has(q)); console.log(JSON.stringify(OUT));""", MODS)
    assert d.pop("same")
    for pose, (first, later) in d.items():
        assert first < 0.02 and later > 0.1, (pose, first, later)


@needs_node
def test_el_sonido_cambia_cuando_cambia_el_gesto():
    """Las cuentas de foley.py y las del dibujo: el mismo segundo y la misma manera, con cualquier voz."""
    voces = [[], [[2.0, 0.9]], [[0.4, 0.55], [1.3, 0.8], [2.5, 0.45], [3.6, 0.9]], [[1.21, 0.35], [2.9, 0.7]], [[0.2, 0.9], [0.9, 0.9], [1.6, 0.9], [2.3, 0.9], [3.0, 0.9], [3.7, 0.9]]]
    d = _node(RUN + "const VS = " + repr(voces) + """, OUT = []; for (const L of VS) for (const mute of [false, true]) { NA.VOICE.start = 0; NA.VOICE.list = L; const at = []; let v = 0; for (let i = 0; i < 600; i++) { const k = KY.poseKeys(i / 150, 33, mute, undefined, true); if (k && k[1].v > v) { v = k[1].v; at.push(+(k[1].at - KY.LEAD).toFixed(3)); } } OUT.push(at); }
      const ver = {}; for (const pose of ["cheer", "scream", "laugh", "shiver"]) for (const pair of [false, true]) for (let nth = 0; nth < 6; nth++) ver[`${pose}|${pair}|${nth}`] = [0, 1, 2, 3].map((kv) => { const q = AT.variantOf({ p: { pose, mood: "happy", bt: 1, fx: 0.4, vs: 0, nth, kv, ...(pair ? { pair: 1, gap: 9 } : {}) }, q: {}, t: 5, bt: 1, mood: "happy" }, pose); return q ? AT.VARIANTS[pose].indexOf(q) + 1 : 0; });
      console.log(JSON.stringify({ at: OUT, ver, cycle: AT.CYCLE }));""", MODS)
    try:
        i = 0
        for v in voces:
            foley.VOICE = v
            for mute in (False, True):
                mine = [round(t, 3) for t in foley.swap_times(3.99, 0.0, mute)]
                assert len(mine) == len(d["at"][i]) and all(abs(a - b) < 0.002 for a, b in zip(mine, d["at"][i])), (v, mute, mine, d["at"][i])
                i += 1
    finally:
        foley.VOICE = None
    for key, vs in d["ver"].items():
        pose, pair, nth = key.split("|")
        one = foley.variant(pose, int(nth), pair=pair == "true", mood="happy")
        assert vs == [foley.swapped(pose, one, kv, pair=pair == "true", mood="happy") for kv in range(4)], key
    assert all(tuple(d["cycle"][k]) == v for k, v in foley.CYCLE.items())
    # y al sonar, cada tramo lo suyo: primero bota, luego el puño que baja
    e = foley.acted("cheer", 3.6, var=0, mood="happy")
    cut = foley.swap_times(3.6, 0.0)[0]
    assert {n for t, n, _ in e if t < cut} == {"thump"} and "swish" in {n for t, n, _ in e if t >= cut}


@needs_node
def test_nunca_dos_parpadeos_seguidos():
    """Al volver los ojos a su sitio cerraba los párpados tres veces en medio segundo."""
    d = _node(RUN + """let near = 9; const OUT = []; for (let seed = 1; seed < 60; seed += 3) { NA.VOICE.start = 0; NA.VOICE.list = VOZ; const keys = (bt) => KY.poseKeys(bt, seed), shut = []; let was = false;
      for (let i = 30; i < 180; i++) { const bt = i / 60, K = keys(bt), go = K && K[0] !== K[1], x = go ? bt - (K[1].at - KY.LEAD) : undefined, g = CE.gaze({ pose: "stand", mood: "neutral", bt, fx: seed / 97, kb: KY.changesNear(keys, bt), kx: go && K[0].v !== K[1].v ? x : undefined }, 40 + bt), c = g.aperture < 0.3; if (c && !was) shut.push(bt); was = c; }
      shut.forEach((s, i) => { if (i) near = Math.min(near, s - shut[i - 1]); }); OUT.push(shut.length); } console.log(JSON.stringify({ near, n: OUT }));""", MODS)
    assert d["near"] > 0.35 and sum(d["n"]) > len(d["n"]), d


def test_lo_que_no_se_toca():
    t = src("Toon3D.tsx")
    assert "o.seq ? 0 : 0.8" in t   # los actores con la actuación escrita a mano (NORMAS §31) no llevan figura añadida
    assert 'holdAt: p.newProp && aliasOf(String(p.pose)) === "grab"' in t   # con el objeto ya en la mano, el plano no espera segundo y pico para sostener la pose
    b = src("Body.ts")
    assert re.search(r'if \(D\) \{ D\.hands\(\); if \(ps === "give" && p\.kv\) freeKey\(H, ps\); \}', b) and "ln.dx * p.pair > 0 ? 0.35 : 1" in b   # no se echa encima del de al lado
