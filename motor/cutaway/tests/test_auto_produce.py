"""Producción automática en GitHub (14-12-2026): hora de salida, puerta de QA y registro sin IA."""
import json
from datetime import datetime, timezone

import pytest

import publisher.auto_produce as ap


def test_slot_minutes_madrid():
    now = datetime(2026, 12, 14, 16, 30, tzinfo=timezone.utc)   # 17:30 en Madrid
    assert ap.slot_minutes("19:00", now)[:2] == (88, "later")
    m, mode, due = ap.slot_minutes("00:00", now)                  # medianoche siguiente
    assert (m, mode, due.day) == (388, "later", 15)
    assert ap.slot_minutes("17:35", now)[1] == "now"              # menos de 10 min: ya
    assert ap.slot_minutes("17:10", now)[:2] == (0, "now")        # pasó hace poco: sale ya, no mañana


def test_made_the_day_before_goes_out_on_its_own_day():
    """28-12-2026: cuatro vídeos se hicieron la víspera por la tarde; el de las 18:00 habría salido ese mismo día."""
    now = datetime(2026, 12, 27, 16, 0, tzinfo=timezone.utc)   # 17:00 en Madrid
    m, mode, due = ap.slot_minutes("18:00", now, "episodes/2026-12-28-grandma-never-full-01-en.json")
    assert (due.day, due.hour, mode) == (28, 18, "later") and m == 1498
    assert ap.slot_minutes("00:00", now, "2026-12-28-called-in-sick-01-en")[2].day == 29        # las 00:00, la medianoche que cierra su día
    assert ap.slot_minutes("18:00", now, "2026-12-27-parallel-parking-01-en")[2].day == 27       # el de hoy, como siempre
    late = datetime(2026, 12, 28, 18, 10, tzinfo=timezone.utc)   # 19:10: el de las 18:00 llega muy tarde
    assert ap.slot_minutes("18:00", late, "2026-12-28-x-01-en")[2] == ap.slot_minutes("18:00", late)[2]


def test_gate_blocks_failed_qa():
    assert ap.gate({"qa": {"passed": True, "duration_s": 30, "lufs": -14}})[0]
    ok, msg = ap.gate({"qa": {"passed": False, "problems": ["fotogramas negros"]}})
    assert not ok and "negros" in msg
    assert not ap.gate({})[0]


@pytest.fixture
def produced(tmp_path, monkeypatch):
    p = tmp_path / "_produced.json"
    p.write_text(json.dumps({"episodes": []}))
    monkeypatch.setattr(ap, "PRODUCED", p)
    return p


def test_record_and_confirm(produced):
    man = {"qa": {"passed": True, "duration_s": 30.5, "lufs": -14.2}, "audio_sync": {"on_beat_pct": 87.5}}
    pub = {"posts": {"youtube": {"ok": True, "via": "buffer", "post_id": "a"}, "tiktok": {"ok": True, "via": "buffer", "post_id": "b"}},
           "due_at": "2026-12-14T18:01:00Z"}
    e = ap.record("2026-12-14-x-01-en", man, pub, "19:00", "123", "123", "later")
    assert e["status"] == "scheduled" and e["published"]["networks"] == ["tiktok", "youtube"]
    assert ap.due_unconfirmed(datetime(2026, 12, 14, 18, 30, tzinfo=timezone.utc)) == ["2026-12-14-x-01-en"]
    assert ap.due_unconfirmed(datetime(2026, 12, 14, 18, 5, tzinfo=timezone.utc)) == []
    sent, e = ap.confirm("2026-12-14-x-01-en", {"youtube": {"status": "sent", "externalLink": "https://y"}, "tiktok": {"status": "scheduled"}})
    assert not sent and e["status"] == "scheduled"
    sent, e = ap.confirm("2026-12-14-x-01-en", {"youtube": {"status": "sent", "externalLink": "https://y"}, "tiktok": {"status": "sent"}})
    assert sent and e["status"] == "published" and e["published"]["links"]["youtube"] == "https://y"
    # 28-12-2026: preguntar luego por una sola red no borra los enlaces de las otras, y si una falló y se resubió deja de constar como fallo
    e["published"]["failed"] = {"tiktok": "error"}; ap._save({"episodes": [e]})
    sent, e = ap.confirm("2026-12-14-x-01-en", {"tiktok": {"status": "sent", "externalLink": "https://t"}})
    assert sent and e["published"]["links"] == {"youtube": "https://y", "tiktok": "https://t"} and "failed" not in e["published"]


def test_confirm_failure_stops_checking(produced):
    ap.record("e", {"qa": {"passed": True}}, {"posts": {"youtube": {"ok": True, "post_id": "a"}}, "due_at": "2026-12-14T18:01:00Z"}, "19:00", "1", "1", "later")
    sent, e = ap.confirm("e", {"youtube": {"status": "error", "error": {"message": "limit"}}})
    assert not sent and e["status"] == "publish_failed"
    assert ap.due_unconfirmed(datetime(2026, 12, 14, 19, 0, tzinfo=timezone.utc)) == []


def test_the_release_sheet_is_checked_before_rendering():
    """27-12-2026: once vídeos renderizados y sin publicar porque faltaba episodes/releases/<id>.json y solo se miraba al publicar."""
    from pathlib import Path
    wf = [p for p in (Path(__file__).resolve().parents[2] / ".github/workflows/auto-produce.yml", Path(__file__).resolve().parents[3] / ".github/workflows/motor-auto-produce.yml") if p.exists()]
    for p in wf:
        s = p.read_text(encoding="utf-8")
        assert "falta la ficha" in s and s.index("falta la ficha") < s.index("  render:\n")
