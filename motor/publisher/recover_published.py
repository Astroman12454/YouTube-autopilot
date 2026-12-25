#!/usr/bin/env python3
"""Rehace published.json leyendo Buffer (SOLO LECTURA) cuando se perdió al guardarlo.

25-12-2026: cuatro vídeos quedaron programados en Buffer pero sin apuntar en la rama renders (otro render la movió mientras se bajaba):
sin sus post_id no se confirma la salida ni se recogen las cifras. Aquí se buscan en los últimos 100 posts por canal y texto.
Uso: BUFFER_API_KEY=... python publisher/recover_published.py <id del episodio> SALIDA.json
"""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buffer_check import cached_channel_ids  # noqa: E402

LIVE = ("scheduled", "sending", "sent")


def _flat(text) -> str:
    return " ".join(str(text or "").split())


def match(release: dict, channels: dict, posts: dict) -> dict:
    """red → post. Mismo canal y mismo texto (el de la ficha, tal como se publica); si hay varios, el más reciente que siga vivo."""
    out = {}
    for net in ("instagram", "tiktok", "youtube"):
        want = _flat((release.get(net) or {}).get("text"))
        for post in posts.values():   # vienen del más reciente al más antiguo
            if want and post.get("channelId") == channels.get(net) and post.get("status") in LIVE and _flat(post.get("text")) == want:
                out[net] = post
                break
    return out


def rebuild(ep_id: str, found: dict, entry: dict | None = None) -> dict:
    pub = (entry or {}).get("published")
    pub = pub if isinstance(pub, dict) else {}
    due = pub.get("due_at") or min((str(p.get("dueAt")) for n, p in found.items() if n != "youtube" and p.get("dueAt")), default=None) \
        or next((p.get("dueAt") for p in found.values()), None)
    return {"episode_id": ep_id, "mode": pub.get("mode") or "later", "due_at": due, "recovered": True,
            "posts": {n: {"ok": True, "via": "buffer", "post_id": p["id"]} for n, p in found.items()}}


def main():
    ep_id, out = Path(sys.argv[1]).stem, sys.argv[2]
    key = (os.environ.get("BUFFER_API_KEY") or "").strip()
    channels = cached_channel_ids()
    if not key or not channels:
        raise SystemExit("Falta BUFFER_API_KEY o episodes/_buffer_channels.json")
    from buffer_posts import recent_posts
    from mayday_publish import load_release
    found = match(load_release(f"episodes/releases/{ep_id}.json"), channels, recent_posts(key, "text"))
    try:
        rows = json.loads(Path("episodes/_produced.json").read_text(encoding="utf-8")).get("episodes", [])
    except (OSError, ValueError):
        rows = []
    entry = next((e for e in rows if e.get("id") == ep_id), None)
    need = ((entry or {}).get("published") or {}).get("networks") if isinstance((entry or {}).get("published"), dict) else None
    lost = [n for n in (need or []) if n not in found]
    if not found or lost:
        raise SystemExit(f"{ep_id}: en Buffer no aparece {', '.join(lost) or 'ningún post suyo'}")
    data = rebuild(ep_id, found, entry)
    Path(out).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print("recuperado de Buffer:", json.dumps(data["posts"]))


if __name__ == "__main__":
    main()
