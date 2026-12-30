"""Cambiar una frase sin grabar toda la voz (29-12-2026, engine/patch_voice.py): solo se graba lo nuevo y lo demás se corre un número entero de fotogramas."""
import copy
import json
from pathlib import Path

import pytest

np = pytest.importorskip("numpy")
from cutaway.engine import patch_voice as V, pauses  # noqa: E402

SR = 24000


def says(lines, start=0.2, level=0.3, hz=220, gap=0.41):
    """Una «voz» de tonos: cada palabra, 0,2 s; entre palabras, 0,07; entre frases, `gap`. Devuelve (audio, tiempos, palabras por frase)."""
    T, t = [], start
    for l in lines:
        for w in l.split():
            T.append((round(t, 4), round(t + 0.2, 4), w)); t += 0.27
        t += gap - 0.07
    y = np.zeros(int((T[-1][1] + 0.4) * SR), np.float32)
    for k, (a, b, _) in enumerate(T):
        i, j = int(a * SR), int(b * SR); n = np.arange(j - i) / SR; y[i:j] = level * np.sin(2 * np.pi * (hz + 7 * k) * n) * np.minimum(1, np.minimum(n, n[::-1]) / 0.01)
    return y, T, [len(l.split()) for l in lines]


LINES = ["you walk in late", "the cat is driving", "nobody says a word", "so you buckle up"]


def ep(lines):
    return {"episode_id": "e", "format": "humor", "scenes": [{"id": f"s{i + 1}", "narration": l} for i, l in enumerate(lines)]}


def setup(tmp_path, new, level=0.3):
    y, T, C = says(LINES); w = tmp_path / "voz.wav"; pauses.write(w, y, SR); was = {"engine": "g", "tempo": 1.0, "timed": T, "scenes": [{"id": s["id"], "key": V.key(s), "words": n} for s, n in zip(ep(LINES)["scenes"], C)]}; asked = []
    def record(sub, tempo):
        L = [s["narration"] for s in sub["scenes"]]; asked.append((L, tempo)); z, Tz, _ = says(L, level=level, hz=500); f = tmp_path / "n.wav"; pauses.write(f, z, SR); return f, Tz, "g"
    return y, T, asked, V.mend(ep(new), was, w, tmp_path, record)


def test_solo_se_graba_la_frase_nueva_y_lo_demas_cae_en_el_mismo_punto_de_su_fotograma(tmp_path):
    y, T, asked, r = setup(tmp_path, [LINES[0], "the cat is absolutely driving this car", LINES[2], LINES[3]])
    assert asked == [(["the cat is absolutely driving this car"], 1.0)] and r["kept"] == {0: 0, 2: 2, 3: 3}
    v, sr = pauses.read(r["wav"]); W = r["timed"]; assert sr == SR and [w for _, _, w in W] == "you walk in late the cat is absolutely driving this car nobody says a word so you buckle up".split()
    assert W[:4] == [(pytest.approx(t[0]), pytest.approx(t[1]), t[2]) for t in T[:4]]
    move = [(a - b) * 30 for (a, _, _), (b, _, _) in zip(W[11:], T[8:])]; assert len({round(m, 4) for m in move}) == 1 and abs(move[0] - round(move[0])) < 1e-6 and move[0] > 0   # entero, y el mismo para todas
    a, b = int(round(T[8][0] * SR)), int(round(W[11][0] * SR)); n = int(1.5 * SR); assert np.abs(v[b:b + n] - y[a:a + n]).max() < 2e-3   # la misma grabación, muestra a muestra
    gaps = [W[i + 1][0] - W[i][1] for i in range(len(W) - 1)]; assert 0.3 < gaps[3] < 0.5 and 0.3 < gaps[10] < 0.5   # las pausas de siempre a los dos lados


def test_la_frase_nueva_suena_igual_de_fuerte(tmp_path):
    y, T, _, r = setup(tmp_path, [LINES[0], "a dog", LINES[2], LINES[3]], level=0.17); v, _ = pauses.read(r["wav"]); W = r["timed"]
    part = lambda i, j: V._loud(v[int(W[i][0] * SR):int(W[j][1] * SR)], SR); assert part(4, 5) == pytest.approx(part(0, 3), rel=0.12)


def test_quitar_una_frase_o_cambiar_la_primera_y_la_ultima(tmp_path):
    y, T, asked, r = setup(tmp_path, [LINES[0], LINES[2], LINES[3]]); assert not asked and len(r["timed"]) == 12 and abs(((r["timed"][4][0] - T[8][0]) * 30) % 1) < 1e-6 or abs(((r["timed"][4][0] - T[8][0]) * 30) % 1 - 1) < 1e-6
    y, T, asked, r = setup(tmp_path, ["you walk in", LINES[1], LINES[2], "and you leave"]); W = r["timed"]; m = (W[3][0] - T[4][0]) * 30; assert asked[0][0] == ["you walk in", "and you leave"] and abs(m - round(m)) < 1e-6 and all(a < b for a, b, _ in W) and all(x[1] <= y_[0] + 1e-9 for x, y_ in zip(W, W[1:]))
    y, T, asked, r = setup(tmp_path, list(LINES)); assert not asked and r["wav"].name == "voz.wav"   # nada nuevo: la misma


