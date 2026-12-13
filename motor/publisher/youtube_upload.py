#!/usr/bin/env python3
"""Subida directa a YouTube con la API (sin Buffer) para Mayday Atlas — respaldo cuando Buffer no puede (límite de 2 Shorts/24 h del
plan gratuito, 12-12-2026). Credenciales SOLO en secretos de Actions: YT_OAUTH_CLIENT_ID, YT_OAUTH_CLIENT_SECRET, YT_OAUTH_REFRESH_TOKEN.
Ojo: mientras el proyecto de Google no pase la auditoría de YouTube, la API deja los vídeos en PRIVADO; se informa en el resultado.
Nunca imprime credenciales."""
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENV = ("YT_OAUTH_CLIENT_ID", "YT_OAUTH_CLIENT_SECRET", "YT_OAUTH_REFRESH_TOKEN")


def configured() -> bool:
    return all((os.getenv(k) or "").strip() for k in ENV)


def _req(url, method="GET", data=None, headers=None, raw=None, timeout=120):
    body = raw if raw is not None else (json.dumps(data).encode() if data is not None else None)
    r = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.status, dict(resp.headers), resp.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def access_token() -> str:
    cid, cs, rt = (os.getenv(k, "").strip() for k in ENV)
    st, _, b = _req("https://oauth2.googleapis.com/token", "POST", raw=urllib.parse.urlencode(
        {"client_id": cid, "client_secret": cs, "refresh_token": rt, "grant_type": "refresh_token"}).encode(),
        headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=30)
    j = json.loads(b or b"{}")
    if st != 200 or "access_token" not in j:
        raise RuntimeError(f"YouTube: no se pudo renovar el acceso ({st}: {j.get('error')}); hay que volver a autorizar")
    return j["access_token"]


def metadata(yt: dict, publish_at: str | None = None, draft: bool = False) -> dict:
    """Ficha → snippet/status de la API. Título ≤100; descripción con #Shorts; programado = privado + publishAt."""
    text = yt["text"] if "#Shorts" in yt["text"] else yt["text"].rstrip() + " #Shorts"
    status = {"privacyStatus": "public", "selfDeclaredMadeForKids": False}
    if publish_at:
        status = {"privacyStatus": "private", "publishAt": publish_at, "selfDeclaredMadeForKids": False}
    elif draft:
        status["privacyStatus"] = "private"
    return {"snippet": {"title": yt["title"][:100], "description": text[:4900], "categoryId": str(yt.get("category", "27"))}, "status": status}


def upload(video: str, yt: dict, publish_at: str | None = None, draft: bool = False) -> dict:
    tok = access_token()
    meta = metadata(yt, publish_at, draft)
    size = Path(video).stat().st_size
    st, h, b = _req("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", "POST", meta,
                    {"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
                     "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}, timeout=60)
    loc = h.get("Location") or h.get("location")
    if st != 200 or not loc:
        raise RuntimeError(f"YouTube: no se pudo empezar la subida ({st}: {b[:300]!r})")
    st, _, b = _req(loc, "PUT", raw=Path(video).read_bytes(), headers={"Content-Type": "video/mp4", "Content-Length": str(size)}, timeout=900)
    j = json.loads(b or b"{}")
    if st not in (200, 201) or not j.get("id"):
        raise RuntimeError(f"YouTube: la subida falló ({st}: {b[:300]!r})")
    s = j.get("status", {})
    out = {"ok": True, "via": "direct", "post_id": j["id"], "url": f"https://youtube.com/shorts/{j['id']}", "privacy": s.get("privacyStatus")}
    wanted = meta["status"]["privacyStatus"]
    if out["privacy"] != wanted:   # proyecto sin auditar: YouTube lo deja en privado
        out["warning"] = f"YouTube lo dejó {out['privacy']} (se pidió {wanted}): falta la auditoría del proyecto o hay que hacerlo público en YouTube Studio"
    return out
