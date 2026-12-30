#!/usr/bin/env python3
"""Publica un episodio de Mayday Atlas en Instagram, TikTok y YouTube a través de Buffer.

1. Comprueba que el render pasó el QA (manifest.json) y que existe su ficha de publicación (episodes/releases/<id>.json).
2. Sube final.mp4 a Cloudinary (subida firmada, id determinista, sin sobrescribir) y verifica que la URL es pública.
3. Crea una publicación por red en Buffer: --mode now (publicar ya), queue (cola) o draft (borrador).
Solo se ejecuta con PUBLISH_CONFIRM=YES (lo pone el workflow manual). Escribe el resultado en --output, sin secretos.
"""
import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from buffer_check import get_channels, cached_channel_ids, save_channel_ids                     # noqa: E402
from buffer_drafts import graphql, identify_accounts      # noqa: E402
from buffer_preview import video_post_query                # noqa: E402
import cloudinary_upload                                    # noqa: E402
import youtube_upload                                       # noqa: E402


def load_release(path):
    r = json.loads(Path(path).read_text(encoding="utf-8"))
    # Normas de viralidad de la ficha (3-12-2026): título suceso+personas, pregunta = la dicha al final, hashtags A/B alternos.
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from cutaway.engine.release_rules import check_file   # noqa: E402
    errs = check_file(path)
    if errs:
        raise ValueError("la ficha no cumple las normas de publicación:\n- " + "\n- ".join(errs))
    for p in ("instagram", "tiktok", "youtube"):
        if not r.get(p, {}).get("text"):
            raise ValueError(f"falta el texto de {p}")
    if not 1 <= len(r["youtube"].get("title", "")) <= 100:
        raise ValueError("título de YouTube vacío o de más de 100 caracteres")
    q = str(r.get("question") or "").strip()
    if q:   # pregunta para comentarios (26-11-2026): va en cada texto, justo antes de los hashtags
        if len(q) > 120 or not q.endswith("?"):
            raise ValueError("question: una pregunta de ≤120 caracteres que termine en ?")
        for p in ("instagram", "tiktok", "youtube"):
            r[p]["text"] = with_question(r[p]["text"], q)
    return r


def with_question(text: str, q: str) -> str:
    """Inserta «👇 <pregunta>» antes del bloque final de hashtags (o al final si no hay); no la duplica."""
    if q in text:
        return text
    line = f"👇 {q}"
    paras = text.rstrip().split("\n\n")
    if len(paras) > 1 and paras[-1].lstrip().startswith("#"):
        return "\n\n".join(paras[:-1] + [line, paras[-1]])
    i = text.find(" #")
    if "\n" not in text and i > 0:   # texto de una línea (TikTok): antes del primer hashtag
        return f"{text[:i]} {line}{text[i:]}"
    return f"{text.rstrip()}\n\n{line}"


def direct_youtube(a, rel, due_at, buffer_error=None):
    """Subida directa con la API de YouTube (respaldo de Buffer). Programado = privado con publishAt; borrador = privado."""
    if not youtube_upload.configured():
        return {"ok": False, "error": (f"Buffer: {buffer_error} · " if buffer_error else "") + "subida directa no configurada (faltan los secretos YT_OAUTH_*)"}
    try:
        r = youtube_upload.upload(a.video, rel["youtube"], publish_at=due_at, draft=a.mode == "draft")
    except Exception as err:   # noqa: BLE001
        return {"ok": False, "error": (f"Buffer: {buffer_error} · " if buffer_error else "") + f"directo: {err}"}
    if buffer_error:
        r["buffer_error"] = buffer_error
    return r


def cover_url(video_url: str, cover_s) -> str | None:
    """Portada como imagen sin subir nada: Cloudinary saca el fotograma del vídeo ya subido (so_<segundos>, .jpg)."""
    if cover_s is None or "/video/upload/" not in video_url:
        return None
    base, ext = video_url.rsplit(".", 1)
    return base.replace("/video/upload/", f"/video/upload/so_{float(cover_s):.2f}/", 1) + ".jpg" if ext.lower() == "mp4" else None


BUFFER_YT_PER_DAY = 1   # 19-12-2026: Buffer ya solo deja 1 Short de YouTube al día por canal («daily posting limit…»)


