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
    assert "person: { X, Z }, fixed })" in toon and "solidNear(b.s" in toon, "lo que llueve choca con él y con los muebles"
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
