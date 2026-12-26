"""Hora de publicación por red (Luis, 19-12-2026, mejora 10 de 10: «ajustar las horas de TikTok e IG a cuándo está despierto el
público de EE. UU., con las cifras reales de cada red»).

Con `_performance.json` (hora de salida + visitas de cada red) calcula, por red y por franja de hora de Madrid, la mediana de visitas
relativa (cada vídeo frente a la mediana de su red). Si una franja gana con claridad (≥ MIN_VIDEOS en ella y en la actual, y +25 %),
`apply()` guarda en channel.json → humor.network_offsets el desplazamiento en minutos de esa red respecto a la hora del hueco; la
publicación (mayday_publish) sale en cada red a su hora. YouTube no se mueve (las horas de los huecos las decide Luis); el desplazamiento
está acotado a ±4 h. Sin datos suficientes no cambia nada. Lo ejecuta el análisis diario y lo anota en su informe.
"""
from __future__ import annotations

import datetime as dt
import json
import statistics
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path.cwd()
MAD = ZoneInfo("Europe/Madrid")
BANDS = [(12, 15), (15, 18), (18, 21), (21, 24), (0, 3)]   # franjas de Madrid (EE. UU.: de la mañana a la noche)
MIN_VIDEOS = 5
GAIN = 1.25
NETS = ("tiktok", "instagram")


def _band(h: int) -> tuple[int, int] | None:
    return next((b for b in BANDS if b[0] <= h < b[1]), None)


def table(perf: dict | None = None) -> dict:
    """{red: {franja: [visitas relativas]}}"""
    if perf is None:
        try:
            perf = json.loads((ROOT / "episodes" / "_performance.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {}
    out: dict = {}
    for net in NETS:
        rows = []
        for v in perf.get("videos", []):
            st = (v.get("stats") or {}).get(net) or {}
            if not v.get("published_at") or not st.get("views"):
                continue
            t = dt.datetime.fromisoformat(v["published_at"]).replace(tzinfo=dt.timezone.utc).astimezone(MAD) if len(v["published_at"]) <= 16 else \
                dt.datetime.fromisoformat(v["published_at"]).astimezone(MAD)
            b = _band(t.hour)
            if b:
                rows.append((b, float(st["views"])))
        if not rows:
            continue
        med = statistics.median(x for _, x in rows) or 1
        for b, x in rows:
            out.setdefault(net, {}).setdefault(b, []).append(x / med)
    return out


def recommend(tab: dict, current_hour: int = 19) -> dict:
    """{red: (franja recomendada, ganancia, minutos de desplazamiento)} solo cuando hay datos claros."""
    rec = {}
    cur = _band(current_hour)
    for net, bands in tab.items():
        ok = {b: statistics.median(v) for b, v in bands.items() if len(v) >= MIN_VIDEOS}
        if cur not in ok or not ok:
            continue
        best = max(ok, key=ok.get)
        if best != cur and ok[best] >= GAIN * ok[cur]:
            shift = ((best[0] - cur[0]) % 24) * 60
            shift = shift - 24 * 60 if shift > 12 * 60 else shift
            rec[net] = (best, round(ok[best] / ok[cur], 2), max(-240, min(240, shift)))
    return rec


def apply(channel: Path | None = None) -> list[str]:
    """Guarda los desplazamientos recomendados en channel.json y devuelve líneas para el informe diario."""
    rec = recommend(table())
    lines = [f"{n}: mejor franja {b[0]:02d}–{b[1]:02d} h de Madrid (×{g}); se publica {m:+d} min respecto al hueco" for n, (b, g, m) in rec.items()]
    if not rec:
        return ["horas por red: aún sin datos claros (≥ 5 vídeos por franja); se sigue con la hora del hueco"]
    p = channel or ROOT / "channel.json"
    c = json.loads(p.read_text(encoding="utf-8"))
    offs = c.setdefault("humor", {}).setdefault("network_offsets", {})
    for n, (_, _, m) in rec.items():
        offs[n] = m
    p.write_text(json.dumps(c, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return lines


def offset_due(net: str, due_at: str | None, channel: dict, now: dt.datetime | None = None) -> str | None:
    """Hora de salida de una red: la del hueco + su desplazamiento (YouTube nunca se mueve). Si con el desplazamiento la hora ya ha pasado, la del hueco
    (26-12-2026: el TikTok de Rocco va 3 h antes; con el render tarde se pedía una hora pasada, Buffer la rechazaba y ese día no salía en TikTok)."""
    m = int(((channel.get("humor") or {}).get("network_offsets") or {}).get(net, 0) or 0)
    if not due_at or not m or net == "youtube":
        return due_at
    t = dt.datetime.fromisoformat(due_at.replace("Z", "+00:00")) + dt.timedelta(minutes=m)
    if now is not None and t < now + dt.timedelta(minutes=3):
        return due_at
    return t.isoformat().replace("+00:00", "Z")
