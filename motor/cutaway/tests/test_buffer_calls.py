"""Buffer solo para subir vídeos y confirmar con las mínimas llamadas (Luis, 21-12-2026)."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "publisher"))


def test_channel_cache_accepts_org_and_rejects_incomplete(tmp_path, monkeypatch):
    import buffer_check as bc
    f = tmp_path / "c.json"
    monkeypatch.setattr(bc, "CHANNELS_CACHE", str(f))
    assert bc.cached_channel_ids() is None
    f.write_text(json.dumps({"youtube": "a", "instagram": "b"}))
    assert bc.cached_channel_ids() is None
    f.write_text(json.dumps({"youtube": "a", "instagram": "b", "tiktok": "c", "_org": "o"}))
    assert bc.cached_channel_ids()["_org"] == "o"


def test_one_call_lists_recent_posts(monkeypatch, tmp_path):
    import buffer_check as bc
    import buffer_posts as bp
    f = tmp_path / "c.json"
    f.write_text(json.dumps({"youtube": "a", "instagram": "b", "tiktok": "c", "_org": "ORG1"}))
    monkeypatch.setattr(bc, "CHANNELS_CACHE", str(f))
    calls = []

    def fake(query, key):
        calls.append(query)
        return {"posts": {"edges": [{"node": {"id": "p1", "status": "sent", "externalLink": "x", "metrics": []}},
                                    {"node": {"id": "p2", "status": "scheduled"}}]}}
    monkeypatch.setattr(bp, "graphql", fake)
    posts = bp.recent_posts("k")
    assert set(posts) == {"p1", "p2"} and len(calls) == 1 and "ORG1" in calls[0]   # con el id de la organización en caché: 1 sola llamada


def test_confirm_gives_up_after_three_tries_and_skips_sent_networks(monkeypatch, tmp_path):
    import auto_produce as ap
    d = {"episodes": [{"id": "e1", "status": "scheduled", "scheduled_at": "2026-12-21T10:00:00+00:00",
                       "published": {"networks": ["instagram", "tiktok"], "due_at": "2026-12-21T10:00:00Z"}}]}
    (tmp_path / "episodes").mkdir()
    (tmp_path / "episodes" / "_produced.json").write_text(json.dumps(d))
    monkeypatch.setattr(ap, "ROOT", tmp_path)
    for name in ("PRODUCED", "PRODUCED_PATH", "FILE"):
        if hasattr(ap, name):
            monkeypatch.setattr(ap, name, tmp_path / "episodes" / "_produced.json")
    sent, e = ap.confirm("e1", {"instagram": {"status": "sent"}})
    assert not sent and ap.pending_networks("e1") == ["tiktok"]   # instagram ya salió: no se vuelve a preguntar
    ap.confirm("e1", {"tiktok": {"status": "sending"}})
    ap.confirm("e1", {"tiktok": {"status": "sending"}})
    assert "e1" not in ap.due_unconfirmed()   # 3 intentos: se deja de preguntar
