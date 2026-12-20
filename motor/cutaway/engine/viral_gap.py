"""En qué se diferencian nuestros vídeos de los virales analizados (`ideas/virales/*.json`), en cifras (B10, 20-12-2026).

Compara lo que se puede medir sin renderizar: duración, palabras por segundo, segundos por plano, planos con la cámara quieta y
primeros planos. Las fichas se separan en dos familias porque no se parecen: CONTADAS (con narrador, ≥ 1 palabra/s) y MUDAS
(animación con música, casi sin texto). Uso: python -m cutaway.engine.viral_gap [n_últimos]
"""
from __future__ import annotations

import json
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VIRAL_DIR = ROOT / "ideas" / "virales"
EP_DIR = ROOT / "episodes"
NARRATED_WPS = 1.0          # por debajo, la ficha es de las «mudas»
CLOSE = ("close", "insert", "pov", "detail", "extreme")
METRICS = (("duration_s", "duración (s)"), ("wps", "palabras por segundo"), ("shot_s", "segundos por plano"),
           ("static", "planos con la cámara quieta"), ("close", "primeros planos y detalles"))


def ficha_stats(d: dict) -> dict | None:
    shots = [s for s in d.get("shots") or [] if isinstance(s.get("t0"), (int, float)) and isinstance(s.get("t1"), (int, float)) and s["t1"] > s["t0"]]
    if len(shots) < 3:
        return None
    dur = float(d.get("duration_s") or shots[-1]["t1"])
    words = sum(int(s.get("words") or 0) for s in shots)
    kind = [str(s.get("shot") or "").lower() for s in shots]
    cam = [str(s.get("camera") or "").lower() for s in shots]
    return {"duration_s": dur, "wps": words / dur, "shot_s": statistics.median(s["t1"] - s["t0"] for s in shots),
            "static": sum(c.startswith("static") for c in cam) / len(shots), "close": sum(k.startswith(CLOSE) for k in kind) / len(shots)}


def episode_stats(ep: dict, wps: float) -> dict | None:
    """Lo mismo, estimado desde el guion: la voz del humor va a `wps` palabras/s sin huecos, y cada beat es al menos un plano."""
    scs = ep.get("scenes") or []
    words = sum(len(str(s.get("narration", "")).split()) for s in scs)
    beats = [b for s in scs for b in (s.get("visual") or {}).get("beats") or []]
    if not words or len(beats) < 3:
        return None
    dur = words / wps

    def close(b: dict) -> bool:
        st = str(b.get("stage") or "")
        return bool(b.get("insert") or b.get("cam") == "face" or st.endswith((":two", ":detail"))
                    or any(isinstance(g, dict) and g.get("pov") for g in b.get("graphics") or []))
    return {"duration_s": dur, "wps": wps, "shot_s": dur / len(beats),
            "static": sum(not b.get("cam") for b in beats) / len(beats), "close": sum(close(b) for b in beats) / len(beats)}


def _median(rows: list[dict]) -> dict | None:
    return {k: statistics.median(r[k] for r in rows) for k, _ in METRICS} if rows else None


def fichas(folder: Path | None = None) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {"contadas": [], "mudas": []}
    for f in sorted((folder or VIRAL_DIR).glob("*.json")):
        try:
            st = ficha_stats(json.loads(f.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            continue
        if st:
            out["contadas" if st["wps"] >= NARRATED_WPS else "mudas"].append(st)
    return out


def ours(n: int = 12, folder: Path | None = None, wps: float | None = None) -> list[dict]:
    if wps is None:
        from .run import HUMOR_WPS as wps   # ritmo real de la voz del humor
    rows = []
    for f in sorted((folder or EP_DIR).glob("20*.json"), reverse=True):
        try:
            ep = json.loads(f.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if ep.get("format") != "humor" or ep.get("prueba") or ep.get("viral_ref"):   # las recreaciones ya copian el ritmo de su ficha
            continue
        st = episode_stats(ep, wps)
        if st:
            rows.append(st)
        if len(rows) >= n:
            break
    return rows


def gaps(n: int = 12, viral_dir: Path | None = None, ep_dir: Path | None = None, wps: float | None = None) -> dict:
    """{familia: {métrica: (nuestro, viral, nuestro/viral)}} + la mayor diferencia de cada familia (`top`)."""
    me = _median(ours(n, ep_dir, wps))
    out: dict = {"ours": me, "families": {}, "top": {}}
    if not me:
        return out
    for fam, rows in fichas(viral_dir).items():
        ref = _median(rows)
        if not ref or len(rows) < 2:
            continue
        table = {}
        for k, _ in METRICS:
            a, b = me[k], ref[k]
            # las proporciones (0–1) se comparan por diferencia; lo demás, por cociente
            table[k] = (a, b, (a - b) if k in ("static", "close") else (a / b if b else float("inf")))
        out["families"][fam] = {"n": len(rows), "table": table}

        def size(k: str) -> float:
            a, b, r = table[k]
            return abs(r) * 2 if k in ("static", "close") else (max(r, 1 / r) - 1 if r and r != float("inf") else 9)
        out["top"][fam] = max(table, key=size)
    return out


def report(n: int = 12) -> str:
    g = gaps(n)
    if not g["families"]:
        return "Sin fichas de virales o sin vídeos propios que comparar."
    names = dict(METRICS)
    lines = [f"Nuestros últimos {n} vídeos de humor (sin recreaciones) frente a las fichas de virales (medianas)"]
    for fam, d in g["families"].items():
        lines.append(f"\nVirales {fam.upper()} (n={d['n']})")
        for k, (a, b, r) in d["table"].items():
            pct = k in ("static", "close")
            fa, fb = (f"{a:.0%}", f"{b:.0%}") if pct else (f"{a:.2f}", f"{b:.2f}")
            diff = f"{(a - b) * 100:+.0f} puntos" if pct else ("ellos casi no hablan" if r == float("inf") else f"×{r:.2f}")
            lines.append(f"  {names[k]:30s} nosotros {fa:>6s} · virales {fb:>6s} · {diff}" + ("   ← la mayor diferencia" if g["top"][fam] == k else ""))
    return "\n".join(lines)


if __name__ == "__main__":
    print(report(int(sys.argv[1]) if len(sys.argv) > 1 else 12))
