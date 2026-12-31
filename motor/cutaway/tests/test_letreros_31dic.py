"""31-12-2026: cuatro vídeos con la cámara puesta a mano, mirados plano a plano. En uno de cada cuatro planos había un letrero cortado por el borde o tapado por una cabeza («E SHOW», «COUN…URT»), la gente se hundía en las tarimas y
al taxista le salía la coronilla por el techo. Ahora las letras se corren por su tabla o se van (`Words.ts`) y cada uno pisa donde pisa y cabe donde va (`Footing.ts`)."""
import json

import pytest

from cutaway.engine import ensayo
from cutaway.tests.test_decorado_30dic import PLACES, rig

# una pared con una tabla de `w` metros centrada en `x` y unas letras de `t` metros en su centro, vista de frente a 6 m por una cámara vertical (se ve de −1,2 a 1,2 m)
SETUP = """
const stage = (o = {}) => { const s = new THREE.Scene(), add = (w, h, x, y, z, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial()); q.position.set(x, y, z); s.add(q); Object.assign(q.userData, m ?? {}); return q; };
  add(30, 20, 0, 0, -0.4); add(o.w ?? 4, 0.6, o.x ?? 0, 1.6, 0); const t = add(o.t ?? 1.2, 0.4, o.at ?? 0.9, 1.6, 0.02, { letras: 0.4, ancho: [o.text ?? "GAME SHOW", o.t ?? 1.2] }); s.userData.guion = o.script ?? ""; s.updateMatrixWorld(true);
  const c = new THREE.PerspectiveCamera(39, 1080 / 1920, 0.1, 100); c.position.set(0, 1.4, 6); c.updateMatrixWorld(true); return { s, t, c, add }; };
const head = (s, x, y, z = 1.5) => { const g = new THREE.Group(), h = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.3), new THREE.MeshBasicMaterial()); b.position.y = 0.27; h.add(b); h.userData.head = true; g.add(h); g.position.set(x, y, z); s.add(g); s.updateMatrixWorld(true); return g; };
const fit = (q, folk = [], veils = [], at = () => {}) => Wo.fitWords(q.s, q.c, [0, 1, 2], at, () => folk, veils);
const span = (q) => [-1, 1].map((k) => new THREE.Vector3(k * q.t.userData.ancho[1] / 2, 0, 0).applyMatrix4(q.t.matrixWorld).project(q.c).x);
"""


def test_letters_cut_by_the_edge_slide_along_their_board():
    r = rig(SETUP + """
      const a = stage(), was = span(a), f = fit(a); Wo.putWords(f.fix, true); out.was = was; out.now = span(a); out.k = f.fix[0].k; const p = a.t.position.toArray(); Wo.putWords(f.fix, true); out.twice = Math.max(...a.t.position.toArray().map((v, i) => Math.abs(v - p[i])));
      Wo.putWords(f.fix, false); out.back = [a.t.position.x, a.t.scale.x]; const w = stage({ t: 3.4, at: 0 }), g = fit(w); Wo.putWords(g.fix, true); out.wide = [span(w), g.fix[0]?.k]; const ok = stage({ at: 0 }); out.same = fit(ok).fix.length;""")
    assert r["was"][1] > 1.1 and r["now"][1] < 0.97 and r["now"][0] > -0.97 and r["k"] == 1
    assert r["twice"] < 1e-9 and r["back"] == [0.9, 1]   # se puede poner en cada fotograma y quitar al irse el plano
    assert max(map(abs, r["wide"][0])) < 0.98 and 0.5 < r["wide"][1] < 0.8   # más anchas que el cuadro: encogen
    assert r["same"] == 0   # lo que ya se lee no se toca


def test_letters_behind_a_head_move_aside_or_go():
    """El rótulo del juzgado detrás del juez: a un lado si cabe; si no, la tabla se queda lisa. Lo que ha escrito el guion no se quita nunca."""
    r = rig(SETUP + """
      const a = stage({ at: 0, t: 0.8 }), h = head(a.s, -0.35, 1.2), f = fit(a, [h]); out.side = [f.fix[0]?.off, f.fix[0]?.dx];
      const b = stage({ at: 0, t: 1.9 }), g = fit(b, [head(b.s, 0, 1.2)]); out.gone = [g.fix[0]?.off]; Wo.putWords(g.fix, true); out.hidden = b.t.visible; Wo.putWords(g.fix, false); out.again = b.t.visible;
      const c = stage({ at: 0, t: 1.9, text: "BOMB SQUAD", script: '"BOMB SQUAD"' }), k = fit(c, [head(c.s, 0, 1.2)]); out.mine = [k.fix.filter((q) => q.off).length, k.left.length];""")
    assert r["side"][0] is False and r["side"][1] > 0.1
    assert r["gone"] == [True] and r["hidden"] is False and r["again"] is True
    assert r["mine"] == [0, 1]


