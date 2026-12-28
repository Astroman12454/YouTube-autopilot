"""A QUIÉN MIRA CADA UNO (28-12-2026; Luis, 27-12: «sigue mejorando animaciones»).

En los planos con la cámara puesta a mano todos miraban al público, hablara quien hablara. Ahora quien habla se lleva las miradas, el protagonista las tiene a ratos y dos solos se miran entre ellos."""
import json

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import src

EXTRA = ' export * as EY from "./EyeLine"; export * as NA from "./Natural"; export * as CH from "./Cheat"; export * as CE from "./ClayEyes";'
# `corro`: actores de pie en `x`, mirando al público, con su papel; `dibuja(t)`: lo que hace el dibujo con las cabezas en ese segundo (giro de cada una en grados y miradas)
BASE = """const {EY, NA, CH, CE} = MOD, S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 100); cam.position.set(0, 1.5, 5); cam.lookAt(0, 1.2, 0); cam.updateMatrixWorld(true);
const corro = (L) => L.map(([who, x, papel], i) => { const k = new R.Kit(), e = who === "hero" ? R.buildEarl3D(k) : R.buildFamily3D(k, who), g = new THREE.Group(); g.position.set(x, 0, 0); g.add(e.root); S.add(g); e.root.visible = true; e.pose({ pose: "stand", mood: "neutral", fx: 0.5, bt: 0.5 }, 1, 0, 0, 0); e.root.userData.papel = { hero: who === "hero", who, pose: "stand", mood: "bored", busy: false, seed: 7 + 13 * i, ...papel }; return e.root; });
const cabeza = (r) => { let h; r.traverse((o) => { if (!h && o.userData.head) h = o; }); return h; }, yaw = (h) => { const f = new THREE.Vector3(0, 0, 1).transformDirection(h.matrixWorld); return Math.atan2(f.x, f.z) * 180 / Math.PI; };
const baja = (h) => Math.asin(-new THREE.Vector3(0, 0, 1).transformDirection(h.matrixWorld).y) * 180 / Math.PI, ladea = (h) => Math.asin(new THREE.Vector3(1, 0, 0).transformDirection(h.matrixWorld).y) * 180 / Math.PI;
const dibuja = (Q, t) => { NA.VOICE.now = t; S.updateMatrixWorld(true); const H = Q.map(cabeza), a = H.map(yaw), p0 = H.map(baja), l0 = H.map(ladea), T = CH.faceAudience(H, cam), b = H.map(yaw), p1 = H.map(baja), l1 = H.map(ladea); CH.faceBack(T); S.updateMatrixWorld(true); const z = H.map(yaw); return { baja: p1.map((v, i) => +(v - p0[i]).toFixed(2)), ladea: l1.map((v, i) => +(v - l0[i]).toFixed(2)), giro: b.map((v, i) => +(v - a[i]).toFixed(2)), vuelve: Math.max(...z.map((v, i) => Math.abs(v - a[i]))) }; };
NA.VOICE.list = [[1.2, 0.9], [2.2, 0.9], [3.4, 0.9]]; NA.VOICE.start = 0;
"""


@needs_node
def test_quien_habla_se_lleva_las_miradas():
    d = _node(BASE + """const Q = corro([["mom", -0.9, { voice: "mom" }], ["hero", 0, {}], ["dad", 0.9, {}]]); NA.VOICE.turns = [{ at: 0, who: "main" }, { at: 1.0, who: "mom" }, { at: 4.0, who: "main" }];
      const P = []; for (let f = 0; f < 120; f++) P.push(dibuja(Q, f / 30)); console.log(JSON.stringify(P));""", EXTRA)
    habla = d[48:110]
    assert sum(q["giro"][1] < -6 for q in habla) > 0.75 * len(habla), [q["giro"][1] for q in habla]   # él se vuelve hacia su madre (a la izquierda)…
    assert sum(q["giro"][2] < -6 for q in habla) > 0.75 * len(habla)                                  # …y el padre también
    assert max(abs(v) for q in d for v in q["giro"]) < 24.5 and max(q["vuelve"] for q in d) < 1e-3     # poco giro, y después de dibujar queda como estaba
    pasos = [abs(a["giro"][i] - b["giro"][i]) for a, b in zip(d, d[1:]) for i in range(3)]
    assert max(pasos) < 13, max(pasos)   # se vuelve en cuatro o seis fotogramas (de un lado al otro, 48°), sin saltar de uno a otro


@needs_node
def test_con_el_narrador_miran_al_protagonista_a_ratos_y_no_a_la_vez():
    d = _node(BASE + """const Q = corro([["mom", -0.9, {}], ["hero", 0, {}], ["dad", 0.9, {}]]); NA.VOICE.turns = [{ at: 0, who: "main" }]; const P = []; for (let f = 0; f < 240; f++) P.push(dibuja(Q, f / 30).giro); console.log(JSON.stringify(P));""", EXTRA)
    mom, el, dad = ([q[i] for q in d] for i in range(3))
    assert 0.35 < sum(v > 6 for v in mom) / len(mom) < 0.85 and 0.35 < sum(v < -6 for v in dad) / len(dad) < 0.85   # a ratos, hacia él
    assert sum((a > 6) != (b < -6) for a, b in zip(mom, dad)) > 0.15 * len(d)   # cada uno a su compás
    assert any(v > 6 for v in el) and any(v < -6 for v in el) and sum(abs(v) < 2 for v in el) > 0.5 * len(el)   # él, ahora a uno y luego al otro, y casi siempre al público


