"""19-12-2026: análisis diario sin IA."""
import json
from datetime import datetime, timezone

from cutaway.engine import daily_report as dr


def _w(p, d):
    p.write_text(json.dumps(d), encoding="utf-8")


def test_alerts_and_bad_numbers(tmp_path):
    (tmp_path / "episodes").mkdir()
    vids = []
    for i in range(6):   # semana anterior: TikTok 300
        vids.append({"id": f"2026-12-0{i + 1}-a{i}-01-en", "published_at": f"2026-12-0{i + 1}T18:00", "links": {"tiktok": "x"},
                     "stats": {"tiktok": {"views": 300, "avg_view_pct": 20, "data_at": f"2026-12-0{i + 2}T19:00"}}})
    for k in "bef":   # esta semana: 3 vídeos con TikTok 60 (con 1–2 no se compara: 19-12-2026)
        vids.append({"id": f"2026-12-11-{k}-01-en", "published_at": "2026-12-11T18:00", "links": {"tiktok": "x"},
                     "stats": {"tiktok": {"views": 60, "avg_view_pct": 10, "data_at": "2026-12-12T19:00"}}})
    vids.append({"id": "2026-12-11-c-01-en", "published_at": "2026-12-11T18:00",       # 0 sin enlace: no cuenta
                 "stats": {"youtube": {"views": 0, "data_at": "2026-12-12T19:00"}}})
    _w(tmp_path / "episodes" / "_performance.json", {"videos": vids})
    _w(tmp_path / "episodes" / "_produced.json", {"episodes": [{"id": "2026-12-12-d-01-en", "status": "publish_failed"}]})
    md, summary = dr.build(tmp_path, datetime(2026, 12, 13, 8, tzinfo=timezone.utc))
    assert "🔴 TikTok" in summary and "Fallo de publicación" in md
    assert "YouTube" not in summary


def test_wired_in_metrics_workflow():
    from pathlib import Path
    import pytest
    if not (Path(__file__).resolve().parents[2] / ".github" / "workflows" / "metrics-daily.yml").exists():
        pytest.skip("metrics-daily.yml es de Mayday Atlas (ORYNAX usa motor-metrics.yml)")
    wf = (Path(__file__).resolve().parents[2] / ".github" / "workflows" / "metrics-daily.yml").read_text(encoding="utf-8")
    assert "cutaway.engine.daily_report --print-summary" in wf and "analisis/" in wf


def test_no_alert_with_too_few_videos(tmp_path):
    (tmp_path / "episodes").mkdir()
    vids = [{"id": f"2026-12-0{i + 1}-a{i}-01-en", "published_at": f"2026-12-0{i + 1}T18:00", "links": {"youtube": "x"},
             "stats": {"youtube": {"views": 1000, "data_at": f"2026-12-0{i + 2}T19:00"}}} for i in range(6)]
    vids.append({"id": "2026-12-11-b-01-en", "published_at": "2026-12-11T18:00", "links": {"youtube": "x"},
                 "stats": {"youtube": {"views": 88, "data_at": "2026-12-12T19:00"}}})
    _w(tmp_path / "episodes" / "_performance.json", {"videos": vids})
    _w(tmp_path / "episodes" / "_produced.json", {"episodes": []})
    md, summary = dr.build(tmp_path, datetime(2026, 12, 13, 8, tzinfo=timezone.utc))
    assert "🔴 YouTube" not in summary
