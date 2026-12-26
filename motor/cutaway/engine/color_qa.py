"""CONTROL DE COLOR (C-77, 26-12-2026): el vídeo ya hecho, medido como lo ve el ojo (Lab), dos fotogramas por segundo. Avisa, no bloquea.

Por fotograma, en la franja de la imagen que no tapan el titular ni los subtítulos: claridad media, los dos extremos (percentiles 5 y 95), cuánto es negro y cuánto está quemado,
cuánto color hay y de qué color son las sombras. En una serie de dibujos la noche es azul, no negra, y las sombras tiran a violeta, nunca a gris.
La idea de medir el color con percentiles en Lab es de `WinkLore/ricksclips-style-shorts` (MIT); los límites son nuestros, sacados de vídeos ya publicados.

Uso: python3 -m cutaway.engine.color_qa video.mp4
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import numpy as np

W, H, RATE = 180, 320, 2
BAND = (0.33, 0.70)          # de debajo del titular a encima de los subtítulos
# (qué, límite de abajo, límite de arriba): fuera de aquí un plano se ve mal en el móvil
LIMITS = {"claridad": (20.0, 84.0), "contraste": (9.0, 99.0), "negro %": (0.0, 34.0), "quemado %": (0.0, 24.0), "color": (12.0, 99.0)}
GREY_SHADE = 5.0             # croma de las sombras: por debajo, grises
RUN = 1.0                    # s seguidos fuera de límites para avisar


def frames(path: str | Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={RATE},scale={W}:{H}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True, timeout=600).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB (0–255) → Lab. Sin OpenCV: corre igual en la producción."""
    c = rgb.astype(np.float32) / 255.0; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]], np.float32) / np.array([0.9505, 1.0, 1.089], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def look(rgb: np.ndarray) -> dict:
    """Un fotograma (alto × ancho × 3)."""
    q = lab(rgb[int(BAND[0] * rgb.shape[0]):int(BAND[1] * rgb.shape[0])]); L, a, b = q[..., 0], q[..., 1], q[..., 2]; C = np.hypot(a, b); lo, hi = np.percentile(L, [5, 95]); dark = (L > 8) & (L < max(26.0, lo + 6))
    return {"claridad": float(L.mean()), "contraste": float(L.std()), "negro %": float((L < 10).mean() * 100), "quemado %": float(((L > 95) & (C < 6)).mean() * 100), "color": float(C.mean()),
            "p5": float(lo), "p95": float(hi), "sombra": float(np.hypot(a[dark].mean(), b[dark].mean())) if dark.sum() > 40 else None, "tono": float(np.degrees(np.arctan2(b[dark].mean(), a[dark].mean())) % 360) if dark.sum() > 40 else None}


def measure(path: str | Path) -> list[dict]:
    return [{"t": i / RATE, **look(f)} for i, f in enumerate(frames(path))]


def verdict(rows: list[dict]) -> list[str]:
    """Avisos: qué se sale, dónde y cuánto (el peor fotograma del tramo)."""
    out = []
    for k, (lo, hi) in {**LIMITS, "sombra": (GREY_SHADE, 999.0)}.items():
        run: list[dict] = []
        for r in [*rows, None]:
            v = r[k] if r else None
            if r and v is not None and not lo <= v <= hi:
                run.append(r); continue
            if len(run) >= RUN * RATE:
                w = min(run, key=lambda q: q[k]) if run[0][k] < lo else max(run, key=lambda q: q[k]); word = "sombras grises" if k == "sombra" else f"{k} {w[k]:.0f} (bien: {lo:.0f}–{hi:.0f})"
                out.append(f"color: {word} de {run[0]['t']:.1f} a {run[-1]['t'] + 1 / RATE:.1f} s")
            run = []
    return out


def summary(rows: list[dict]) -> dict:
    return {k: round(float(np.median([r[k] for r in rows if r[k] is not None] or [0])), 1) for k in ("claridad", "contraste", "negro %", "quemado %", "color", "sombra")}


if __name__ == "__main__":
    for p in sys.argv[1:]:
        r = measure(p); print(Path(p).parent.name or p, summary(r)); [print("  ", w) for w in verdict(r)]
