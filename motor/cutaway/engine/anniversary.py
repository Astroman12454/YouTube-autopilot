"""Vídeos en el aniversario (26-11-2026): qué casos del backlog cumplen años pronto.

Publicar un caso el día de su aniversario («37 years ago today…») da un gancho natural y coincide con búsquedas y noticias.
Uso: python -m cutaway.engine.anniversary [días=10] [--date AAAA-MM-DD] [--json]
Regla de producción: si un caso pending (o drafted) cumple años HOY o en los próximos 2 días, va antes que pillar_rotation.
"""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def upcoming(cases: list[dict], today: dt.date, days: int = 10) -> list[dict]:
    out = []
    for c in cases:
        if c.get("status") not in ("pending", "drafted") or not c.get("date"):
            continue
        d = dt.date.fromisoformat(c["date"])
        for year in (today.year, today.year + 1):
            try:
                ann = d.replace(year=year)
            except ValueError:   # 29 de febrero
                ann = dt.date(year, 3, 1)
            delta = (ann - today).days
            if 0 <= delta <= days:
                out.append({"case": c["case"], "pillar": c.get("pillar"), "date": c["date"], "in_days": delta,
                            "years": year - d.year, "priority": delta <= 2})
                break
    return sorted(out, key=lambda x: x["in_days"])


def main(argv=None) -> int:
    args = list(argv if argv is not None else sys.argv[1:])
    today = dt.date.today()
    if "--date" in args:
        today = dt.date.fromisoformat(args[args.index("--date") + 1])
    days = next((int(a) for a in args if a.isdigit()), 10)
    cases = json.loads((ROOT / "episodes" / "_backlog.json").read_text())["cases"]
    up = upcoming(cases, today, days)
    if "--json" in args:
        print(json.dumps(up, ensure_ascii=False, indent=1))
        return 0
    if not up:
        print(f"Ningún aniversario en los próximos {days} días.")
    for u in up:
        when = "HOY" if u["in_days"] == 0 else f"en {u['in_days']} días"
        print(f"{'★ ' if u['priority'] else '  '}{when:>11} · {u['years']} años · {u['case']} ({u['pillar']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
