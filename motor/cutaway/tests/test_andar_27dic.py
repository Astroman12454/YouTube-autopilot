"""ANDAR Y CORRER (27-12-2026, Luis: «sigue mejorando animaciones» · «sigue»).

Andaban todos igual: el contento, el triste y el que huye daban el mismo paso y solo cambiaban los brazos. La cadera caía 5 cm en UN fotograma en cada pisada, quien llegaba a algún sitio se clavaba en seco,
las pisadas sonaban 0,1–0,15 s después de que el pie tocara el suelo, el polvo salía a ritmo de reloj y la bolsa de la compra iba metida en el suelo. Cada prueba guarda una de esas cosas."""
import json
import re

from cutaway.engine import sfx

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src

MODS = EXTRA + ' export * as GA from "./Gait"; export * as CA from "./Carry"; export { uprightProps, travelWorld } from "./Toon3D"; export { buildStepDust } from "./Cartoon";'
MOODS = ["neutral", "happy", "smug", "angry", "sad", "scared", "stoned", "evil"]
# el personaje andando de verdad: `anda(quien, pose, ánimo, t)` lo coloca a los `t` segundos de camino
RUN = CLEAN + """const { GA, CA } = MOD, V3 = (x, y, z) => new THREE.Vector3(x, y, z), MOODS = %s, HD = 1.1;
const quien = (mk) => { const e = mk(new R.Kit()); let H; e.root.traverse((o) => { if (!H && o.userData.head) H = o; }); return { e, H }; };
const paso = (pose, mood) => { const st = GA.stepOf({ pose, mood }); return { st, v: (pose === "run" ? 3.4 : 1.3) * st.v }; };
const anda = (q, pose, mood, t, more = {}) => { const { st, v } = paso(pose, mood), m = v * t; q.e.pose({ pose, mood, heading: HD, dist: m * st.k, gaitK: st.k, bt: t, fx: 0.5, ...more }, 14 + t, 0, Math.sin(HD) * m, Math.cos(HD) * m); q.e.root.updateMatrixWorld(true); };
const EARL = () => quien((k) => R.buildEarl3D(k)), ROCCO = () => quien((k) => R.buildRocco3D(k));
""" % json.dumps(MOODS)


@needs_node
def test_cada_animo_anda_y_corre_a_su_manera():
    """Medido con las piernas, las manos y la cabeza a la vez, en ocho momentos del paso: dos ánimos nunca salen casi iguales."""
    d = _node(RUN + """const q = EARL(), OUT = []; for (const pose of ["walk", "run"]) { const F = MOODS.map((mood) => { const { st, v } = paso(pose, mood), T = (2 * Math.PI) / ((pose === "run" ? 3.5 : 6) * st.k * v), L = [];
      for (let i = 0; i < 8; i++) { anda(q, pose, mood, 6 * T + (i * T) / 8); const o = q.e.root.userData.legs[0].hip.parent.localToWorld(V3(0, 0, 0)).setY(0), P = [q.H.localToWorld(V3(0, 0.26, 0)), ...q.e.root.userData.arms.map((a) => a.el.localToWorld(V3(0, -0.3, 0))), ...q.e.root.userData.legs.map((l) => l.knee.localToWorld(V3(0, -0.35, 0)))]; L.push(P.map((p) => p.sub(o))); } return L; });
      F.forEach((A, i) => F.forEach((B, j) => { if (j <= i) return; let s = 0, n = 0; A.forEach((P, f) => P.forEach((p, k) => { s += p.distanceTo(B[f][k]) ** 2; n++; })); OUT.push([pose, MOODS[i], MOODS[j], +Math.sqrt(s / n).toFixed(3)]); })); } console.log(JSON.stringify(OUT));""", MODS)
    for pose, a, b, far in d:
        assert far > (0.045 if pose == "walk" else 0.04), (pose, a, b, far)