@needs_node
def test_lo_escrito_manda_y_quien_esta_a_lo_suyo_no_mira():
    d = _node(BASE + """const V = [{ glance: "down" }, { busy: true }, { pose: "facepalm" }, { pose: "read" }, {}].map((p) => { const Q = corro([["mom", -0.6, { voice: "mom" }], ["dad", 0.6, p]]); NA.VOICE.turns = [{ at: 0, who: "mom" }]; const g = dibuja(Q, 1.0).giro[1]; Q.forEach((r) => r.parent.removeFromParent()); return g; });
      const solo = corro([["mom", 0, {}]]), g1 = dibuja(solo, 1).giro[0], nadie = corro([["mom", -0.6, undefined], ["dad", 0.6, undefined]]); nadie.forEach((r) => { r.userData.papel = undefined; }); console.log(JSON.stringify({ V, g1, g2: dibuja(nadie, 1).giro }));""", EXTRA)
    assert all(abs(v) < 0.01 for v in d["V"][:4]) and d["V"][4] < -6, d["V"]
    assert abs(d["g1"]) < 0.01 and all(abs(v) < 0.01 for v in d["g2"])   # solo, o en el carril normal (que tiene sus miradas), nada


@needs_node
def test_quien_escucha_reacciona_segun_su_cara():
    """A la palabra fuerte del otro: asiente, niega, se echa atrás o ladea la cabeza; el aburrido, nada. Con el narrador, nadie: no está en el plano."""
    d = _node(BASE + """NA.VOICE.list = [[1.0, 0.9]]; const V = {}; for (const m of ["happy", "angry", "scared", "confused", "bored"]) { for (const w of ["mom", "main"]) { const Q = corro([["mom", -0.6, { voice: "mom" }], ["dad", 0.6, { mood: m }]]); NA.VOICE.turns = [{ at: 0, who: w }];
      V[m + "_" + w] = Array.from({ length: 90 }, (_, f) => { const q = dibuja(Q, f / 30); return [q.baja[1], q.giro[1], q.ladea[1], q.baja[0]]; }); Q.forEach((r) => r.parent.removeFromParent()); } } console.log(JSON.stringify(V));""", EXTRA)
    rango = lambda k, i: (min(q[i] for q in d[k][31:]), max(q[i] for q in d[k][31:]))
    assert 7 < rango("happy_mom", 0)[1] < 10 and rango("happy_mom", 0)[0] > -1                       # asiente: abajo y vuelve
    niega = [b[1] - a[1] for a, b in zip(d["angry_mom"][33:54], d["bored_mom"][33:54])]; assert max(niega) > 4 and min(niega) < -4   # niega: a un lado y al otro
    assert -9 < rango("scared_mom", 0)[0] < -6 and rango("scared_mom", 0)[1] < 1                     # atrás, del susto
    assert max(abs(v) for v in rango("confused_mom", 2)) > 6.5                                       # ladea la cabeza
    assert max(abs(v) for v in rango("bored_mom", 0) + rango("bored_mom", 2)) < 0.6
    assert all(max(abs(v) for v in rango(f"{m}_main", i)) < 0.6 for m in ("happy", "scared", "confused") for i in (0, 2))   # lo cuenta el narrador
    assert all(max(abs(q[3]) for q in L) < 0.6 for k, L in d.items() if k.endswith("_mom"))          # quien habla no se asiente a sí mismo
    assert all(abs(b[i] - a[i]) < 7 for L in d.values() for a, b in zip(L, L[1:]) for i in (0, 2))   # sin saltos


@needs_node
def test_cuando_el_otro_acaba_el_protagonista_mira_al_publico():
    d = _node(BASE + """const Q = corro([["mom", -0.9, { voice: "mom" }], ["hero", 0, {}], ["dad", 0.9, {}]]); NA.VOICE.turns = [{ at: 0, who: "mom" }, { at: 2.0, who: "main" }]; const P = []; for (let f = 0; f < 150; f++) P.push(dibuja(Q, f / 30).giro[1]); console.log(JSON.stringify(P));""", EXTRA)
    assert sum(v < -6 for v in d[:58]) > 40 and all(abs(v) < 1.5 for v in d[74:96])   # la miraba a ella; al callarse, más de medio segundo de cara al público
    assert any(abs(v) > 6 for v in d[100:])                                           # y luego vuelve a lo suyo


