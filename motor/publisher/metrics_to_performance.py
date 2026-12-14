#!/usr/bin/env python3
"""Cifras diarias → episodes/_performance.json (Luis, 14-12-2026: «6 intentos al día, ver cuál coge más visitas y retención»).

Uso: python3 publisher/metrics_to_performance.py metrics.json PUB_DIR episodes/_performance.json
- metrics.json: salida de buffer_post_metrics.py (Buffer: Instagram, TikTok y YouTube cuando sale por Buffer).
- PUB_DIR/<id>/published.json (+ manifest.json): lo publicado; los YouTube subidos por la API directa se miden con la API de YouTube
  (videos.list statistics, permiso youtube.readonly; secretos YT_OAUTH_*), si están configurados.
Por vídeo y red guarda views, likes, comments, shares, saves, avg_view_s, avg_view_pct y measured_at (UTC), y una línea en history.
Solo lectura en Buffer y YouTube: no cambia nada fuera de este archivo.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))

KEYS = {"views": "views", "reactions": "likes", "likes": "likes", "comments": "comments", "shares": "shares", "saves": "saves",
        "reach": "reach", "impressions": "impressions", "follows": "follows"}   # todo lo que da Buffer (Luis: «fijarse en todos los detalles»)
HISTORY_MAX = 12


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def buffer_stats(m: dict, duration: float | None) -> dict:
    out = {}
    for k, dst in KEYS.items():
        v = _num(m.get(k))
        if v is not None:
            out[dst] = int(v)
    er = _num(m.get("engagementRate"))
    if er is not None:
        out["engagement_rate"] = round(er, 2)
    t = _num(m.get("averageTimeWatched"))
    if t is not None:
        t = t / 1000 if t > 600 else t   # Buffer da segundos; si viniera en milisegundos se convierte
        out["avg_view_s"] = round(t, 2)
        if duration:
            out["avg_view_pct"] = round(min(100.0, 100 * t / duration), 1)
    return out


def youtube_stats(ids: list[str]) -> dict[str, dict]:
    if not ids:
        return {}
    try:
        import youtube_upload as yu
        if not yu.configured():
            return {}
        tok = yu.access_token()
    except Exception as e:   # noqa: BLE001 — sin credenciales o caducadas: se sigue con Buffer
        print("YouTube API:", e)
        return {}
    out = {}
    for i in range(0, len(ids), 50):
        q = urllib.parse.urlencode({"part": "statistics", "id": ",".join(ids[i:i + 50])})
        st, _, b = yu._req(f"https://www.googleapis.com/youtube/v3/videos?{q}", headers={"Authorization": f"Bearer {tok}"}, timeout=30)
        if st != 200:
            print("YouTube API videos.list:", st, b[:200])
            continue
        for it in json.loads(b).get("items", []):
            s = it.get("statistics", {})
            out[it["id"]] = {"views": int(s.get("viewCount", 0)), "likes": int(s.get("likeCount", 0)), "comments": int(s.get("commentCount", 0))}
    return out


def _is_test(pub_dir: Path, eid: str, perf_dir: Path | None) -> bool:
    for d in [x for x in (perf_dir, Path(__file__).resolve().parents[1] / "episodes") if x]:
        try:
            return json.loads((d / f"{eid}.json").read_text(encoding="utf-8")).get("lane") == "test"
        except (OSError, ValueError):
            continue
    return False


def merge(perf: dict, metrics: dict, pub_dir: Path, now: str, perf_dir: Path | None = None) -> int:
    vids = {v["id"]: v for v in perf.setdefault("videos", [])}
    pubs = {}
    for f in sorted(pub_dir.glob("*/published.json")):
        try:
            pubs[f.parent.name] = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            pass
    direct = {eid: p["posts"]["youtube"]["post_id"] for eid, p in pubs.items()
              if (p.get("posts") or {}).get("youtube", {}).get("via") == "direct" and p["posts"]["youtube"].get("post_id")}
    # los que salen por Buffer también se miden con la API: Buffer refresca una vez al día y deja en 0 los recién publicados (14-12-2026)
    ytid = dict(direct)
    links = [(eid, ((n_ or {}).get("youtube") or {}).get("link")) for eid, n_ in metrics.items()]
    links += [(eid, (v_.get("links") or {}).get("youtube")) for eid, v_ in vids.items()]   # el enlace ya guardado vale si Buffer falla
    for eid, link in links:
        m = re.search(r"(?:shorts/|v=|youtu\.be/)([\w-]{11})", str(link or ""))
        if m:
            ytid.setdefault(eid, m.group(1))
    yt = youtube_stats(sorted(set(ytid.values())))
    n = 0
    for eid in sorted(set(metrics) | set(direct) | {e for e in ytid if ytid[e] in yt}):
        pub = pubs.get(eid, {})
        dur = None
        mf = pub_dir / eid / "manifest.json"
        if mf.exists():
            try:
                m = json.loads(mf.read_text(encoding="utf-8"))
                dur = _num(m.get("duration_s") or (m.get("qa") or {}).get("duration_s"))
            except ValueError:
                pass
        v = vids.get(eid)
        if v is None:
            v = {"id": eid, "published_at": None, "links": {}, "stats": {}}
            perf["videos"].append(v)
            vids[eid] = v
        if _is_test(pub_dir, eid, perf_dir):   # Luis (14-12-2026): las pruebas de IG/TikTok se comparan aparte
            v["prueba"] = True
        if not v.get("published_at") and pub.get("due_at"):
            v["published_at"] = str(pub["due_at"])[:16]
        nets = dict(metrics.get(eid) or {})
        for net, d in nets.items():
            if d.get("link"):
                v.setdefault("links", {})[net] = d["link"]
            s = buffer_stats(d.get("metrics") or {}, dur)
            if net == "youtube" and ytid.get(eid) in yt:   # manda la API (más fresca); de Buffer solo el engagement
                s = {k: x for k, x in s.items() if k not in yt[ytid[eid]]}
            if s:
                s["data_at"] = str(d.get("updated") or now)[:16]   # hora real del dato: Buffer refresca una vez al día
                _put(v, net, s, now, "buffer")
                n += 1
        if ytid.get(eid) in yt:
            v.setdefault("links", {}).setdefault("youtube", f"https://youtube.com/shorts/{ytid[eid]}")
            _put(v, "youtube", {**yt[ytid[eid]], "data_at": now}, now, "youtube_api")
            n += 1
    return n


def _put(v: dict, net: str, s: dict, now: str, src: str) -> None:
    cur = v.setdefault("stats", {}).setdefault(net, {})
    cur.update(s)
    cur["measured_at"] = now
    cur["source"] = src
    h = cur.setdefault("history", [])
    h.append({"at": now, **{k: s[k] for k in ("views", "likes", "comments", "shares", "saves", "follows", "avg_view_s", "avg_view_pct") if k in s}})
    del h[:-HISTORY_MAX]


def main(argv=None) -> int:
    a = argv or sys.argv[1:]
    metrics = json.loads(Path(a[0]).read_text(encoding="utf-8")) if Path(a[0]).exists() else {}
    perf_path = Path(a[2])
    perf = json.loads(perf_path.read_text(encoding="utf-8"))
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M")
    n = merge(perf, metrics, Path(a[1]), now, perf_path.parent)
    perf_path.write_text(json.dumps(perf, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{n} cifras guardadas en {perf_path} ({now} UTC)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
