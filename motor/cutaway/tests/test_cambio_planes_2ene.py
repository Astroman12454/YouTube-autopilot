"""«Cambio de planes» (2-1-2027, el tercer vídeo que mandó Luis): la caja XXL en la cola del súper y el padre de ella. Piezas, las tres caras de dientes apretados, los ojos y la cámara a mano, dos voces a la vez y la música
que se para a mitad de un plano."""
import json
import re
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import acting, dialogue as D, ensayo, piece_sounds, run, score, validate

from .test_grupos_25dic import _node, needs_node

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
KINDS = ("checkout_belt", "xxl_box", "store_top", "date_porch", "doorway_in", "dad_wall", "hand_crush", "date_roses", "sore_hand")


def _src(f):
    return (SRC / f).read_text(encoding="utf-8")


def test_pieces_and_hand_props_registered_once():
    kit = _src("KitSets.ts")
    for k in KINDS:
        assert len(re.findall(rf"^  {k}\(A, k", kit, re.M)) == 1, k
    for p in ("wine_bottle", "date_roses"):
        assert f"{p}: t(" in _src("HandThings.ts") and f'"{p}"' in _src("Toon3D.tsx"), p


def test_clenched_teeth_moods():
    """La sonrisa del que te quiere matar, la falsa del que suda y el que se aguanta el dolor: los dientes se ven también al hablar, y solo el furioso lleva la vena."""
    eyes, mouth, act = _src("ClayEyes.ts"), _src("ClaySpeech.ts"), _src("Acting.ts")
    for m in ("grin", "fake", "pain"):
        assert m in validate.MOODS and f"{m}:" in eyes[eyes.index("const BROW"):] and f'"{m}"' in act and f"{m}:" in _src("Attitudes.ts"), m
    assert 'mood === "grin" || mood === "fake" || mood === "pain") && !BY_GESTURE' in mouth and "function clenched(" in mouth
    assert 'const blink = mood === "grin" || mood === "pain" ? 0' in eyes, "el que te clava la mirada no parpadea"
    assert 'mood === "angry" || mood === "grin") {' in act and '"angry" || mood === "fake"' not in act


def test_eyes_and_camera_by_hand():
    a, k, t = _src("Attitudes.ts"), _src("KitSets.ts"), _src("Toon3D.tsx")
    assert "EYES_BY_HAND[p.eyes]" in a and all(f"{e}:" in a[a.index("EYES_BY_HAND"):][:400] for e in ("smile", "shut", "tight", "wink", "wide"))
    assert "o.roll ?? 0" in k and "c.rotateZ(focusO.userData.roll as number)" in t


def _ep(**q):
    return {"format": "humor", "scenes": [{"id": "s01", "narration": "Change of plans. What plan? Nothing! Ow.", "says": [{"who": "herdad", "text": "Change of plans."}, {"who": "girlfriend", "text": "What plan?"}, {"who": "herdad", "text": "Nothing!", **q}]}]}


def test_two_voices_at_once_take_their_own_turn():
    r = run.speaker_runs(_ep(**{"with": "main"})); assert [w for w, _ in r] == ["herdad", "girlfriend", "herdad", "main"] and D.choir(r[2]) == "main" and D.choir(r[0]) is None
    T = D.takes(r); assert T == {"herdad": [0, 2], "girlfriend": [1], "main": [2, 3]}, "la otra voz también graba la frase"
    assert " ".join(p["narration"] for _, ps in r for p in ps) == _ep()["scenes"][0]["narration"]
    assert run.voice_key(_ep(**{"with": "main"})) != run.voice_key(_ep())


def _tone(f, s, a=0.4):
    t = np.arange(int(D.SR * s)) / D.SR; return (a * np.sin(2 * np.pi * f * t) * np.minimum(1, np.minimum(t, s - t) / 0.01)).astype(np.float32)


