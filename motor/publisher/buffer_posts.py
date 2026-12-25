#!/usr/bin/env python3
"""Una sola consulta a Buffer con los últimos 100 posts (estado, enlace y cifras): SOLO LECTURA.

21-12-2026 (Luis: «las llamadas al día, las mínimas posibles»): confirmar la salida y recoger las cifras se hacía con una llamada
por post y red; ahora una llamada sirve para todo. Uso: python publisher/buffer_posts.py SALIDA.json
Escribe {"ok": true, "posts": {id: {status, externalLink, error, metrics, ...}}} o {"ok": false, "why": ..., "rate_limited": bool, "no_key": bool}.
Quien la lea, si ok es false, vuelve a la consulta de un post (buffer_post_status.status), salvo con límite de cupo (429).
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buffer_check import graphql, cached_channel_ids, GET_ORGS  # noqa: E402

Q = ('query Recent { posts(input: { organizationId: %s, sort: [{ field: createdAt, direction: desc }] }, first: 100) '
     '{ edges { node { id status sentAt dueAt externalLink channelId error { message } metricsUpdatedAt '
     'metrics { type value unit } } } } }')


def org_id(key):
    ids = cached_channel_ids() or {}
    if ids.get("_org"):
        return ids["_org"]
    orgs = (graphql(GET_ORGS, key).get("account") or {}).get("organizations") or []
    if not orgs:
        raise RuntimeError("No aparecen organizaciones en Buffer")
    return str(orgs[0]["id"])


def recent_posts(key, extra=""):
    q = Q % json.dumps(org_id(key))
    data = graphql(q.replace("node { id status", f"node {{ id status {extra}") if extra else q, key)   # extra: más campos (recover_published pide «text»)
    edges = (data.get("posts") or {}).get("edges")
    if not isinstance(edges, list):
        raise RuntimeError("Buffer no devolvió la lista de posts")
    return {n["id"]: n for n in (e.get("node") or {} for e in edges) if n.get("id")}


def main():
    key = (os.environ.get("BUFFER_API_KEY") or "").strip()
    out = {"ok": False, "why": "falta BUFFER_API_KEY"}
    if key:
        try:
            out = {"ok": True, "posts": recent_posts(key)}
        except Exception as e:   # noqa: BLE001
            out = {"ok": False, "why": str(e).replace(key, "[OCULTO]"), "rate_limited": "429" in str(e),
                   "no_key": "HTTP 401" in str(e) or "HTTP 403" in str(e)}   # clave caducada: no se puede preguntar, que no es que haya fallado la salida
    json.dump(out, open(sys.argv[1], "w"), ensure_ascii=False)
    print("Buffer: %d posts" % len(out.get("posts", {})) if out["ok"] else "Buffer: sin lista (%s)" % out["why"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
