"""B10 (20-12-2026): comparación en cifras de nuestros vídeos con las fichas de virales."""
import json

from cutaway.engine import viral_gap as vg


def _ficha(n, each, words, shot="medium", camera="static"):
    return {"duration_s": n * each, "shots": [{"t0": i * each, "t1": (i + 1) * each, "shot": shot, "camera": camera, "words": words} for i in range(n)]}


def _ep(beats, words, cam="whip"):
    return {"format": "humor", "episode_id": "x", "scenes": [{"narration": " ".join(["w"] * words), "visual": {"beats": [{"cam": cam} if cam else {} for _ in range(beats)]}}]}


def test_ficha_and_episode_are_measured_the_same_way():
    st = vg.ficha_stats(_ficha(10, 3.0, 6))
    assert st["duration_s"] == 30 and st["wps"] == 2.0 and st["shot_s"] == 3.0 and st["static"] == 1.0 and st["close"] == 0.0
    assert vg.ficha_stats(_ficha(4, 2.0, 0, shot="close-up", camera="pan left"))["close"] == 1.0
    assert vg.ficha_stats({"shots": []}) is None
    me = vg.episode_stats(_ep(10, 60), wps=3.0)
    assert me["duration_s"] == 20 and me["shot_s"] == 2.0 and me["static"] == 0.0
    ep = _ep(4, 40, cam=None)
    ep["scenes"][0]["visual"]["beats"][0].update(stage="wedding:detail")
    ep["scenes"][0]["visual"]["beats"][1].update(insert={"x": 1})
    assert vg.episode_stats(ep, 3.0)["close"] == 0.5 and vg.episode_stats(ep, 3.0)["static"] == 1.0


def test_gaps_split_families_and_point_at_the_biggest_difference(tmp_path):
    v, e = tmp_path / "v", tmp_path / "e"
    v.mkdir(); e.mkdir()
    for i in range(3):   # contadas: 60 s, 2 palabras/s, planos de 3 s, cámara quieta
        (v / f"c{i}.json").write_text(json.dumps(_ficha(20, 3.0, 6)))
        (v / f"m{i}.json").write_text(json.dumps(_ficha(10, 2.0, 0, shot="close")))   # mudas
    (v / "rota.json").write_text("{")
    for i in range(4):
        (e / f"2026-12-1{i}-a-01-en.json").write_text(json.dumps(_ep(10, 60)))
    (e / "2026-12-19-prueba-01-en.json").write_text(json.dumps({**_ep(3, 900), "prueba": True}))      # no cuentan
    (e / "2026-12-19-recreacion-01-en.json").write_text(json.dumps({**_ep(3, 900), "viral_ref": "x"}))
    g = vg.gaps(12, v, e, wps=3.0)
    assert g["ours"]["duration_s"] == 20
    assert g["families"]["contadas"]["n"] == 3 and g["families"]["mudas"]["n"] == 3
    a, b, r = g["families"]["contadas"]["table"]["duration_s"]
    assert (a, b) == (20, 60) and abs(r - 1 / 3) < 1e-9
    assert g["families"]["contadas"]["table"]["static"] == (0.0, 1.0, -1.0)
    assert g["top"]["contadas"] in ("duration_s", "static") and g["top"]["mudas"] == "wps"


def test_report_runs_on_the_real_fichas():
    txt = vg.report(6)
    assert "nosotros" in txt or "Sin fichas" in txt
