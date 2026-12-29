"""FÍSICAS DE CONTACTO (27-12-2026, Contact.ts; Luis: «las físicas de los vídeos, cómo contactan los objetos, las acciones de los personajes»): lo que se chuta espera en el suelo, sale
despedido, le da al otro y acaba parado en el suelo; los billetes planean en vez de caer a plomo; lo que se le cae bota y se queda en su sitio."""
from cutaway.tests.test_grupos_25dic import _node, needs_node

EXTRA = 'export * as CO from "./Contact";'


@needs_node
def test_lo_que_se_chuta_espera_en_el_suelo_vuela_y_se_para():
    d = _node("""const C = MOD.CO, at = (o, bt) => { const k = C.kickFly(0, 0, o, 1, bt); return [k.pos.x, k.pos.y, k.pos.z, k.hit]; };
console.log(JSON.stringify({ solo: [0, 0.2, 0.4, 0.8, 6, 7].map((bt) => at(null, bt)), duo: [0.1, C.kickHit(1.3) - 0.02, C.kickHit(1.3) + 0.05, 2.5, 3.0].map((bt) => at({ X: 1.3, Z: 0 }, bt)) }));""", EXTRA)
    s, w = d["solo"], d["duo"]
    assert s[0][:3] == s[1][:3] and abs(s[0][1] - 0.12) < 1e-6, "antes del golpe está quieto en el suelo"
    assert s[2][1] > 0.5 and s[2][0] > s[1][0] + 0.3, "con la patada sale volando hacia donde chuta"
    assert abs(s[4][1] - 0.12) < 1e-6 and abs(s[5][0] - s[4][0]) < 0.05, "acaba en el suelo y parado"
    assert min(q[1] for q in s) >= 0.12 - 1e-6, "nunca se hunde en el suelo"
    assert w[1][3] < 0 and w[2][3] > 0, "le da cuando llega, no antes"
    assert w[2][0] < 1.3 and w[3][0] < 1.0, "rebota en el otro hacia quien chutó: no le atraviesa"
    assert abs(w[4][1] - 0.12) < 1e-6 and abs(w[4][0] - w[3][0]) < 0.05


@needs_node
def test_los_billetes_planean_y_se_posan():
    d = _node("""const C = MOD.CO; console.log(JSON.stringify([0, 1, 2].map((i) => [0.2, 0.6, 1.0, 9, 10].map((t) => { const f = C.flutter(i, 5, 3, t); return [f.x, f.y, f.rx, f.rz]; }))));""", EXTRA)
    for row in d:
        assert 0.3 < (row[0][1] - row[2][1]) / 0.8 < 2.2, "baja despacio (a plomo serían más de 4 m/s)"
        assert abs(row[3][1] - 0.012) < 1e-6 and abs(row[3][2]) < 0.01 and abs(row[3][3]) < 0.01, "acaba posado y plano"
        assert all(abs(a - b) < 1e-6 for a, b in zip(row[3], row[4])), "y quieto"
    assert len({round(r[1][0], 2) for r in d}) == 3, "cada billete va por su lado"


@needs_node
def test_lo_que_se_le_cae_sube_le_aterriza_encima_y_se_queda():
    d = _node("""const C = MOD.CO; console.log(JSON.stringify({ y: [0, 0.3, 0.6, 0.75, 1.3, 3].map((s) => C.spillY(s, 0.9, 0.6)), go: [0, 0.24, 0.5, 3].map(C.spillGo), gap: C.AIM_GAP, slide: [C.knockSlide("shove", 1), C.knockSlide("punch", 1), C.knockSlide("talk", 1), C.knockSlide("shove", -1)], last: [C.lastHit([0.5, 0.9], 0.4), C.lastHit([0.5, 0.9], 0.7), C.lastHit([0.5, 0.9], 1.0)] }));""", EXTRA)
    y = d["y"]
    assert y[0] == 0.9 and y[1] > 1.3 and y[3] > y[5] and y[4] == y[5] == 0.6, "sale de la mano, sube, bota y se queda"
    assert d["go"] == [0, 1, 1, 1], "a los 0,36 s del beat ya no se va de lado (NORMAS §27)"
    assert d["gap"] >= 1.4, "para tirarle algo hay sitio entre los dos"
    assert d["slide"][0] > 0.5 > d["slide"][1] > 0.1 and d["slide"][2] == 0 and d["slide"][3] == 0, "el empujón le saca del sitio; el puñetazo, un paso; hablar, nada"
    assert d["last"][0] == -1 and abs(d["last"][1] - 0.2) < 1e-9 and abs(d["last"][2] - 0.1) < 1e-9


