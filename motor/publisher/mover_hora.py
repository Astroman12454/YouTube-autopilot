#!/usr/bin/env python3
"""Cambia la HORA de lo que ya está programado en Buffer y nada más: el vídeo, el texto y la red se quedan como están.

29-12-2026 (Luis: «quiero que un par de días solo haya de esos, hay que cambiar los de mañana»). Sin borrar y volver a crear: no hay hueco ni duplicado, y el identificador de
la publicación no cambia (otros procesos lo usan). Lo subido a YouTube por la API (privado con hora) no se puede mover desde aquí: solo en YouTube Studio.

Uso (en Actions): PUBLISH_CONFIRM=YES BUFFER_API_KEY=… python publisher/mover_hora.py --moves "ID|red=2027-01-01T18:00+01:00|red=…;ID2|…" --published-dir DIR
Cada DIR/<ID>.json es el published.json del episodio; se reescribe con la hora nueva.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buffer_check import graphql  # noqa: E402
from cambiar_video import Q, when, why_not  # noqa: E402

NETS = ("youtube", "tiktok", "instagram")


def parse(moves):
    """"ID|red=hora|red=hora;ID2|…" → [(id, red, hora UTC)]. Una hora sin zona no vale."""
    out = []
    for part in [p.strip() for p in moves.replace("\n", ";").split(";") if p.strip()]:
        eid, *nets = [x.strip() for x in part.split("|")]
        if not nets:
            raise ValueError(f"{eid}: falta la red y la hora")
        for n in nets:
            net, _, t = n.partition("=")
            d = when(t)
            if net not in NETS or d.tzinfo is None:
                raise ValueError(f"{eid}: «{n}» no es red=hora con zona")
            out.append((eid, net, d.astimezone(timezone.utc)))
    return out


def move(post_id, due, key, ask=graphql, now=None):
    before = ask(Q % json.dumps(post_id), key).get("post")
    no = why_not(before, now)
    if no:
        return {"ok": False, "changed": False, "why": no}
    if due <= (now or datetime.now(timezone.utc)):
        return {"ok": False, "changed": False, "why": "la hora nueva ya ha pasado"}
    iso = due.strftime("%Y-%m-%dT%H:%M:%S.000Z")
    r = ask("mutation E { editPost(input: { id: " + json.dumps(post_id) + ' mode: customScheduled dueAt: "' + iso + '" }) '
            "{ ... on PostActionSuccess { post { id status dueAt } } ... on MutationError { message } } }", key).get("editPost") or {}
    if not r.get("post"):
        return {"ok": False, "changed": False, "why": r.get("message") or "Buffer no aceptó el cambio"}
    after = ask(Q % json.dumps(post_id), key).get("post") or {}
    bad = [w for w, a, b in (("estado", after.get("status"), "scheduled"), ("texto", after.get("text"), before.get("text")), ("vídeo", len(after.get("assets") or []), len(before.get("assets") or []))) if a != b]
    if abs((when(after.get("dueAt") or before["dueAt"]) - due).total_seconds()) > 60:
        bad.append(f"hora: {after.get('dueAt')}")
    return {"ok": not bad, "changed": True, "why": ", ".join(bad), "dueAt": after.get("dueAt")}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--moves", required=True); ap.add_argument("--published-dir", required=True)
    a = ap.parse_args(argv)
    if os.environ.get("PUBLISH_CONFIRM") != "YES":
        ap.error("bloqueado: falta PUBLISH_CONFIRM=YES")
    key = (os.environ.get("BUFFER_API_KEY") or "").strip(); bad = 0
    for eid, net, due in parse(a.moves):
        f = Path(a.published_dir) / f"{eid}.json"; pub = json.loads(f.read_text(encoding="utf-8")); p = (pub.get("posts") or {}).get(net) or {}
        if not p.get("ok") or not p.get("post_id"):
            print(f"{eid} {net}: no está programado, no hay nada que mover"); bad += 1; continue
        if p.get("via") == "direct":
            print(f"{eid} {net}: subido a YouTube por la API ({p.get('url')}): la hora se cambia en YouTube Studio"); bad += 1; continue
        r = move(p["post_id"], due, key)
        print(f"{eid} {net}:", ("MOVIDO, sale " + str(r["dueAt"])) if r["ok"] else ("SIN MOVER — " if not r["changed"] else "MOVIDO, PERO ") + r["why"])
        if r["changed"]:
            p["due_at"] = r.get("dueAt"); f.write_text(json.dumps(pub, indent=2) + "\n", encoding="utf-8")
        bad += 0 if r["ok"] else 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
