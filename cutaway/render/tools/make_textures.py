"""Texturas de materiales (PNG 512x512, repetibles sin costuras) generadas por código: ruido 1/f por FFT.

Uso: python cutaway/render/tools/make_textures.py   (determinista; escribe public/textures/*.png)
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[1] / "public" / "textures"
N = 512


def fbm(seed: int, beta: float = 2.0, n: int = N) -> np.ndarray:
    """Ruido fractal periódico (repetible) con espectro 1/f^beta."""
    rng = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[:, None]
    fy = np.fft.fftfreq(n)[None, :]
    f = np.sqrt(fx ** 2 + fy ** 2)
    f[0, 0] = 1.0
    spec = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) / f ** (beta / 2)
    spec[0, 0] = 0
    img = np.real(np.fft.ifft2(spec))
    return (img - img.min()) / (img.max() - img.min())


def ridged(seed: int, beta: float = 2.6) -> np.ndarray:
    r = 1.0 - np.abs(fbm(seed, beta) * 2 - 1)
    return np.clip((r - 0.86) / 0.14, 0, 1) ** 1.5      # grietas finas y continuas


def shade(h: np.ndarray, strength: float = 2.2) -> np.ndarray:
    """Relieve: luz desde arriba a la izquierda (gradiente periódico)."""
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1)
    gy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    return np.clip(0.5 + (-gx - gy) * strength * N / 160, 0, 1)


def colorize(t: np.ndarray, stops: list[tuple[float, tuple[int, int, int]]]) -> np.ndarray:
    xs = np.array([s[0] for s in stops])
    out = np.zeros(t.shape + (3,))
    for c in range(3):
        out[..., c] = np.interp(t, xs, [s[1][c] for s in stops])
    return out


def write_png(path: Path, rgb: np.ndarray) -> None:
    a = np.clip(rgb, 0, 255).astype(np.uint8)
    raw = b"".join(b"\x00" + a[y].tobytes() for y in range(a.shape[0]))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", a.shape[1], a.shape[0], 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def material(name: str, seed: int, stops, beta=2.0, crack=0.0, relief=0.35, grain=0.04, strata=0.0, bricks=False, speckle=0.0) -> None:
    h = fbm(seed, beta)
    if strata:
        y = np.linspace(0, 2 * np.pi * 6, N, endpoint=False)[:, None]
        h = np.clip(h * (1 - strata) + strata * (0.5 + 0.5 * np.sin(y + fbm(seed + 9, 2.4) * 4)), 0, 1)
    col = colorize(h, stops)
    lit = shade(0.7 * fbm(seed + 1, 3.0) + 0.3 * h)
    col *= (1 - relief) + relief * 2 * lit[..., None]
    if crack:
        col *= (1 - crack * ridged(seed + 2))[..., None]
    col *= (1 - grain) + grain * 2 * fbm(seed + 3, 0.4)[..., None]
    if speckle:   # piedrecitas / grano grueso (grava)
        rng = np.random.default_rng(seed + 5)
        m = rng.random((N, N)) < speckle
        col[m] *= rng.uniform(0.55, 1.35, size=(m.sum(), 1))
    if bricks:    # aparejo de ladrillo: 8 hiladas de 64 px, juntas de mortero de 6 px, hiladas alternas desplazadas
        yy, xx = np.mgrid[0:N, 0:N]
        row = yy // 64
        off = (row % 2) * 64
        mortar = ((yy % 64) < 6) | (((xx + off) % 128) < 6)
        tone = 0.85 + 0.3 * np.random.default_rng(seed).random((N // 64 + 1, N // 128 + 2))[row, ((xx + off) // 128) % (N // 128 + 2)]
        col *= tone[..., None]
        col[mortar] = (170, 160, 146)
    write_png(OUT / f"{name}.png", col)


SPECS = {
    "rock":     dict(seed=11, stops=[(0, (38, 40, 44)), (.5, (74, 76, 80)), (1, (118, 118, 116))], crack=.55, relief=.45),
    "rock_tan": dict(seed=12, stops=[(0, (92, 78, 62)), (.5, (140, 122, 98)), (1, (182, 166, 140))], crack=.35, relief=.4),
    "earth":    dict(seed=13, stops=[(0, (52, 36, 26)), (.6, (94, 68, 46)), (1, (128, 98, 70))], beta=1.7, relief=.3, strata=.25),
    "sand":     dict(seed=14, stops=[(0, (176, 146, 98)), (1, (222, 196, 146))], beta=1.4, relief=.25, grain=.08),
    "snow":     dict(seed=15, stops=[(0, (196, 210, 226)), (1, (246, 250, 255))], beta=2.4, relief=.18),
    "ice":      dict(seed=16, stops=[(0, (120, 170, 200)), (.6, (170, 214, 232)), (1, (222, 242, 250))], crack=.3, relief=.25),
    "concrete": dict(seed=17, stops=[(0, (118, 118, 114)), (1, (168, 166, 160))], beta=1.2, relief=.15, grain=.1, crack=.15),
    "metal":    dict(seed=18, stops=[(0, (70, 78, 88)), (1, (120, 130, 142))], beta=2.8, relief=.12, grain=.05),
    "wood":     dict(seed=19, stops=[(0, (86, 56, 30)), (.5, (128, 86, 48)), (1, (160, 112, 66))], beta=2.2, relief=.2, strata=.55),
    "grass":    dict(seed=20, stops=[(0, (46, 74, 38)), (1, (96, 132, 62))], beta=1.1, relief=.2, grain=.1),
    "seabed":   dict(seed=21, stops=[(0, (40, 52, 54)), (1, (96, 104, 92))], beta=1.8, relief=.35, crack=.2),
    "mud":      dict(seed=22, stops=[(0, (46, 34, 22)), (.6, (78, 60, 40)), (1, (104, 84, 58))], beta=2.2, relief=.5, grain=.03),
    "coal":     dict(seed=23, stops=[(0, (16, 16, 18)), (.7, (36, 36, 40)), (1, (70, 70, 78))], crack=.6, relief=.55, strata=.3),
    "asphalt":  dict(seed=24, stops=[(0, (40, 42, 46)), (1, (70, 72, 76))], beta=0.9, relief=.1, grain=.12, speckle=.04),
    "brick":    dict(seed=25, stops=[(0, (118, 52, 38)), (1, (156, 76, 54))], beta=1.4, relief=.15, grain=.08, bricks=True),
    "gravel":   dict(seed=26, stops=[(0, (96, 92, 86)), (1, (150, 144, 134))], beta=0.6, relief=.3, grain=.15, speckle=.25),
    "ash":      dict(seed=27, stops=[(0, (84, 82, 80)), (1, (140, 138, 134))], beta=2.0, relief=.2, grain=.06),
    "jungle":   dict(seed=28, stops=[(0, (20, 50, 24)), (.5, (38, 86, 40)), (1, (70, 120, 52))], beta=1.3, relief=.45, grain=.1, speckle=.08),
    "clay":     dict(seed=29, stops=[(0, (128, 72, 40)), (1, (186, 118, 74))], beta=1.9, relief=.3, crack=.25),
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, spec in SPECS.items():
        material(name, **spec)
    print("texturas:", ", ".join(SPECS))
