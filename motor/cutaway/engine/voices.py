"""Muestras de voz para elegir (Luis, 12-12-2026: «la voz no me convence… igual hay que probar otra»).

Genera el guion de un episodio con varias voces de Gemini y lo pasa por el MISMO ritmo que el render (run.tighten con los ajustes del
humor), sin imagen. Deja <voz>.mp3 en la carpeta de salida para escucharlas una detrás de otra.

Uso: python -m cutaway.engine.voices episodes/<id>.json Puck,Fenrir,Sadachbia --out /tmp/pub/<id>-voces
"""
from __future__ import annotations

import argparse
import copy
import json
import subprocess
from pathlib import Path

from . import run
from .validate import words


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode"); ap.add_argument("voices"); ap.add_argument("--out", required=True)
    a = ap.parse_args()
    ep = json.loads(Path(a.episode).read_text(encoding="utf-8"))
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    log = run.RunLogger(out)
    humor = ep.get("format") == "humor"
    n = len(words(run.narration_text(ep)))
    done = []
    for v in [x.strip() for x in a.voices.split(",") if x.strip()]:
        e = copy.deepcopy(ep); e.setdefault("voice", {})["name"] = v
        raw = out / f".{v}_raw.wav"
        try:
            _, engine = run.synthesize(e, raw, "gemini", log)
        except Exception as err:  # noqa: BLE001 — una voz que falla no para las demás
            log.log("voice_sample_error", voice=v, error=str(err)[:200]); continue
        wav = run.tighten(raw, n, out / f".{v}.wav", log, *((run.HUMOR_WPS, run.HUMOR_KEEP_PAUSE, run.HUMOR_MAX_TEMPO, run.HUMOR_MIN_TEMPO, True) if humor else ()))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", "loudnorm=I=-16:TP=-1.5", "-b:a", "128k", str(out / f"{v}.mp3")], check=True)
        done.append(v); log.log("voice_sample", voice=v, engine=engine)
    for f in out.glob(".*.wav"):
        f.unlink()
    print("muestras:", ", ".join(done) or "ninguna")


if __name__ == "__main__":
    main()
