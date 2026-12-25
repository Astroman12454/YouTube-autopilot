#!/usr/bin/env python3
"""Estado de publicaciones en Buffer: SOLO LECTURA (no crea ni cambia nada).

Uso: BUFFER_API_KEY=... python3 publisher/buffer_post_status.py published.json [otro.json …]
Lee los post_id de cada published.json y muestra el estado y el error de cada red. Una sola llamada para todos (25-12-2026: el cupo de la
API es limitado y antes era una por red); solo se pregunta uno a uno por los que no estén en los últimos 100.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from buffer_check import graphql  # noqa: E402

QUERIES = [
    'query P {{ post(input: {{ id: "{id}" }}) {{ id status dueAt sentAt externalLink error {{ message }} }} }}',
    'query P {{ post(input: {{ id: "{id}" }}) {{ id status dueAt sentAt error {{ message }} }} }}',
    'query P {{ post(input: {{ id: "{id}" }}) {{ id status }} }}',
]


def status(post_id, key):
    last = None
    for q in QUERIES:
        try:
            return graphql(q.format(id=post_id.replace('"', "")), key).get("post")
        except RuntimeError as e:
            last = str(e)
    return {"query_error": last}


def main():
    key = (os.environ.get("BUFFER_API_KEY") or "").strip()
    if not key:
        sys.exit("Falta BUFFER_API_KEY")
    from buffer_posts import recent_posts
    try:
        listed = recent_posts(key)
    except Exception as err:   # noqa: BLE001 — sin lista, uno a uno
        print("sin lista de Buffer:", str(err).replace(key, "[OCULTO]"))
        listed = {}
    for f in sys.argv[1:]:
        pub = json.load(open(f))
        print("==", pub.get("episode_id") or f)
        for net, p in pub.get("posts", {}).items():
            own = p.get("post_id") if p.get("via") != "direct" else None   # subida directa: post_id es el vídeo de YouTube, no un post de Buffer
            n = (listed.get(own) or status(own, key)) if own else p
            print(net, json.dumps({k: v for k, v in (n or {}).items() if k not in ("metrics", "metricsUpdatedAt", "channelId")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