def buffer_youtube_busy(due_at, episode_id="", produced=None) -> bool:
    """¿Hay ya BUFFER_YT_PER_DAY Shorts de YouTube por Buffer a menos de 24 h de esta salida? Entonces se sube directo.
    Buffer acepta el post al crearlo y falla a la hora de salir (zaza date, 19-12-2026: YouTube perdido)."""
    from datetime import datetime, timedelta
    produced = produced or Path(__file__).resolve().parents[1] / "episodes" / "_produced.json"
    try:
        eps = json.loads(Path(produced).read_text(encoding="utf-8")).get("episodes", [])
    except (OSError, ValueError, AttributeError):
        return False

    def t(x):
        try:
            return datetime.fromisoformat(str(x).replace("Z", "+00:00"))
        except ValueError:
            return None
    me = t(due_at)
    if not me:
        return False
    n = 0
    for e in eps:
        pub = e.get("published") if isinstance(e.get("published"), dict) else {}
        if e.get("id") == episode_id or pub.get("youtube_via") != "buffer" or "youtube" not in (pub.get("networks") or []):
            continue
        if (pub.get("status_check") or {}).get("youtube") == "error" or e.get("prueba"):
            continue
        other = t(pub.get("due_at") or e.get("scheduled_at"))
        if other and abs(other - me) < timedelta(hours=24):
            n += 1
    return n >= BUFFER_YT_PER_DAY


BUFFER_YT_LIMIT = 3   # 22-12-2026: medido en los dos canales: Buffer deja 3 Shorts de YouTube por canal en 24 h MÓVILES; el 4.º rebota


def buffer_youtube_window(yt_channel, key, due_at, posts=None):
    """Horas (datetime) de los Shorts de YouTube que Buffer ya sacó o tiene programados en las 24 h antes de `due_at`, leídas de
    Buffer EN VIVO (22-12-2026: _produced.json no veía los que se subieron a mano o tarde y Papá Noel de Earl rebotó). None si no se puede leer."""
    from datetime import datetime, timedelta
    try:
        if posts is None:
            from buffer_posts import recent_posts
            posts = recent_posts(key)
        me = datetime.fromisoformat(str(due_at).replace("Z", "+00:00"))
    except Exception as err:   # noqa: BLE001
        print("cupo de YouTube en Buffer: no se pudo leer:", err)
        return None
    return [w for w in youtube_times(yt_channel, posts) if me - timedelta(hours=24) < w <= me + timedelta(minutes=1)]


def youtube_times(yt_channel, posts):
    """Horas de todos los Shorts de YouTube del canal que Buffer ya sacó o tiene programados, en orden."""
    from datetime import datetime
    out = []
    for n in posts.values():
        if n.get("channelId") != yt_channel or n.get("status") not in ("sent", "sending", "scheduled"):
            continue
        try:
            out.append(datetime.fromisoformat(str(n.get("sentAt") or n.get("dueAt")).replace("Z", "+00:00")))
        except ValueError:
            continue
    return sorted(out)


def free_slot(times, due):
    """Primera hora ≥ `due` que cabe en el cupo de 24 h móviles SIN dejar fuera a ninguno ya programado después (24-12-2026: con el cupo
    lleno, los dos vídeos siguientes acababan a la misma hora y uno rebotaba)."""
    from datetime import timedelta
    day = timedelta(hours=24)
    n = lambda x: sum(1 for w in times if x - day < w <= x + timedelta(minutes=1))
    cands = [due] + sorted(w + day + timedelta(minutes=6) for w in times if w + day + timedelta(minutes=6) > due)
    room = [c for c in cands if n(c) < BUFFER_YT_LIMIT]
    return next((c for c in room if all(n(w) < BUFFER_YT_LIMIT for w in times if c < w < c + day)), room[0] if room else due)


def youtube_slot(yt_channel, key, due_at, has_api, posts=None):
    """Decide cómo sale YouTube (norma de Luis 22-12-2026: ningún vídeo se queda sin subir). Devuelve (via, due_at):
    con API y algo ya en Buffer en las 24 h → «direct»; sin API y cupo lleno → Buffer unos minutos después de que caduque el más antiguo."""
    from datetime import datetime
    if not due_at:
        return "buffer", due_at
    if posts is None:
        try:
            from buffer_posts import recent_posts
            posts = recent_posts(key)
        except Exception as err:   # noqa: BLE001
            print("cupo de YouTube en Buffer: no se pudo leer:", err)
            return "buffer", due_at   # sin lectura: Buffer y, si rebota, la API (fallback de publish_one)
    win = buffer_youtube_window(yt_channel, key, due_at, posts)
    if win is None:
        return "buffer", due_at
    if has_api:
        return ("direct" if len(win) >= BUFFER_YT_PER_DAY else "buffer"), due_at
    due = datetime.fromisoformat(str(due_at).replace("Z", "+00:00")); free = free_slot(youtube_times(yt_channel, posts), due)
    if free != due:
        print(f"YouTube: cupo de Buffer lleno ({len(win)} en 24 h); sale a las {free.isoformat()} (cuando hay hueco)")
        return "buffer", free.isoformat().replace("+00:00", "Z")
    return "buffer", due_at


