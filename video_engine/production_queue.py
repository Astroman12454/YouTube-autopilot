"""Cola de producción: elige el siguiente storyboard a renderizar sin intervención humana.

Fuentes de storyboards (en este orden):
  1. storyboards/ de la rama actual.
  2. storyboards/ de la rama del director (ChatGPT), por defecto `feature/director`.

Se descarta un storyboard si:
  - no es del idioma del canal (por defecto en-US),
  - no valida (se registra el motivo),
  - ya tiene un render `ready_for_publish: true` en la rama `renders`,
  - ya se intentó MAX_ATTEMPTS veces.
Se prioriza reintentar episodios que fallaron solo por la voz (cuota diaria agotada).

Uso: python -m video_engine.production_queue [--language en] [--director-branch feature/director] [--out storyboards/_next.json]
Escribe `storyboard=<ruta>` y `episode_id=<id>` en $GITHUB_OUTPUT (o vacío si no hay nada que hacer).
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

from .config import REPO_ROOT
from .validate import StoryboardError, validate_storyboard

MAX_ATTEMPTS = 3
RENDERS_REF = "origin/renders"


def _git(*args: str) -> str:
    proc = subprocess.run(["git", *args], cwd=REPO_ROOT, capture_output=True, text=True)
    return proc.stdout if proc.returncode == 0 else ""


def _render_info(episode_id: str) -> dict:
    manifest = _git("show", f"{RENDERS_REF}:renders_out/{episode_id}/manifest.json")
    attempts = _git("show", f"{RENDERS_REF}:renders_out/{episode_id}/attempts.txt").strip()
    info = {"attempts": int(attempts) if attempts.isdigit() else (1 if manifest else 0)}
    if manifest:
        try:
            m = json.loads(manifest)
            info["ready"] = bool(m.get("ready_for_publish"))
            info["voice_fallback"] = any("voz de respaldo" in w for w in m.get("warnings", []))
        except ValueError:
            pass
    return info


def collect(director_branch: str | None) -> list[tuple[str, Path]]:
    found: dict[str, Path] = {}
    for p in sorted((REPO_ROOT / "storyboards").glob("*.json")):
        found[p.name] = p
    if director_branch:
        listing = _git("ls-tree", "-r", "--name-only", f"origin/{director_branch}", "storyboards/")
        incoming = REPO_ROOT / "storyboards" / "_incoming"
        for name in listing.split():
            fname = Path(name).name
            if not fname.endswith(".json") or fname in found:
                continue
            content = _git("show", f"origin/{director_branch}:{name}")
            if content:
                incoming.mkdir(parents=True, exist_ok=True)
                dest = incoming / fname
                dest.write_text(content, encoding="utf-8")
                found[fname] = dest
    return sorted(found.items())


def pick(language: str, director_branch: str | None) -> tuple[Path | None, str | None, list[str]]:
    notes, retry, fresh = [], [], []
    for fname, path in collect(director_branch):
        try:
            sb = json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            notes.append(f"{fname}: JSON ilegible")
            continue
        if not sb.get("language", "").startswith(language):
            continue
        if (sb.get("provenance") or {}).get("experimental_only"):
            notes.append(f"{fname}: piloto experimental (solo se renderiza a mano; no entra en la cola de producción)")
            continue
        try:
            validate_storyboard(sb)
        except StoryboardError as err:
            notes.append(f"{fname}: no valida ({'; '.join(err.errors[:3])})")
            continue
        info = _render_info(sb["episode_id"])
        if info.get("ready"):
            continue
        if info["attempts"] >= MAX_ATTEMPTS:
            notes.append(f"{fname}: {info['attempts']} intentos sin éxito; requiere revisión")
            continue
        (retry if info.get("voice_fallback") else fresh).append((path, sb["episode_id"]))
    chosen = (retry or fresh or [(None, None)])[0]
    return chosen[0], chosen[1], notes


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--language", default="en")
    ap.add_argument("--director-branch", default="feature/director")
    a = ap.parse_args()
    path, episode_id, notes = pick(a.language, a.director_branch or None)
    for n in notes:
        print(f"[cola] {n}")
    rel = str(path.relative_to(REPO_ROOT)) if path else ""
    print(f"[cola] siguiente: {rel or 'nada pendiente'}")
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a", encoding="utf-8") as fh:
            fh.write(f"storyboard={rel}\nepisode_id={episode_id or ''}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