def test_si_cambia_casi_todo_o_es_otra_voz_se_graba_entera(tmp_path):
    assert setup(tmp_path, ["one two three four", "five six seven eight", "nine ten eleven", LINES[3]])[3] is None
    y, T, C = says(LINES); w = tmp_path / "voz.wav"; pauses.write(w, y, SR); was = {"engine": "g", "timed": T, "scenes": [{"id": "x", "key": V.key(s), "words": n} for s, n in zip(ep(LINES)["scenes"], C)]}
    with pytest.raises(RuntimeError):
        V.mend(ep([LINES[0], "a dog", *LINES[2:]]), was, w, tmp_path, lambda sub, tempo: (w, [(0, 1, "a"), (1, 2, "dog")], "otra"))


def test_la_boca_de_lo_que_no_cambia_es_la_de_antes():
    old = {"fps": 30, "scenes": [{"start": 0, "frames": 60}, {"start": 60, "frames": 60}], "mouth": "a" * 60 + "b" * 60, "voiceLevel": [0.5] * 60 + [0.7] * 60, "accents": [[1.0, 0.5], [3.0, 0.9]]}
    new = {"fps": 30, "scenes": [{"start": 0, "frames": 70}, {"start": 70, "frames": 60}], "mouth": "x" * 130, "voiceLevel": [0.1] * 130, "accents": [[0.4, 0.2], [3.35, 0.8]]}
    assert V.restore(new, old, {1: 1}) == 1 and new["mouth"] == "x" * 70 + "b" * 60 and new["voiceLevel"][70:] == [0.7] * 60 and new["accents"] == [[0.4, 0.2], [3.333333, 0.9]]


def test_el_render_guarda_su_voz_y_la_usa_la_proxima_vez():
    run = (Path(__file__).resolve().parents[1] / "engine/run.py").read_text(encoding="utf-8")
    assert "patch_voice.keep(" in run and "patch_voice.mend(" in run and "patch_voice.restore(" in run and run.index("patch_voice.mend(") < run.index("synthesize(ep, out / \"voice_raw.wav\", voice_mode, log)")


def test_la_voz_de_reserva_no_se_queda():
    """Con la voz de reserva en el último render y cupo de la buena, no se remienda: se graba entera con la buena. Y al revés, si se pide la de reserva."""
    good = "gemini-3.8-flash-tts"
    assert V.same_voice(good, "gemini", good) and V.same_voice(good, "auto", good) and not V.same_voice("gemini-2.5-flash-preview-tts", "gemini", good) and not V.same_voice("kokoro", "auto", good) and V.same_voice("kokoro-82m", "kokoro", good) and not V.same_voice(good, "kokoro", good)


@pytest.mark.parametrize("start", [round(0.05 + 0.01 * k, 2) for k in range(10)])
def test_cambiar_una_frase_no_mueve_ni_un_fotograma_las_palabras_de_las_demas(tmp_path, start):
    """29-12-2026: los tiempos van de centésima en centésima y muchos caen justo a medio fotograma: al recolocarlos, unos subían y otros bajaban, y se volvía a dibujar la escena de al lado por nada."""
    from cutaway.engine import timeline
    y, T, C = says(LINES, start=start, gap=0.55); T = [(round(a, 2), round(b, 2), w) for a, b, w in T]; w = tmp_path / "voz.wav"; pauses.write(w, y, SR)
    full = lambda L: {**ep(L), "format": "", "scenes": [{**s, "visual": {}} for s in ep(L)["scenes"]]}
    rel = lambda e, timed: [[(q["w"], q["s"] - s["start"], q["e"] - s["start"]) for q in s["words"]] for s in timeline.build(e, timed, 30)["scenes"]]
    was = {"engine": "g", "tempo": 1.0, "timed": T, "scenes": [{"id": "x", "key": V.key(s), "words": n} for s, n in zip(ep(LINES)["scenes"], C)]}; before = rel(full(LINES), T)
    for k, line in enumerate(("the cat drives my car", "a very big dog is here now", "the cat is asleep again")):   # tres cambios seguidos, cada uno sobre el anterior
        new = [LINES[0], line, *LINES[2:]]; e = ep(new); r = V.mend(e, was, w, tmp_path, lambda sub, tempo: (_rec(tmp_path, sub), says([s["narration"] for s in sub["scenes"]])[1], "g")); now = rel(full(new), r["timed"])
        assert now[0] == before[0] and now[2:] == before[2:]
        out = tmp_path / f"v{k}"; out.mkdir(); V.keep(e, r["wav"], r["timed"], 0.25, "g", 1.0, out); was, w = json.loads((out / "voz.json").read_text()), out / "voz.wav"
        assert rel(full(new), [tuple(t) for t in was["timed"]]) == now   # y al volver a leerla del disco, lo mismo


def _rec(tmp_path, sub):
    p = tmp_path / "nueva.wav"; pauses.write(p, says([s["narration"] for s in sub["scenes"]])[0], SR); return p
