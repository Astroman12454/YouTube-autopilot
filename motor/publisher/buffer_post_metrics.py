#!/usr/bin/env python3
"""Métricas de las publicaciones en Buffer: SOLO LECTURA (no crea ni cambia nada).

Uso: BUFFER_API_KEY=... python3 publisher/buffer_post_metrics.py DIR
DIR contiene <id>/published.json (copia de cutaway_out de la rama renders).
Escribe una tabla por episodio y red, y metrics.json con todo (Buffer las actualiza una vez al día).
"""
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from buffer_check import graphql  # noqa: E402

Q = 'query P {{ post(input: {{ id: "{id}" }}) {{ id status sentAt externalLink metrics {{ type value unit }} metricsUpdatedAt }} }}'
COLS = ["views", "reach", "impressions", "reactions", "comments", "shares", "saves", "follows", "averageTimeWatched", "engagementRate"]


def recent(ep_id, days):
    """21-12-2026: antes se preguntaba por TODOS los vídeos publicados (≈ 75 × 3 redes, dos veces al día = ~450 llamadas diarias
    de un cupo de ~100/día). Las cifras de un vídeo de hace más de `days` días ya casi no cambian: se quedan las guardadas."""
    import datetime as dt
    try:
        d = dt.date.fromisoformat(ep_id[:10])
    except ValueError:
        return True
    return (dt.date.today() - d).days <= days


def main():
    days = int(os.environ.get("METRICS_DAYS") or 2)
    key = (os.environ.get("BUFFER_API_KEY") or "").strip()
    if not key:
        sys.exit("Falta BUFFER_API_KEY")
    out = {}
    listed = None
    try:   # una sola llamada para todos los posts recientes (antes: una por post y red)
        from buffer_posts import recent_posts
        listed = recent_posts(key)
    except Exception as e:   # noqa: BLE001
        print("Lista de posts no disponible:", str(e).replace(key, "[OCULTO]"))
        if "429" in str(e):
            sys.exit("Buffer sin cupo de API (429): se deja para la siguiente pasada")
    for f in sorted(glob.glob(os.path.join(sys.argv[1], "*", "published.json"))):
        ep = os.path.basename(os.path.dirname(f))
        if not recent(ep, days):
            continue
        for net, p in json.load(open(f)).get("posts", {}).items():
            if not p.get("post_id") or p.get("via") == "direct":   # directo por la API de YouTube: su id no es de Buffer (y gasta cupo)
                continue
            if listed is not None:
                post = listed.get(p["post_id"]) or {}
                if post.get("error"):
                    post = dict(post, error=(post["error"] or {}).get("message"))
            else:
                try:
                    post = graphql(Q.format(id=p["post_id"].replace('"', "")), key).get("post") or {}
                except RuntimeError as e:
                    post = {"error": str(e)}
            m = {x["type"]: x["value"] for x in (post.get("metrics") or [])}
            out.setdefault(ep, {})[net] = {"status": post.get("status"), "link": post.get("externalLink"),
                                           "updated": post.get("metricsUpdatedAt"), "metrics": m, "error": post.get("error")}
    json.dump(out, open("metrics.json", "w"), indent=1, ensure_ascii=False)
    print("episodio | red | estado | " + " | ".join(COLS) + " | actualizado")
    for ep, nets in out.items():
        for net, d in nets.items():
            vals = [str(d["metrics"].get(c, "-")) for c in COLS]
            print(f"{ep} | {net} | {d['status'] or d['error']} | " + " | ".join(vals) + f" | {d['updated']}")
            extra = {k: v for k, v in d["metrics"].items() if k not in COLS}
            if extra:
                print("   otras:", json.dumps(extra))


if __name__ == "__main__":
    main()
