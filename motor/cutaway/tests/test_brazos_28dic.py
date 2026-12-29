"""LOS BRAZOS, POR FUERA DEL CUERPO (28-12-2026, Luis: «los brazos y esas cosas siguen atravesando el personaje, eso es muy falso. Mejora todos los movimientos de brazos para que deje de pasar eso y aparte revísalos enteros»).

El arreglo del día 27 solo miraba el tronco y a mitad del fotograma: medido en 25 vídeos, en 15 de cada 100 fotogramas había un brazo metido en la cabeza, la barriga, las piernas o la persona de al lado (hasta 30 cm).
`Clear.ts` mira ahora el cuerpo entero, justo antes de dibujar, y también a quien está pegado; las manos abiertas se posan, y los gestos que se hacían dentro de la cara (chis, taparse los oídos, abrazo, cuchichear) se
han rehecho."""
import json
import re

import pytest

from cutaway.engine import ensayo

from .test_fumado_borracho_28dic import BODY, M
from .test_grupos_25dic import RENDER, _node, needs_node

MODS = M + ' export * as CL from "./Clear"; export * as LB from "./Limbs"; export { POSES_3D, CONTACT, faceTurn } from "./Toon3D";'
RUN = BODY + """const { CL, LB, POSES_3D, CONTACT, faceTurn, uprightProps } = MOD, COSA = { eat: "burger", drink: "beer_mug", phone: "smartphone", give: "gift", grab: "bag", cradle: "teddy", throw: "ball", inspect: "receipt", hold_up: "trophy" };
const make = (w) => { const k = new R.Kit(); return { e: w === "earl" ? R.buildEarl3D(k) : w === "rocco" ? R.buildRocco3D(k) : w === "gary" ? R.buildGary3D(k) : R.buildFamily3D(k, w) }; };
const fin = (o, t) => { uprightProps(o, t); CL.lastArms(o); o.updateMatrixWorld(true); };   // como en el vídeo: lo último antes de dibujar
const gesto = (q, pose, f, x = {}) => { const bt = f / 30; pon(q, { pose, mood: "neutral", bt, bd: 4, fx: 0.5, hold: 0, prop: COSA[pose], ...(pose === "walk" || pose === "run" ? { heading: 1.1, dist: bt * 1.3 } : {}), ...x }, 9 + bt); fin(q.e.root, 9 + bt); return q.e.root.userData.rig; };
const T = CL.__arms, manos = (q) => { const g = q.e.root.userData.rig; return [g.LA, g.RA].map((a) => T.reachOf(a, true)); }, red = (v) => v.toArray().map((x) => +x.toFixed(3));
// dos personajes juntos, cada uno a lo suyo: `side` = de qué lado está el otro
const dos = (A, B, pose, pose2, side, bt, o = {}) => { const gap = o.gap ?? (pose === "pull" ? 0.8 : CONTACT[pose] ?? 1), x1 = -side * gap / 2, x2 = side * gap / 2, S = new THREE.Scene(); S.add(A.e.root, B.e.root); A.e.root.visible = B.e.root.visible = true; const f = (me, ot, q) => ({ fx: 0.5, from: "stand", bt, pair: Math.sign(ot - me), gap, turn: faceTurn(ot - me, 0), sh: LB.shoulderOf(q.e.root) });
  A.e.pose({ ...f(x1, x2, B), mood: "happy", pose, ...(o.a ?? {}) }, 20 + bt, 0, x1, 0); B.e.pose({ ...f(x2, x1, A), mood: "happy", pose: pose2, ...(o.b ?? {}) }, 20 + bt, 0, x2, 0); S.updateMatrixWorld(true); uprightProps(S, 20 + bt); CL.lastArms(S); S.updateMatrixWorld(true); return S; };
"""


def corre(js: str):
    return _node(RUN + "{ " + js + " }", MODS)