def test_letters_do_not_leave_their_board_nor_step_on_others():
    r = rig(SETUP + """
      const a = stage({ w: 1.3, x: 0.9 }), f = fit(a); out.small = f.fix.filter((q) => !q.off && (0.9 + q.dx - 0.6 * q.k < 0.25 || 0.9 + q.dx + 0.6 * q.k > 1.55)).length;
      const b = stage(); b.add(1.0, 0.4, -0.6, 1.6, 0.02, { letras: 0.4, ancho: ["OPEN", 1.0] }); b.s.updateMatrixWorld(true); const g = fit(b), q = g.fix.find((w) => w.o === b.t); out.free = !q || q.off || 0.9 + q.dx - 0.6 * q.k > -0.1;
      const c = stage(); c.t.userData.ancho = ["CHIPS", 1.2]; for (const x of [-2, -3, -4]) c.add(0.8, 0.4, x, 1.6, 0.02, { letras: 0.4, ancho: ["CHIPS", 0.8] }); c.s.updateMatrixWorld(true); out.row = fit(c).fix.length;
      const d = stage(), at = (u) => { d.t.position.x = 0.9 + 0.2 * u; d.s.updateMatrixWorld(true); }; out.moving = fit(d, [], [], at).fix.length;""")
    assert r["small"] == 0 and r["free"] and r["row"] == 0 and r["moving"] == 0


def test_letters_under_the_subtitle_go_up():
    r = rig(SETUP + """const a = stage({ at: 0 }); a.add(4, 3, 0, 1.6, -0.0005); a.s.updateMatrixWorld(true); const v = a.t.getWorldPosition(new THREE.Vector3()).project(a.c).y, f = fit(a, [], [[-0.8, 0.8, v - 0.12, v + 0.02]]); out.dy = f.fix[0]?.dy; out.dx = f.fix[0]?.dx;""")
    assert r["dy"] > 0.1 and abs(r["dx"]) < 0.01


def test_what_the_script_wrote_is_framed_instead():
    r = rig("""out.none = Wo.frameWords([[-0.9, 0.2]], [], false); out.map = Wo.frameWords([[-1.12, -0.1]], [[-0.4, 0.4]], false); out.folk = Wo.frameWords([[-1.35, -0.4]], [[0.2, 0.97]], true); out.wide = Wo.frameWords([[-1.05, 1.02]], [], false);""")
    assert r["none"] is None and 0.1 < r["map"]["dx"] < 0.3 and r["map"]["z"] == 1
    assert r["folk"] is None   # por un letrero no se saca a nadie del cuadro
    assert 0.85 <= r["wide"]["z"] < 1


def test_every_hand_placed_shot_asks_for_it():
    src = (ensayo.RENDER / "src/Toon3D.tsx").read_text()
    assert "putWords(H.W, true)" in src and "putWords(H.W, false)" in src and "putWords(U.planoHold?.W, false)" in src
    assert "k.s.userData.guion" in (ensayo.RENDER / "src/KitSets.ts").read_text()


AT = """const at = (b, u) => { Object.assign(BEAT, { bt: u, on: false, marks: [1.2, 2.4, 3.6], open: 0 }); Object.assign(VOICE, { now: 10 + u, start: 10, list: null, turns: null }); b.ups.forEach((f) => f(u)); b.s.updateMatrixWorld(true); };
const cast = (b) => b.s.children.filter((g) => g.userData.pieza === "actor").map((g) => { let r = null; g.traverse((q) => { if (!r && q.userData.celActor) r = q; }); return { g, r, who: g.userData.quien }; });
"""


