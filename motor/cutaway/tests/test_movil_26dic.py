"""El móvil que lleva en la mano enseña lo que dice la frase, y suena (26-12-2026). Con el móvil en la mano salían siempre los mismos globos de mensajes."""
import re
from pathlib import Path

import numpy as np

from cutaway.engine import phone, sfx2
from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).parents[1] / "render/src"


def _sc(*beats, start=0):
    """Una escena de humor: cada momento, (frase, mascota) de 2 s."""
    ws, vb = [], []
    for k, (text, g) in enumerate(beats):
        ws += [{"w": w, "s": start + round((k * 2 + 0.05 + 0.2 * j) * 30)} for j, w in enumerate(text.split())]
        vb.append({"at": k * 2.0, "head": "", "hi": "", **({"graphic": [{"type": "mascot", "who": "earl", **g}]} if g else {})})
    return {"start": start, "frames": 60 * len(beats), "words": ws, "visual": {"kind": "info", "bg": "toon_x", "beats": vb}}


def test_la_frase_elige_la_pantalla():
    for text, p in (("Your phone rings.", "phone_call"), ("Your mom calls you", "phone_call"), ("You google it.", "phone_search"), ("Your card is declined.", "phone_broke"), ("Your phone dies.", "phone_dead"), ("1% battery", "phone_dead"),
                    ("Your alarm goes off", "phone_alarm"), ("The GPS says turn left", "phone_map"), ("Your boss texts you", "phone_chat"), ("You swipe right", "phone_love"), ("He films everything", "phone_video"), ("You take a selfie", "phone_photo"), ("You buy it online", "phone_shop")):
        assert phone.shows(text) == p, (text, phone.shows(text))
    for text in ("You check your phone", "She calls you a hero", "He calls it art", "They call your name", "You broke the vase", "The smoke alarm chirps", "You turn off the light"):
        assert phone.shows(text) is None, (text, phone.shows(text))


def test_sigue_con_lo_que_tenia_y_suena_una_vez():
    S = {"pose": "stand", "prop": "smartphone"}
    sc = _sc(("Your phone rings.", dict(S)), ("Nobody ever has your number.", dict(S)), ("You text back.", dict(S)), ("You hold a banana.", {"pose": "stand", "prop": "banana"}), ("You stare at the wall.", dict(S)))
    phone.in_hand([sc])
    b = sc["visual"]["beats"]
    assert [q["graphic"][0]["prop"] for q in b] == ["phone_call", "phone_call", "phone_chat", "banana", "smartphone"]
    assert [q.get("phone_says") for q in b] == ["call", None, "text", None, None]


def test_a_la_oreja_y_lanzado_no_cambia():
    sc = _sc(("Your mom calls you.", {"pose": "phone", "prop": "smartphone"}), ("You throw the phone, it rings.", {"pose": "throw", "prop": "smartphone"}))
    phone.in_hand([sc])
    assert [q["graphic"][0]["prop"] for q in sc["visual"]["beats"]] == ["smartphone", "smartphone"] and not any("phone_says" in q for q in sc["visual"]["beats"])


def test_se_oye():
    def level(says):
        buf = np.zeros((4 * sfx2.S.SR, 2))
        sfx2.scene_extras(buf, {"kind": "info", "bg": "navy", "beats": [{"at": 0.2, **({"phone_says": says} if says else {})}]}, 0, 0.0, 3.5)
        return float(np.sqrt(np.mean(buf ** 2)))
    quiet = level("")
    for says in ("call", "alarm", "text", "light", "dead"):
        assert level(says) > quiet + 1e-4, says
    for f in (sfx2.phone_buzz(0.34, 1), sfx2.alarm_beep(1)):
        assert np.isfinite(f).all() and 0.2 < np.abs(f).max() <= 1.0
    # lo que da el altavoz de un móvil: por encima de 250 Hz
    f = np.abs(np.fft.rfft(sfx2.phone_buzz(0.34, 1))) ** 2
    hz = np.fft.rfftfreq(len(sfx2.phone_buzz(0.34, 1)), 1 / sfx2.S.SR)
    assert f[hz > 250].sum() / f.sum() > 0.3


@needs_node
def test_cada_pantalla_es_un_objeto_y_la_llamada_tiembla():
    names = [p for p, _ in phone.SHOWS]
    things, toon = (SRC / "HandThings.ts").read_text(encoding="utf-8"), (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    listed = set(re.findall(r'"(\w+)"', re.search(r"export const COMMON_PROPS = \[(.*?)\] as const", toon, re.S).group(1)))
    assert set(names) <= listed and all(f"{n}: t(" in things for n in names)
    up = re.search(r"const UP_BASE: .*?= \{(.*?)\n  cookies", toon, re.S).group(1)
    assert all(f"{n}: PHONE_UP" in up for n in names if n not in ("phone_light", "phone_dead"))
    d = _node("""
const k = new R.Kit(), g = k.group(0, 0, 0); MOD.HT.THINGS.phone_call.make(k, g, 1, {}); const live = g.children.find((c) => c.userData.live), arcs = g.children.find((c) => c !== live), at = (t) => { live.userData.live(t); return [live.rotation.z, arcs.visible]; };
console.log(JSON.stringify({ on: [0.03, 0.1, 0.2, 0.5].map(at), off: [0.4, 0.9, 1.1].map(at) }));""", 'export * as HT from "./HandThings";')
    assert max(abs(q[0]) for q in d["on"]) > 0.03 and all(q[1] for q in d["on"]) and all(abs(q[0]) < 1e-9 and not q[1] for q in d["off"]), d


def test_la_linterna_alumbra_hacia_donde_corre():
    """Vídeo del móvil perdido: pegado a una mano que bracea, el haz daba latigazos de un lado a otro en cada fotograma al correr."""
    from cutaway.tests.test_grupos_25dic import _node
    d = _node("""
const root = new THREE.Group(), body = new THREE.Group(), arm = new THREE.Group(), g = new THREE.Group(); root.add(body); body.add(arm); arm.position.set(0.3, 1, 0); arm.add(g); g.position.set(0, -0.4, 0.1); MOD.HG.phoneBeam(g);
const beam = g.userData.beam, dir = () => { root.updateMatrixWorld(true); return new THREE.Vector3(0, -1, 0).applyQuaternion(beam.getWorldQuaternion(new THREE.Quaternion())).toArray().map((v) => +v.toFixed(3)); };
const run = (yaw, moving) => { const out = []; body.rotation.y = yaw; for (let i = 0; i < 12; i++) { beam.visible = true; arm.rotation.set(1.2 * Math.sin(i), 0.4 * Math.cos(i * 2), 0.3 * Math.sin(i * 3)); MOD.HG.leadBeams(root, moving, i / 30); out.push([...dir(), beam.visible]); } return out; };
console.log(JSON.stringify({ right: run(1.3, true), left: run(-1.3, true), front: run(0.1, true), hand: run(1.3, false) }));
""", 'export * as HG from "./HandGear";')
    for k, sgn in (("right", 1), ("left", -1)):
        assert all(q[0] * sgn > 0.8 and q[1] < -0.25 and q[3] for q in d[k]), (k, d[k])        # hacia donde va y al suelo, sin latigazos
        assert max(q[0] for q in d[k]) - min(q[0] for q in d[k]) < 0.05, d[k]
    assert not any(q[3] for q in d["front"])                                                     # hacia la cámara sería un disco gris
    assert max(q[0] for q in d["hand"]) - min(q[0] for q in d["hand"]) > 0.3, d["hand"]          # parado, sale de la mano
