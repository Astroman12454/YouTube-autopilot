"""Fogonazos del fondo en un vídeo terminado (26-12-2026): una zona grande que cambia de color UN fotograma y vuelve.

En el vídeo real de la línea recta el suelo se turnaba entre asfalto y hierba detrás de la cara de Earl: no salía en la vista previa (solo pasaba en la máquina de GitHub) y el
control lo dio por bueno. Esto lo apunta en la ficha (`qa.flashes`, segundos) para mirarlo antes de que salga. No bloquea: un rayo de tormenta o el destello de una foto también lo son.
"""
from __future__ import annotations

from pathlib import Path

W, H, B = 216, 384, 12            # en pequeño y por cuadros de 60 puntos del vídeo
NEAR_CUT = 0.45
AREA, JUMP, BACK = 24, 30, 6      # medido el 26-12 en seis vídeos: los dos fogonazos de verdad, 27–190 cuadros con un salto de 39–87; todo lo demás, ≤ 23 de salto o ≤ 17 cuadros


def find(frames: list) -> list[tuple[int, int]]:
    """[(fotograma, cuadros)] de cada fogonazo; `frames` son imágenes pequeñas (216 × 384) seguidas."""
    import cv2
    import numpy as np
    blocks = lambda a, b: cv2.resize(cv2.absdiff(a, b).max(2), (W // B, H // B), interpolation=cv2.INTER_AREA).astype(np.float32)
    n, out = len(frames), []; d = [None] + [blocks(frames[i], frames[i - 1]) for i in range(1, n)]
    for t in range(1, n - 1):
        if d[t].mean() > 60 and d[t + 1].mean() < 3:   # corte seco a otra escena
            continue
        m = np.minimum(d[t], d[t + 1]); mask = (m > 22) & (blocks(frames[t + 1], frames[t - 1]) < 0.35 * m)
        k, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
        for j in range(1, k):
            if st[j][4] < AREA:
                continue
            big = cv2.resize((lab == j).astype(np.uint8), (W, H), interpolation=cv2.INTER_NEAREST) > 0
            a, b, c = (frames[i][big].reshape(-1, 3).mean(0) for i in (t - 1, t, t + 1))
            if np.abs(b - a).max() >= JUMP and np.abs(c - a).max() <= BACK:
                out.append((t, int(st[j][4])))
    return out


def seconds(video: Path, cuts_s: list[float] | tuple = (), fps: int = 30) -> list[float]:
    """Segundos con fogonazo; junto a un cambio de escena (`cuts_s`) es la transición, no un fallo."""
    import cv2
    c, F = cv2.VideoCapture(str(video)), []
    while True:
        ok, f = c.read()
        if not ok:
            break
        F.append(cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA))
    return sorted({round(t / fps, 2) for t, _ in find(F) if all(abs(t / fps - c) > NEAR_CUT for c in cuts_s)})
