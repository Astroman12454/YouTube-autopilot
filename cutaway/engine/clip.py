"""Trozo de vídeo para enseñar a Luis, SIEMPRE con voz y con todo lo ya aprobado (11-12-2026).

Luis: «no puede ser que cada vídeo que me envíes tenga la nueva corrección y la anterior se te olvide». Una demo hecha a mano sin los
tiempos de la voz deja a Earl sin hablar. Este comando:
  - se niega si las escenas del trozo no traen tiempos por palabra (sin ellos la boca no se mueve);
  - renderiza el trozo (3D con una sola pestaña: sin fotogramas rotos), le pone la voz del render y comprueba fotogramas rotos.
Uso: python -m cutaway.engine.clip <props.json> <audio_o_mp4_con_voz> <salida.mp4> --frames A-B
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from .qa import broken_frames
from .run import RENDER, needs_webgl


def words_in(props: dict, a: int, b: int) -> int:
    return sum(1 for s in props["scenes"] for w in s.get("words", []) if a <= w["s"] <= b)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("props"); ap.add_argument("audio"); ap.add_argument("out"); ap.add_argument("--frames", required=True)
    o = ap.parse_args(argv)
    props = json.loads(Path(o.props).read_text(encoding="utf-8"))
    a, b = (int(x) for x in o.frames.split("-"))
    if not 0 <= a <= b < props.get("total_frames", b + 1):
        ap.error("el tramo de fotogramas está fuera del episodio")
    if props.get("format") == "humor" and (props.get("voiceEngine") in (None, "silence") or props.get("wordAlignment") not in {"forced", "whisper"}):
        ap.error("usa props producidos con voz real y alineación por palabra")
    if words_in(props, a, b) == 0:
        print("✗ el trozo no tiene tiempos por palabra: el personaje no hablaría. Usa los props de un render con voz.", file=sys.stderr)
        return 2
    silent = Path(o.out).resolve().with_suffix(".silent.mp4")
    cmd = ["npx", "remotion", "render", "src/index.ts", "Episode", str(silent), f"--props={Path(o.props).resolve()}", f"--frames={a}-{b}",
           "--muted", "--log=error", "--concurrency=1" if needs_webgl(Path(o.props)) else "--concurrency=100%"]
    if needs_webgl(Path(o.props)):
        cmd.append("--gl=swangle")
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    subprocess.run(cmd, cwd=RENDER, check=True)
    fps = props.get("fps", 30)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(silent), "-ss", f"{a / fps:.3f}", "-i", o.audio,
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-shortest", o.out], check=True)
    silent.unlink(missing_ok=True)
    bad = broken_frames(Path(o.out))
    if bad:
        print(f"✗ {len(bad)} fotogramas rotos: {bad[:5]}", file=sys.stderr)
        return 3
    print(f"✓ {o.out}: {b - a + 1} fotogramas con voz, {words_in(props, a, b)} palabras, 0 fotogramas rotos")
    return 0


if __name__ == "__main__":
    sys.exit(main())
