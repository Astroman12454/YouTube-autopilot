"""CUÁNTAS MÁQUINAS PARA ESTE VÍDEO (28-12-2026, Luis: «¿no deberíamos tener el máximo de máquinas que nos dé GitHub?»). GitHub deja unas 20 a la vez por cuenta, gratis en repos públicos. Un vídeo solo se queda con
casi todas; si hay varios a la vez, se las reparten: así no hay ninguna parada y ningún vídeo deja a los demás en la cola. Antes, siempre cuatro. Imprime el número; si algo falla, `SAFE`: nunca para un vídeo."""
from __future__ import annotations

import json
import os
import urllib.request

AT_ONCE, SPARE, MOST, LEAST, SAFE = 20, 2, 16, 3, 6   # SPARE: para lo que no es un vídeo (confirmar salidas, cifras); MOST: con más, cada tramo es más preparar la máquina que dibujar
VIDEO = ("auto-produce.yml", "cutaway-render.yml", "motor-render.yml", "pruebas-auto.yml")   # «motor-auto-produce.yml» acaba igual


def share(videos: int) -> int:
    """Máquinas por vídeo con `videos` en marcha (contando este). A cada uno se le guarda otra para sus pruebas."""
    n = max(1, videos)
    return max(LEAST, min(MOST, (AT_ONCE - SPARE - n) // n))


def running(repo: str, token: str) -> int:
    ids = set()
    for status in ("in_progress", "queued"):
        q = urllib.request.Request(f"https://api.github.com/repos/{repo}/actions/runs?status={status}&per_page=100", headers={"Accept": "application/vnd.github+json", **({"Authorization": f"Bearer {token}"} if token else {})})
        for r in json.load(urllib.request.urlopen(q, timeout=20)).get("workflow_runs", []):
            if str(r.get("path", "")).split("@")[0].endswith(VIDEO):
                ids.add(r["id"])
    return len(ids)


def main() -> None:
    try:
        n = share(running(os.environ["GITHUB_REPOSITORY"], os.environ.get("GH_TOKEN", "")))
    except Exception:  # noqa: BLE001 — sin saber cuántos hay, un reparto prudente
        n = SAFE
    print(n)


if __name__ == "__main__":
    main()
