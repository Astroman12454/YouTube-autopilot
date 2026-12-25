"""El sonido de los vídeos de humor (25-12-2026, Luis: «mejorar la parte de audio, música, sonidos y todo eso»): ambiente de cada sitio, música que sigue la historia, golpes de orquesta, voz y mezcla."""
import inspect
import json
import shutil

import numpy as np
import pytest

from cutaway.engine import ambience as A
from cutaway.engine import comedy_music as C
from cutaway.engine import mixdown as MX
from cutaway.engine import run, score, sfx
from cutaway.engine import validate as V

SR = MX.SR
ff = pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")
PL = [p["name"] for p in json.loads(A.PLACES.read_text(encoding="utf-8"))["places"]]


def _scene(i, sec, beats, words=(), turns=(), fps=30):
    return {"start": int(i * fps), "frames": int(sec * fps), "visual": {"kind": "info", "bg": beats[0].get("bg", ""), "beats": beats}, "words": [{"w": w, "s": int((i + a) * fps), "e": int((i + z) * fps)} for w, a, z in words], "turns": list(turns)}


def _bg(kind):   # un sitio del kit de ese tipo
    return next(f"toon_{n}_day" for n in PL if A.kind_of(f"toon_{n}_day")[0] == kind and "close" not in A._places()[n][0])


@ff
def test_cada_sitio_tiene_su_ambiente_y_sus_sonidos_existen():
    kinds = {A.kind_of(f"toon_{n}_day")[0] for n in PL}; assert len(kinds) > 25 and kinds <= {*A.R, "?in", "?out"}
    assert sum(A.kind_of(f"toon_{n}_day")[0][0] == "?" for n in PL) < 0.25 * len(PL)
    r = np.random.default_rng(1)
    for beds, spots, *eco in [*A.R.values(), *A.NIGHT.values()]:
        assert all(A._bed(n, SR, 1) is not None for n, _ in beds), beds
        assert all(A._made(m, r) is not None or A._file(m) is not None for names, *_ in spots for m in names), spots
        assert not eco or eco[0] == "none" or eco[0] in MX.ECHO
    note = (A.DIR.parent / "NOTICE.md").read_text(encoding="utf-8")
    for f in A.DIR.glob("*.ogg"):
        n = f.stem; assert f"amb/{n} " in note or f" {n} " in note or f"`{n}`" in note, n   # de dónde sale cada uno
    assert {f.stem for f in A.DIR.glob("*.ogg")} <= A.used()


def test_sitios_conocidos():
    for bg, k in (("toon_kitchen", "kitchen"), ("toon_office_day", "office")): assert A.kind_of(bg)[0] == k
    assert A.kind_of("toon_airport_day")[0] == "airfield" and A.kind_of("toon_bunker_day")[0] != "space"


def test_ni_el_salon_ni_la_oficina_suenan_a_viento():
    L = sfx.scene_layers(_scene(0, 3, [{"bg": _bg("home"), "at": 0}])); assert not any(b[0] == "wind" for b in L["beds"])


def test_un_plano_de_detalle_suena_como_su_sitio():
    unknown = next(f"toon_{n}_day" for n in PL if A.kind_of(f"toon_{n}_day")[0] == "?in"); bar = _bg("eatery")
    r = A._runs([_scene(0, 6, [{"bg": bar, "at": 0}, {"bg": unknown, "at": 2}, {"bg": bar, "at": 4}])], 30, 6.0); assert [q["key"][0] for q in r] == ["eatery"] and r[0]["t1"] == 6.0
    assert A._runs([_scene(0, 6, [{"bg": unknown, "at": 0}, {"bg": bar, "at": 2}])], 30, 6.0)[0]["key"][0] == "eatery"


@ff
def test_el_ambiente_va_muy_por_debajo_de_la_voz():
    for k in ("home", "store", "city", "office", "stadium"):
        x = A.build([_scene(0, 5, [{"bg": _bg(k), "at": 0, "time_of_day": "day"}])], 30, 5.0); h = 20 * np.log10(np.median(MX.level(MX.band(x, 420, 9000), 0.05, 0.2))); assert -62 < h < -33, (k, h)
    assert not A.build([_scene(0, 3, [{"bg": _bg("store"), "at": 0, "ambience": False}])], 30, 3.0).any()


