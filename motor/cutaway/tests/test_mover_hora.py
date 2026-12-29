"""Mover la hora de lo programado sin tocar nada más (29-12-2026, Luis: «hay que cambiar los de mañana»)."""
import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "publisher"))
import mover_hora as M  # noqa: E402

NOW = datetime(2026, 12, 29, 20, 0, tzinfo=timezone.utc); NEW = datetime(2027, 1, 1, 17, 0, tzinfo=timezone.utc)


def buffer(**post):
    p = {"id": "p1", "status": "scheduled", "dueAt": "2026-12-30T17:00:00.000Z", "text": "hola", "assets": [{"source": "v.mp4"}], **post}; asked = []

    def ask(q, key):
        asked.append(q)
        if q.startswith("mutation"):
            p["dueAt"] = "2027-01-01T17:00:00.000Z"; return {"editPost": {"post": dict(p)}}
        return {"post": dict(p)}
    return ask, asked


def test_solo_cambia_la_hora():
    ask, asked = buffer(); r = M.move("p1", NEW, "k", ask=ask, now=NOW)
    m = next(q for q in asked if q.startswith("mutation"))
    assert r["ok"] and r["dueAt"].startswith("2027-01-01T17:00") and "mode: customScheduled" in m and "text:" not in m and "assets:" not in m


def test_lo_enviado_no_se_mueve_ni_se_mueve_al_pasado():
    ask, asked = buffer(status="sent"); assert not M.move("p1", NEW, "k", ask=ask, now=NOW)["changed"]
    ask2, asked2 = buffer(); assert not M.move("p1", datetime(2026, 12, 29, tzinfo=timezone.utc), "k", ask=ask2, now=NOW)["changed"]
    assert not any(q.startswith("mutation") for q in asked + asked2)


def test_la_lista_de_cambios():
    assert M.parse("a|tiktok=2027-01-01T18:00+01:00|instagram=2027-01-01T21:00+01:00; b|youtube=2027-01-02T18:00+01:00")[0] == ("a", "tiktok", NEW)
    for bad in ("a", "a|facebook=2027-01-01T18:00+01:00", "a|tiktok=2027-01-01T18:00"):
        with pytest.raises(ValueError):
            M.parse(bad)


def test_lo_viejo_se_mueve_solo_cuando_el_nuevo_ya_esta_programado():
    """Ficha «mueve» (29-12-2026): el paso va al final del apunte, después de comprobar que la publicación salió bien, y con permiso para lanzar el flujo."""
    from pathlib import Path
    root = next(p for p in Path(__file__).resolve().parents if (p / ".github" / "workflows").exists())
    f = next(x for x in (root / ".github/workflows/auto-produce.yml", root / ".github/workflows/motor-auto-produce.yml") if x.exists()); w = f.read_text(encoding="utf-8")
    name = "motor-mover-hora.yml" if f.name.startswith("motor-") else "mover-hora.yml"
    assert "actions: write" in w and f"gh workflow run {name} " in w and (f.parent / name).exists()
    assert w.index("FALLÓ la programación") < w.index("auto_produce.py record") < w.index("mueve // ") and w.rstrip().endswith('"$GITHUB_STEP_SUMMARY"')

