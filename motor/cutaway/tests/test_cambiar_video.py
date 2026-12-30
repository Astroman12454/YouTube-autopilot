"""Cambiar el vídeo de lo programado sin tocar nada más (29-12-2026, Luis: «que se vuelvan a renderizar y vuelvas a programar»)."""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "publisher"))
import cambiar_video as C  # noqa: E402

NOW = datetime(2026, 12, 29, 20, 0, tzinfo=timezone.utc)


class Buffer:
    def __init__(self, **post):
        self.post = {"id": "p1", "status": "scheduled", "dueAt": "2026-12-29T22:59:57.000Z", "text": "hola", "assets": [{"source": "viejo.mp4"}], **post}; self.asked = []; self.no_cover = False; self.move = None

    def __call__(self, q, key):
        self.asked.append(q)
        if q.startswith("query"):
            return {"post": dict(self.post)}
        if self.no_cover and "thumbnailOffset" in q:
            return {"editPost": {"message": "portada no"}}
        self.post["assets"] = [{"source": "nuevo.mp4"}]
        if self.move:
            self.post.update(self.move)
        return {"editPost": {"post": dict(self.post)}}


def test_solo_cambia_el_video():
    b = Buffer(); r = C.swap("tiktok", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", 2.5, ask=b, now=NOW)
    assert r["ok"] and r["changed"] and r["source"] == "nuevo.mp4" and r["cover_s"] == 2.5 and r["dueAt"] == "2026-12-29T22:59:57.000Z"
    m = next(q for q in b.asked if q.startswith("mutation"))
    assert "editPost" in m and "thumbnailOffset: 2500" in m and not any(w in m for w in ("text:", "dueAt:", "mode:", "deletePost", "createPost"))


def test_lo_enviado_y_lo_que_esta_a_punto_de_salir_no_se_toca():
    for post in ({"status": "sent"}, {"status": "sending"}, {"dueAt": "2026-12-29T20:05:00.000Z"}):
        b = Buffer(**post); r = C.swap("youtube", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", ask=b, now=NOW)
        assert not r["changed"] and not any(q.startswith("mutation") for q in b.asked), post


def test_sin_portada_si_buffer_la_rechaza_y_avisa_si_se_mueve_algo_mas():
    b = Buffer(); b.no_cover = True
    r = C.swap("instagram", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", 1.0, ask=b, now=NOW); assert r["ok"] and r["cover_s"] is None
    b = Buffer(metadata={"yt_title": "POV"}); b.move = {"metadata": {"yt_title": None}}; r = C.swap("youtube", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", ask=b, now=NOW); assert r["changed"] and not r["ok"] and "título" in r["why"]
    b = Buffer(); b.move = {"dueAt": "2026-12-29T23:30:00.000Z"}
    r = C.swap("instagram", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", ask=b, now=NOW); assert r["changed"] and not r["ok"] and "hora" in r["why"]


def test_no_cambia_nada_si_el_render_no_vale(tmp_path, monkeypatch):
    import pytest
    monkeypatch.setenv("PUBLISH_CONFIRM", "YES"); sube = []; monkeypatch.setattr(C.cloudinary_upload, "upload", lambda *a, **k: sube.append(a) or {"secure_url": "x"})
    pub = tmp_path / "p.json"; pub.write_text(json.dumps({"episode_id": "e", "posts": {"tiktok": {"ok": True, "via": "buffer", "post_id": "p1"}}}))
    for man in ({"qa": {"passed": False}, "commit": "abc"}, {"qa": {"passed": True}, "commit": "otro"}):
        m = tmp_path / "m.json"; m.write_text(json.dumps(man))
        with pytest.raises(SystemExit):
            C.main(["--episode-id", "e", "--video", "v", "--manifest", str(m), "--published", str(pub), "--output", str(tmp_path / "o.json"), "--commit", "abc"])
    assert not sube and not (tmp_path / "o.json").exists()


def test_si_buffer_cambia_los_nombres_de_la_ficha_el_video_se_cambia_igual():
    b = Buffer()
    def ask(q, key):
        if "PostMetadata" in q:
            raise RuntimeError("Cannot query field")
        return b(q, key)
    r = C.swap("tiktok", "p1", "https://res.cloudinary.com/x/video/upload/n.mp4", "k", ask=ask, now=NOW); assert r["ok"] and r["changed"]