# ------------------------------------------------------------------ uno solo
@needs_node
@pytest.mark.parametrize("who", ["earl", "rocco", "dad"])
def test_ningun_gesto_mete_el_brazo_en_su_cuerpo(who):
    d = corre("""const q = make("%s"), L = []; for (const pose of POSES_3D) for (let f = 0; f <= 100; f += 5) { gesto(q, pose, f); for (const a of CL.armsIn(q.e.root, 0.02)) L.push([pose, f, a.side, a.en, a.que, a.m]); } console.log(JSON.stringify(L));""" % who)
    assert not d, d[:8]


@needs_node
def test_con_cualquier_animo_y_forma_de_hacerlo():
    """Los ánimos cambian la postura y las variantes el sitio de las manos: las que más se acercan al cuerpo."""
    d = corre("""const L = []; for (const w of ["earl", "rocco"]) { const q = make(w); for (const mood of ["angry", "sad", "scared", "happy", "smug", "sick"]) for (const pose of ["stand", "talk", "think", "cross_arms", "laugh", "panic", "shiver", "sit", "facepalm", "plead"]) for (const nth of [0, 1, 2]) for (let f = 2; f <= 70; f += 9) { gesto(q, pose, f, { mood, nth }); for (const a of CL.armsIn(q.e.root, 0.025)) L.push([w, mood, pose, nth, f, a.side, a.en, a.que, a.m]); } } console.log(JSON.stringify(L));""")
    assert not d, d[:8]


@needs_node
def test_lo_que_ya_iba_por_fuera_no_se_toca():
    """El arreglo no puede cambiar los gestos: una mano en el aire se queda donde el gesto la pone."""
    d = corre("""const out = {}; for (const w of ["earl", "rocco"]) { const q = make(w); for (const pose of ["wave", "point", "thumbs_up", "raise_hand", "cheer", "jump", "hang"]) { let far = 0; for (let f = 12; f <= 40; f += 7) { T.off = true; gesto(q, pose, f); const a = manos(q)[1].W.clone(); T.off = false; gesto(q, pose, f); far = Math.max(far, a.distanceTo(manos(q)[1].W)); } out[w + " " + pose] = +far.toFixed(3); } } console.log(JSON.stringify(out));""")
    assert max(d.values()) < 0.04, d


@needs_node
def test_las_manos_no_dan_saltos():
    """En gestos tranquilos la mano no salta de un fotograma a otro por culpa del arreglo (al principio, un dedo que rozaba la pierna la tiraba un palmo a un lado durante un fotograma)."""
    d = corre("""const out = []; for (const w of ["earl", "rocco"]) { const q = make(w); for (const pose of ["stand", "talk", "think", "look", "nod", "shrug", "phone", "whisper", "cough", "sit", "walk", "run", "plead", "eat", "drink"]) { const run = (off) => { T.off = off; const P = []; for (let f = 0; f <= 80; f++) { gesto(q, pose, f); P.push(manos(q).map((r) => r.W.clone())); } T.off = false; return P; }, A = run(true), B = run(false);
      const jerk = (P, i, k) => P[i + 1][k].clone().add(P[i - 1][k]).addScaledVector(P[i][k], -2).length(); let worst = 0, at = 0; for (let i = 6; i < 80; i++) for (const k of [0, 1]) { const d = jerk(B, i, k) - jerk(A, i, k); if (d > worst) { worst = d; at = i; } } out.push([w, pose, +worst.toFixed(3), at]); } } console.log(JSON.stringify(out));""")
    assert max(r[2] for r in d) < 0.17, sorted(d, key=lambda r: -r[2])[:5]