def test_los_contactos_estan_enganchados_en_el_motor():
    from pathlib import Path
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    toon, ges = (src / "Toon3D.tsx").read_text(encoding="utf-8"), (src / "Gestures.ts").read_text(encoding="utf-8")
    assert "STRUCK_FROM.has(" in toon and "knockSlide(hero.pose" in toon, "a quien le dan, le mueve"
    assert "person: { X, Z }, others, fixed })" in toon and "solidNear(b.s" in toon, "lo que llueve choca con él, con el otro y con los muebles"
    assert "gave: hero.bt - GIVE_AT" in toon and "p.gave" in ges and "tug: true" in toon and "p.tug" in ges and "p.swat" in ges


@needs_node
def test_la_mano_agarra_el_pomo():
    d = _node("""const T3 = MOD.TT, k = new R.Kit(), res = []; for (const who of ["buildEarl3D"]) { const e = R[who](k), S = new THREE.Scene(); S.add(e.root); const leaf = new THREE.Group(); S.add(leaf); MOD.CO.markKnob(k, leaf, -0.48, 1.0, -0.3);
  for (const bt of [0.35, 0.5]) { e.pose({ fx: 0.6, mood: "neutral", pose: "open_door", turn: -1.2, bt }, 20 + bt, 0, 0, 0); S.updateMatrixWorld(true); const K = new THREE.Vector3(-0.48, 1.0, -0.3); let m = 9; e.root.traverse((o) => { if (o.userData.handRig) m = Math.min(m, o.getWorldPosition(new THREE.Vector3()).distanceTo(K)); }); res.push(m); }
  leaf.position.set(-0.9, 0, 0.85); S.updateMatrixWorld(true); e.pose({ fx: 0.6, mood: "neutral", pose: "open_door", turn: -1.2, bt: 1.8 }, 21.8, 0, 0, 0); S.updateMatrixWorld(true); let top = 0; e.root.traverse((o) => { if (o.userData.handRig) top = Math.max(top, o.getWorldPosition(new THREE.Vector3()).y); }); res.push(top); }
console.log(JSON.stringify(res));""", EXTRA + ' export * as TT from "./Toon3D";')
    assert max(d[:2]) < 0.16, ("la mano no llega al pomo", d)
    assert d[2] < 0.95, ("con la puerta ya abierta la mano se queda levantada en el aire", d)


def test_en_los_sitios_a_mano_quien_abre_esta_junto_al_pomo():
    import json, math
    from pathlib import Path
    places = json.loads((Path(__file__).resolve().parents[1] / "render" / "src" / "kit_places.json").read_text(encoding="utf-8"))["places"]
    for p in places:
        for q in p.get("props", []):
            if q[0] != "actor" or "open_door" not in json.dumps(q[4] if len(q) > 4 else {}):
                continue
            for d in p["props"]:
                if d[0] != "burst_door":
                    continue
                f = 1 if "shut" in d[4] else -1
                kx, kz = d[1] + f * 0.56 - f * 0.56 - f * 0.42, d[2] + 0.1
                assert math.hypot(q[1] - kx, q[2] - kz) < 1.0, (p["name"], "está lejos del pomo", round(math.hypot(q[1] - kx, q[2] - kz), 2))


@needs_node
def test_cerrar_la_puerta_y_martillear():
    d = _node("""const C = MOD.CO, G = MOD.GE; const res = { door: [0, 0.3, 0.6, C.DOOR_SHUT, 2].map(C.doorClosing), hits: [0.1, 0.4, 0.9, 1.4].map(G.hammerHits), up: [0.4, 0.9].map((b) => { const h = G.hammerHits(b); return G.hammerUp(b - h.s + 0.01); }), head: [] };
for (const who of ["buildEarl3D", "buildRocco3D"]) for (const n of [0, 1, 3, 4, 7]) {   // también el segundo y el tercer clavo: la mano va al que toca
  const bt = (n + G.HAMMER_HIT + 0.03) / G.HAMMER_HZ; const k = new R.Kit(), e = R[who](k), S = new THREE.Scene(); S.add(e.root); e.pose({ fx: 0.5, mood: "neutral", pose: "hammer", prop: "hammer", bt }, 20 + bt, 0, 0, 0); MOD.TT.uprightProps(e.root, 20 + bt); S.updateMatrixWorld(true); let h = null; e.root.traverse((o) => { if (o.userData.propName === "hammer" && o.visible) h = o; });
  const q = h.children[0].localToWorld(new THREE.Vector3(0, -0.12, 0.33)); res.head.push([q.x - MOD.SM.BENCH.x - G.hammerNail(bt).x, q.y - MOD.SM.BENCH.y, q.z - MOD.SM.BENCH.z]); }
console.log(JSON.stringify(res));""", EXTRA + ' export * as GE from "./Gestures"; export * as SM from "./Smash"; export * as TT from "./Toon3D";')
    assert d["door"][0] == d["door"][1] > 0.4 > d["door"][2] > 0 and d["door"][3] == d["door"][4] == 0, "entornada, la empuja y queda cerrada"
    assert [h["n"] for h in d["hits"]] == [0, 1, 2, 3], "un golpe por martillazo"
    assert max(d["up"]) < 0.01, "el clavo se hunde cuando el martillo está abajo"
    for q in d["head"]:
        assert max(map(abs, q)) < 0.03, ("el martillo no cae en el clavo", [[round(v, 2) for v in h] for h in d["head"]])


