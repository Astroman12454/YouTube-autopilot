#!/usr/bin/env python3
"""Estado de publicaciones en Buffer: SOLO LECTURA (no crea ni cambia nada).

Uso: BUFFER_API_KEY=... python3 publisher/buffer_post_status.py published.json
Lee los post_id de published.json y muestra el estado y el error de cada red.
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
    pub = json.load(open(sys.argv[1]))
    for net, p in pub.get("posts", {}).items():
        print(net, json.dumps(status(p["post_id"], key) if p.get("post_id") else p, ensure_ascii=False))


if __name__ == "__main__":
    main()