@needs_node
def test_cada_fotograma_sale_igual_venga_de_donde_venga():
    """Los fotogramas se reparten entre varias máquinas: el 40 tiene que salir igual venga del 39 o sea el primero que le toca. El cuerpo se mide la primera vez que se le ve, y medido con la gorra, la barriga o las orejas
    donde las tuviera, cada máquina sacaba un mapa distinto y el brazo saltaba hasta 6 cm en el empalme."""
    d = corre("""const out = []; for (const w of ["earl", "rocco", "gary"]) for (const pose of ["cross_arms", "laugh", "sit", "think", "panic"]) { const q = make(w), p = make(w); for (let f = 0; f <= 40; f++) gesto(q, pose, f); gesto(p, "scream", 30, { mood: "scared" }); gesto(p, pose, 40); const a = manos(q), b = manos(p); out.push([w + " " + pose, Math.max(...a.map((r, i) => Math.max(r.W.distanceTo(b[i].W), r.E.distanceTo(b[i].E))))]); } console.log(JSON.stringify(out));""")
    assert max(x for _, x in d) < 1e-4, d


@needs_node
def test_chis_oidos_y_abrazarse():
    """El dedo del «chis» de pie delante de los labios (señalaba de lado por debajo de la barba), las palmas en las orejas y los brazos rodeándose (el que tirita)."""
    d = corre("""const out = {}; for (const w of ["earl", "rocco"]) { const q = make(w), g = gesto(q, "shush", 30), h = g.RA.el.children.find((c) => LB.HANDS.has(c)), p = h.geometry.attributes.position, inv = g.head.matrixWorld.clone().invert().multiply(h.matrixWorld); let top = null; for (let i = 0; i < p.count; i++) { const v = V3(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(inv); if (!top || v.y > top.y) top = v; }
      const palma = V3(0, 0, 0).applyMatrix4(inv); gesto(q, "ears", 30); const e = [g.LA, g.RA].map((a) => { const m = a.el.children.find((c) => LB.HANDS.has(c)); return red(g.head.worldToLocal(m.getWorldPosition(V3(0, 0, 0)))); }); gesto(q, "shiver", 30); out[w] = { dedo: red(top), palma: red(palma), oidos: e, abrazo: manos(q).map((r) => red(r.W)) }; } console.log(JSON.stringify(out));""")
    for who, r in d.items():
        assert abs(r["dedo"][0]) < 0.09 and r["dedo"][1] - r["palma"][1] > 0.05 and r["dedo"][2] > 0.3, (who, r["dedo"], r["palma"])   # en medio, de pie y por delante de la cara
        (lx, ly, lz), (rx, ry, rz) = r["oidos"]
        assert lx < -0.27 < 0.27 < rx and abs(ly - 0.24) < 0.14 and abs(ry - 0.24) < 0.14 and abs(lz) < 0.16 and abs(rz) < 0.16, (who, r["oidos"])
        assert r["abrazo"][0][0] > 0.02 and r["abrazo"][1][0] < -0.02, (who, r["abrazo"])       # cada mano, en el lado contrario


@needs_node
def test_la_herramienta_no_se_suelta():
    """La pala, cogida con las dos manos: al sacar una de la barba, el mango se quedaba solo en el aire. Ahora se apartan las dos y ella."""
    d = corre("""const out = []; for (const w of ["earl", "rocco"]) { const q = make(w); for (const prop of ["spade", "snow_shovel", "broom", "baseball_bat"]) for (let f = 9; f <= 90; f += 3) { const bt = f / 30, t = 9 + bt; pon(q, { pose: "use", prop, mood: "neutral", bt, bd: 4, fx: 0.5, hold: 0 }, t); uprightProps(q.e.root, t); q.e.root.updateMatrixWorld(true); const g = q.e.root.userData.rig; let o = null; q.e.root.traverse((c) => { if (!o && c.visible && c.userData.propName === prop) o = c; });
      const en = () => [g.LA, g.RA].map((a) => o.worldToLocal(a.el.children.find((c) => LB.HANDS.has(c)).getWorldPosition(V3(0, 0, 0)))), k = o.getWorldScale(V3(0, 0, 0)).x, A = en(); CL.lastArms(q.e.root); q.e.root.updateMatrixWorld(true); const B = en(), far = Math.max(...A.map((v, i) => v.distanceTo(B[i]) * k)), dentro = CL.armsIn(q.e.root, 0.03); if (far > 0.02 || dentro.length) out.push([w, prop, f, +far.toFixed(3), dentro]); } } console.log(JSON.stringify(out));""")
    assert not d, d[:6]


