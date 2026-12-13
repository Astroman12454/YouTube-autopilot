#!/usr/bin/env python3
"""Borra publicaciones PROGRAMADAS de Buffer por id (solo las que siguen en «scheduled» o «draft»; nunca una ya enviada).

Luis (11-12-2026): «súbelo ya, no a las 12» → se borra lo programado y se publica con mode=now. Uso en Actions:
BUFFER_API_KEY=… python publisher/buffer_delete.py ID1,ID2,…
"""
import json, os, sys, urllib.request

from buffer_status import post_status

ENDPOINT = "https://api.buffer.com"


def gql(query: str, key: str) -> dict:
    req = urllib.request.Request(ENDPOINT, data=json.dumps({"query": query}).encode(), method="POST",
                                 headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=35) as r:
        return json.load(r)


def main(ids: list[str]) -> int:
    key = os.environ["BUFFER_API_KEY"].strip(); bad = 0
    for pid in ids:
        st = post_status(pid, key)["status"]
        if st not in ("scheduled", "draft"):
            print(f"{pid}: estado {st}, no se borra"); bad += 1; continue
        out = gql("mutation { deletePost(input: { id: " + json.dumps(pid) + " }) { __typename } }", key)
        print(pid, "→", json.dumps(out)[:300])
        if out.get("errors"): bad += 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main([p.strip() for p in sys.argv[1].split(",") if p.strip()]))
