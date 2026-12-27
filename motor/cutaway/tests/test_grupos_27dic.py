"""LOS GRUPOS, ENTEROS EN EL CUADRO, Y OTRAS CATEGORÍAS VISTAS EN HOJAS (27-12-2026). La cámara con la que se colocaba a la gente era más abierta que la del plano y a los de los lados los cortaba el borde;
en la rueda de reconocimiento salían dos medias caras; en volandas, Earl flotaba con las suelas hacia la cámara; la boca del «take» era una bola negra delante de la barba, y en primera persona colgaba una mano muerta."""
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, src

GROUP = """const V = new THREE.Vector3(), B = {}, group = (name, spec, fx = 0.5) => { const b = (B[name] ??= R.SETS[name]()), w = R.personWorld(name, fx, 0.33, 0, 0), view = R.crowdView(name, 0.33, 0, 0, [w], 1.8), act = spec.split(":")[0], kind = R.crowdKind(name, act), c = R.buildCrowd(b.s, spec, [], R.crowdMaker(b.s, kind, act, undefined, R.crowdFolk(name, kind, 24)));
  c.update(true, w.X, w.Z, 0, 1.2, 1.2, [], -1, view); b.s.updateMatrixWorld(true); const on = c.members.filter((m) => m && m.root.visible).map((m) => { m.root.getWorldPosition(V); const u = view.u(V.x, 1.3, V.z); return { x: V.x - w.X, z: V.z - w.Z, edge: +(Math.abs(u) + Math.abs(view.u(V.x + 0.46, 1.3, V.z) - u)).toFixed(3) }; }); c.group.removeFromParent(); c.members.forEach((m) => m?.root.removeFromParent()); return { c, w, view, on }; };
"""


@needs_node
def test_nadie_del_grupo_sale_cortado_por_el_borde():
    d = _node(CLEAN + GROUP + """const W = {}; for (const name of ["toon_suburb", "toon_office", "toon_backyard", "toon_stadium", "toon_bar", "toon_concert"]) for (const spec of ["stare:8", "cheer:10", "laugh:6", "cry:6"]) for (const fx of [0.5, 0.32]) W[`${name} ${spec} ${fx}`] = group(name, spec, fx).on.map((q) => q.edge); console.log(JSON.stringify(W));""")
    for k, e in d.items():
        assert len(e) >= 2, (k, e)
        assert max(e) <= 1.0, (k, e)
    s = src("Toon3D.tsx")
    assert s.count('has("clean_frame") ? t - bt : t, ') == 2 and "PERSON_M * giantFrame(hero) * (vista ?? 1) : undefined" in s   # la misma cámara del plano


@needs_node
def test_la_rueda_es_de_tres_y_en_volandas_lo_llevan_ellos():
    d = _node(CLEAN + GROUP + """const a = group("toon_park", "lineup:8"), l = group("toon_concert", "lift:8"); console.log(JSON.stringify({ row: a.on.map((q) => [+q.x.toFixed(2), +q.z.toFixed(2)]), lift: l.on.map((q) => [+q.x.toFixed(2), +q.z.toFixed(2)]), up: l.c.lift }));""")
    beside = sorted(x for x, _ in d["row"] if abs(x) < 1.2)
    assert beside == [-0.84, 0.84], d["row"]
    rows = {}
    for x, z in d["lift"]:
        rows.setdefault(z, []).append(x)
    assert len(rows) == 2 and all(b - a >= 0.6 for r in rows.values() for a, b in zip(sorted(r), sorted(r)[1:])), d["lift"]   # las cabezas, sin montarse
    assert 1.3 < d["up"] < 1.7   # apoyado en las manos, no flotando
    s = src("Toon3D.tsx")
    assert 'crowd?.act === "lineup" && w1' in s and "< LINEUP_DX + 0.1" in s   # el cuadro se abre hasta los dos de al lado
    assert 'const surf = crowd?.act === "lift" && !insert && has("clean_frame")' in s   # tumbado a lo ancho, de cara al público


@needs_node
def test_a_la_mesa_siguen_todos():
    """«Now they're ALL at the table»: al que él tapa a medias no se le quita de su silla; solo a quien el borde le parte la cara."""
    d = _node(CLEAN + GROUP + """const q = group("toon_dining", "sit_around:4", 0.3); console.log(JSON.stringify({ n: q.on.length, edge: q.on.map((o) => o.edge) }));""")
    assert d["n"] >= 2 and not [e for e in d["edge"] if 1.02 < e < 1.35], d
    assert src("Toon3D.tsx").count("crowd?.members?.forEach((m) => { if (m?.root.visible)") >= 2   # lo que cuelga del techo y lo de delante también esquivan al grupo


