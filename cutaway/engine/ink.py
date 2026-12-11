"""Acabado «ink» (episodio `"look": "ink"`): tinta y lápiz sobre papel, aplicado al vídeo ya renderizado.

Idea del estilo crosshatch de cth9191/animate (MIT): la línea «hierve» cada 2 fotogramas aunque el plano esté quieto,
trama cruzada sobre los colores, paleta cálida y papel con borde quemado.
Se hace con ffmpeg después de Remotion porque en Chrome sin GPU un filtro o una capa de mezcla a pantalla completa
multiplicaba el tiempo de render ×3–×20 (medido el 30-11-2026); aquí cuesta ~1–2 min por vídeo.
La franja de subtítulos no tiembla ni lleva trama: siempre se lee nítida.

    python -m cutaway.engine.ink entrada.mp4 salida.mp4 [--captions bottom|top]
"""
from __future__ import annotations

import argparse
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1080, 1920
BOIL_FRAMES = 8          # mapas de temblor distintos (se repiten en bucle)
BOIL_FPS = 15            # cambia cada 2 fotogramas a 30 fps («on 2s»)
AMP = 3.4                # desplazamiento máximo en px
INK = (40, 26, 16)       # marrón tinta


def _caption_keep(captions: str) -> np.ndarray:
    """1 = se aplica el efecto; 0 = franja de subtítulos (bordes suavizados)."""
    y = np.arange(H, dtype=np.float32)
    lo, hi = (1090, 1420) if captions == "bottom" else (120, 520)
    feather = 60.0
    k = np.clip(np.maximum((lo - y) / feather, (y - hi) / feather), 0, 1)
    return np.repeat(k[:, None], W, 1)


def _smooth_noise(rng: np.random.Generator, cell: int) -> np.ndarray:
    gw, gh = W // cell + 3, H // cell + 3
    small = rng.standard_normal((gh, gw)).astype(np.float32)
    img = Image.fromarray(small).resize((gw * cell, gh * cell), Image.BICUBIC)
    a = np.asarray(img)[:H, :W]
    return a / (np.abs(a).max() + 1e-6)


def make_assets(d: Path, captions: str = "bottom", seed: int = 11) -> dict:
    rng = np.random.default_rng(seed)
    keep = _caption_keep(captions)
    for axis in ("x", "y"):
        for i in range(BOIL_FRAMES):
            n = _smooth_noise(rng, 90) * 0.75 + _smooth_noise(rng, 34) * 0.25
            v = np.clip(128 + n * AMP * keep * 1.6, 0, 255).astype(np.uint8)
            Image.fromarray(v, "L").convert("RGB").save(d / f"{axis}{i:02d}.png")
    # trama cruzada (dos direcciones, la segunda más fina), con un temblor propio en el trazo
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    wob = _smooth_noise(rng, 120) * 1.5
    u1 = np.mod(xx * np.cos(np.radians(-35)) + yy * np.sin(np.radians(-35)) + wob, 13.0)
    u2 = np.mod(xx * np.cos(np.radians(55)) + yy * np.sin(np.radians(55)) + wob, 17.0)
    dark = np.clip((u1 < 1.9) * 0.30 + (u2 < 1.5) * 0.20, 0, 0.42)
    # trazo claro pegado al oscuro: la trama se ve también sobre fondos oscuros (cielo de tormenta, mapas)
    light = np.clip(((u1 >= 1.9) & (u1 < 3.2)) * 0.16 + ((u2 >= 1.5) & (u2 < 2.6)) * 0.10, 0, 0.2) * (dark == 0)
    hatch = np.zeros((H, W, 4), np.uint8)
    col = np.where(light[..., None] > 0, np.array([236, 222, 196], np.float32), np.array(INK, np.float32))
    hatch[..., :3] = col.astype(np.uint8)
    hatch[..., 3] = (np.maximum(dark, light) * keep * 255).astype(np.uint8)
    Image.fromarray(hatch, "RGBA").save(d / "hatch.png")
    # papel: grano fino y borde quemado
    r = np.hypot((xx - W * 0.42) / (W * 0.75), (yy - H * 0.38) / (H * 0.7))
    edge = np.clip((r - 0.55) / 0.6, 0, 1) ** 1.6 * 0.5
    grain = (rng.random((H, W)) - 0.5) * 0.06
    pa = np.clip(edge + np.abs(grain), 0, 0.6)
    paper = np.zeros((H, W, 4), np.uint8)
    paper[..., 0], paper[..., 1], paper[..., 2] = 52, 32, 16
    paper[..., 3] = (pa * 255).astype(np.uint8)
    Image.fromarray(paper, "RGBA").save(d / "paper.png")
    return {"dir": d}


def _duration(src: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(src)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def apply(src: Path, dest: Path, captions: str = "bottom") -> Path:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        make_assets(d, captions)
        graph = (
            "[0:v]format=gbrp,colorchannelmixer=rr=0.92:rg=0.06:rb=0.02:gr=0.04:gg=0.88:gb=0.04:br=0.02:bg=0.06:bb=0.80,"
            "eq=saturation=0.9:contrast=1.05:brightness=0.015,format=yuv420p[c];"
            "[c][3:v]overlay=format=auto[h];"
            "[1:v]format=gray,scale=1080:1920[mx];[2:v]format=gray,scale=1080:1920[my];"
            "[h][mx][my]displace=edge=smear[d];"
            "[d][4:v]overlay=format=auto,format=yuv420p[v]"
        )
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(src),
               "-stream_loop", "-1", "-framerate", str(BOIL_FPS), "-i", str(d / "x%02d.png"),
               "-stream_loop", "-1", "-framerate", str(BOIL_FPS), "-i", str(d / "y%02d.png"),
               "-loop", "1", "-i", str(d / "hatch.png"),
               "-loop", "1", "-i", str(d / "paper.png"),
               "-filter_complex", graph, "-map", "[v]", "-map", "0:a?", "-shortest", "-t", f"{_duration(src):.3f}",
               "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", str(dest)]
        subprocess.run(cmd, check=True, timeout=1200)   # nunca colgar el render (30-11-2026: sin -t se colgó 68 min)
    return dest


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dest")
    ap.add_argument("--captions", default="bottom", choices=["bottom", "top"])
    a = ap.parse_args(argv)
    apply(Path(a.src), Path(a.dest), a.captions)
    print(a.dest)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
