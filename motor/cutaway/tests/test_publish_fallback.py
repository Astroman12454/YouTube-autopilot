"""Luis 12-12-2026: «subir los vídeos directamente desde aquí cuando Buffer no los consiga subir». Si Buffer falla en YouTube
(límite de 2 Shorts/24 h del plan gratuito), mayday_publish sube el vídeo con la API de YouTube; Instagram y TikTok siguen por Buffer."""
import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "publisher"))
import mayday_publish as mp      # noqa: E402
import youtube_upload as yu      # noqa: E402

REL = {"youtube": {"title": "My Phone Hit 1%. I Ran Through a Rodeo", "text": "Earl ran. #Funny", "category": "23"},
       "instagram": {"text": "x"}, "tiktok": {"text": "x"}}


def _args(via="auto", mode="now"):
    return SimpleNamespace(youtube_via=via, mode=mode, video="/tmp/x.mp4")

import pytest


def test_youtube_falls_back_to_direct_upload_when_buffer_fails(monkeypatch):
    monkeypatch.setattr(mp, "video_post_query", lambda *a, **k: "q")
    def boom(q, key):
        raise RuntimeError("daily posting limit")
    monkeypatch.setattr(mp, "graphql", boom)
    monkeypatch.setattr(yu, "configured", lambda: True)
    calls = []
    monkeypatch.setattr(yu, "upload", lambda video, yt, publish_at=None, draft=False: calls.append((yt["title"], publish_at, draft)) or
                        {"ok": True, "via": "direct", "post_id": "abc", "privacy": "public"})
    r = mp.publish_one("youtube", _args(), REL, "https://cdn/x.mp4", {"youtube": "id"}, "k", None)
    assert r["ok"] and r["via"] == "direct" and "daily posting limit" in r["buffer_error"] and calls == [(REL["youtube"]["title"], None, False)]
    # Instagram/TikTok no usan la subida directa: su error se queda como error
    r = mp.publish_one("instagram", _args(), REL, "https://cdn/x.mp4", {"instagram": "id"}, "k", None)
    assert not r["ok"] and len(calls) == 1


def test_direct_upload_needs_secrets_and_says_what_is_missing(monkeypatch):
    monkeypatch.setattr(yu, "configured", lambda: False)
    r = mp.direct_youtube(_args(), REL, None, buffer_error="daily posting limit")
    assert not r["ok"] and "YT_OAUTH" in r["error"] and "daily posting limit" in r["error"]


def test_direct_metadata_is_a_short_and_scheduling_uses_publish_at():
    m = yu.metadata(REL["youtube"])
    assert m["status"]["privacyStatus"] == "public" and "#Shorts" in m["snippet"]["description"] and m["snippet"]["categoryId"] == "23"
    m = yu.metadata(REL["youtube"], publish_at="2026-12-12T20:47:00.000Z")
    assert m["status"] == {"privacyStatus": "private", "publishAt": "2026-12-12T20:47:00.000Z", "selfDeclaredMadeForKids": False}


def test_later_is_not_capped_at_two_hours():
    """18-12-2026: el vídeo de la zaza, lanzado a las 13:50 para salir a las 20:15, quedó en Buffer a las 15:50 (tope de 120 min)."""
    from publisher.mayday_publish import later_minutes
    assert later_minutes(385) == 385 and later_minutes(3) == 10


def test_later_is_never_cut_short():
    """29-12-2026: las tijeras (31-12 21:30), programadas con 53 h de antelación, quedaron a las 16:30 (tope de 48 h)."""
    from publisher.mayday_publish import later_minutes
    assert later_minutes(3199) == 3199
    with pytest.raises(SystemExit):
        later_minutes(15 * 24 * 60)


def test_buffer_youtube_one_per_day(tmp_path):
    """19-12-2026: Buffer solo deja 1 Short de YouTube al día; el segundo va directo aunque Buffer lo acepte al crearlo."""
    import json, sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "publisher"))
    import mayday_publish as mp
    f = tmp_path / "_produced.json"
    f.write_text(json.dumps({"episodes": [{"id": "a", "published": {"youtube_via": "buffer", "networks": ["youtube"], "due_at": "2026-12-18T18:00:00Z"}}]}))
    assert mp.buffer_youtube_busy("2026-12-18T23:00:00Z", "b", f)
    assert not mp.buffer_youtube_busy("2026-12-19T19:00:00Z", "b", f)
    assert not mp.buffer_youtube_busy("2026-12-18T23:00:00Z", "a", f)


def test_busy_without_direct_secrets_still_tries_buffer(monkeypatch):
    """19-12-2026: ORYNAX (sin secretos YT_OAUTH) perdió YouTube porque «ocupado» mandaba a la subida directa."""
    monkeypatch.setattr(mp, "video_post_query", lambda *a, **k: "q")
    monkeypatch.setattr(mp, "graphql", lambda q, key: "post-1")
    monkeypatch.setattr(mp, "buffer_youtube_busy", lambda *a, **k: True)
    monkeypatch.setattr(yu, "configured", lambda: False)
    a = _args(mode="later"); a.episode_id = "x"
    r = mp.publish_one("youtube", a, REL, "https://cdn/x.mp4", {"youtube": "id"}, "k", "2026-12-19T17:00:00Z")
    assert r["ok"] and r["via"] == "buffer" and r["post_id"] == "post-1"
