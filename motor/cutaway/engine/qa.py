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
    # Lo roto repite la MISMA franja con imagen en las tres; si alguna es casi lisa (negro de un parpadeo o de un cierre en círculo,
    # destello, cielo) no es un fallo: el 20-12-2026 la transición «blink» (negro con el reloj arriba) tumbó un vídeo bueno de Earl dos veces.
    if min(float(g[i * h:(i + 1) * h].std()) for i in range(3)) < 4:
        return False
    if not (float(np.abs(g[0:h] - g[h:2 * h]).mean()) < 4 and float(np.abs(g[h:2 * h] - g[2 * h:3 * h]).mean()) < 4):
        return False
    # La franja repetida lleva el MISMO dibujo en el mismo sitio. Un color plano con cuatro brillos sueltos (el chorreo de mostaza entre dos escenas, 27-12-2026)
    # casi no difiere de una franja a otra, pero los brillos no coinciden: tumbó «La barbacoa», que estaba bien.
    b = [g[i * h:(i + 1) * h].astype(float).ravel() for i in range(3)]; b = [x - x.mean() for x in b]
    return min(float((p * q).sum() / max(1e-6, np.linalg.norm(p) * np.linalg.norm(q))) for p, q in ((b[0], b[1]), (b[1], b[2]))) > 0.5


def broken_frames(path: Path) -> list[int]:
    """Índices de fotogramas rotos (imagen repetida en bandas). Lee el vídeo a 108×192 en gris con ffmpeg."""
    import numpy as np
    w, h = 108, 192
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={w}:{h}", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                       capture_output=True, timeout=900)
    a = np.frombuffer(r.stdout, dtype=np.uint8)
    n = a.size // (w * h)
    return [i for i in range(n) if is_tiled(a[i * w * h:(i + 1) * w * h].reshape(h, w))]


SECOND_OPINION_MAX = 3   # con más fotogramas raros que esto el vídeo se rechaza sin preguntar (un fallo de verdad suele ser una racha)


def _frame_jpeg(path: Path, idx: int) -> bytes:
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"select=eq(n\\,{idx}),scale=540:-2", "-vframes", "1",
                        "-f", "image2", "-c:v", "mjpeg", "-"], capture_output=True, timeout=120)
    return r.stdout


def second_opinion(path: Path, frames: list[int]) -> tuple[bool, str]:
    """Segunda opinión visual (Luis, 20-12-2026, mejora 3 de 10): antes de tirar un vídeo por «fotograma roto», Gemini mira el
    fotograma y uno de antes y de después. Solo libera si responde NORMAL en todos; sin Gemini, sin respuesta o con dudas, se
    rechaza como siempre. El 20-12 el negro de la transición «blink» tumbó el vídeo de Earl de las 19:00 dos veces."""
    if len(frames) > SECOND_OPINION_MAX:
        return True, ""
    try:
        from . import free_ai
        if "gemini" not in free_ai.disponibles():
            return True, ""
        verdicts = []
        for f in frames:
            imgs = [b for b in (_frame_jpeg(path, max(0, f - 3)), _frame_jpeg(path, f), _frame_jpeg(path, f + 3)) if b]
            if len(imgs) < 2:
                return True, ""
            txt, _, _ = free_ai.preguntar(
                "Son 3 fotogramas seguidos (antes, el sospechoso, después) de un Short de dibujos animados en 3D. Un control automático "
                "cree que el del medio está ROTO: un fallo de render en el que la franja de arriba se repite en bandas o la imagen sale "
                "corrupta. Puede ser también algo NORMAL: una transición (pantalla negra, destello, cierre en círculo, parpadeo, barrido), "
                "un fundido o un plano liso. Responde SOLO con una palabra: ROTO o NORMAL.", imagenes=imgs, solo=["gemini"], timeout=120)
            verdicts.append(txt.strip().upper())
        ok = all(v.startswith("NORMAL") for v in verdicts)
        return (not ok), ("revisión visual: " + ", ".join(v[:10] for v in verdicts))
    except Exception as ex:   # noqa: BLE001 — ante cualquier fallo, se rechaza como antes
        return True, f"sin segunda opinión ({type(ex).__name__})"


