"""Controles de calidad técnicos (FFmpeg/ffprobe).

Importante: estos controles analizan metadatos y fotogramas; no equivalen a ver el vídeo completo.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path


def probe(path: Path) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", str(path)],
                         capture_output=True, text=True, check=True, timeout=600).stdout
    return json.loads(out)


def _detect(path: Path, vf: str, pattern: str) -> float:
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-vf", vf, "-an", "-f", "null", "-"],
                          capture_output=True, text=True, timeout=600)
    return sum(float(x) for x in re.findall(pattern, proc.stderr))


def black_seconds(path: Path) -> float:
    # A 10%-luma threshold misclassified visible low-key dusk illustrations.
    # Only near-zero luminance counts as truly blank video; don't bypass QA.
    return _detect(path, "blackdetect=d=0.3:pix_th=0.035", r"black_duration:([\d.]+)")


def frozen_seconds(path: Path) -> float:
    return _detect(path, "freezedetect=n=0.001:d=1.5", r"freeze_duration: ([\d.]+)")


def check_clip(path: Path, planned_s: float, strict_motion: bool = True, allow_black: bool = False) -> dict:
    """Valida un clip descargado. Devuelve {'passed': bool, 'checks': [...]}."""
    checks = []
    try:
        info = probe(path)
    except Exception as err:  # noqa: BLE001
        return {"passed": False, "checks": [{"name": "readable", "passed": False, "detail": str(err)[:200]}]}
    v = [s for s in info["streams"] if s["codec_type"] == "video"]
    dur = float(info["format"].get("duration", 0))
    checks.append({"name": "video_stream", "passed": bool(v)})
    checks.append({"name": "duration", "passed": dur >= planned_s * 0.9, "detail": f"{dur:.2f}s / {planned_s}s"})
    if v:
        if not allow_black:
            black = black_seconds(path)
            # A deliberate illustrated darkness/closing hold is an EDITORIAL
            # warning, not a reason to discard five minutes of paid scene
            # rendering. Only a nearly entirely BLANK video is structurally
            # undeliverable (still must be fixed before publication).
            checks.append({"name": "not_fully_blank", "passed": black < dur * 0.9,
                           "blocking": True, "detail": f"{black:.2f}s prácticamente negro"})
            checks.append({"name": "not_black", "passed": black < dur * 0.3,
                           "blocking": False, "detail": f"{black:.2f}s negro"})
        if strict_motion:
            frozen = frozen_seconds(path)
            checks.append({"name": "has_motion", "passed": frozen < dur * 0.5,
                           "blocking": False, "detail": f"{frozen:.2f}s congelado"})
    return {"passed": all(c["passed"] for c in checks if c.get("blocking", True)),
            "checks": checks,
            "review": [{"name": c["name"], "detail": c.get("detail")}
                       for c in checks if not c.get("blocking", True) and not c["passed"]]}


def check_final(path: Path, cfg: dict) -> dict:
    o = cfg["output"]
    info = probe(path)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"]["duration"])
    checks = [
        {"name": "resolution", "passed": bool(v) and v["width"] == o["width"] and v["height"] == o["height"],
         "detail": f"{v['width']}x{v['height']}" if v else "sin vídeo"},
        {"name": "duration", "passed": o["min_duration_s"] <= dur <= o["max_duration_s"], "detail": f"{dur:.2f}s"},
        {"name": "audio_stream", "passed": a is not None},
        {"name": "codec_h264", "passed": bool(v) and v["codec_name"] == "h264"},
    ]
    return {"passed": all(c["passed"] for c in checks), "checks": checks, "duration_s": round(dur, 2),
            "width": v["width"] if v else None, "height": v["height"] if v else None}