def test_together_sounds_like_both():
    gap = np.zeros(int(0.3 * D.SR), np.float32); x, y = np.concatenate([gap, _tone(220, 0.5), gap]), np.concatenate([gap, gap, _tone(440, 0.6, 0.05), gap]); z = D.together(x, y)
    assert 0.55 < len(z) / D.SR < 0.8 and np.abs(z).max() <= 0.95
    f = np.abs(np.fft.rfft(z)); q = np.fft.rfftfreq(len(z), 1 / D.SR); a, b = (f[(q > h - 9) & (q < h + 9)].max() for h in (220, 440))
    assert 0.4 < a / b < 2.5, "igual de fuertes las dos"


def test_one_take_per_voice_records_the_choir(tmp_path):
    runs = run.speaker_runs(_ep(**{"with": "main"})); asked = {}; gap = np.zeros(int(0.9 * D.SR), np.float32)

    class Log:
        def log(self, *a, **k): pass

    def say(who, lines, wav):
        asked[who] = lines; x, t = [gap], 0.9; times = []
        for s in lines:
            n = len(s.split()); d = 0.3 * n; x += [_tone({"herdad": 150, "main": 400}.get(who, 300), d), gap]; times += [(t + 0.3 * i, t + 0.3 * (i + 1) - 0.01, w) for i, w in enumerate(s.split())]; t += d + 0.9
        D.write(wav, np.concatenate(x)); say.t[wav.name] = times; return wav, "gemini-x"
    say.t = {}
    parts, _ = D.one_take_per_voice(runs, tmp_path / "v.wav", say, lambda ws, wav: (say.t[wav.name], 1.0), str.split, Log())
    assert asked["herdad"] == ["Change of plans.", "Nothing!"] and asked["main"] == ["Nothing!", "Ow."] and len(parts) == 4
    z = D.read(parts[2]); f = np.abs(np.fft.rfft(z)); q = np.fft.rfftfreq(len(z), 1 / D.SR); assert all(f[(q > h - 15) & (q < h + 15)].max() > 0.3 * f.max() for h in (150, 400)), "se oyen los dos"


def test_chorus_rules():
    ch = {"humor": {"voice": "Achird", "family": {"herdad": {"voice": "Orus", "piece": True}, "girlfriend": {"voice": "Aoede"}}}}
    def errs(**q):
        e: list[str] = []; ep = _ep(**q); ep["scenes"][0]["visual"] = {"beats": []}; validate._says_rules(ep, e, ch); return [x for x in e if "a coro" in x]
    assert errs(**{"with": "main"}) == [] and errs(**{"with": "herdad"}) and errs(**{"with": "nobody"})


def test_music_stops_when_he_opens_his_eyes():
    sc = [{"start": 30, "frames": 90, "visual": {"beats": [{"at": 0.5, "music": "stop", "music_at": 1.0}]}}]
    assert score.stops(sc, 30, 20) == [2.5] and score.quiet(sc, 30, 20)[0][0] == pytest.approx(3.0)
    sc[0]["visual"]["beats"][0].pop("music_at"); assert score.stops(sc, 30, 20) == [1.66]


def test_breath_before_a_marked_word():
    """«Change of plans… champ»: la voz se calla antes de la palabra marcada sin cambiar de plano."""
    b = {"bg": "toon_veam", "insert": "plano", "graphic": [], "on": "Change", "marks": ["champ"], "breath": [0.55]}; text = "Change of plans... champ. What plan?"
    ep = {"format": "humor", "scenes": [{"id": "s01", "narration": text, "visual": {"kind": "info", "beats": [b, {"bg": "toon_veao", "insert": "plano", "graphic": [], "on": "What", "pause": 0.3}]}}]}
    assert acting.plan(ep) == [(3, 0.55, 1.0), (4, 0.3, 1.0)] and acting.needed(ep)
    def errs(**k):
        e: list[str] = []; validate._info({"kind": "info", "beats": [{**b, **k}]}, text, "x", e); return [q for q in e if "breath" in q]
    assert errs() == [] and errs(breath=[2]) and errs(breath=[0.2, 0.2]) and errs(breath=0.3)