@needs_node
def test_la_mandibula_de_dibujo():
    d = _node(CLEAN + """const W = {}; for (const [n, mk] of [["earl", (k) => R.buildEarl3D(k)], ["rocco", (k) => R.buildRocco3D(k)], ["mom", (k) => R.buildFamily3D(k, "mom")]]) { const k = new R.Kit(), a = mk(k); a.pose({ pose: "stand", mood: "shock", bt: 0.6, bd: 2, fx: 0.5 }, 1, 0, 0, 0); a.root.visible = true; k.s.updateMatrixWorld(true);
  let head = null, beard = null; a.root.traverse((o) => { if (!head && o.userData.head) head = o; if (o.userData.beard && !beard) beard = o; }); const had = new Set(); a.root.traverse((o) => had.add(o)); CT.takePass(a.root, "jaw_drop", 0.6, 1); k.s.updateMatrixWorld(true); let jaw = null; a.root.traverse((o) => { if (!jaw && !had.has(o) && o.children.length === 5) jaw = o; });
  const [mo, tg, te, lo, ch] = jaw.children, box = (m) => new THREE.Box3().setFromObject(m), M = box(mo), C = box(ch); W[n] = { round: Math.min(...[mo, ch].map((m) => m.geometry.parameters.widthSegments)), beard: beard ? beard.material.color.getHex() : null, chin: ch.material.color.getHex(), up: box(te).getCenter(new THREE.Vector3()).y > box(lo).getCenter(new THREE.Vector3()).y, inside: [te, lo, tg].every((m) => { const b = box(m); return b.min.x > M.min.x && b.max.x < M.max.x; }), under: +(M.min.y - C.min.y).toFixed(3), wide: +((C.max.x - C.min.x) / (M.max.x - M.min.x)).toFixed(2) }; }
console.log(JSON.stringify(W));""")
    for n, q in d.items():
        assert q["round"] >= 24 and q["up"] and q["inside"] and q["under"] > 0 and q["wide"] > 1.05, (n, q)   # boca con sus dos filas de dientes y su mentón por fuera
    assert d["earl"]["chin"] == d["earl"]["beard"] and d["rocco"]["chin"] == 0xF7EFDF, d
    assert "NEAR_FACE.has(" in src("Toon3D.tsx")   # con la boca hasta el pecho, las manos no están en la cara


def test_lo_que_monta_o_empuja_entero_y_la_mano_que_no_hace_nada_fuera():
    s = src("Toon3D.tsx")
    assert "shoves = !!ride?.push && !!ride.g.visible && !!w1" in s and "edge(STAR_B, shoves ? 1.4 : undefined)" in s
    assert "Math.abs(h.u) - h.r < 1; })) /* los que caen en el cuadro" in s or "return !!h && Math.abs(h.u) - h.r < 1; }) /* los que caen en el cuadro" in s
    assert "spare = has(\"clean_frame\") && !own && !open2 && !hit" in s and 'stroll = has("clean_frame") && ps === "walk"' in s


@needs_node
def test_ninguna_cara_asoma_por_su_coronilla():
    """Al acercarse el plano, los ojos del juez salían por encima de la cabeza de Rocco; y en la cama, el alma se quedaba encima de su cara."""
    d = _node(CLEAN + """const at = (u, top, r = 0.3) => ({ u, r, top }); console.log(JSON.stringify({ same: F.covered(at(0, 500), at(0, 500)), far: F.covered(at(-0.6, 500), at(0.6, 500)), peek: F.covered(at(0.16, 505, 0.46), at(0, 662, 0.7)), half: F.covered(at(0.27, 500), at(0, 500)) }));""")
    assert d["same"] == 1 and d["far"] == 0 and 0.4 < d["peek"] < 0.8 and 0.2 < d["half"] < 0.6, d
    s = src("Toon3D.tsx")
    assert "covered(q.h, p.h) > (beside ? 0.35 : 0.22)" in s and "headOf(o)!.getWorldPosition(SIGN_V)" in s
    assert 'bedOn && has("clean_frame") ? -0.72' in s and "(up - 0.44) * out" in src("CelFx.ts")