MIN_S_HUMOR = 11


def check(path: Path, expected_s: float | None, voice_engine: str, alignment: str, style: str = "cutaway", still: list | None = None) -> dict:
    """`still`: tramos (inicio, fin) en segundos quietos A PROPÓSITO, una foto o una imagen congelada (motion_qa.still_windows): no cuentan como fallo."""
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
    lo = MIN_S_HUMOR if style == "humor" else 15   # humor: guiones de 40–50 palabras ≈ 13–17 s (Luis, 18-12-2026); 15 s tiraba vídeos buenos
    if expected_s and not lo <= dur <= 180:
        problems.append(f"duración {dur:.1f}s fuera de {lo}–180 s")
    lufs = _loudness(path) if a else None
    if lufs is not None and not -17.5 <= lufs <= -11:
        problems.append(f"volumen integrado {lufs} LUFS fuera de −17,5…−11")
    black = _black(path)
    if black:
        problems.append(f"tramos negros: {black[:3]}")
    broken = broken_frames(path)
    if broken:   # bloquea: fotogramas de «otra cosa» en medio del vídeo (Luis, 11-12-2026)
        real, verdict = second_opinion(path, broken)
        if real:
            problems.append(f"fotogramas rotos (imagen repetida en bandas): {len(broken)}, p. ej. {broken[:5]}" + (f" · {verdict}" if verdict else ""))
        else:
            warnings.append(f"el control vio {len(broken)} fotograma(s) raro(s) {broken[:5]}, pero la revisión visual dice que son normales: {verdict}")
    frozen = _frozen(path)
    if frozen:
        warnings.append(f"imagen casi quieta ≥3 s ({len(frozen)} tramos)")
    if voice_engine == "silence":
        problems.append("sin voz real (motor 'silence')")
    elif not str(voice_engine).startswith("gemini"):
        warnings.append(f"voz de respaldo: {voice_engine}")
    if alignment not in ("whisper", "forced"):
        warnings.append("subtítulos con reparto proporcional (sin Whisper)")
    motion = {}
    try:   # control de movimiento: el ritmo de planos BLOQUEA (Luis, 2-12-2026: «que no vuelva a pasar»); lo demás avisa
        from . import motion_qa
        motion = motion_qa.measure(str(path), still)
        for name, v, op, tgt, ok in motion_qa.verdict(motion, style):
            if not ok:
                blocking = style != "infographic" and any(k in name for k in ("cambio de composición", "tramo quieto"))
                (problems if blocking else warnings).append(f"movimiento: {name} = {v} (objetivo {op} {tgt})")
    except Exception as err:  # noqa: BLE001
        warnings.append(f"movimiento sin medir: {err}")
    color = {}
    try:   # control de color (C-77, 26-12-2026): planos demasiado oscuros, quemados, sin color o con sombras grises; avisa
        from . import color_qa
        rows = color_qa.measure(path); color = color_qa.summary(rows)
        if style == "humor":
            warnings += color_qa.verdict(rows)
    except Exception as err:  # noqa: BLE001
        warnings.append(f"color sin medir: {err}")
    size = path.stat().st_size / 1e6
    if size > MAX_FILE_MB:   # GitHub rechaza >100 MB en la rama renders (Koepcke, 3-12-2026)
        problems.append(f"final.mp4 pesa {size:.0f} MB (máximo {MAX_FILE_MB}): GitHub no lo acepta")
    return {"passed": not problems, "problems": problems, "warnings": warnings, "motion": motion, "color": color, "duration_s": round(dur, 2),
            "lufs": lufs, "size_mb": round(path.stat().st_size / 1e6, 1)}


MAX_FILE_MB = 90


def contact_sheet(path: Path, dest: Path, n: int = 12) -> None:
    dur = duration(path)
    step = max(0.5, dur / n)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-vf", f"fps=1/{step:.3f},scale=270:-1,tile=6x2",
                    "-frames:v", "1", "-q:v", "3", str(dest)], check=True, timeout=300)