def test_la_frase_dice_si_se_sienta_sube_o_coge_de_la_mesa():
    from cutaway.engine.moves import climb_times, does
    p = {"prop": "coffee"}
    assert does("sit", "you sit down on the chair", {}, True) == "sit_down" and does("sit", "you sit there for an hour", {}, True) is None
    assert does("walk", "you walk up the stairs", {}, True) == "stairs_up" and does("run", "you run down your parents' stairs", {}, True) == "stairs_down"
    assert does("walk", "you go upstairs", {}, True) == "stairs_up" and does("walk", "you walk past your downstairs neighbor", {}, True) is None
    assert does("walk", "you walk up the stairs", {"path": [[0.2, 0], [0.8, 0]]}, True) is None, "lo que pide el guion manda"
    assert does("grab", "you grab the coffee off the kitchen counter", p, True) == "from_counter" and does("grab", "you take your phone from the table", p, True) == "from_table"
    assert does("grab", "you grab it off the table", p, False) is None and does("grab", "you grab the coffee", p, True) is None
    assert len(climb_times(3)) == 6 and climb_times(3, True)[-1] < 2

    from cutaway.engine import moves
    ws = [{"w": w, "s": i * 6} for i, w in enumerate("You run up the stairs right now.".split())]
    sc = {"start": 0, "words": ws, "visual": {"kind": "info", "bg": "toon_backyard", "beats": [{"at": 0, "graphic": [{"type": "mascot", "pose": "run"}]}]}}
    assert moves.apply({"format": "humor"}, [sc]) == 1 and sc["visual"]["beats"][0]["nudge"] is False, "en la escalera, un solo plano"


@needs_node
def test_sentarse_y_las_escaleras_pisan_de_verdad():
    d = _node("""const M = MOD.MV, res = { feet: [], jump: 0, chair: [], foot: [] };
for (const who of ["buildEarl3D", "buildRocco3D"]) for (const down of [false, true]) { const k = new R.Kit(), e = R[who](k), S = new THREE.Scene(); S.add(e.root); let last = null;
  for (let i = 0; i < 90; i++) { const bt = i / 30; e.pose({ fx: 0.5, mood: "neutral", pose: "climb", down, dur: 3, bt }, 20 + bt, 0, 0, 0); S.updateMatrixWorld(true); const u = M.climbU(bt, 3), g = e.root.userData.rig, sc = e.root.scale.x, S1 = g.L.hip.position.y + g.L.knee.position.y, ank = 0.12 * S1 / 0.36;
    [1, 0].forEach((L, j) => { const [x, y, air] = M.footStep(u, j, down), q = (L ? g.R : g.L).knee.localToWorld(new THREE.Vector3(0, ank - S1, 0)); if (air < 0.01) res.feet.push(Math.hypot(q.y - ank * sc - y, q.x + M.STEPS * M.STEP_D / 2 - x)); });
    const b = e.root.userData.rig.body.getWorldPosition(new THREE.Vector3()); if (last && b.distanceTo(last) > res.jump) { res.jump = b.distanceTo(last); res.at = [who, down, u, b.y - last.y]; } last = b; } }
for (const who of ["buildEarl3D", "buildRocco3D"]) for (const pose of ["sit_down", "stand_up"]) { const k = new R.Kit(), e = R[who](k), S = new THREE.Scene(); S.add(e.root); const seat = new THREE.Group(); S.add(seat); let c0 = null, f0 = null, dc = 0, df = 0;
  for (let i = 0; i < 19; i++) { const bt = i / 30; e.pose({ fx: 0.5, mood: "neutral", pose, bt }, 20 + bt, 0, 0, 0); MOD.AC.fitSeat(seat, e.root); S.updateMatrixWorld(true); const f = MOD.GT.solesOf(e.root)[0]; c0 ??= seat.position.clone(); f0 ??= f.clone(); dc = Math.max(dc, c0.distanceTo(seat.position)); df = Math.max(df, f0.distanceTo(f)); } res.chair.push(dc); res.foot.push(df); }
res.feet = [Math.max(...res.feet)]; console.log(JSON.stringify(res));""", EXTRA + ' export * as MV from "./Moves"; export * as GT from "./Gait"; export * as AC from "./Actions3D";')
    assert d["feet"][0] < 0.03, ("el pie no pisa el peldaño", d)
    assert d["jump"] < 0.09, ("la subida da un tirón", d)
    assert max(d["chair"]) < 0.02 and max(d["foot"]) < 0.06, ("al sentarse, ni la silla ni los pies se mueven", d)