@needs_node
def test_el_cuerpo_cae_en_varios_fotogramas_y_nada_salta():
    d = _node(RUN + """const OUT = []; for (const [who, q] of [["earl", EARL()], ["rocco", ROCCO()]]) for (const pose of ["walk", "run"]) for (const mood of MOODS) { let P = null, M = [0, 0, 0]; const { v } = paso(pose, mood);
      for (let i = 0; i < 75; i++) { const t = 2 + i / 30; anda(q, pose, mood, t); const o = V3(Math.sin(HD) * v * t, 0, Math.cos(HD) * v * t), S = [q.e.root.userData.legs[0].hip.getWorldPosition(V3()).sub(o), q.H.localToWorld(V3(0, 0.26, 0)).sub(o), ...q.e.root.userData.arms.map((a) => a.el.localToWorld(V3(0, -0.3, 0)).sub(o))];
        if (P) { M[0] = Math.max(M[0], Math.abs(S[0].y - P[0].y)); M[1] = Math.max(M[1], S[1].distanceTo(P[1])); for (const j of [2, 3]) M[2] = Math.max(M[2], S[j].distanceTo(P[j])); } P = S; } OUT.push([who, pose, mood, ...M.map((x) => +x.toFixed(3))]); } console.log(JSON.stringify(OUT));""", MODS)
    for who, pose, mood, hip, head, hand in d:
        if pose == "walk":
            assert hip < (0.05 if mood in ("angry", "evil") else 0.034) and head < 0.062 and hand < 0.17, (who, mood, hip, head, hand)   # eran 4,7 cm de golpe en cada pisada, con todos
        else:
            assert hip < 0.056 and head < 0.08 and hand < 0.25, (who, mood, hip, head, hand)


@needs_node
def test_el_pie_que_pisa_no_resbala_ni_se_hunde_con_ningun_animo():
    import subprocess
    from .test_grupos_25dic import RENDER
    out = subprocess.run(["node", "tools/foot_skate.mjs", "earl,rocco", ",".join(MOODS)], cwd=RENDER, capture_output=True, text=True, timeout=240).stdout
    res = json.loads(out[out.index("{"):])
    assert len(res) == 2 * 2 * 8 * 4
    for k, v in res.items():
        slide, sink = (float(x) for x in re.findall(r"([\d.]+) m/s resbala.*hunde ([\d.]+) cm", v)[0])
        loose = any(m in k for m in ("sad", "scared", "stoned"))   # el triste arrastra los pies y el que va de puntillas roza: es así a propósito
        assert slide < (0.25 if loose else 0.1) and sink < 0.6, (k, v)


@needs_node
def test_la_pisada_suena_cuando_el_pie_toca():
    d = _node(RUN + """const q = EARL(), OUT = {}; for (const pose of ["walk", "run"]) for (const mood of ["neutral", "happy", "smug", "angry", "stoned", "evil"]) { const { st, v } = paso(pose, mood), T = [], up = [true, true];
      for (let i = 0; i < 480; i++) { const t = i / 240, m = t < 0.25 ? (v * t * t) / 0.5 : v * (t - 0.125); q.e.pose({ pose, mood, heading: HD, dist: m * st.k, gaitK: st.k, bt: t, fx: 0.5 }, 14 + t, 0, 0, 0); q.e.root.updateMatrixWorld(true);
        q.e.root.userData.legs.forEach((l, j) => { let lo = 9; for (const c of l.knee.children) if (c.isMesh && c.position.y < -0.2) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox; for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, c.localToWorld(V3(0, b.min.y, z)).y); }
          if (up[j] && lo < 0.012) { up[j] = false; if (t > 0.02) T.push(+t.toFixed(3)); } if (lo > 0.05) up[j] = true; }); }
      OUT[pose + " " + mood] = T.sort((a, b) => a - b); } console.log(JSON.stringify(OUT));""", MODS)
    for k, seen in d.items():
        pose, mood = k.split()
        heard = sfx.step_times(pose, 2.0, {"mood": mood})
        n = min(len(seen), len(heard))
        assert n >= 3 and all(-0.01 < b - a < 0.055 for a, b in zip(seen[:n], heard[:n])), (k, seen, heard)   # llegaba 0,15 s tarde andando y 0,1 corriendo


