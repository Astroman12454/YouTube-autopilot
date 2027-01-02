"""El que se apunta a buscarse a sí mismo (2-1-2027, el segundo vídeo que mandó Luis): planos mudos, piezas del bosque, uniforme de guardabosques, chaleco y lo que suena."""
import json
import re
from pathlib import Path

import pytest

from cutaway.engine import acting, piece_sounds, timeline, validate

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
KINDS = ("night_woods", "drawn_pine", "big_trunk", "onoma_pop", "soft_glow", "lamp_flare", "light_beam", "ray_burst", "big_horn", "rock_lift", "signup_sheet", "missing_poster", "ranger_ring", "bear_open", "pant_tug",
         "mission_room", "sat_view", "saw_trunk", "trees_fall", "stump_field", "sock_casket", "our_earl", "debt_wreath", "hats_up", "chase_ring", "loose_hat", "torch_at", "torch_front", "lighter_up", "sad_puff", "hug_rock", "iron_stand")


def _beat(bg, on=None, **k):
    return {"bg": f"toon_{bg}", "insert": "plano", "graphic": [], **({"on": on} if on else {}), **k}


def _ep(*beats, text="Duke! Let the man work!", after="Your mom is devastated."):
    return {"format": "humor", "scenes": [{"id": "s01", "narration": text, "visual": {"kind": "info", "beats": list(beats)}},
                                          {"id": "s02", "narration": after, "visual": {"kind": "info", "beats": [_beat("vdbl", "Your mom")]}}]}


def test_pieces_registered_once():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    for k in KINDS:
        assert len(re.findall(rf"^  {k}\(A, k", kit, re.M)) == 1, k


def _ws(*spans):
    return [{"w": w, "s": a, "e": b} for w, a, b in spans]


def test_mute_shots_count_back_from_the_next_word():
    """Un plano mudo no cuelga de ninguna palabra: los seguidos se cuentan hacia atrás desde la frase siguiente (o desde el corte a la otra escena), y cada uno dura lo que dice."""
    ws = _ws(("Duke!", 0, 9), ("Let", 15, 20), ("the", 20, 24), ("man", 24, 30), ("work!", 30, 42))
    sc = _ep(_beat("vdbe", "Duke"), _beat("vdbf", "Let the man"), _beat("vdbg", mute=1.05), _beat("vdbh", mute=0.75))["scenes"][0]
    at = [b["at"] for b in timeline.resolve_beats(sc, ws, 0, 30, end=108)["beats"]]
    assert at[0] == 0 and abs(at[2] - 1.8) < 0.02 and abs(at[3] - 2.85) < 0.02, at
    sc = _ep(_beat("vdbe", "Duke"), _beat("vdbg", mute=0.8), _beat("vdbf", "Let the man"))["scenes"][0]
    at = [b["at"] for b in timeline.resolve_beats(sc, _ws(("Duke!", 0, 9), ("Let", 45, 50), ("the", 50, 54), ("man", 54, 60), ("work!", 60, 72)), 0, 30)["beats"]]
    assert abs(at[1] - 0.6) < 0.02 and at[2] > at[1], at


def test_the_voice_waits_for_them():
    ep = _ep(_beat("vdbe", "Duke"), _beat("vdbf", "Let the man"), _beat("vdbg", mute=1.05), _beat("vdbh", mute=0.75)); w = validate.words("Duke! Let the man work! Your mom is devastated.")
    t = timeline.spoken(ep, w); assert t[5][0] - t[4][1] >= 1.79, (t[4], t[5])
    assert acting.QUIET_MAX >= validate.MUTE_RUN


def _errs(*beats, text="Duke! Let the man work!"):
    e: list[str] = []; validate._info(_ep(*beats, text=text)["scenes"][0]["visual"], text, "x", e); return [q for q in e if "mute" in q]


def test_mute_rules():
    """Solo con la cámara puesta a mano, entre dos frases, sin `on` ni marcas, nunca el primero de una escena y entre 0,4 y 1,8 s."""
    a, b = _beat("vdbe", "Duke"), _beat("vdbf", "Let the man")
    assert _errs(a, b, _beat("vdbg", mute=1.0)) == [] and _errs(a, _beat("vdbg", mute=1.0), b) == []
    assert _errs(a, b, _beat("vdbg", mute=3)) and _errs(_beat("vdbg", mute=1.0), a, b) and _errs(a, b, _beat("vdbg", "work", mute=1.0)) and _errs(a, b, {**_beat("vdbg", mute=1.0), "insert": None})
    assert _errs(a, _beat("vdbg", mute=1.0), _beat("vdbf", "man")), "no en mitad de una frase"


