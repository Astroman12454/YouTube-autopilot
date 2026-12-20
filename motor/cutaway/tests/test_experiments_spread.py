"""B10 (20-12-2026): en YouTube casi todos los vídeos sacan las mismas ~1.000 visitas; el informe tiene que decir qué franja de
índice es ruido para que nadie retire o repita una opción por un 0,9 o un 1,1."""
from cutaway.engine import experiments


def _fake(vals):
    return lambda eps, lane: ([], {f"v{i}": {"youtube.views": v} for i, v in enumerate(vals)})


def test_flat_metric_is_flagged(monkeypatch):
    monkeypatch.setattr(experiments, "_sample", _fake([305, 836, 1014, 1019, 1032, 1033, 1039, 1075, 1214]))
    sp = experiments.spread("main")
    assert sp["n"] == 9 and sp["median"] == 1032
    assert sp["flat"] and 0.9 < sp["lo"] < 1 <= sp["hi"] < 1.1   # la mitad central cabe en ±15 %: no distingue


def test_spread_metric_is_not_flagged(monkeypatch):
    monkeypatch.setattr(experiments, "_sample", _fake([200, 600, 1000, 1500, 2600, 4000]))
    sp = experiments.spread("main")
    assert not sp["flat"] and sp["lo"] < 0.7 and sp["hi"] > 1.5


def test_too_few_videos_say_nothing(monkeypatch):
    monkeypatch.setattr(experiments, "_sample", _fake([900, 1000, 1100]))
    assert experiments.spread("main") is None


def test_report_shows_the_noise_band(monkeypatch):
    monkeypatch.setattr(experiments, "spread", lambda lane, eps=None: {"n": 9, "median": 1032, "q1": 1014, "q3": 1039, "lo": 0.98, "hi": 1.01, "flat": True})
    txt = experiments.report()
    assert "un índice entre 0.98 y 1.01 es ruido" in txt and "CIFRA PLANA" in txt


# 21-12-2026: producción se puntúa con el % visto (cada red frente a su mediana), no con las visitas de YouTube, que son planas.
def _rows():
    return {"a": {"youtube.views": 1000, "instagram.avg_view_pct": 40.0, "tiktok.avg_view_pct": 20.0},
            "b": {"youtube.views": 1010, "instagram.avg_view_pct": 20.0, "tiktok.avg_view_pct": 10.0},
            "c": {"youtube.views": 990, "instagram.avg_view_pct": 60.0, "tiktok.avg_view_pct": 30.0},
            "d": {"youtube.views": 1005, "instagram.avg_view_pct": 100.0}}   # sin TikTok: cuenta solo con la red que tiene


def test_production_scores_by_watch_pct_not_flat_views():
    vals, used = experiments._target_values(_rows(), experiments.TARGET["main"])
    assert used == "retention"
    assert vals["b"] < vals["a"] < vals["c"]   # las visitas de YouTube los dejaban a todos en 1,0
    assert abs(vals["a"] - (40 / 50 + 20 / 20) / 2) < 1e-9   # cada red frente a SU mediana, sin mezclar unidades
    assert vals["d"] == experiments.RATIO_CAP   # un 100 % suelto no vale más que el tope
    rel = experiments._relative(_rows(), "retention")
    assert rel["c"] > 1 > rel["b"]


def test_falls_back_to_views_without_watch_pct():
    rows = {k: {"youtube.views": v} for k, v in zip("abcd", (100, 200, 300, 400))}
    vals, used = experiments._target_values(rows, "retention")
    assert used == "youtube.views" and vals["d"] == 400
    rows["a"]["instagram.avg_view_pct"] = 50.0   # un solo vídeo con % visto no cambia la cifra de todos
    assert experiments._target_values(rows, "retention")[1] == "youtube.views"


def test_test_lane_keeps_its_own_metric():
    assert experiments.TARGET["test"] == "tiktok.avg_view_pct"
    assert experiments._target_values({"a": {"tiktok.avg_view_pct": 12.0}}, "tiktok.avg_view_pct") == ({"a": 12.0}, "tiktok.avg_view_pct")


def test_short_videos_do_not_win_by_arithmetic():
    """20-12-2026: en TikTok se ven 3–6 s dure lo que dure el vídeo, así que el % visto premiaba al corto (15 s → 25 %, 33 s → 10 %).
    Con los segundos vistos al lado, dos vídeos que retienen los mismos segundos ya no quedan a ×2,5 de distancia."""
    rows = {"corto": {"tiktok.avg_view_pct": 25.0, "tiktok.avg_view_s": 3.75},
            "medio": {"tiktok.avg_view_pct": 15.0, "tiktok.avg_view_s": 3.75},
            "largo": {"tiktok.avg_view_pct": 10.0, "tiktok.avg_view_s": 3.75},
            "bueno": {"tiktok.avg_view_pct": 15.0, "tiktok.avg_view_s": 7.5}}   # mismo % que el medio, el doble de segundos
    vals, used = experiments._target_values(rows, "retention")
    assert used == "retention"
    assert vals["corto"] / vals["largo"] < 1.8   # solo con el %: ×2,5
    assert vals["bueno"] > vals["corto"] > vals["medio"] > vals["largo"]
