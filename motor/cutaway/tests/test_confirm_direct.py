"""19-12-2026: la subida directa a YouTube no se pregunta a Buffer (antes salía «publish_failed» y no se guardaba el enlace)."""
from pathlib import Path

import pytest

WF = Path(__file__).resolve().parents[2] / ".github" / "workflows" / "auto-confirm.yml"


@pytest.mark.skipif(not WF.exists(), reason="el flujo auto-confirm.yml es de Mayday Atlas (ORYNAX usa motor-auto-confirm.yml)")
def test_direct_youtube_not_asked_to_buffer():
    s = WF.read_text(encoding="utf-8")
    assert 'direct = p.get("via") == "direct"' in s and "if p.get(\"post_id\") and not direct" in s


def test_due_falls_back_to_scheduled_at(tmp_path, monkeypatch):
    """Sin published.due_at (zaza date, 19-12-2026) la salida se confirma por scheduled_at."""
    import json
    from datetime import datetime, timezone
    import publisher.auto_produce as ap
    f = tmp_path / "_produced.json"
    f.write_text(json.dumps({"episodes": [{"id": "x", "status": "scheduled", "scheduled_at": "2026-12-19T00:00+0100",
                                           "published": {"mode": "later"}}]}))
    monkeypatch.setattr(ap, "_load", lambda: json.loads(f.read_text()))
    assert ap.due_unconfirmed(datetime(2026, 12, 19, 5, tzinfo=timezone.utc)) == ["x"]