@needs_node
def test_el_sonido_lleva_los_mismos_numeros_que_el_dibujo():
    d = _node(RUN + "console.log(JSON.stringify({ W: GA.WALKS, R: GA.RUNS, stop: [GA.STOP_WALK, GA.STOP_RUN], of: ['love', 'cry', 'bored', 'shock', 'disgust'].map((m) => [m, GA.stepOf({ pose: 'walk', mood: m }).v]) }));", MODS)
    for pose, table in (("walk", d["W"]), ("run", d["R"])):
        want = {m: (s.get("v", 1), s.get("k", 1)) for m, s in table.items() if (s.get("v", 1), s.get("k", 1)) != (1, 1)}
        assert {m: tuple(x) for m, x in sfx.STEP_MOOD[pose].items()} == want
    assert [sfx.STOP_S["walk"], sfx.STOP_S["run"]] == d["stop"]
    assert all(sfx.STEP_MOOD["walk"][sfx.STEP_AS[m]][0] == v for m, v in d["of"])
    assert f"* (run ? RUN_K : WALK_K) + {sfx.STEP_PH}" in src("Gait.ts")
    # la norma de siempre, sin guion: el paso normal; y van dos juntos: al mismo paso
    assert len(sfx.step_times("walk", 3)) == 7 and len(sfx.step_times("walk", 3, {"mood": "sad"})) < 7 < len(sfx.step_times("walk", 3, {"mood": "scared"}))
    assert sfx._both_go({"graphic": [{"type": "mascot", "pose": "walk"}, {"type": "mascot", "pose": "run"}]}) and not sfx._both_go({"graphic": [{"type": "mascot", "pose": "walk"}, {"type": "mascot", "pose": "stand"}]})
    assert "evenly" in src("InfoScene.tsx") and "p.evenly ? 1 : st?.v ?? 1" in src("Toon3D.tsx")


@needs_node
def test_quien_llega_frena():
    """Corriendo, con los talones por delante y el cuerpo echado atrás; andando, en los dos últimos pasos. Y al pararse no cambia de golpe."""
    d = _node(RUN + """const OUT = {}; for (const pose of ["walk", "run"]) { const p = { fx: 0.2, pose, mood: "neutral", dur: 6, path: [[0.15, -1.5], [0.85, -1.5]] }, at = (bt) => MOD.travelWorld("toon_street", { ...p, bt }, undefined, 0), S = []; let T = 0;
        for (let i = 0; i < 240; i++) { const w = at(i / 60); S.push(w.X); if (w.arrived && !T) T = i / 60; } const V = S.slice(1).map((x, i) => Math.abs(x - S[i]) * 60), top = Math.max(...V), w = at(1), n = Math.round(T * 60);
        OUT[pose] = { T, tArrive: w.tArrive, top: +top.toFixed(2), late: V.slice(n - 12, n).map((x) => +(x / top).toFixed(2)), end: +Math.abs(S[239] - S[n]).toFixed(4) }; }
      const q = EARL(), tip = (left, pose = "run", more = {}) => { q.e.pose({ pose, mood: "neutral", heading: HD, dist: 9, gaitK: 1, bt: 3, fx: 0.5, left, ...more }, 14, 0, 0, 0); q.e.root.updateMatrixWorld(true); return { lean: q.e.root.userData.steady.q.torso.rotation.x, h: q.H.localToWorld(V3(0, 0.26, 0)), f: q.e.root.userData.legs.map((l) => l.knee.localToWorld(V3(0, -0.35, 0))) }; };
      const go = tip(undefined), far = tip(1), br = tip(0.02), a = tip(0.001), b = tip(-0.001, "stand", { from: "run", bt: 0.001 }); OUT.body = { go: go.lean, far: far.lean, brake: br.lean, jump: Math.max(a.h.distanceTo(b.h), ...a.f.map((v, i) => v.distanceTo(b.f[i]))), ahead: Math.max(...br.f.map((v) => v.x * Math.sin(HD) + v.z * Math.cos(HD))) };
      console.log(JSON.stringify(OUT));""", MODS)
    for pose in ("walk", "run"):
        r = d[pose]
        assert abs(r["T"] - r["tArrive"]) < 0.02 and r["end"] < 0.002, r
        assert r["late"][0] > 0.45 and r["late"][-1] < 0.12 and all(b <= a + 0.02 for a, b in zip(r["late"], r["late"][1:])), r
    b = d["body"]
    assert b["go"] > 0.15 and abs(b["go"] - b["far"]) < 1e-6 and b["brake"] < -0.25 and b["ahead"] > 0.12 and b["jump"] < 0.07, b
    t = src("Toon3D.tsx")
    assert t.count("left: trav") == 2 and 'bt: person2.bt - trav2.tArrive' in t   # el acompañante también
    ev = {"path": [[0.2, 0], [0.8, -1]]}
    assert sfx.arrive_time("run", ev, 4) > sfx.step_times("run", 9, ev, 4)[-1] and sfx.arrive_time("run", {}, 4) is None


