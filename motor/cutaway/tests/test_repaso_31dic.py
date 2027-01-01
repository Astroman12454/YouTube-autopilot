"""31-12-2026 (noche): repaso de las 358 piezas que más salen en los planos puestos a mano, en 223 sitios, y de los 114 con alguien sin piernas. Los del banco del taxi y de la furgoneta eran medios cuerpos clavados en el asiento con la sombra suelta
en el suelo; las ventanas que van dentro de una pieza, un rectángulo azul con una franja verde; el agua, palos blancos rectos; y el resplandor de un reloj dejaba la pared sin ventana ni chimenea."""
import json
import re

from cutaway.tests.test_decorado_30dic import PLACES, SRC, rig


def src(f: str) -> str:
    return (SRC / f).read_text(encoding="utf-8")


def fn(f: str, name: str) -> str:
    """El texto de `export function name(` hasta la siguiente."""
    s = src(f)
    i = s.index(f"export function {name}(")
    j = s.find("\nexport ", i + 10)
    return s[i:j if j > 0 else None]


def test_a_glow_takes_no_room():
    """El halo de la cuenta atrás medía dos metros y medio y contaba como cuerpo: el decorado no podía poner nada cerca."""
    r = rig("""const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.1), new THREE.MeshBasicMaterial()), h = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial()); h.userData.halo = true; g.add(body, h);
      const s = St.bulk(g).getSize(new THREE.Vector3()); out.size = [s.x, s.y]; const only = new THREE.Group(); only.add(h.clone()); out.only = St.bulk(only).isEmpty(); site("xkab"); out.put = St.STAGED.put.map((q) => String(q.kind ?? q.what ?? q[0] ?? JSON.stringify(q)));""")
    assert abs(r["size"][0] - 1) < 1e-6 and abs(r["size"][1] - 0.6) < 1e-6 and not r["only"], r
    assert len(r["put"]) >= 2, r


def test_who_is_on_a_bench_sits_on_it():
    """El taxi y la furgoneta: con sus piernas y sentados, también quien grita, levanta la mano o se tapa los oídos."""
    names = [n for n in ("xuas", "xzav", "xzaw", "xzax", "wbstill", "wbharmony", "wbkevin") if n in PLACES]
    r = rig(f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n), L = []; b.s.traverse((o) => {{ if (o.userData.celActor && o.userData.rig) L.push([o.userData.who, !!o.userData.noLegs, o.userData.seatedNow ?? 0]); }}); out[n] = L; }}""")
    for n, L in r.items():
        assert L and all(not legless and sat > 0.99 for _, legless, sat in L), (n, L)


def test_nobody_is_a_bust_stuck_in_the_floor():
    """De espaldas a la cámara, sin piernas y hundido en el suelo: al subir el encuadre se veía el corte."""
    bad = [(p["name"], q[4].get("who")) for p in PLACES.values() for q in p["props"] if q[0] == "actor" and len(q) > 4 and q[4].get("legs") is False and -0.95 <= (q[4].get("y") or 0) <= -0.15 and abs(q[3] or 0) > 2]
    assert not bad, bad
    assert "!legless(o)) put(o, 0.38)" in src("Toon3D.tsx")   # y quien no lleva piernas no deja un óvalo de sombra suelto


def test_one_table_one_cloth():
    r = rig("""const T = ["dine_table", 0, 0.3, 0, { w: 3 }], S = ["food_spread", 0, 0.3, 0, { y: 0.75 }]; out.on = Fo.oneCloth([T, S])[1][4]; out.far = Fo.oneCloth([T, ["food_spread", 3, 0.3, 0, {}]])[1][4].bare ?? null; out.alone = Fo.oneCloth([S])[0][4].bare ?? null; const { b } = site("mdhug"); out.ok = b.s.children.length > 0;""")
    assert r["on"]["bare"] is True and r["on"]["w"] <= 3.1 and r["far"] is None and r["alone"] is None and r["ok"], r


def test_the_windows_inside_a_piece_show_a_place():
    for f, name in (("Pieces17.ts", "floodKitchen"), ("Pieces16.ts", "sunWindow"), ("Pieces21.ts", "openWindow"), ("Pieces28.ts", "flatTv"), ("Pieces31.ts", "cal87")):
        assert "pane(" in fn(f, name), name
    assert "housePane(" in fn("Pieces34.ts", "facade4")


def test_water_has_crests_not_bars():
    for f, name in (("Pieces22.ts", "tide"), ("Pieces31.ts", "fancyPool"), ("Pieces29.ts", "lakeDock"), ("Pieces24.ts", "rowBoat")):
        assert "ripples(k, " in fn(f, name), name
    assert "crest()" in fn("Pieces17.ts", "floodWater") and "waterCrown(k, g, o)" in fn("Pieces21.ts", "splashRing")


def test_a_hand_in_close_up_is_a_big_hand():
    assert 'bigHand(k, hp, "back"' in fn("Pieces16.ts", "radioDash") and 'bigHand(k, hnd, "grip"' in fn("Pieces20.ts", "beerFull")


def test_nothing_of_the_street_floats_in_the_sky():
    """La mesa que cuelga del helicóptero, a treinta metros: el decorado plantaba delante el poste de una calle."""
    r = rig("""for (const n of ["hplift", "cxgran"]) { site(n); out[n] = St.STAGED.put.length; }""")
    assert r == {"hplift": 0, "cxgran": 0}, r


def test_acronyms_keep_their_capitals():
    s = src("Letters.ts")
    m = re.search(r'\^\(([A-Z|]+)\)\$/\.test\(w\)', s)
    assert m and {"TV", "ATM", "DMV", "BBQ"} <= set(m.group(1).split("|")) and "US (MAIL|" in s