@needs_node
def test_a_quien_habla_se_le_ve_la_cara():
    """La abuela decía «look at you boys» con la nuca hacia nosotros, pellizcando una mejilla."""
    d = _node(BASE + """const cara = (voz, grados, t = 1) => { const Q = corro([["grandma", 0, { voice: voz }]]); Q[0].parent.rotation.y = grados * Math.PI / 180; NA.VOICE.turns = [{ at: 0, who: "main" }, { at: 0.5, who: "grandma" }]; NA.VOICE.now = t; S.updateMatrixWorld(true); const h = cabeza(Q[0]), T = CH.faceAudience([h], cam), v = Math.abs(yaw(h)); CH.faceBack(T); Q[0].parent.removeFromParent(); return +v.toFixed(1); };
      console.log(JSON.stringify({ habla: [80, 100, 120, 140].map((g) => cara("grandma", g)), otra: [80, 100, 132, 145].map((g) => cara("dad", g)), nuca: cara("grandma", 196), barrido: Array.from({ length: 92 }, (_, i) => cara("grandma", 104 + i)) }));""", EXTRA)
    assert all(v < 55 for v in d["habla"][:2]) and d["habla"][2] < 66 and d["habla"][3] < 86, d["habla"]   # la boca, a la vista
    assert d["otra"][0] < 55 and 90 < d["otra"][2] and 110 < d["otra"][3], d["otra"]        # quien no habla y está de espaldas, igual que estaba
    assert d["nuca"] > 172 and max(abs(b - a) for a, b in zip(d["barrido"], d["barrido"][1:])) < 7     # del todo de espaldas, tampoco; y sin saltos entre medias


@needs_node
def test_quien_empieza_tarde_se_vuelve_justo_antes_de_hablar():
    d = _node(BASE + """NA.VOICE.turns = [{ at: 0, who: "main" }, { at: 2.0, who: "mom" }, { at: 3.0, who: "main" }, { at: 6, who: "dad" }]; const V = (w, t) => +EY.saying(w, t).toFixed(2); console.log(JSON.stringify({ mom: [1.0, 1.7, 2.1, 4].map((t) => V("mom", t)), dad: [5, 6.1].map((t) => V("dad", t)), main: V("main", 0), nadie: EY.saying(undefined, 1),
      pronto: (NA.VOICE.start = 1.4, V("mom", 1.45)), pasado: (NA.VOICE.start = 3.5, V("mom", 4)) }));""", EXTRA)
    assert d == {"mom": [0, 0, 1, 1], "dad": [0, 1], "main": 1, "nadie": 0, "pronto": 1, "pasado": 0}


@needs_node
def test_se_puede_escribir_a_quien_mira():
    d = _node(BASE + """const Q = corro([["mom", -0.9, { voice: "mom" }], ["hero", 0, {}], ["dad", 0.9, {}], ["teen", 1.7, { glance: "dad" }]]); NA.VOICE.turns = [{ at: 0, who: "mom" }]; const P = []; for (let f = 0; f < 90; f++) P.push(dibuja(Q, f / 30).giro[3]); console.log(JSON.stringify(P));""", EXTRA)
    assert max(d) < -8 and max(d) - min(d) < 0.01   # habla la madre, pero él mira al padre todo el rato, sin vistazos


def test_un_nombre_que_no_esta_en_el_plano_se_avisa(monkeypatch):
    from cutaway.engine import validate as V
    sitio = [["plano", 0, 0, 0, {}], ["actor", 0, 0, 0, {"who": "hero", "glance": "dad"}], ["actor", 1, 0, 0, {"who": "dad", "seq": [{"pose": "stand", "glance": "cam"}, {"t": 1, "pose": "talk", "glance": "grandma"}]}]]
    monkeypatch.setattr(V, "_kit_place", lambda bg: sitio)
    assert V._lost_glances("toon_x") == ["grandma"]   # `cam` y `dad` valen
    errs: list[str] = []; V._plano_rules({"captions_style": "word", "scenes": [{"id": 1, "visual": {"beats": [{"bg": "toon_x", "insert": "plano", "head": "a"}]}}]}, errs)
    assert len(errs) == 1 and "«grandma» no es nadie de ese plano" in errs[0]


@needs_node
def test_dos_a_la_misma_distancia_no_le_hacen_dudar():
    d = _node(BASE + """const Q = corro([["mom", -0.9, {}], ["hero", 0, {}], ["dad", 0.9, {}]]); NA.VOICE.turns = [{ at: 0, who: "main" }]; const RR = (dx) => Q.map((r) => { const h = cabeza(r); return { root: r, h, c: h.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(dx, 0, 0)), s: 1.4, r: r.userData.papel }; }); S.updateMatrixWorld(true);
      let cambia = 0; for (let f = 0; f < 200; f++) { const A = RR(0.05), B = RR(-0.05), a = EY.lookAt(A[1], A, f / 30), b = EY.lookAt(B[1], B, f / 30); if (a.to.root !== b.to.root || a.k !== b.k) cambia++; } console.log(JSON.stringify({ cambia }));""", EXTRA)
    assert d["cambia"] == 0


def test_los_turnos_de_la_voz_llegan_al_dibujo():
    assert "VOICE.turns = React.useMemo(" in src("Episode.tsx") and "eyeLines(L.map(" in src("Cheat.ts")
    t = src("Toon3D.tsx"); i = t.index("e.root.userData.papel = {"); assert "userData.plano) e.root.userData.papel" in t[i - 80:i + 30] and "satisfies Role" in t[i:i + 520]
