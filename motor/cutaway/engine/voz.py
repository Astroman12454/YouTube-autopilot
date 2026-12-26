"""LA VOZ BUENA, POR ADELANTADO (27-12-2026): graba la narración de uno o varios episodios y la guarda en `episodes/voz/<id>.wav` + `.json` + `.words.json`, sin dibujar ni publicar nada.
Con eso la vista previa animada (`scripts/dev/animatica.py`) ya lleva la voz de verdad, con sus tiempos, y el render la reutiliza (`run.saved_voice`) sin gastar otra petición del cupo.
Se lanza en GitHub (allí está la clave): `gh workflow run voz.yml -f episodes="episodes/a.json episodes/b.json" [-f key=pruebas]`. Si una voz no sale, sigue con el siguiente episodio y acaba con error.
    python -m cutaway.engine.voz episodes/<id>.json [...]"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path

from .run import RunLogger, saved_voice, synthesize, voice_key, word_times
from .validate import load_and_validate


def record(path: Path) -> str:
    ep = load_and_validate(path); d = path.resolve().parent / "voz"; d.mkdir(exist_ok=True); i = ep["episode_id"]; tmp = Path(tempfile.mkdtemp()); log = RunLogger(tmp / "voz.log.jsonl"); raw = tmp / "voice_raw.wav"
    kept = saved_voice(ep, path, raw); times = d / f"{i}.words.json"
    if kept and times.exists():
        return f"{i}: ya estaba"
    wav, engine = kept or synthesize(ep, raw, "gemini", log)
    if not str(engine).startswith("gemini"):
        raise RuntimeError(f"voz de respaldo ({engine}): no se guarda")
    timed, how = word_times(ep, wav, log)
    shutil.copyfile(wav, d / f"{i}.wav"); (d / f"{i}.json").write_text(json.dumps({"key": voice_key(ep), "engine": engine}), encoding="utf-8")
    times.write_text(json.dumps({"key": voice_key(ep), "how": how, "words": [[round(a, 3), round(b, 3), w] for a, b, w in timed]}), encoding="utf-8")
    return f"{i}: {engine}, {timed[-1][1]:.1f} s, tiempos {how}"


def main() -> int:
    bad = 0
    for a in sys.argv[1:]:
        try:
            print("OK", record(Path(a)), flush=True)
        except Exception as err:  # noqa: BLE001 — sin cupo o sin validar: se dice y se sigue con el siguiente
            bad += 1; print("::error::" + f"{a}: {str(err)[:300]}", flush=True)
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