def test_ranger_uniform_comes_with_the_hat():
    suits, hats, cart = ((SRC / f).read_text(encoding="utf-8") for f in ("Suits.ts", "Hats.ts", "Cartoon.ts"))
    for h in ("ranger", "ranger_off", "whistle"):
        assert h in validate.HATS and f'"{h}"' in cart and f"out.{h} = " in hats, h
    assert "ranger: { cloth" in suits and "ranger_off: { cloth" in suits
    assert 'boxIn(o, m, box)' in suits, "la cara se mide en su propia cabeza: girada, el pelo abultaba más y el uniforme se quedaba sin teñir"


def test_listen_is_a_pose_everywhere():
    assert "listen" in validate.POSES_3D
    for f in ("Toon3D.tsx", "Clear.ts", "Cartoon.ts", "Gestures.ts"):
        assert re.search(r'"listen"| listen |  listen: ', (SRC / f).read_text(encoding="utf-8")), f


def test_crowd_of_rangers():
    s = (SRC / "Pieces26.ts").read_text(encoding="utf-8"); assert "const UNIFORM" in s and "o.lit" in s and 'typeof o.same === "string"' in s


@pytest.mark.parametrize("o,names", [({"t": "SNIFF SNIFF"}, {"snort"}), ({"t": "CLICK!", "at": 0.3}, {"clink", "clunk"}), ({"t": "BEEP!"}, {"beep2"}), ({"t": "PSSS!"}, set())])
def test_comic_words_sound_like_what_they_say(o, names):
    assert {c[0] for c in piece_sounds.cues("onoma_pop", o, 1.5)} == names


def test_sounds_exist_and_follow_the_marks():
    """Un sonido suelto sale de HIT y uno con final, de LOOP: escrito en la lista que no es, el render se para."""
    o = {"at": 0.3, "in": 0.2, "on": 0.3, "off": 0.9, "lock": 0.2, "flick": 1, "a": [0, 6, 0], "t": "SNIFF", "path": [[0, [0, 0]], [0.4, [1, 1]]]}
    for k in KINDS:
        for c in piece_sounds.bosque(k, o, 2.0) or []:
            assert c[0] in (piece_sounds.LOOP if len(c) > 3 else piece_sounds.HIT), (k, c)
    assert [c[1] for c in piece_sounds.cues("trees_fall", {"at": 0.4}, 2.0)][0] == 0.4


def test_the_episode_has_its_shots():
    f = next((ROOT / "episodes").glob("2027-*-search-party-01-en.json"), None)
    if not f:
        pytest.skip("solo en el canal de Earl")
    ep = json.loads(f.read_text(encoding="utf-8")); beats = [b for s in ep["scenes"] for b in s["visual"]["beats"]]
    assert sum("mute" in b for b in beats) >= 6 and len(beats) > 70 and not ep.get("prueba")


def test_extreme_close_up_never_loses_an_eye():
    """A un metro de la cara de quien se balancea (fumado, borracho), la cámara va con sus ojos: con unas voces salían los dos y con otras, uno."""
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8"); i = kit.index("if (o.face && k.s)"); body = kit[i:i + 1400]
    assert "userData.face.eyes" in body and "f.position.x +=" in body
    sets = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}; bad = []
    for name, p in sets.items():
        if not name.startswith("vd"):
            continue
        cam = next((w for w in p["props"] if w[0] == "plano"), None); o = (cam[4] if len(cam) > 4 else {}) if cam else {}
        if not cam or o.get("d", 6) >= 1.3 or not 1.15 < o.get("y", 1.1) < 1.45:
            continue
        sways = [w for w in p["props"] if w[0] == "actor" and len(w) > 4 and w[4].get("state") in ("stoned", "drunk")]
        if sways and not o.get("face"):
            bad.append(name)
    assert not bad, bad


def test_the_sock_lies_like_a_body():
    src = (SRC / "Pieces46.ts").read_text(encoding="utf-8"); i = src.index("export function sockCasket")
    assert re.search(r"sock\(k, k\.group\([^)]*\), o\.s \?\? 0\.95, true\)", src[i:i + 2600])
