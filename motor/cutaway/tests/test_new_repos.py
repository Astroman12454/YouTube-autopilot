"""Repos añadidos por Luis el 12-12-2026: librosa (ritmo del audio), Rapier (física 3D) y Lemo-Opuscar (catálogo de estilos)."""
from __future__ import annotations

import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path

import pytest
from cutaway.tests.refdata import mayday_only  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RENDER = ROOT / "cutaway" / "render"


def _clicks(path: Path, times: list[float], dur: float = 4.0, sr: int = 22050) -> None:
    n = int(dur * sr); data = [0.0] * n
    for t in times:
        i0 = int(t * sr)
        for k in range(int(0.05 * sr)):
            if i0 + k < n:
                data[i0 + k] = math.sin(2 * math.pi * 900 * k / sr) * math.exp(-k / (0.01 * sr))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(b"".join(struct.pack("<h", int(v * 30000)) for v in data))


def test_librosa_finds_the_hits_and_measures_cut_sync(tmp_path):
    pytest.importorskip("librosa")
    from cutaway.engine import beats
    hits = [0.5, 1.2, 2.0, 2.9, 3.5]
    wav = tmp_path / "v.wav"; _clicks(wav, hits)
    on = beats.onsets(wav)
    assert all(min(abs(o - h) for o in on) <= 0.03 for h in hits), on
    r = beats.sync([1.2, 2.5, 2.9], wav)
    assert r["cuts"] == 3 and 60 <= r["on_beat_pct"] <= 70   # 2 de 3 cortes en golpe


def test_snap_moves_cuts_to_hits_without_breaking_the_rhythm():
    from cutaway.engine.beats import snap
    out = snap([1.0, 2.9, 4.95], [1.08, 3.3, 5.0], tol=0.12)
    assert out == [1.08, 2.9, 5.0]                       # 3,3 queda lejos: el corte de 2,9 no se mueve
    gaps = [b - a for a, b in zip([0.0] + out, out)]
    assert all(0.6 <= g <= 2.2 for g in gaps)


def test_run_records_audio_sync_and_requirements_have_librosa():
    assert 'manifest["audio_sync"]' in (ROOT / "cutaway" / "engine" / "run.py").read_text(encoding="utf-8")
    assert "librosa" in (ROOT / "cutaway" / "requirements.txt").read_text(encoding="utf-8")


def test_rapier_physics_is_deterministic_and_lands_on_the_ground():
    if not shutil.which("node") or not (RENDER / "node_modules" / "@dimforge" / "rapier3d-compat").exists():
        pytest.skip("sin node o sin Rapier instalado")
    r = subprocess.run(["node", "tools/check_rapier.mjs"], cwd=RENDER, capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stdout + r.stderr


@mayday_only
def test_opuscar_shortlist_is_valid_and_never_uses_clawd():
    from cutaway.engine import opuscar
    slugs = [s["slug"] for s in opuscar.SHORTLIST]
    assert len(slugs) == len(set(slugs)) >= 10
    assert "living-screencast" not in slugs and "living-screencast" in opuscar.NEVER
    assert all(s["fits"] in opuscar.FITS for s in opuscar.SHORTLIST)
    # licencia: los textos de estilo (CC BY-NC) no se suben a este repo público; se descargan aparte
    assert "vendor/lemo-opuscar/" in (ROOT / ".gitignore").read_text(encoding="utf-8")
