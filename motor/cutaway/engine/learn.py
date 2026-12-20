"""Medianas por carril, red y unidad a los tres días de vida del vídeo.

python -m cutaway.engine.learn [--json] muestra la producción y las pruebas por
separado. La fecha real de Buffer prevalece sobre la de consulta. Los registros
históricos sin fechas se mantienen solo en este resumen descriptivo.
"""
from __future__ import annotations

import datetime as dt
import json
import math
import statistics as st
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EP_DIR = ROOT / "episodes"
FEATURES = ("style", "hook", "pillar", "duration_bucket", "loop", "captions_style", "hook_header", "experiment")
MIN_AGE_DAYS = 3
# (red, campo, etiqueta, unidad)
LANES = {"main": "Producción", "test": "Pruebas de TikTok e Instagram"}
METRICS = (
    ("tiktok", "views", "TikTok visitas", ""),
    ("tiktok", "avg_view_s", "TikTok s vistos", "s"),
    ("tiktok", "avg_view_pct", "TikTok % visto", "%"),
    ("instagram", "avg_view_pct", "Instagram % visto", "%"),
    ("instagram", "avg_view_s", "Instagram s vistos", "s"),
    ("youtube", "avg_view_pct", "YouTube % visto", "%"),
    ("youtube", "views", "YouTube visitas", ""),
    ("instagram", "views", "Instagram visitas", ""),
)


def _features(ep_id: str) -> dict:
    f = EP_DIR / f"{ep_id}.json"
    if not f.exists():
        return {}
    ep = json.loads(f.read_text())
    words = sum(len(s.get("narration", "").split()) for s in ep.get("scenes", []))
    secs = words / 3.0
    return {"lane": lane_for(ep), "style": ep.get("style", "cutaway"), "hook": (ep.get("hook") or {}).get("type", "none"), "pillar": ep.get("pillar", "?"),
            "duration_bucket": "<45s" if secs < 45 else "45-60s" if secs <= 60 else "60-90s" if secs <= 90 else ">90s",
            "loop": bool(ep.get("loop")), "captions_style": ep.get("captions_style", "chunk"),
            "hook_header": bool((ep.get("hook") or {}).get("header")), "experiment": ep.get("experiment", "—")}


def lane_for(*records: dict) -> str:
    """Basta la marca del episodio o la del registro de rendimiento."""
    return "test" if any(r.get("prueba") or r.get("lane") == "test" for r in records) else "main"


def _utc(raw) -> dt.datetime:
    # El colector guarda UTC sin sufijo. Una zona explícita sí se convierte.
    t = dt.datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
    return t.astimezone(dt.timezone.utc) if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)


def age_hours(entry: dict, net: dict) -> float | None:
    try:
        measured = _utc(net.get("data_at") or net.get("measured_at"))
        published = _utc(entry.get("published_at"))
    except ValueError:
        return None
    return (measured - published).total_seconds() / 3600


def value(entry: dict, network: str, field: str, min_age: int = MIN_AGE_DAYS, *, strict: bool = False) -> float | None:
    """En modo estricto solo se admiten mediciones con edad conocida."""
    net = (entry.get("stats") or {}).get(network) or {}
    v = net.get(field)
    if type(v) not in (int, float) or not math.isfinite(v) or v < 0:
        return None
    if field.startswith("avg_view_") and net.get("views") == 0:
        return None  # sin reproducciones no hay retención
    if not strict and not entry.get("published_at"):
        entry = {**entry, "published_at": entry.get("id", "")[:10]}
    age = age_hours(entry, net)
    if age is None:
        if strict or net.get("data_at") or net.get("measured_at"):
            return None
    elif age < 24 * min_age:
        return None
    return float(v)


def score(entry: dict) -> float | None:
    """Compatibilidad: retención de Instagram (la red con más datos de retención fiables); None si no hay.
    Ya no cae a visitas: un % y un número de visitas no se pueden promediar."""
    return value(entry, "instagram", "avg_view_pct")


def report(perf: dict, min_age: int = MIN_AGE_DAYS, lane: str = "main") -> dict:
    rows = []
    for e in perf.get("videos", []):
        feats = _features(e["id"])
        if not feats or lane_for(e, feats) != lane:
            continue
        vals = {f"{n}.{k}": value(e, n, k, min_age) for n, k, _, _ in METRICS
                if lane != "test" or n != "youtube"}
        if all(v is None for v in vals.values()):
            continue
        rows.append({"id": e["id"], **feats, **vals})
    out = {"lane": lane, "videos": len(rows), "min_age_days": min_age, "metrics": [], "by": {}}
    for n, k, label, unit in METRICS:
        key = f"{n}.{k}"
        if not any(r.get(key) is not None for r in rows):
            continue
        out["metrics"].append({"key": key, "label": label, "unit": unit})
        for f in FEATURES:
            groups: dict[str, list[float]] = {}
            for r in rows:
                if r[key] is not None:
                    groups.setdefault(str(r.get(f)), []).append(r[key])
            out["by"].setdefault(f, {})[key] = sorted(
                ({"value": g, "n": len(v), "median": round(st.median(v), 1)} for g, v in groups.items()), key=lambda x: -x["median"])
    return out


def main(argv=None) -> int:
    args = argv if argv is not None else sys.argv[1:]
    path = EP_DIR / "_performance.json"
    perf = json.loads(path.read_text()) if path.exists() else {"videos": []}
    reports = {lane: report(perf, lane=lane) for lane in LANES}
    if "--json" in args:
        print(json.dumps(reports, indent=1, ensure_ascii=False))
        return 0
    for lane, rep in reports.items():
        print(f"\n{LANES[lane]}")
        print(f"{rep['videos']} vídeos con datos · solo cifras medidas con ≥{rep['min_age_days']} días de vida · medianas por red")
        for f, per_metric in rep["by"].items():
            print(f"\n{f}:")
            for m in rep["metrics"]:
                gs = per_metric.get(m["key"], [])
                if not gs:
                    continue
                cells = "  ".join(f"{g['value']} {g['median']}{m['unit']} (n={g['n']}{'*' if g['n'] < 3 else ''})" for g in gs)
                print(f"  {m['label']:>18}: {cells}")
    print("\n* n<3: solo orienta. Las redes no se mezclan; compara grupos dentro de la misma fila.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