@needs_node
def test_la_mano_agarrada_no_se_mueve():
    """El volante, un remo o el tirador de la puerta no van con él: si le roza el cuerpo, se aparta el codo y la mano se queda donde está."""
    d = corre("""const out = []; const q = make("earl"); for (const pose of ["sit", "stand", "cross_arms", "think"]) for (const f of [15, 40]) { const bt = f / 30, t = 9 + bt; pon(q, { pose, mood: "neutral", bt, bd: 4, fx: 0.5, hold: 0 }, t); uprightProps(q.e.root, t); const g = q.e.root.userData.rig; g.LA.el.userData.held = g.RA.el.userData.held = true; const a = manos(q).map((r) => r.W.clone()); CL.lastArms(q.e.root); out.push(Math.max(...manos(q).map((r, i) => r.W.distanceTo(a[i])))); } console.log(JSON.stringify(out));""")
    assert max(d) < 0.004, d
    src_ = {f: (RENDER / f"src/{f}").read_text(encoding="utf-8") for f in ("Rides.ts", "Stunts.ts", "Gestures.ts", "Toon3D.tsx", "Body.ts")}
    assert all("userData.held = " in v for v in src_.values()) and "A.el.userData.held = false" in src_["Body.ts"]


# ------------------------------------------------------------------ con otro al lado
@needs_node
@pytest.mark.parametrize("who,con", [("earl", "mom"), ("rocco", "gary")])
def test_entre_dos_nadie_se_mete_en_el_otro(who, con):
    """Al abrazar, besar, sacudir o cuchichear, la mano de uno iba hasta 33 cm por dentro de la cabeza del otro."""
    d = corre("""const A = make("%s"), B = make("%s"), L = [], CON = { hug: "hug", kiss: "recoil", punch: "recoil", give: "grab", grab: "recoil", pull: "pull", shove: "recoil", high_five: "high_five", handshake: "handshake", whisper: "talk", pat: "stand", shake: "recoil", talk: "cheer", point: "look", laugh: "laugh" };
for (const pose of Object.keys(CON)) for (const side of [1, -1]) for (const bt of [0.1, 0.25, 0.5, 0.9, 1.4, 2.2]) { const x = pose === "give" ? { a: { prop: "cash" } } : pose === "pull" ? { a: { tug: true }, b: { tug: true } } : {}; dos(A, B, pose, CON[pose], side, bt, x); for (const [n, q] of [["uno", A], ["otro", B]]) for (const a of CL.armsIn(q.e.root, 0.03)) L.push([pose, side, bt, n, a.side, a.en, a.que, a.m]); } console.log(JSON.stringify(L));""" % (who, con))
    assert not d, d[:8]


@needs_node
def test_los_brazos_del_vecino_no_le_tapan_la_cara():
    """«Wrong car», la fila de hermanos: al salir de la cabeza de Earl, la mano del de al lado se le quedaba encima del ojo. De la cabeza de otro se sale por arriba o por detrás."""
    d = corre("""const out = []; for (const con of ["earl", "rocco", "kid"]) { const A = make("brother"), B = make(con); for (const side of [1, -1]) for (const pose of ["hands_up", "cheer", "panic"]) for (const bt of [0.4, 0.9, 1.6]) { dos(A, B, pose, "stand", side, bt, { gap: 0.62 }); const g = B.e.root.userData.rig, m = A.e.root.userData.rig; for (const a of [m.LA, m.RA]) { const h = a.el.children.find((c) => LB.HANDS.has(c)), p = g.head.worldToLocal(h.getWorldPosition(V3(0, 0, 0))); if (Math.abs(p.x) < 0.2 && p.y > 0.05 && p.y < 0.42 && p.z > 0.2) out.push([con, side, pose, bt, red(p)]); } } } console.log(JSON.stringify(out));""")
    assert not d, d


