"""Punto de entrada local para el formato de humor de ORYNAX."""

import argparse
import subprocess
import sys
from pathlib import Path

from . import preflight, shotsheet
from .run import ROOT, produce
from .validate import load_and_validate


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args(argv)
    episode = args.episode.resolve()
    out = args.out.resolve()
    data = load_and_validate(episode)
    if data.get("format") != "humor":
        parser.error("este comando solo admite episodios de humor")
    if subprocess.check_output(
        ["git", "status", "--porcelain", "--untracked-files=normal"], cwd=ROOT, text=True
    ).strip() or subprocess.run(
        ["git", "ls-files", "--error-unmatch", str(episode)], cwd=ROOT, capture_output=True
    ).returncode:
        parser.error("guarda los cambios y el episodio en un commit antes del render")
    subprocess.run([sys.executable, "-m", "pytest", "cutaway/tests", "-q", "-x"], cwd=ROOT, check=True)
    if shotsheet.main([str(episode), "--check"]):
        return 1
    if preflight.main([str(episode), "--out", str(out / "preflight")]):
        return 1
    report = produce(episode, out, voice_mode="gemini")
    if not report["qa"]["passed"]:
        print("QA rechazado. Consulta manifest.json.", file=sys.stderr)
        return 1
    print("QA técnico aprobado. Revisa contact.jpg y el MP4 antes de compartir.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