@needs_node
def test_el_paseo_escrito_a_mano_arranca_y_frena():
    """Los actores con `seq` iban a velocidad constante, se clavaban al llegar y con prisa daban el doble de pasos en vez de zancadas largas."""
    d = _node(RUN + """const go = (D, T, first, last, pose = "walk") => [...Array(31)].map((_, i) => { const r = GA.stroll(D, T, (i * T) / 30, { pose, mood: "neutral" }, first, last); return [+r.w.toFixed(4), +r.gaitK.toFixed(3), +(r.dist / Math.max(1e-6, r.w * D)).toFixed(3), r.left]; });
      console.log(JSON.stringify({ solo: go(1.6, 1.3, true, true), dentro: go(1.6, 1.3, false, false), prisa: go(3, 1.2, false, true), corre: go(3, 1, true, true, "run") }));""", MODS)
    for k, S in d.items():
        w = [r[0] for r in S]
        assert w[0] == 0 and abs(w[-1] - 1) < 1e-3 and all(b >= a for a, b in zip(w, w[1:])), (k, w)
    step = lambda S: [b[0] - a[0] for a, b in zip(S, S[1:])]
    a, b = step(d["solo"]), step(d["dentro"])
    assert a[0] < 0.4 * max(a) and a[-1] < 0.25 * max(a) and max(b) - min(b) < 2e-4   # si el plano entra o sale con él andando, a paso constante
    assert abs(d["dentro"][5][1] - 1) < 0.05 and d["prisa"][5][1] < 0.8 and all(abs(r[2] - r[1]) < 0.002 for r in d["prisa"][2:])   # con prisa, la zancada más larga; y la distancia va con ella (no resbala)
    assert d["corre"][-1][3] == 0 and d["solo"][-1][3] is None
    # y sus pisadas suenan cuando el pie toca: en ese instante el ciclo del dibujo está justo en un apoyo
    T = [[far, span, pose, mood, first, last, sfx.stroll_times(far, span, pose, mood, first, last)] for far, span, first, last in ((1.6, 1.3, True, True), (3, 1.2, False, True), (0.9, 1.4, True, False)) for pose, mood in (("walk", "happy"), ("walk", "sad"), ("run", "neutral"), ("run", "scared"))]
    c = _node(RUN + "console.log(JSON.stringify(%s.map(([D, S, pose, mood, a, b, T]) => T.map((t) => { const r = GA.stroll(D, S, t, { pose, mood }, a, b); return +(((r.dist * (pose === 'run' ? 3.5 : 6) + 0.9) / Math.PI - 0.5)).toFixed(3); }))));" % json.dumps(T), MODS)
    assert all(len(q) >= 1 and all(abs(x - round(x)) < 0.01 and round(x) == n for n, x in enumerate(q)) for q in c), c
    from cutaway.engine import piece_sounds as P
    steps = [q for q in P.beat_cues({}, "toon_qtwalk", 2.0) if q[0].startswith("step_")]
    assert len(steps) >= 2 and steps[0][0] in P.STEPS[False] and all(P.HIT[q[0]](3) is not None for q in steps)
    k = src("KitSets.ts")
    assert "stroll(far, T, v, how(s), i > 0 && !isGo(S[i - 1])" in k and "...came)" not in k and "foot ? { dist: far * w } : came)" in k


