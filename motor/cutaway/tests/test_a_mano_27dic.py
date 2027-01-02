"""LA CÁMARA PUESTA A MANO (26-12-2026, recreaciones de los dos vídeos que mandó Luis: la fila que se forma detrás de ti y la novia del compañero de piso).
Pieza `plano`, actores con su propia actuación (`seq`), cosas que pasan en su palabra (`marks`), quien cava con su sonido y la fantasma."""
import copy
import json
import re
from pathlib import Path

import pytest

from cutaway.engine import piece_sounds as P, timeline, validate as V

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
HAND = [n for n, p in KIT.items() if any(q[0] == "plano" for q in p["props"])]


def _beat(bg, **o):
    return {"head": "", "hi": "", "graphic": [{"type": "mascot", "who": "earl", "x": 0.5, "pose": "stand"}], "on": "You", "bg": bg, **o}


def _ep(beats, text="You drop a quarter.", **o):
    return {"episode_id": "2026-12-27-x-01-en", "format": "humor", "captions_style": "karaoke", "scenes": [{"id": "s1", "narration": text, "visual": {"kind": "info", "bg": beats[0]["bg"], "beats": beats}}], **o}


def test_there_are_places_with_the_camera_by_hand():
    assert len(HAND) >= 60 and "qtdrop" in HAND and "ghhear" in HAND


@pytest.mark.parametrize("name", HAND)
def test_each_hand_camera_is_sane(name):
    """Una sola cámara por sitio, a una distancia que se puede dibujar, y sus saltos en orden."""
    cams = [q for q in KIT[name]["props"] if q[0] == "plano"]; assert len(cams) == 1
    o = cams[0][4]; assert 0.9 <= o.get("d", 6) <= 45   # a menos de 1,2, solo la cara o la barba llenando la pantalla (NORMAS §67, 2-1-2027); de lado, las dos aceras de la calle caben a 33 (la catapulta, 30-12-2026)
    if o.get("cuts"):
        t = [c["t"] for c in o["cuts"]]
        if all(isinstance(x, (int, float)) for x in t):   # a segundos fijos: salta desde el principio y no se mueve
            assert t == sorted(t) and t[0] == 0 and not o.get("to"), "o se mueve o salta, no las dos cosas"
        else:   # en una palabra (28-12): se mueve hasta la primera y ahí corta; las palabras, en su orden
            assert all(re.fullmatch(r"m\d([+-][\d.]+)?", str(x)) for x in t) and [int(x[1]) for x in t] == sorted(int(x[1]) for x in t)


def test_hand_camera_needs_its_insert_and_the_other_way_round():
    e = []; V._plano_rules(_ep([_beat("toon_qtdrop")]), e); assert e and "plano" in e[0]
    e = []; V._plano_rules(_ep([_beat("toon_park", insert="plano")]), e); assert e and "no tiene la pieza" in e[0]
    e = []; V._plano_rules(_ep([_beat("toon_qtdrop", insert="plano")]), e); assert not e


def test_without_captions_a_hand_shot_needs_a_headline():
    e = []; V._plano_rules(_ep([_beat("toon_qtdrop", insert="plano")], captions_style="none"), e); assert e
    e = []; V._plano_rules(_ep([_beat("toon_qtdrop", insert="plano", head="YOU DROP")], captions_style="none"), e); assert not e


def test_what_the_actors_do_step_by_step_counts_as_seen():
    assert {"panic", "look"} <= set(V._set_poses("toon_qtdrop")) and "kick" in V._set_poses("toon_ghkick") and "walk" in V._set_poses("toon_qtwalk")
    assert V._hero_poses("toon_qtdrop") == ["panic", "look"]


def test_marks_fall_on_their_word():
    sc = {"id": "s1", "narration": "That night, the bed hits the wall. Then the floor. Then the ceiling.", "visual": {"kind": "info", "bg": "toon_ghbang", "beats": [_beat("toon_ghbang", insert="plano", marks=["wall", "floor", "ceiling"])]}}
    ws = [{"w": w, "s": 30 * i, "e": 30 * i + 20} for i, w in enumerate(V.words(sc["narration"]))]
    b = timeline.resolve_beats(copy.deepcopy(sc), ws, 0, 30)["beats"][0]
    want = [i for i, w in enumerate(V.words(sc["narration"])) if V._norm(w) in ("wall", "floor", "ceiling")]
    assert b["marks_at"] == [pytest.approx(i - 0.04, abs=0.002) for i in want]
    assert V.mark_indices(sc["narration"], sc["visual"]["beats"]) == [want]
    assert V.mark_indices(sc["narration"], [_beat("x", marks=["roof"])]) == [[None]]


