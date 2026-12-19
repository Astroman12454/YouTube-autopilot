"""Retención segundo a segundo (Luis, 19-12-2026, mejora 4 de 10: «cada vídeo tendría su gráfica de dónde se va la gente»).

Con la API de YouTube Analytics (informe `audienceWatchRatio` por `elapsedVideoTimeRatio`, 100 puntos del vídeo) guarda en
_performance.json → videos[].retention la curva de cada Short con 2+ días, y localiza las CAÍDAS: los tramos donde más gente se va,
con el segundo, la escena y su frase (por el reparto de palabras de la narración). El análisis diario las lista; el carril de pruebas
las usa como «lo que no funciona». Necesita que el token de YouTube tenga el permiso `yt-analytics.readonly`: sin él, se anota
«falta permiso» y no hace nada más (todo lo demás sigue igual).
"""
from __future__ import annotations

import datetime as dt
import json
import sys
import urllib.parse
from pathlib import Path

API = "https://youtubeanalytics.googleapis.com/v2/reports"
MIN_AGE_D = 2


def video_id(link: str | None) -> str | None:
    if not link:
        return None
    for pre in ("/shorts/", "v=", "youtu.be/"):
        if pre in link:
            return link.split(pre, 1)[1].split("?")[0].split("&")[0].split("/")[0]
    return None


def fetch_curve(vid: str, tok: str, start: str, end: str) -> list[tuple[float, float]]:
    sys.path.insert(0, str(Path.cwd() / "publisher"))
    import youtube_upload as yu
    q = urllib.parse.urlencode({"ids": "channel==MINE", "metrics": "audienceWatchRatio", "dimensions": "elapsedVideoTimeRatio",
                                "filters": f"video=={vid}", "startDate": start, "endDate": end})
    st, _, b = yu._req(f"{API}?{q}", headers={"Authorization": f"Bearer {tok}"}, timeout=30)
    if st == 403:
        raise PermissionError("falta el permiso yt-analytics.readonly en el token de YouTube")
    if st != 200:
        raise RuntimeError(f"YouTube Analytics {st}: {b[:200]!r}")
    rows = json.loads(b).get("rows") or []
    return [(float(r[0]), float(r[1])) for r in rows]


def drops(curve: list[tuple[float, float]], duration_s: float, k: int = 3) -> list[dict]:
    """Los k tramos donde más se cae la curva (pérdida entre puntos seguidos), sin contar el primer 2 % (el deslizamiento normal)."""
    out = []
    for (a, ra), (b, rb) in zip(curve, curve[1:]):
        if a < 0.02:
            continue
        out.append({"t": round(b * duration_s, 1), "loss": round(ra - rb, 3)})
    return sorted(out, key=lambda x: -x["loss"])[:k]


def where(ep: dict, t: float, duration_s: float) -> dict:
    """Escena y frase de un segundo del vídeo, por el reparto de palabras (la voz habla a ritmo casi constante)."""
    sc = ep.get("scenes") or []
    n = [len(str(s.get("narration", "")).split()) for s in sc]
    tot = sum(n) or 1
    acc = 0.0
    for s, w in zip(sc, n):
        acc += w / tot * duration_s
        if t <= acc + 1e-6:
            return {"scene": s.get("id"), "line": s.get("narration")}
    return {"scene": sc[-1].get("id") if sc else None, "line": sc[-1].get("narration") if sc else None}


def update(perf_path: Path = Path("episodes/_performance.json"), ep_dir: Path = Path("episodes")) -> list[str]:
    """Rellena las curvas que falten. Devuelve líneas para el informe diario."""
    perf = json.loads(perf_path.read_text(encoding="utf-8"))
    sys.path.insert(0, str(Path.cwd() / "publisher"))
    try:
        import youtube_upload as yu
        tok = yu.access_token()
    except Exception as err:   # noqa: BLE001
        return [f"retención: sin token de YouTube ({err})"]
    today = dt.date.today()
    lines, done = [], 0
    for v in perf.get("videos", []):
        vid = video_id((v.get("links") or {}).get("youtube"))
        if not vid or v.get("retention") or not v.get("published_at"):
            continue
        pub = dt.date.fromisoformat(v["published_at"][:10])
        if (today - pub).days < MIN_AGE_D:
            continue
        try:
            curve = fetch_curve(vid, tok, pub.isoformat(), today.isoformat())
        except PermissionError as err:
            return [f"retención: {err} (paso pendiente de Luis)"]
        except Exception as err:   # noqa: BLE001
            lines.append(f"retención {v['id']}: {err}")
            continue
        if not curve:
            continue
        try:
            ep = json.loads((ep_dir / f"{v['id']}.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            ep = {}
        dur = float(v.get("duration_s") or 0) or max(8.0, sum(len(str(s.get("narration", "")).split()) for s in ep.get("scenes") or []) / 2.9)
        ds = [{**d, **where(ep, d["t"], dur)} for d in drops(curve, dur)]
        v["retention"] = {"curve": [[round(a, 3), round(r, 3)] for a, r in curve], "drops": ds, "at": today.isoformat()}
        done += 1
        if ds:
            lines.append(f"{v['id']}: se van sobre todo en el s{ds[0]['t']} (−{round(ds[0]['loss'] * 100)} %), escena {ds[0]['scene']}: «{ds[0]['line']}»")
    if done:
        perf_path.write_text(json.dumps(perf, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return lines or ["retención: nada nuevo que medir"]


if __name__ == "__main__":
    print("\n".join(update()))