@needs_node
def test_manos_en_los_hombros_y_caras_a_la_vista():
    """Sacudir, empujar y dar una palmada van al hombro o al pecho del otro (a mamá la cogían de la boca), el que cuchichea se pone la mano al lado de la boca y en el abrazo se ven las dos caras."""
    d = corre("""const out = {}; for (const con of ["mom", "gary", "dad"]) { const A = make("earl"), B = make(con), y = (bt) => manos(A).map((r) => r.W.clone().applyMatrix4(A.e.root.userData.rig.torso.matrixWorld)); const low = () => { const g = B.e.root.userData.rig; return LB.shoulderOf(B.e.root); };
  const r = {}; for (const [pose, bt] of [["shake", 0.6], ["shove", 0.4], ["pat", 0.8]]) { dos(A, B, pose, "recoil", 1, bt); r[pose] = Math.max(...y().filter((v) => v.x > 0.02).map((v) => v.y)) - low(); } dos(A, B, "whisper", "look", 1, 1); const g = A.e.root.userData.rig; r.whisper = red(g.head.worldToLocal(g.LA.el.children.find((c) => LB.HANDS.has(c)).getWorldPosition(V3(0, 0, 0))));
  dos(A, B, "hug", "hug", 1, 1); r.hug = [A, B].map((q) => { const v = V3(0, 0, 1).transformDirection(q.e.root.userData.rig.head.matrixWorld); return +Math.atan2(v.x, v.z).toFixed(2); }); out[con] = r; } console.log(JSON.stringify(out));""")
    for con, r in d.items():
        assert all(r[k] < 0.1 for k in ("shake", "shove", "pat")), (con, r)         # nunca más arriba de la barbilla (un palmo por encima del hombro)
        x, y, z = r["whisper"]
        assert -0.34 < x < -0.12 and y < 0.24 and z > 0.2, (con, r["whisper"])      # al lado de la boca, por fuera; ni en la nariz ni en los ojos
        assert abs(r["hug"][0]) < 0.6 and abs(r["hug"][1]) < 0.6, (con, r["hug"])


# ------------------------------------------------------------------ que se quede así
def test_se_mira_justo_antes_de_dibujar():
    toon = (RENDER / "src/Toon3D.tsx").read_text(encoding="utf-8")
    assert 'if (has("clean_frame")) { lastArms(b.s); lastThings(b.s); }' in toon and toon.index("lastArms(b.s)") < toon.index("if (ENSAYO)", toon.index("lastArms(b.s)") - 400)
    assert toon.index("lastArms(b.s)") > toon.index("restArms(e.root, t") and "arms: f % ARMS_EVERY ? undefined : armsOf(scene, cast)" in (RENDER / "src/Ensayo.ts").read_text(encoding="utf-8")


def test_el_ensayo_avisa_si_vuelve_a_pasar():
    """El control automático: si un brazo se mete en alguien, sale en el control de calidad con su segundo."""
    rows = [{"f": f, "arms": [["earl", "talk", "izquierdo", "cabeza", "mano", 0.12]] if 30 <= f < 60 else None} for f in range(0, 120, 3)]
    got = ensayo.arms(rows)
    assert got == [(30, 10, "earl", "izquierdo", "cabeza", 12.0)]
    assert ensayo.arms([{"f": 3, "arms": [["earl", "", "derecho", "tronco", "codo", 0.018]]}]) == []          # apoyarse no es meterse
    src = (RENDER.parent / "engine/ensayo.py").read_text(encoding="utf-8")
    assert re.search(r'"arms": arms\(rows\)', src) and 'f"ensayo: a {who} se le mete el brazo {side} en {INTO.get(where, where)}' in src
    assert set(ensayo.INTO) == {"cabeza", "tronco", "piernas", "otro", "mesa"} and json.dumps(ensayo.INTO)