def test_marks_are_read_the_same_in_both_sides():
    ts = (SRC / "Beat.ts").read_text(encoding="utf-8"); assert r"/^m(\d)([+-][\d.]+)?$/" in ts and "0.4 + 1.1 * +m[1]" in ts   # sin voz, los mismos segundos
    assert P.timed({"a": "m1+0.2", "b": ["m0", 3, "x"], "c": {"d": "m2-0.1"}}, [1.0, 2.0, 3.0]) == {"a": 2.2, "b": [1.0, 3, "x"], "c": {"d": pytest.approx(2.9)}}
    assert P.timed("m1", None) == pytest.approx(1.5)


@pytest.mark.parametrize("name", HAND)
def test_every_hand_place_sounds_and_every_sound_exists(name):
    for c in P.beat_cues({"marks_at": [0.6, 1.4, 2.2]}, "toon_" + name, 3.2):
        assert c[0] in P.HIT or c[0] in P.LOOP, c; assert c[1] >= 0 and 0 < c[2] <= 0.8, c


def test_who_digs_sounds_when_the_spade_goes_in():
    out = P._actors([["actor", 0, 0, 0, {"who": "dad", "pose": "use", "prop": "spade", "ph": 0.5}]], 3.0, []); hits = [t for n, t, *_ in out if n == "crunch"]
    assert hits and hits[0] == pytest.approx((P.DIG_IN - 0.5 + 1) * P.DIG_S, abs=0.002) and hits[1] - hits[0] == pytest.approx(P.DIG_S, abs=0.002)
    tools = (SRC / "Tools.ts").read_text(encoding="utf-8"); assert re.search(r"spade: \{ T: 1\.25", tools)
    assert "BEAT.bt * rate + (o.ph ?? 0) * 1.25" in (SRC / "KitSets.ts").read_text(encoding="utf-8")


def test_things_placed_by_hand_stay_where_they_are():
    """El parquímetro y él salían fuera de cuadro: la norma que aparta lo que tapa un cartel los corría hacia los lados."""
    k = (SRC / "KitSets.ts").read_text(encoding="utf-8"); assert "sight = !byHand && !fixed" in k and "tuck = !byHand &&" in k and "pull = !byHand &&" in k and "if (!byHand && has(\"tight_frame\")" in k
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); assert 'has("clay_depth") && !k.focus?.userData.plano' in t and "if (!(insert && focusO?.userData.plano)) for (const o of camBlockers" in t


def test_end_hold_only_without_loop():
    ep = {"end_hold": 1.0}; assert ep   # la imagen final, un rato más
    sc = _ep([_beat("toon_qtdrop", insert="plano")]); timed = [(i * 0.4, i * 0.4 + 0.3, w) for i, w in enumerate(V.words(sc["scenes"][0]["narration"]))]
    a = timeline.build(copy.deepcopy(sc), timed)["duration_s"]; b = timeline.build({**copy.deepcopy(sc), "end_hold": 1.0}, timed)["duration_s"]; c = timeline.build({**copy.deepcopy(sc), "end_hold": 1.0, "loop": True}, timed)["duration_s"]
    assert b - a == pytest.approx(1.0, abs=0.04) and c == pytest.approx(a, abs=0.04)


def test_the_ghost_is_in_every_list():
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); assert '  margaret: { h:' in t and '  margaret: { fur:' in t
    assert "margaret" in V.CAST_NEW and "margaret" in V.FAMILY_WHO and '"margaret"' in (SRC / "InfoScene.tsx").read_text(encoding="utf-8") and '"margaret"' in (SRC / "Comedy.tsx").read_text(encoding="utf-8")


def test_una_cosa_del_sitio_habla_con_su_voz(monkeypatch):
    """El canguro da la noticia con su voz (`"piece": true` en channel.json); si no sale en esa escena, no puede hablar."""
    ch = {"humor": {"voice": "Achird", "family": {"roo": {"voice": "Zubenelgenubi", "piece": True}, "dog": {"name": "Biscuit"}}}}
    monkeypatch.setattr(V, "_kit_place", lambda bg: [["kangaroo", 0, 0, 0, {"voice": "roo"}]] if bg == "toon_oz" else [["plano", 0, 0, 0, {}]])
    def ep(bg, who="roo"):
        return {"format": "humor", "episode_id": "2026-12-27-x", "scenes": [{"id": "s1", "narration": "Mate, didn't you hear? You dig.", "says": [{"who": who, "text": "Mate, didn't you hear?"}],
                "visual": {"beats": [{"bg": bg, "on": "Mate"}]}}]}
    def errores(e):
        out = []; V._says_rules(e, out, ch); return out
    assert errores(ep("toon_oz")) == []
    assert any("tiene que salir en la escena" in x for x in errores(ep("toon_street")))
    assert any("solo hablan con su voz" in x for x in errores(ep("toon_oz", "dog")))