def net_due(net: str, due_at):
    """Hora de cada red (19-12-2026, mejora 10): la del hueco + humor.network_offsets de channel.json (YouTube nunca se mueve)."""
    try:
        sys.path.insert(0, str(Path.cwd()))
        from cutaway.engine.best_hours import offset_due
        return offset_due(net, due_at, json.loads((Path.cwd() / "channel.json").read_text(encoding="utf-8")), now=dt.datetime.now(dt.timezone.utc))
    except Exception as err:   # noqa: BLE001 — si algo falla, la hora del hueco
        print("network_offsets:", err)
        return due_at


def publish_one(p, a, rel, video_url, ids, key, due_at, cover_s=None):
    """Una red. YouTube: Buffer primero y, si falla (límite diario, error), subida directa (--youtube-via auto).
    Portada (14-12-2026): el fotograma con el título en grande. Si Buffer la rechazara, se publica igual SIN portada:
    la portada nunca puede impedir que el vídeo salga."""
    # 19-12-2026 (ORYNAX 18:00 perdió YouTube): sin secretos de subida directa, «ocupado» no manda a directo: se intenta con Buffer
    if p == "youtube" and (a.youtube_via == "direct" or (a.youtube_via == "auto" and due_at and youtube_upload.configured()
                                                         and buffer_youtube_busy(due_at, a.episode_id))):
        return direct_youtube(a, rel, due_at)
    if p == "youtube" and a.youtube_via == "auto" and a.mode != "draft":   # cupo de Buffer leído en vivo (22-12-2026)
        base = due_at or _now_iso()
        via, new_due = youtube_slot(ids[p], key, base, youtube_upload.configured())
        if via == "direct":
            return direct_youtube(a, rel, due_at)
        if new_due != base:
            due_at = new_due
            if a.mode == "now":
                a = argparse.Namespace(**{**vars(a), "mode": "later"})
    kw = dict(save_to_draft=a.mode == "draft", share_now=a.mode == "now", due_at=due_at, category=str(rel["youtube"].get("category", "27")))
    thumb = dict(thumb_ms=None if cover_s is None else round(float(cover_s) * 1000), thumb_url=cover_url(video_url, cover_s))
    try:
        if cover_s is not None:
            try:
                return {"ok": True, "via": "buffer", "post_id": graphql(video_post_query(p, rel[p], video_url, ids[p], **kw, **thumb), key),
                        "cover_s": cover_s}
            except Exception as err:   # noqa: BLE001
                print(p, "portada rechazada por Buffer, se publica sin ella:", err)
        r = {"ok": True, "via": "buffer", "post_id": graphql(video_post_query(p, rel[p], video_url, ids[p], **kw), key)}
        if cover_s is not None:
            r["warning"] = "sin portada (Buffer la rechazó)"
        return r
    except Exception as err:   # noqa: BLE001 — una red no debe tumbar las otras
        if p == "youtube" and a.youtube_via == "auto":
            return direct_youtube(a, rel, due_at, buffer_error=str(err))
        return {"ok": False, "error": str(err)}


def _now_iso():
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def later_minutes(m: int) -> int:
    """Minutos hasta la salida programada. Antes se recortaba a 120 (norma vieja de la parte 2) y un vídeo lanzado más de 2 h
    antes de su hueco salía ANTES de tiempo (zaza, 18-12-2026: hueco 20:15, Buffer a las 15:50). Con el tope de 2 días volvió a pasar
    (tijeras, 29-12-2026: hueco 31-12 21:30, Buffer a las 16:30). Ahora: 10 min … 14 días, y más lejos es un error, nunca un recorte."""
    if int(m) > 14 * 24 * 60:
        raise SystemExit(f"salida a {int(m)} minutos: más de 14 días de antelación, revisa la fecha del episodio")
    return max(10, int(m))