@needs_node
def test_el_polvo_es_de_las_pisadas_y_se_queda_donde_nace():
    d = _node(RUN + """const go = (run, stomp) => { const s = new THREE.Scene(), f = MOD.buildStepDust(s), K = run ? 3.5 : 6, v = run ? 3.4 : 1.3, W = s.children; let slip = 0, seen = new Set(), P = {};
        for (let i = 0; i < 90; i++) { const t = i / 30, X = v * t; f.update(true, X, 0, Math.PI / 2, run, t, { c: X * K + 0.9, K, v, after: 0, stomp }); const Q = {}; W.forEach((b) => { if (!b.visible) return; Q[b.position.x.toFixed(2)] = 1; let near = 9; for (const x in P) near = Math.min(near, Math.abs(+x - b.position.x)); if (b.scale.x > 0.05 && Object.keys(P).length) slip = Math.max(slip, Math.min(near, 0.5) < 0.2 ? near : 0); seen.add(Math.round(b.position.x * 5)); }); P = Q; }
        return { n: seen.size, slip: +slip.toFixed(3) }; }; console.log(JSON.stringify({ run: go(true, false), walk: go(false, false), stomp: go(false, true) }));""", MODS)
    assert d["run"]["n"] > 6 and d["run"]["slip"] < 0.02 and d["walk"]["n"] == 0 and d["stomp"]["n"] > 4 and d["stomp"]["slip"] < 0.02, d


@needs_node
def test_lo_que_cuelga_de_la_mano_no_se_mete_en_el_suelo():
    """La bolsa de la compra iba 13 cm por debajo del suelo, la de basura 25 y el palo de golf 30."""
    d = _node(RUN + """const OUT = [], low = (e) => { let lo = 9; e.root.updateMatrixWorld(true); e.root.traverse((o) => { if (o.userData.propName && o.visible) o.traverse((c) => { let q = c, ok = !!c.isMesh; while (ok && q && q !== e.root) { if (!q.visible) ok = false; q = q.parent; } if (ok) lo = Math.min(lo, new THREE.Box3().setFromObject(c, true).min.y); }); }); return lo; };
      for (const [who, q] of [["earl", EARL()], ["rocco", ROCCO()]]) for (const prop of Object.keys(CA.CARRY)) for (const pose of ["walk", "run", "stand"]) for (const mood of ["neutral", "sad", "angry"]) { let lo = 9;
        for (let i = 0; i < 10; i++) { const t = 3 + i / 12; if (pose === "stand") q.e.pose({ pose, mood, prop, bt: t, fx: 0.5 }, 14 + t, 0, 0, 0); else anda(q, pose, mood, t, { prop }); MOD.uprightProps(q.e.root, 14 + t); lo = Math.min(lo, low(q.e)); }
        OUT.push([who, prop, pose, mood, +(lo * 100).toFixed(1)]); } console.log(JSON.stringify(OUT));""", MODS)
    assert len(d) == 2 * 14 * 9   # con el bastón (29-12-2026)
    for r in d:
        assert r[4] > (-2.0 if r[2] == "stand" else 0.5), r


@needs_node
def test_el_paraguas_va_por_encima_de_la_cabeza_al_andar():
    d = _node(RUN + """const OUT = []; for (const [who, q] of [["earl", EARL()], ["rocco", ROCCO()]]) for (const mood of ["neutral", "sad", "happy"]) { anda(q, "walk", mood, 3.2, { prop: "umbrella" }); MOD.uprightProps(q.e.root, 17.2); q.e.root.updateMatrixWorld(true); const h = new THREE.Box3(); q.H.traverse((c) => { if (c.isMesh && c.visible) h.union(new THREE.Box3().setFromObject(c)); });
      let top = 0; q.e.root.traverse((o) => { if (o.userData.propName === "umbrella" && o.visible) top = new THREE.Box3().setFromObject(o, true).max.y; }); OUT.push([who, mood, +(top - h.max.y).toFixed(3)]); } console.log(JSON.stringify(OUT));""", MODS)
    assert all(0.1 < r[2] < 0.5 for r in d), d


