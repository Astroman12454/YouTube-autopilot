"""30-12-2026, visto en «Leaving a Mexican party» y en otros veinte sitios: la torre de platos con el bebé, las guitarras de los mariachis o el perro «en brazos» flotaban delante de quien los llevaba, con los brazos caídos.
Ahora las manos van a lo que está suelto en el aire en brazos de alguien (Clutch.ts), y el control de los sitios avisa de lo que nadie coge."""
import pytest

from cutaway.tests.test_decorado_30dic import PLACES, rig

SETUP = """
const at = (b, u) => { Object.assign(BEAT, { bt: u, on: false, marks: [], open: 0 }); Object.assign(VOICE, { now: u, start: 0, list: null, turns: null }); b.ups.forEach((f) => f(u)); b.s.updateMatrixWorld(true); };
const hands = (r) => r.userData.arms.map((A) => A.sh.parent.localToWorld(armShot(A).hand.clone())), who = (b, w) => b.s.userData.inHands.cast.find((r) => r.userData.who === w);
const far = (b, w, kind, n = 0) => { const g = kin(b, kind)[n], x = Ri.hardBox(g); return hands(who(b, w)).map((h) => +x.distanceToPoint(h).toFixed(3)); };
"""


def need(*names: str) -> None:
    """Los sitios de un vídeo viejo se pueden quitar algún día."""
    if any(n not in PLACES for n in names):
        pytest.skip("ese sitio ya no está")


def test_what_is_in_someones_arms_is_held():
    """Los platos con el bebé, con una mano debajo; las guitarras, una mano en los trastes y otra en las cuerdas; el perro, entre los dos; el paquete, por los lados."""
    need("gqwhose", "gqbaby", "gqmari", "cxclose", "pqminute", "bbxnot")
    r = rig(SETUP + """for (const [n, w, kind, i] of [["gqwhose", "hero", "plate_tower", 0], ["gqbaby", "hero", "plate_tower", 0], ["gqmari", "tio", "guitar_held", 0], ["gqmari", "primo", "guitar_held", 1], ["cxclose", "hero", "pilot_dog", 0], ["cxclose", "girlfriend", "pilot_dog", 0], ["pqminute", "marcus", "blister", 0], ["bbxnot", "mom", "good_bag", 0]]) {
  const { b } = site(n); out[n + " " + w] = [0.5, 1.4, 2.6].map((u) => { at(b, u); return far(b, w, kind, i); }); }""")
    for k, v in r.items():
        assert all(min(x) < 0.08 for x in v), (k, v)
    for k in ("gqmari tio", "gqmari primo", "pqminute marcus", "bbxnot mom"):
        assert all(max(x) < 0.09 for x in r[k]), (k, r[k])


def test_who_already_holds_it_or_has_his_hands_placed_is_left_alone():
    """El padre que abraza la sudadera contra el pecho y quien lleva las manos puestas por el guion (`paw`) se quedan como estaban."""
    need("hzhug", "pqgym")
    r = rig(SETUP + """for (const [n, w] of [["hzhug", "dad"], ["pqgym", "hero"]]) { const { b } = site(n); at(b, 1.4); out[n] = who(b, w).userData.clutch ?? null; }""")
    assert r["hzhug"] is None and r["pqgym"] is None, r


def test_cradling_nothing_puts_both_hands_on_the_heart():
    """«Hug» sin nada que abrazar ya tenía gesto; «cradle», no: el cuerpo se mecía con los brazos caídos."""
    need("twface")
    r = rig(SETUP + """const { b } = site("twface"); at(b, 1.6); let e = null; b.s.traverse((q) => { if (q.userData.celActor) e = q; }); const T = e.userData.arms[0].sh.parent; out.h = e.userData.arms.map((A) => armShot(A).hand.toArray()); out.y = e.userData.arms[1].sh.position.y;""")
    for x, y, z in r["h"]:
        assert abs(x) < 0.16 and z > 0.2 and r["y"] - 0.4 < y < r["y"], r


def test_the_hands_go_to_it_and_let_go_without_jumps():
    """Cuánto lo tiene en brazos sale de dónde está la cosa en ese fotograma: al acercarse o alejarse, las manos van poco a poco."""
    r = rig("""const S = 1.2, B = (x, z, y = 0.8) => ({ x0: x - 0.2, x1: x + 0.2, y0: y, y1: y + 0.4, z0: z - 0.15, z1: z + 0.15 });
  const run = (f) => Array.from({ length: 61 }, (_, i) => Cl.within(f(i / 60), S, true)); out.side = run((u) => B(1.6 * u, 0.4)); out.front = run((u) => B(0, 1.5 * u)); out.up = run((u) => B(0, 0.4, 2.2 * u));""")
    for k, v in r.items():
        assert max(v) == 1 and min(v) == 0, (k, v)
        assert max(abs(a - b) for a, b in zip(v, v[1:])) < 0.42, (k, v)   # 2,7 cm por paso


def test_the_control_names_what_nobody_holds_and_free_turns_it_off():
    """Lo que un sitio nuevo deje flotando al lado de alguien sale en check_sets con la forma de arreglarlo."""
    need("gqwhose", "gqmari")
    r = rig(SETUP + """{ const { b } = site("gqwhose"); out.ok = nobodyHolds(b); const g = b.s.userData.inHands.loose[0].g; g.position.y += 0.6; out.bad = nobodyHolds(b); g.userData.free = true; out.free = Cl.looseIn(b.s).length; } out.two = nobodyHolds(site("gqmari").b);""")
    assert r["ok"] == "" and r["two"] == "" and r["free"] == 0, r
    assert "plate_tower" in r["bad"] and "nadie lo coge" in r["bad"] and '"free": true' in r["bad"], r