def allowed_nets(ep: dict, nets: list) -> list:
    """Las pruebas NUNCA van a YouTube (22-12-2026), salvo la que Luis pida subir (30-12-2026): se apunta en el episodio con
    "a_youtube": "Luis, <fecha>"."""
    if ep.get("prueba") and not str(ep.get("a_youtube") or "").startswith("Luis"):
        return [n for n in nets if n != "youtube"]
    return nets


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode-id", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--release", required=True)
    ap.add_argument("--mode", choices=["now", "later", "queue", "draft"], default="draft")
    ap.add_argument("--delay-minutes", type=int, default=110, help="mode later: minutos desde ahora (parte 2 de un vídeo: ≤ 120)")
    ap.add_argument("--networks", default="instagram,tiktok,youtube", help="redes separadas por comas (p. ej. youtube para reintentar solo esa)")
    ap.add_argument("--youtube-via", choices=["auto", "buffer", "direct"], default="auto",
                    help="auto = Buffer y, si falla (p. ej. límite de 2 Shorts/24 h), subida directa con la API; direct = solo la API")
    ap.add_argument("--output", required=True)
    a = ap.parse_args()
    if os.environ.get("PUBLISH_CONFIRM") != "YES":
        ap.error("bloqueado: falta PUBLISH_CONFIRM=YES")
    man = json.loads(Path(a.manifest).read_text(encoding="utf-8"))
    if not (man.get("qa") or {}).get("passed"):
        raise SystemExit("el render no pasó el QA: no se publica")
    rel = load_release(a.release)
    due_at = None
    if a.mode == "later":
        from datetime import datetime, timedelta, timezone
        due_at = (datetime.now(timezone.utc) + timedelta(minutes=later_minutes(a.delay_minutes))).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    out = {"episode_id": a.episode_id, "mode": a.mode, "posts": {}, "due_at": due_at}
    up = cloudinary_upload.upload(a.video, a.episode_id, os.getenv("CLOUDINARY_CLOUD_NAME", ""), os.getenv("CLOUDINARY_API_KEY", ""),
                                  os.getenv("CLOUDINARY_API_SECRET", ""), execute=True, prefix="mayday")
    out["video_url"] = up["secure_url"]
    key = os.getenv("BUFFER_API_KEY", "").strip()
    nets = [n.strip() for n in a.networks.split(",") if n.strip()]
    try:
        ep = json.loads((Path.cwd() / "episodes" / f"{a.episode_id}.json").read_text(encoding="utf-8"))
        if allowed_nets(ep, nets) != nets:
            nets = allowed_nets(ep, nets)
            print("prueba: YouTube quitado (las pruebas solo van a Instagram y TikTok)")
    except (OSError, ValueError):
        pass
    ids = cached_channel_ids()   # sin llamadas a Buffer si ya conocemos los canales
    if ids is None:
        try:
            chans = get_channels(key)
            ids = identify_accounts(chans)
            org = next((c["_org"] for c in chans if c.get("_org")), None)
            if org:
                ids["_org"] = org
            save_channel_ids(ids)
            out["buffer_channels"] = ids   # el flujo lo guarda en main (auto_produce record) para no volver a preguntar
        except Exception as err:   # noqa: BLE001 — 21-12-2026: Buffer agotó su cuota de API (429, ~3 días); YouTube directo no necesita Buffer
            if "youtube" not in nets or a.youtube_via == "buffer":
                raise
            print("AVISO: Buffer no responde (", err, ") — YouTube sigue por la API directa; las demás redes fallarán")
            ids = {}
    bad = [n for n in nets if n not in ("instagram", "tiktok", "youtube")]
    if bad or not nets:
        ap.error(f"--networks no válido: {a.networks}")
    for p in nets:
        out["posts"][p] = publish_one(p, a, rel, up["secure_url"], ids, key, net_due(p, due_at), cover_s=man.get("cover_s"))
        r = out["posts"][p]
        print(p, ("OK" + (f" (directo: {r.get('url')})" if r.get("via") == "direct" else "") + (f" — AVISO: {r['warning']}" if r.get("warning") else ""))
              if r["ok"] else "ERROR: " + r["error"])
    Path(a.output).write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    return 0 if all(v["ok"] for v in out["posts"].values()) else 1


if __name__ == "__main__":
    sys.exit(main())