@needs_node
def test_el_movil_va_derecho_y_a_la_vista_al_andar():
    """«He got in the wrong car»: seguía a la mano y, con el antebrazo por delante, iba tumbado como una bandeja: en pantalla, una raya negra."""
    d = _node(RUN + """const OUT = [], q = EARL(); for (const pose of ["walk", "run"]) for (const prop of ["smartphone", "phone_dead", "card", "mic"]) { anda(q, pose, "neutral", 9.3, { prop }); MOD.uprightProps(q.e.root, 23.3); q.e.root.updateMatrixWorld(true); let o; q.e.root.traverse((x) => { if (x.userData.propName === prop && x.visible) o = x; });
      const w = o.getWorldQuaternion(new THREE.Quaternion()), up = V3(0, 1, 0).applyQuaternion(w), n = V3(0, 0, 1).applyQuaternion(w); OUT.push([pose, prop, +up.y.toFixed(2), +n.z.toFixed(2)]); } console.log(JSON.stringify(OUT));""", MODS)
    for pose, prop, up, front in d:
        assert up > 0.8 and front > 0.8, (pose, prop, up, front)   # derecho y de cara al público


@needs_node
def test_sin_la_pantalla_de_serie_el_andar_de_siempre():
    d = _node("""const { GA } = MOD; const a = GA.stepOf({ pose: "walk", mood: "sad" }); setUpgrades(["clay_depth", "clean_frame"]); const b = GA.stepOf({ pose: "walk", mood: "sad" }), c = GA.stepOf({ pose: "walk", mood: "sad", gait: "waddle" }), e = GA.stepOf({ pose: "walk", mood: "shock", mood0: "sad" }); console.log(JSON.stringify([a.v, b.v, c.v, e.v]));""", MODS)
    assert d == [1, 0.72, 1, 0.72]   # el paso es el del ánimo del plano, no el de una palabra


@needs_node
def test_al_cambiar_de_animo_el_gesto_de_antes_sigue_siendo_el_de_antes():
    """El gesto del que viene se calculaba con la cara nueva: la postura saltaba 15 cm de media, y hasta 96 al llegar andando triste y hablar con dudas."""
    d = _node(RUN + """const q = EARL(), at = (p, t) => { q.e.pose({ fx: 0.4, vs: 0, nth: 0, ...p }, t, 0, 0, 0); q.e.root.updateMatrixWorld(true); return [q.H.localToWorld(V3(0, 0.26, 0)), ...q.e.root.userData.arms.map((a) => a.el.localToWorld(V3(0, -0.3, 0))), ...q.e.root.userData.legs.map((l) => l.knee.localToWorld(V3(0, -0.35, 0)))]; };
      const go = { heading: 0.8, gaitK: 1 }, OUT = []; for (const a of ["stand", "shrug", "recoil", "cheer", "walk"]) for (const b of ["talk", "point", "walk"]) for (const m1 of ["sad", "happy", "angry", "confused"]) for (const m2 of ["happy", "scared", "confused"]) { if (a === b || m1 === m2) continue;
        const P = at({ pose: a, mood: m1, bt: 1.9, ...(a === "walk" ? { ...go, dist: 5 } : {}) }, 9.9), Q = at({ pose: b, mood: m2, bt: 1 / 30, from: a, fromBt: 1.9 + 1 / 30, fromMood: m1, ...(a === "walk" || b === "walk" ? { ...go, dist: a === "walk" ? 5.05 : 0.01 } : {}) }, 9.9 + 1 / 30); OUT.push([a, m1, b, m2, +Math.max(...P.map((v, i) => v.distanceTo(Q[i]))).toFixed(3)]); }
      console.log(JSON.stringify(OUT));""", MODS)
    assert len(d) > 100 and all(r[4] < 0.13 for r in d), max(d, key=lambda r: r[4])
    i = src("InfoScene.tsx")
    assert i.count("fromMood:") == 2 and "fromMood: p.mood ?? o.mood" in src("KitSets.ts")   # el protagonista, su acompañante y los actores a mano
