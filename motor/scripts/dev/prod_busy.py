"""¿Hay una producción en marcha? (20-12-2026: cambios del motor subidos a mitad de una producción invalidaron su hoja de planos
aprobada y el render se cayó en «Hoja de planos aprobada para esta versión»).

Uso: python scripts/dev/prod_busy.py [ruta a episodes/_produced.json]
Sale con 1 (y lista los episodios) si hay alguno de anoche, de hoy o de los cuatro días siguientes en «queued»/«rendering»: entonces no se tocan los gráficos del
motor (cutaway/render/src, shots.py, timeline.py, locations.py) ni se sincroniza ORYNAX. Sale con 0 si no hay ninguno.
"""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

BUSY = {"queued", "rendering", "rendered", "approved"}


def busy(path: Path, now: dt.datetime | None = None) -> list[str]:
    try:
        from zoneinfo import ZoneInfo
        now = now or dt.datetime.now(ZoneInfo("Europe/Madrid"))
    except Exception:   # noqa: BLE001
        now = now or dt.datetime.now()
    days = {(now.date() + dt.timedelta(days=n)).isoformat() for n in range(-1, 5)}   # también los de los días que vienen: desde el 29-12-2026 se hacen hasta con dos días de adelanto
    try:
        d = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    items = d if isinstance(d, list) else d.get("episodes") if isinstance(d.get("episodes"), list) else [dict(v, id=k) for k, v in d.items() if isinstance(v, dict)]
    return [str(e.get("id")) for e in items if isinstance(e, dict) and str(e.get("id", ""))[:10] in days
            and e.get("status") in BUSY and not e.get("prueba")]


if __name__ == "__main__":
    p = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("episodes/_produced.json")
    b = busy(p)
    if b:
        print("Producción en marcha: " + ", ".join(b))
    raise SystemExit(1 if b else 0)
