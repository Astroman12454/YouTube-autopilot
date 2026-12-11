"""Aprender de nuestros propios vídeos (26-11-2026; corregido el 5-12-2026).

episodes/_performance.json guarda, por vídeo publicado, las cifras de cada red (Buffer, vidIQ/YouTube Studio, TikTok…).
Este script las cruza con lo que el motor sabe de cada episodio (estilo, gancho, pilar, duración, bucle, subtítulos) y dice qué
funciona mejor en Mayday Atlas. Uso: python -m cutaway.engine.learn  (--json para la salida en bruto).

Corrección 5-12-2026: la versión anterior mezclaba unidades. Si un vídeo no tenía retención, usaba la SUMA de visitas como
«puntuación» y la promediaba con porcentajes de retención de otros vídeos (Apollo 13 = 442, BA 5390 = 744…). Eso inflaba los grupos
`investigation` y `stakes`. Ahora cada red se mide por separado y en sus propias unidades, con medianas:
  - TikTok: segundos vistos de media (avg_view_s) y % visto; Instagram: % visto; YouTube: visitas (Buffer no da retención de YT).
  - Solo cuentan vídeos con ≥ MIN_AGE_DAYS días de vida al medir (la cifra de un vídeo de 5 h no se compara con una de 5 días).
Con menos de 3 vídeos por grupo solo orienta. Muestras pequeñas: tendencias, no pruebas.
"""
from __future__ import annotations

import datetime as dt
import json
import statistics as st
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EP_DIR = ROOT / "episodes"
FEATURES = ("style", "hook", "pillar", "duration_bucket", "loop", "captions_style", "hook_header", "experiment")
MIN_AGE_DAYS = 3
# (red, campo, etiqueta, unidad)
METRICS = (
    ("tiktok", "avg_view_s", "TikTok s vistos", "s"),
    ("tiktok", "avg_view_pct", "TikTok % visto", "%"),
    ("instagram", "avg_view_pct", "Instagram % visto", "%"),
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
    return {"style": ep.get("style", "cutaway"), "hook": (ep.get("hook") or {}).get("type", "none"), "pillar": ep.get("pillar", "?"),
            "duration_bucket": "<45s" if secs < 45 else "45-60s" if secs <= 60 else "60-90s" if secs <= 90 else ">90s",
            "loop": bool(ep.get("loop")), "captions_style": ep.get("captions_style", "chunk"),
            "hook_header": bool((ep.get("hook") or {}).get("header")), "experiment": ep.get("experiment", "—")}


def _published(entry: dict) -> dt.date | None:
    raw = entry.get("published_at") or entry.get("id", "")[:10]
    try:
        return dt.date.fromisoformat(raw[:10])
    except ValueError:
        return None


def _age_days(entry: dict, net: dict) -> int | None:
    pub = _published(entry)
    try:
        measured = dt.date.fromisoformat(str(net.get("measured_at", ""))[:10])
    except ValueError:
        return None
    return (measured - pub).days if pub else None


def value(entry: dict, network: str, field: str, min_age: int = MIN_AGE_DAYS) -> float | None:
    """Cifra de una red y un campo, solo si el vídeo tenía edad suficiente al medirse. Nunca mezcla redes ni unidades."""
    net = (entry.get("stats") or {}).get(network) or {}
    v = net.get(field)
    if not isinstance(v, (int, float)):
        return None
    age = _age_days(entry, net)
    if age is not None and age < min_age:
        return None
    return float(v)


def score(entry: dict) -> float | None:
    """Compatibilidad: retención de Instagram (la red con más datos de retención fiables); None si no hay.
    Ya no cae a visitas: un % y un número de visitas no se pueden promediar."""
    return value(entry, "instagram", "avg_view_pct")


def report(perf: dict, min_age: int = MIN_AGE_DAYS) -> dict:
    rows = []
    for e in perf.get("videos", []):
        feats = _features(e["id"])
        if not feats:
            continue
        vals = {f"{n}.{k}": value(e, n, k, min_age) for n, k, _, _ in METRICS}
        if all(v is None for v in vals.values()):
            continue
        rows.append({"id": e["id"], **feats, **vals})
    out = {"videos": len(rows), "min_age_days": min_age, "metrics": [], "by": {}}
    for n, k, label, unit in METRICS:
        key = f"{n}.{k}"
        if not any(r[key] is not None for r in rows):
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
    rep = report(perf)
    if "--json" in args:
        print(json.dumps(rep, indent=1, ensure_ascii=False))
        return 0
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
