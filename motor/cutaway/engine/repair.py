"""Fotogramas mal dibujados (26-12-2026): en las máquinas de GitHub, uno de cada mil y pico sale con un trozo de suelo o de pared mal puesto, y al siguiente vuelve a estar bien.

Visto en tres vídeos reales del 26-12: el suelo del supermercado torcido (segundo 7,67), una cuña de pared que falta (39,73) y la hierba donde iba la calle (18,87). Aquí no se
repite nunca: es el dibujo por software con varios núcleos. Como un fotograma siempre se dibuja igual, basta con volver a dibujar los sospechosos: si la segunda vez no sale lo
raro, ese fotograma se cambia por el de antes (33 milésimas quieto no se notan; una pared a la que le falta un trozo, sí). Lo que sí es del vídeo (un parpadeo, un rayo, las luces de la
policía, una estrella de golpe) sale igual la segunda vez y no se toca.
"""
from __future__ import annotations

import json
import os
import subprocess
import tempfile
from pathlib import Path

W, H = 270, 480                  # en pequeño: 4 puntos del vídeo cada uno
JUMP, AREA = 26, 90              # cuánto cambia la zona y cuántos puntos tiene (90 = el 0,07 % de la imagen)
LIKE = 6                         # lo que se parecen el del vídeo y el vuelto a dibujar fuera de la zona rara: medido, 2–3 cuando es el mismo dibujo y 13 cuando la cámara no está igual
MOST = 20                        # como mucho estos se vuelven a dibujar (unos 3 s cada uno); los fallos de verdad han salido siempre entre los tres primeros


def _read(video: Path) -> list:
    import cv2
    c, F = cv2.VideoCapture(str(video)), []
    while True:
        ok, f = c.read()
        if not ok:
            return F
        F.append(cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA))


def _spike(a, b, c):
    """Lo que en `b` es distinto de los dos de al lado, que entre sí son iguales."""
    import cv2
    import numpy as np
    ab, bc, ac = (cv2.absdiff(x, y).max(2).astype(np.int16) for x, y in ((a, b), (b, c), (a, c)))
    m = np.minimum(ab, bc); return cv2.morphologyEx(((m > JUMP) & (ac * 3 < m)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), m


def suspects(frames: list) -> list[tuple[int, int]]:
    """[(fotograma, puntos)] de los que tienen una zona que solo está así en ese fotograma, de más a menos zona. Un efecto que dura (confeti, lluvia, líneas de velocidad) marca
    muchos seguidos: esos no son un fallo suelto y se dejan."""
    import cv2
    hit = {}
    for t in range(1, len(frames) - 1):
        mask, _ = _spike(frames[t - 1], frames[t], frames[t + 1])
        n, _, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        big = max((int(st[j][4]) for j in range(1, n)), default=0)
        if big >= AREA:
            hit[t] = big
    alone = {t: a for t, a in hit.items() if sum((t + d) in hit for d in (-3, -2, -1, 1, 2, 3)) <= 2}
    return sorted(alone.items(), key=lambda x: -x[1])[:MOST]


def _redraw(props: Path, ns: list[int], tmp: Path) -> dict[int, "object"]:
    """Los vuelve a dibujar sueltos (el mismo Remotion, la misma página) y los da en pequeño."""
    import cv2
    from .run import RENDER
    env = {**os.environ}
    if Path("/usr/bin/google-chrome").exists():
        env.setdefault("REMOTION_BROWSER_EXECUTABLE", "/usr/bin/google-chrome")
    subprocess.run(["node", "tools/stills.mjs", str(props.resolve()), str(tmp), ",".join(map(str, ns))], cwd=RENDER, env=env, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=900)
    got = {n: cv2.imread(str(tmp / f"f{n:05d}.jpg")) for n in ns}
    return {n: cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA) for n, g in got.items() if g is not None}


