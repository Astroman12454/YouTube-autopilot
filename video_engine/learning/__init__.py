"""Aprendizaje con datos reales: une lo que el motor produjo (rasgos del vídeo) con lo que midió cada plataforma.

- `features(manifest)`: duración, nota de guion, encaje de historia, acciones, planos, nota QA automática.
- `record(episode, platform, window_h, metrics, source)`: añade una observación (24 h o 72 h) al registro.
- `summary()`: medias por plataforma y ventana; con menos de MIN_N observaciones lo dice y no compara.
Regla: nunca se inventan cifras ni se afirma que un rasgo *causa* un resultado; como mucho, «coincide con».
"""
from __future__ import annotations

import json
from datetime import date
from pathlib import Path

LEDGER = Path(__file__).resolve().parent / "ledger.json"
WINDOWS = (24, 72)
MIN_N = 8


def load() -> dict:
    return json.loads(LEDGER.read_text(encoding="utf-8"))


def features(manifest: dict) -> dict:
    acts = [a.split("@")[0] for s in ((manifest.get("animation") or {}).get("scenes") or {}).values() for a in s.get("actions", [])]
    return {"duration_s": (manifest.get("video") or {}).get("duration_s"),
            "script_score": (manifest.get("retention") or {}).get("score"),
            "story_fit": (manifest.get("story_fit") or {}).get("score"),
            "qa_auto": (manifest.get("scorecard") or {}).get("overall_auto_score"),
            "scenes": len(manifest.get("scenes") or []), "actions": sorted(set(acts))}


def record(episode: str, platform: str, window_h: int, metrics: dict, source: str, feats: dict | None = None, path: Path = LEDGER) -> dict:
    if window_h not in WINDOWS:
        raise ValueError(f"ventana {window_h} h no válida; usa {WINDOWS}")
    if not source:
        raise ValueError("cada dato necesita su fuente (export de la plataforma, captura, API)")
    bad = {k: v for k, v in metrics.items() if not isinstance(v, (int, float)) or v < 0}
    if bad:
        raise ValueError(f"métricas no numéricas o negativas: {bad}")
    led = json.loads(path.read_text(encoding="utf-8"))
    obs = {"episode": episode, "platform": platform, "window_h": window_h, "metrics": metrics, "source": source,
           "recorded": date.today().isoformat(), **({"features": feats} if feats else {})}
    led["observations"] = [o for o in led["observations"] if (o["episode"], o["platform"], o["window_h"]) != (episode, platform, window_h)] + [obs]
    path.write_text(json.dumps(led, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return obs


def summary(led: dict | None = None) -> dict:
    led = led or load()
    out = {}
    for o in led["observations"]:
        k = f"{o['platform']}@{o['window_h']}h"
        out.setdefault(k, []).append(o)
    res = {}
    for k, obs in out.items():
        n = len(obs)
        r = {"n": n}
        for m in ("views", "avg_watch_s", "likes", "shares"):
            vals = [o["metrics"][m] for o in obs if m in o["metrics"]]
            if vals:
                r[f"mean_{m}"] = round(sum(vals) / len(vals), 2)
        ratios = [o["metrics"]["avg_watch_s"] / o["features"]["duration_s"] for o in obs
                  if "avg_watch_s" in o["metrics"] and (o.get("features") or {}).get("duration_s")]
        if ratios:
            r["mean_watch_ratio"] = round(sum(ratios) / len(ratios), 3)
        r["conclusion"] = ("muestra insuficiente: no se comparan rasgos" if n < MIN_N
                           else "solo correlaciones descriptivas; no implica causa")
        res[k] = r
    return res


if __name__ == "__main__":
    print(json.dumps(summary(), indent=1, ensure_ascii=False))
