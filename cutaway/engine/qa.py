"""Control técnico del MP4 final (no sustituye la revisión editorial de hechos)."""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path


def _probe(path: Path) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True, timeout=120).stdout
    return json.loads(out)


def duration(path: Path) -> float:
    return float(_probe(path)["format"]["duration"])


def _loudness(path: Path) -> float | None:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vn", "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True, timeout=600)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def _black(path: Path) -> list[tuple[float, float]]:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf", "scale=270:-2,blackdetect=d=0.4:pix_th=0.06", "-an", "-f", "null", "-"],
                       capture_output=True, text=True, timeout=900)
    return [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r.stderr)]


def _frozen(path: Path) -> list[float]:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf", "scale=270:-2,freezedetect=n=0.0015:d=3", "-an", "-f", "null", "-"],
                       capture_output=True, text=True, timeout=900)
    return [float(x) for x in re.findall(r"freeze_duration: ([\d.]+)", r.stderr)]


def is_tiled(g) -> bool:
    """Fotograma roto del WebGL por software en paralelo (11-12-2026): Chrome devuelve la franja de arriba repetida en bandas.
    `g`: fotograma en gris (numpy, alto × ancho). Las tres primeras quintas partes son casi idénticas entre sí."""
    import numpy as np
    g = np.asarray(g, dtype=np.int16); h = g.shape[0] // 5
    if g.std() <= 5:
        return False
    return float(np.abs(g[0:h] - g[h:2 * h]).mean()) < 4 and float(np.abs(g[h:2 * h] - g[2 * h:3 * h]).mean()) < 4


def broken_frames(path: Path) -> list[int]:
    """Índices de fotogramas rotos (imagen repetida en bandas). Lee el vídeo a 108×192 en gris con ffmpeg."""
    import numpy as np
    w, h = 108, 192
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={w}:{h}", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                       capture_output=True, timeout=900, check=True)
    a = np.frombuffer(r.stdout, dtype=np.uint8)
    n = a.size // (w * h)
    return [i for i in range(n) if is_tiled(a[i * w * h:(i + 1) * w * h].reshape(h, w))]


def check(path: Path, expected_s: float | None, voice_engine: str, alignment: str, style: str = "cutaway") -> dict:
    info = _probe(path)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"]["duration"])
    problems, warnings = [], []
    if not v or (v.get("width"), v.get("height")) != (1080, 1920):
        problems.append("vídeo ausente o no es 1080x1920")
    if not a:
        problems.append("sin pista de audio")
    if expected_s and abs(dur - expected_s) > 0.35:
        problems.append(f"duración {dur:.2f}s distinta de la prevista {expected_s:.2f}s")
    if style == "humor" and not 20 <= dur <= 32:
        problems.append(f"duración de humor {dur:.1f}s fuera de 20–32 s")
    if expected_s and not 15 <= dur <= 180:
        problems.append(f"duración {dur:.1f}s fuera de 15–180 s")
    lufs = _loudness(path) if a else None
    if style == "humor" and (lufs is None or not -15 <= lufs <= -13):
        problems.append(f"volumen integrado {lufs} LUFS fuera de −14 ± 1")
    elif lufs is not None and not -17.5 <= lufs <= -11:
        problems.append(f"volumen integrado {lufs} LUFS fuera de −17,5…−11")
    black = _black(path)
    if black:
        problems.append(f"tramos negros: {black[:3]}")
    broken = broken_frames(path)
    if broken:   # bloquea: fotogramas de «otra cosa» en medio del vídeo (Luis, 11-12-2026)
        problems.append(f"fotogramas rotos (imagen repetida en bandas): {len(broken)}, p. ej. {broken[:5]}")
    frozen = _frozen(path)
    if frozen:
        warnings.append(f"imagen casi quieta ≥3 s ({len(frozen)} tramos)")
    if voice_engine == "silence":
        problems.append("sin voz real (motor 'silence')")
    elif not str(voice_engine).startswith("gemini"):
        warnings.append(f"voz de respaldo: {voice_engine}")
    if alignment not in ("whisper", "forced"):
        (problems if style == "humor" else warnings).append("sin alineación de voz por palabra")
    motion = {}
    try:   # control de movimiento: el ritmo de planos BLOQUEA (Luis, 2-12-2026: «que no vuelva a pasar»); lo demás avisa
        from . import motion_qa
        motion = motion_qa.measure(str(path))
        for name, v, op, tgt, ok in motion_qa.verdict(motion, style):
            if not ok:
                blocking = style == "humor" or (style != "infographic" and any(k in name for k in ("cambio de composición", "tramo quieto")))
                (problems if blocking else warnings).append(f"movimiento: {name} = {v} (objetivo {op} {tgt})")
    except Exception as err:  # noqa: BLE001
        (problems if style == "humor" else warnings).append(f"movimiento sin medir: {err}")
    size = path.stat().st_size / 1e6
    if size >= MAX_FILE_MB:   # GitHub rechaza >100 MB en la rama renders (Koepcke, 3-12-2026)
        problems.append(f"final.mp4 pesa {size:.0f} MB (máximo {MAX_FILE_MB}): GitHub no lo acepta")
    return {"passed": not problems, "problems": problems, "warnings": warnings, "motion": motion, "duration_s": round(dur, 2),
            "lufs": lufs, "size_mb": round(path.stat().st_size / 1e6, 1)}


MAX_FILE_MB = 90


def contact_sheet(path: Path, dest: Path, n: int = 12) -> None:
    dur = duration(path)
    step = max(0.5, dur / n)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-vf", f"fps=1/{step:.3f},scale=270:-1,tile=6x2",
                    "-frames:v", "1", "-q:v", "3", str(dest)], check=True, timeout=300)