def _same_colour(again, b, out):
    """El fotograma suelto (JPEG) y el vídeo no dan el mismo color aunque el dibujo sea idéntico: un verde cambia hasta 18 puntos. Se ajusta con lo que está fuera de la zona rara."""
    import numpy as np
    x, y = again[out][::7].astype(np.float64) / 255, b[out][::7].astype(np.float64) / 255
    if len(x) < 500:
        return again
    one = lambda q: np.hstack([q, np.ones((len(q), 1))]); X, k, keep = one(x), 0.004 * len(x), np.vstack([np.eye(3), np.zeros((1, 3))])   # sin salirse mucho de «el mismo color»
    m = np.linalg.solve(X.T @ X + k * np.eye(4), X.T @ y + k * keep)
    return np.clip(one(again.reshape(-1, 3) / 255.0) @ m * 255, 0, 255).reshape(again.shape).astype(np.uint8)


def wrong(a, b, c, again) -> bool:
    """¿Lo raro de `b` desaparece al volver a dibujarlo? `a` y `c` son el de antes y el de después."""
    import cv2
    import numpy as np
    mask, _ = _spike(a, b, c); n, lab, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    again = _same_colour(again, b, mask == 0); diff = np.abs(again.astype(np.float32) - b).max(2); usual = float(np.median(diff[mask == 0]))
    if usual > LIKE:   # el fotograma suelto no ha salido en el mismo sitio (un acercamiento a medias): no sirve para comparar
        return False
    for j in range(1, n):
        if st[j][4] < AREA:
            continue
        z = lab == j; side = (a[z].astype(np.float32) + c[z]) / 2
        was, now = np.abs(b[z] - side).mean(), np.abs(again[z] - side).mean()
        if now < 0.5 * was and np.abs(again[z].astype(np.float32) - b[z]).mean() > 0.6 * was and float(diff[z].mean()) > 3 * usual:
            return True
    return False


def find(video: Path, props: Path) -> tuple[list[int], int]:
    """(fotogramas mal dibujados, cuántos se han comprobado)."""
    F = _read(video); ns = [t for t, _ in suspects(F)]
    if not ns:
        return [], 0
    with tempfile.TemporaryDirectory() as d:
        again = _redraw(props, ns, Path(d))
    return sorted(t for t, g in again.items() if wrong(F[t - 1], F[t], F[t + 1], g)), len(ns)


def hold(video: Path, ns: list[int], dest: Path, fps: int = 30) -> None:
    """En cada uno de esos fotogramas se queda el de antes."""
    ins, g, last = [], [], "[0:v]"
    for i, n in enumerate(ns, 1):
        k = n - 1
        while k in ns:
            k -= 1
        ins += ["-ss", f"{max(0.0, (k - 0.5) / fps):.4f}", "-t", f"{1 / fps:.4f}", "-i", str(video)]
        g.append(f"{last}[{i}:v]overlay=format=yuv420:eof_action=repeat:enable='eq(n,{n})'[v{i}]"); last = f"[v{i}]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), *ins, "-filter_complex", ";".join(g), "-map", last, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "8",
                    "-pix_fmt", "yuv420p", str(dest)], check=True, timeout=900)


def apply(video: Path, props: Path, log=None) -> list[float]:
    """Busca, comprueba y arregla en el propio archivo. Devuelve los segundos arreglados. Si algo falla, el vídeo se queda como estaba."""
    import time
    t0 = time.time()
    try:
        fps = int(json.loads(props.read_text(encoding="utf-8")).get("fps") or 30)
        ns, seen = find(video, props)
        if ns:
            fixed = video.with_suffix(".ok.mp4"); hold(video, ns, fixed, fps); fixed.replace(video)
        if log:
            log.log("repair", checked=seen, fixed=[round(n / fps, 2) for n in ns], seconds=round(time.time() - t0, 1))
        return [round(n / fps, 2) for n in ns]
    except Exception as exc:   # noqa: BLE001
        if log:
            log.log("repair_failed", error=f"{type(exc).__name__}: {exc}"[:300])
        return []