def test_who_stands_on_a_platform_stands_on_it():
    """El plató, el porche, el salón encima del camión: con la gente en el suelo, los zapatos quedaban dentro y las piernas acababan en dos muñones."""
    names = [n for n in ("tqpiece", "gbporch", "zgshow", "zgnext", "zdblend") if n in PLACES]
    if not names:
        pytest.skip("esos sitios ya no están")
    r = rig(AT + f"""for (const n of {json.dumps(names)}) {{ const b = site(n).b; at(b, 1.4); out[n] = cast(b).filter((q) => q.g.userData.subido).map((q) => [q.g.userData.subido, feetOf(q.r).y]); }}
      const flat = new THREE.Scene(), slab = (w, h, d, y, m) => {{ const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); q.position.y = y; if (m) {{ const g = new THREE.Group(); g.userData.pieza = m; g.add(q); flat.add(g); }} else flat.add(q); flat.updateMatrixWorld(true); return [q]; }};
      out.step = Fo.stepAt(slab(3, 0.2, 3, 0.05), flat, 0, 0); out.box = Fo.stepAt(slab(0.4, 0.2, 0.3, 0.05), flat, 0, 0); out.sofa = Fo.stepAt(slab(3, 0.2, 3, 0.05, "couch"), flat, 0, 0); out.tall = Fo.stepAt(slab(3, 1, 3, 0), flat, 0, 0);""")
    for n in names:
        assert r[n], n
        assert all(0.05 <= up <= 0.25 and y > up - 0.05 for up, y in r[n]), (n, r[n])
    assert abs(r["step"] - 0.15) < 1e-6 and r["box"] == r["sofa"] == r["tall"] == 0


def test_whoever_rides_fits_under_the_roof():
    names = [n for n in ("ffdriver", "nkwhis", "zewind", "zebang", "zeclimb") if n in PLACES]
    if not names:
        pytest.skip("esos sitios ya no están")
    r = rig(AT + f"""for (const n of {json.dumps(names)}) {{ const b = site(n).b; at(b, 0.3); out[n] = cast(b).filter((q) => q.g.userData.agachado).map((q) => q.g.userData.agachado); b.s.children.forEach((g) => {{ g.userData.agachado = undefined; }}); out[n + " otra vez"] = Fo.underRoof(b.s); }}""")
    for n in names:
        assert r[n] and all(-0.35 <= dy < 0 and 0.8 <= k <= 1 for dy, k in r[n]), (n, r[n])
        assert not r[n + " otra vez"], (n, r[n + " otra vez"])   # ya cabe


def test_soles_do_not_sink_on_tiptoe():
    r = rig("""const k = new R.Kit(), e = R.buildEarl3D(k); for (const p of ["sneak", "ready", "stand"]) { let lo = 9; for (let bt = 0.5; bt < 3; bt += 0.1) { e.pose({ pose: p, mood: "neutral", bt, fx: 0.5 }, 20 + bt, 0, 0, 0); e.root.updateMatrixWorld(true); lo = Math.min(lo, feetOf(e.root).y); } out[p] = lo; }""")
    assert all(y > -0.055 for y in r.values()), r


def test_the_rehearsal_tells_a_bust_on_a_mattress():
    rows = [{"f": f, "id": "toon_x|0", "cortados": ["dad"]} for f in (0, 15, 30)] + [{"f": 45, "id": "toon_y|0", "cortados": ["mom"]}]
    assert ensayo.waists(rows) == [(0, 3, "dad")]


def test_a_centred_sign_and_a_list_stay_in_their_place():
    """En una placa a su medida las letras van centradas: no se corren de lado. Los renglones de una carta no se van de los demás. Y si alguien solo pasa por delante, el rótulo se queda."""
    r = rig(SETUP + """
      const a = stage({ w: 1.5, x: 1.05, at: 1.05, t: 1.2 }), f = fit(a); out.plate = [f.fix.length ? Math.abs(f.fix[0].dx) : 0];
      const b = stage({ w: 6, at: 0.9, t: 1.2 }); [0.45, 0.9].forEach((dy, i) => b.add(1.2, 0.3, 0.9, 1.6 - dy, 0.02, { letras: 0.3, ancho: ["ROW " + i, 1.2] })); b.add(6, 3, 0, 1.2, 0); b.s.updateMatrixWorld(true); out.rows = Math.max(0, ...fit(b).fix.map((q) => Math.abs(q.dx)));
      const c = stage({ at: 0, t: 1.0, w: 1.2 }), h = head(c.s, 3, 1.2), walk = (u) => { h.position.x = u === 1 ? 0 : 3; c.s.updateMatrixWorld(true); }; out.pass = Wo.fitWords(c.s, c.c, [0, 1, 2, 3], walk, () => [h], []).fix.filter((q) => q.off).length;""")
    assert r["plate"][0] <= 0.03
    assert r["rows"] <= 0.35
    assert r["pass"] == 0