def test_acted_dialogue_keeps_its_own_pace(monkeypatch, tmp_path):
    """Sin narrador, la voz no se acelera: las pausas son el chiste."""
    seen = []

    class Stop(Exception): pass

    def tighten(raw, n, dest, log, wps, keep, most, least, natural):
        seen.append(most); raise Stop
    monkeypatch.setattr(run, "tighten", tighten)
    for k in ({}, {"own_pace": True}):
        with pytest.raises(Stop):
            run.polish({"format": "humor", "scenes": [{"id": "s01", "narration": "Yes, sir."}], **k}, tmp_path / "v.wav", "gemini-x", tmp_path, "auto", None)
    assert seen == [run.HUMOR_MAX_TEMPO, 1.0]


def test_sounds_exist():
    o = {"slam": 0, "run": 0.5, "knock": [0.4, 0.8], "open": [[0, 0], [0.0, 1.8]]}
    for k in KINDS:
        for c in piece_sounds.cues(k, o, 2.0):
            assert c[0] in (piece_sounds.LOOP if len(c) > 3 else piece_sounds.HIT), (k, c)
    assert [c[1] for c in piece_sounds.cues("date_porch", o, 2.0) if c[0] == "knock"] == [0.4, 0.8]
    assert {c[0] for c in piece_sounds.cues("onoma_pop", {"t": "CRUNCH!", "at": 0.3}, 2.0)} >= {"crunch"}


def test_the_episode():
    f = ROOT / "episodes" / "2027-01-05-change-of-plans-01-en.json"
    if not f.exists():
        pytest.skip("solo en el canal de Earl")
    ep = json.loads(f.read_text(encoding="utf-8")); beats = [b for s in ep["scenes"] for b in s["visual"]["beats"]]
    assert len(beats) == 17 and not ep.get("prueba") and not ep.get("nets") and any(q.get("with") for s in ep["scenes"] for q in s["says"])


@needs_node
def test_a_head_inside_a_door_is_reported():
    """La hoja que se abre cruzaba a quien esperaba pegado a ella: cinco fotogramas con su cara a través de la puerta cerrada, y en la hoja de planos no se veía."""
    d = _node("""const {EA} = MOD, cam = new THREE.PerspectiveCamera(30, 9 / 16, .1, 50); cam.position.set(0, 1.4, 4); cam.lookAt(0, 1.4, 0); cam.updateMatrixWorld(true);
      const make = (dz, side = 0) => { const s = new THREE.Scene(), a = new THREE.Group(), h = new THREE.Group(); h.userData.head = true; h.position.y = 1.2; a.add(h); s.add(a); const q = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, .07), new THREE.MeshBasicMaterial()); q.name = "door"; q.position.set(side, 1.05, dz); s.add(q); s.updateMatrixWorld(true); return EA.inHead(s, [{ n: "her", root: a }], [a], cam) ?? null; };
      console.log(JSON.stringify([make(.08), make(-.1), make(.5), make(-.6), make(.05, .9)]));""", ' export * as EA from "./EnsayoAir";')
    assert d[0][0][:2] == ["her", "door"] and d[1][0][:2] == ["her", "door"] and d[2:] == [None, None, None], d
    rows = [{"id": "s2|0", "f": 304, "cabeza": [["girlfriend#9", "date_porch", 0.052]]}]; assert ensayo.loose(rows)["cabeza"] == [(304, "girlfriend", "date_porch", 0.052)]
    ts = (SRC / "Ensayo.ts").read_text(encoding="utf-8"); assert "cabeza: quick ? inHead(" in ts and "CABEZAS METIDAS EN ALGO" in (ROOT / "cutaway/engine/ensayo.py").read_text(encoding="utf-8")
