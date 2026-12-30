#!/usr/bin/env python3
"""Cambia el VÍDEO de lo que ya está programado en Buffer y nada más: el texto, la hora, la red y el sitio en la cola se quedan como están.

29-12-2026 (Luis: «quiero que se vuelvan a renderizar y vuelvas a programar con las nuevas mejoras»). Antes había que borrar lo programado y volver a crearlo: un rato sin
nada puesto, y en YouTube el riesgo de chocar con el tope de Shorts de Buffer. Con `editPost` no hay hueco ni duplicado.

Solo toca publicaciones en «scheduled» a las que les falten más de MARGEN minutos. Nunca una ya enviada. Lo subido a YouTube por la API (privado con hora) no se puede cambiar
desde aquí: YouTube no deja sustituir un vídeo, y el permiso del canal solo alcanza a subir. Se avisa y se deja como está.

Uso (en Actions): PUBLISH_CONFIRM=YES BUFFER_API_KEY=… CLOUDINARY_…=… python publisher/cambiar_video.py --episode-id ID --video final.mp4 --manifest manifest.json
  --published published.json --output nuevo.json [--commit SHA] [--networks instagram,tiktok]
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cloudinary_upload  # noqa: E402
from buffer_check import graphql  # noqa: E402
from buffer_preview import video_asset  # noqa: E402

MARGEN = 8   # minutos antes de la salida en los que ya no se toca nada
Q = 'query P { post(input: { id: %s }) { id status dueAt text assets { source } } }'
# lo propio de cada red (el título de YouTube, que sea un reel…): tampoco puede cambiar. Cada campo con su alias: los de una red y otra se llaman igual y no son del mismo tipo
FICHA = ("metadata { __typename ... on YoutubePostMetadata { yt_title: title yt_type: type yt_privacy: privacy yt_kids: madeForKids yt_ai: isAiGenerated } "
         "... on InstagramPostMetadata { ig_type: type ig_feed: shouldShareToFeed ig_ai: isAiGenerated } ... on TiktokPostMetadata { tt_ai: isAiGenerated } }")


def read(post_id, key, ask=graphql):
    """La publicación con su ficha; si Buffer cambia los nombres de la ficha, sin ella."""
    try:
        return ask(Q.replace("assets { source }", "assets { source } " + FICHA) % json.dumps(post_id), key).get("post")
    except RuntimeError:
        return ask(Q % json.dumps(post_id), key).get("post")


def when(iso):
    return datetime.fromisoformat(str(iso).replace("Z", "+00:00"))


def why_not(post, now=None):
    """Por qué no se puede cambiar esta publicación (None: se puede)."""
    if not post:
        return "Buffer no la encuentra"
    if post.get("status") != "scheduled":
        return f"ya no está programada ({post.get('status')})"
    left = (when(post["dueAt"]) - (now or datetime.now(timezone.utc))).total_seconds() / 60
    return None if left > MARGEN else f"sale en {left:.0f} minutos: ya no se toca"


def edit_query(net, post_id, url, cover_s=None):
    asset = video_asset(net, url, None if cover_s is None else round(float(cover_s) * 1000))
    return ("mutation E { editPost(input: { id: " + json.dumps(post_id) + " assets: [" + asset + "] }) "
            "{ ... on PostActionSuccess { post { id status dueAt text assets { source } } } ... on MutationError { message } } }")


def swap(net, post_id, url, key, cover_s=None, ask=graphql, now=None):
    """Una red. Devuelve {"ok", "changed", "why"…}. Después de cambiar, vuelve a leer la publicación y comprueba que lo demás sigue igual."""
    before = read(post_id, key, ask)
    no = why_not(before, now)
    if no:
        return {"ok": False, "changed": False, "why": no}
    last, cover = "", cover_s
    for c in ([cover_s, None] if cover_s is not None else [None]):   # si Buffer rechaza la portada, el vídeo se cambia igual
        r = ask(edit_query(net, post_id, url, c), key).get("editPost") or {}
        if r.get("post"):
            cover = c
            break
        last = r.get("message") or "Buffer no aceptó el cambio"
    else:
        return {"ok": False, "changed": False, "why": last}
    after = read(post_id, key, ask) or {}
    bad = [w for w, a, b in (("estado", after.get("status"), "scheduled"), ("texto", after.get("text"), before.get("text")), ("título o ajustes de la red", after.get("metadata"), before.get("metadata"))) if a != b]
    if abs((when(after.get("dueAt") or before["dueAt"]) - when(before["dueAt"])).total_seconds()) > 1:
        bad.append("hora")
    n = len(after.get("assets") or [])
    if n != 1:
        bad.append(f"vídeos: {n}")
    return {"ok": not bad, "changed": True, "why": ("ha cambiado también: " + ", ".join(bad)) if bad else "", "dueAt": after.get("dueAt"), "source": ((after.get("assets") or [{}])[0] or {}).get("source"), "cover_s": cover}


def main(argv=None):
    ap = argparse.ArgumentParser()
    for a in ("--episode-id", "--video", "--manifest", "--published", "--output"):
        ap.add_argument(a, required=True)
    ap.add_argument("--commit", default="", help="el render tiene que ser de este commit")
    ap.add_argument("--networks", default="", help="solo estas redes (vacío: todas las programadas)")
    a = ap.parse_args(argv)
    if os.environ.get("PUBLISH_CONFIRM") != "YES":
        ap.error("bloqueado: falta PUBLISH_CONFIRM=YES")
    key = (os.environ.get("BUFFER_API_KEY") or "").strip()
    man, pub = (json.loads(Path(p).read_text(encoding="utf-8")) for p in (a.manifest, a.published))
    if not (man.get("qa") or {}).get("passed"):
        raise SystemExit("el render nuevo no pasó el QA: no se cambia nada")
    if a.commit and not str(man.get("commit", "")).startswith(a.commit):
        raise SystemExit(f"el render guardado es de {str(man.get('commit'))[:9]}, no de {a.commit[:9]}: no se cambia nada")
    if pub.get("episode_id") not in (None, a.episode_id):
        raise SystemExit("published.json es de otro episodio")
    only = [n.strip() for n in a.networks.split(",") if n.strip()]
    todo = {n: p for n, p in (pub.get("posts") or {}).items() if p.get("ok") and (not only or n in only)}
    if not any(p.get("via") != "direct" for p in todo.values()):
        raise SystemExit("no hay nada en Buffer que cambiar")
    url = cloudinary_upload.upload(a.video, a.episode_id, os.getenv("CLOUDINARY_CLOUD_NAME", ""), os.getenv("CLOUDINARY_API_KEY", ""), os.getenv("CLOUDINARY_API_SECRET", ""), execute=True, prefix="mayday")["secure_url"]
    bad = 0
    for net, p in todo.items():
        if p.get("via") == "direct":
            print(f"{net}: subido a YouTube por la API ({p.get('url') or p.get('video_id') or p.get('post_id')}): no se puede cambiar desde aquí"); continue
        r = swap(net, p["post_id"], url, key, man.get("cover_s"))
        print(f"{net} {p['post_id']}:", "CAMBIADO, sale " + str(r.get("dueAt")) if r["ok"] else "SIN CAMBIAR — " + r["why"] if not r["changed"] else "CAMBIADO, PERO " + r["why"])
        if r["changed"]:
            p.update(cover_s=r.get("cover_s"), video_url=url, swapped_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), render_commit=man.get("commit"))
        bad += 0 if r["ok"] or not r["changed"] else 1
    pub["video_url"] = url
    Path(a.output).write_text(json.dumps(pub, indent=2) + "\n", encoding="utf-8")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