def test_la_musica_cambia_con_la_escena_y_vuelve():
    bar, street = _bg("eatery"), _bg("suburb"); say = lambda t: [(w, k * 0.3, k * 0.3 + 0.25) for k, w in enumerate(t.split())]
    S = [_scene(0, 8, [{"bg": street}], say("You buy a dog.")), _scene(8, 7, [{"bg": bar}], say("Now everybody is dancing and you dance too.")), _scene(15, 3, [{"bg": street}], say("A ghost.")), _scene(18, 9, [{"bg": street}], say("You go home."))]
    p = score.plan(S, 30, 27.0, "patitas"); assert [n for *_, n in p] == ["patitas", "disco", "patitas"] and p[0][0] == 0 and p[-1][1] == 27.0 and all(a[1] == b[0] for a, b in zip(p, p[1:]))   # la de 3 s no llega para cambiar de música
    S[3]["visual"]["tune"] = "duelo"; assert score.plan(S, 30, 27.0, "patitas")[-1][2] == "duelo"


def test_los_golpes_ni_se_pisan_ni_tapan_el_arranque():
    bg = _bg("home"); B = [{"bg": bg, "at": k, "stamp": "DENIED"} for k in range(12)]; g = score.stings([_scene(0, 12, B)], 30, 12.0, loop=True)
    assert g and g[0][0] >= 1.5 and all(b[0] - a[0] >= score.GAP_S for a, b in zip(g, g[1:]))
    assert score.stings([_scene(0, 8, [{"bg": bg, "at": 0}, {"bg": bg, "at": 3, "sting": "arpa"}])], 30, 8.0, loop=True) == [(3.05, "arpa")]
    assert score.stings([_scene(0, 8, [{"bg": bg, "at": 0}, {"bg": bg, "at": 3, "stamp": "DENIED", "sting": False}])], 30, 8.0, loop=True) == []
    assert score.stings([_scene(0, 8, [{"bg": bg, "at": 0}])], 30, 8.0)[-1][1] == "boton"
    if shutil.which("ffmpeg"): assert all(score.sting(n) is not None for n in score.NAMES)


@ff
def test_la_musica_se_para_en_el_golpe_y_en_el_silencio():
    bg = _bg("home"); S = [_scene(0, 12, [{"bg": bg, "at": 0}, {"bg": bg, "at": 8, "head": "SILENCE."}])]; x, info = score.build(S, 30, 12.0, "patitas", loop=True)
    rms = lambda a, z: float(np.sqrt(np.mean(x[int(a * SR):int(z * SR)] ** 2))); assert len(x) == 12 * SR and np.isfinite(x).all() and rms(9, 11.5) < 0.02 * rms(3, 7) and info["tunes"][0][1] == "patitas"


def test_solo_el_personaje_lleva_eco():
    S = [_scene(0, 6, [{"bg": _bg("church")}], [("He", 0, .2), ("says", .3, .5), ('"Hello', 1, 1.4), ('there."', 1.5, 2), ("And", 3, 3.2), ("leaves.", 3.3, 3.6), ("Bye.", 5, 5.5)], [{"who": "main", "from": 0}, {"who": "cop", "from": 145}])]
    assert [(round(a, 1), round(z, 1)) for a, z in MX.spoken(S, 30)] == [(1.0, 2.0), (5.0, 5.5)] and list(MX.places(S, 30)) == ["church"]


def test_por_telefono_solo_si_no_sale_en_el_plano():
    mas = lambda *w: [{"type": "mascot", "who": x, "pose": "phone"} for x in w]; bg = _bg("home"); T = [{"who": "main", "from": 0}, {"who": "mom", "from": 60}]
    assert [q[2] for q in MX.far_voices([_scene(0, 5, [{"bg": bg, "at": 0, "graphic": mas("earl"), "call": "MOM"}], (), T)], 30)] == ["phone"]
    assert not MX.far_voices([_scene(0, 5, [{"bg": bg, "at": 0, "graphic": mas("earl", "mom"), "call": "MOM"}], (), T)], 30)


def test_un_golpe_grave_se_oye_en_un_altavoz_pequeno():
    t = np.arange(SR) / SR; x = np.stack([0.5 * np.sin(2 * np.pi * 62 * t) * np.exp(-5 * t)] * 2, 1); heard = lambda y: float(np.sqrt(np.mean(MX.band(y, 300, 9000) ** 2))); assert heard(MX.small_speaker(x)) > 8 * heard(x)


@ff
def test_la_mezcla_acaba_en_su_volumen_y_sin_saturar(tmp_path):
    import wave
    def save(p, x):
        with wave.open(str(p), "wb") as w: w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        return p
    t = np.arange(8 * SR) / SR; talk = (np.sin(2 * np.pi * 0.35 * t) > -0.3) * (0.6 + 0.4 * np.sin(2 * np.pi * 4 * t)); v = 0.3 * talk * sum(np.sin(2 * np.pi * 140 * k * t) / k for k in range(1, 30)); r = np.random.default_rng(3)
    sfx_x = np.zeros((8 * SR, 1)); sfx_x[3 * SR:3 * SR + SR // 3, 0] = r.standard_normal(SR // 3) * 0.4; st = {}
    S = [_scene(0.25, 7.75, [{"bg": _bg("store"), "at": 0}], [("Hi.", 0, 7)])]; info = MX.build(save(tmp_path / "v.wav", v[: 7 * SR, None]), save(tmp_path / "m.wav", C.build(8.0, "patitas")), save(tmp_path / "s.wav", sfx_x), 8.0, 0.25, S, 30, -27, tmp_path / "mix.wav", stems=st)
    x = MX.read(tmp_path / "mix.wav"); assert abs(info["master_lufs"] + 14) < 0.7 and np.abs(x).max() <= 10 ** (-1.4 / 20) and len(x) == 8 * SR
    env = MX.level(st["voice"]); on = env > 0.18 * np.percentile(env, 90); m = MX.level(st["music"]); assert m[on].mean() < 0.85 * m[~on].mean()   # la música vuelve en las pausas


def test_ninguna_palabra_queda_tapada():
    t = np.arange(3 * SR) / SR; tone = lambda a, z, lv: np.stack([((t >= a) & (t < z)) * lv * np.sin(2 * np.pi * 700 * t)] * 2, 1); V = tone(0.5, 1, 0.2) + tone(1.5, 2, 0.2); rest = tone(0.5, 1, 0.01) + tone(1.5, 2, 0.19)
    S = [_scene(0, 3, [{"bg": _bg("home")}], [("quiet", 0.5, 1), ("covered", 1.5, 2)])]; g, info = MX.protect(V, rest, S, 30); assert info == {"words": 2, "covered": 1, "worst_db": pytest.approx(0.4, abs=0.2)} and g[75] == pytest.approx(1, abs=0.01) and g[180] < 0.5
    assert MX.protect(V, rest * MX.stretch(g, len(t)), S, 30)[1]["worst_db"] > MX.CLEAR - 1.5


def test_la_mezcla_nueva_es_solo_del_humor_y_va_despues_del_pitido():
    s = inspect.getsource(run); assert s.index("bleep.apply(") < s.index("mixdown.build(") and 'ep.get("format") == "humor" and ep.get("mix_v2") is not False' in s
    assert "mixdown_failed" in s and "score_failed" in s and '(out / "mix.wav").unlink' in s   # si falla, el vídeo sale con la mezcla de siempre; y la mezcla suelta no se guarda


@ff
def test_sin_voz_tambien_mezcla(tmp_path):
    import wave
    with wave.open(str(tmp_path / "v.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(b"\0" * SR * 6)
    m = C.write(4.0, tmp_path / "m.wav", "patitas"); info = MX.build(tmp_path / "v.wav", m, None, 3.1, 0.25, [_scene(0, 3.1, [{"bg": _bg("store")}])], 30, -27, tmp_path / "mix.wav"); x = MX.read(tmp_path / "mix.wav"); assert np.isfinite(x).all() and np.abs(x).max() > 0.05 and info["clear"]["words"] == 0


def test_el_guion_no_puede_pedir_lo_que_no_existe():
    s = inspect.getsource(V); assert "score.NAMES" in s and set(C.THEMED) < set(C.tunes()) and len(C.tunes()) == 18 and C.pick("a") not in C.THEMED
    assert all(-19 < t["lufs"] < -15 for t in C.tunes().values())
