"""LA VOZ BUENA, POR ADELANTADO (27-12-2026): graba la narración de uno o varios episodios y la guarda en `episodes/voz/<id>.wav` + `.json` + `.words.json`, sin dibujar ni publicar nada.
Con eso la vista previa animada (`scripts/dev/animatica.py`) ya lleva la voz de verdad, con sus tiempos, y el render la reutiliza (`run.saved_voice`) sin gastar otra petición del cupo.
Se lanza en GitHub (allí está la clave): `gh workflow run voz.yml -f episodes="episodes/a.json episodes/b.json" [-f key=pruebas]`. Si una voz no sale, sigue con el siguiente episodio y acaba con error.

SOLO EL TEXTO (27-12-2026, los doce del 28): con el guion aprobado y los planos sin montar, `episodes/voz/<id>.guion.json` (`episode_id`, `format`, `exp` y `scenes` con `narration` y `says`) basta para grabar:
así los planos se montan ya con los tiempos de la voz de verdad. Al montar el episodio, el texto y los `says` tienen que ser los mismos (`voice_key`).

UNA TOMA POR PERSONAJE TAMBIÉN ENTRE VÍDEOS (`shared`): la abuela dice cuatro palabras en tres vídeos y gastaba tres peticiones. Si un secundario sale en varios de los episodios que se graban juntos, dice
todas sus frases en una sola toma y se reparten. El narrador, una por vídeo.
    python -m cutaway.engine.voz episodes/<id>.json [...]"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path

import numpy as np

from . import bleep, dialogue, force_align
from .run import RunLogger, other_voice, saved_voice, speaker_runs, synthesize, voice_key, word_times
from .validate import load_and_validate, words


def load(path: Path) -> dict:
    if not path.name.endswith(".guion.json"):
        return load_and_validate(path)
    ep = json.loads(path.read_text(encoding="utf-8")); bad = []
    for s in ep["scenes"]:
        for q in s.get("says") or []:
            if q["text"] not in s["narration"]:
                bad.append(f"{s['id']}: «{q['text']}» no está en la narración")
            elif q["who"] != "main" and not other_voice(q["who"]).get("voice"):
                bad.append(f"{s['id']}: {q['who']} no tiene voz en channel.json")
    if bad:
        raise ValueError("; ".join(bad))
    return ep


def home(path: Path) -> Path:
    """La carpeta `episodes/voz`, venga el guion de `episodes/` o de `episodes/voz/`."""
    d = path.resolve().parent
    return d if d.name == "voz" else d / "voz"


def lines_of(ep: dict) -> dict[str, list[str]]:
    runs = speaker_runs(ep)
    return {who: list(dict.fromkeys(bleep.clean(" ".join(p["narration"].strip() for p in runs[i][1])) for i in idx)) for who, idx in dialogue.takes(runs).items() if who != "main"}   # la frase repetida, una vez (dialogue.one_take_per_voice)


def shared(eps: list[dict], tmp: Path, log, say=synthesize, align=None) -> dict[str, dict]:
    """{episode_id: {personaje: (wav, motor)}} con las frases de los secundarios que salen en dos o más episodios, grabadas de una vez. Lo que no se pueda cortar bien se graba como siempre."""
    align, out, by = align or force_align.align, {e["episode_id"]: {} for e in eps}, {}
    for e in eps:
        for who, L in lines_of(e).items():
            by.setdefault(who, []).append((e, L))
    for who, G in by.items():
        if len(G) < 2:
            continue
        L = [x for _, ls in G for x in ls]; ov = other_voice(who)
        try:
            sub = {**G[0][0], "_takes": {}, "scenes": [{"id": f"v{i}", "narration": x} for i, x in enumerate(L)], "_text": "\n\n".join(L), "voice": {"name": ov["voice"], "style": (ov.get("style") or "") + dialogue.NOTE}}
            wav, eng = say(sub, tmp / f"junto_{who}.wav", "gemini", log); W = [words(x) for x in L]; timed, match = align([w for ws in W for w in ws], wav)
            parts = (dialogue.split(dialogue.read(wav), [len(w) for w in W], timed) if match >= 0.8 else None) or dialogue.by_silence(dialogue.read(wav), [len(w) for w in W])
        except Exception as err:  # noqa: BLE001
            log.log("voice_shared_error", who=who, error=str(err)[:200]); parts = None
        log.log("voice_shared", who=who, lines=len(L), episodes=len(G), ok=parts is not None); print(f"  {who}: {len(L)} frases de {len(G)} vídeos en una toma: {'bien' if parts else 'no se pudo cortar'}", flush=True)
        if parts is None:
            continue
        i = 0
        for e, ls in G:
            gap = np.zeros(int(1.0 * dialogue.SR), np.float32); seq = []
            for y in parts[i:i + len(ls)]:
                seq += [y, gap]
            i += len(ls); dst = tmp / f"{e['episode_id']}_{who}.wav"; dialogue.write(dst, np.concatenate([gap[:2400], *seq])); out[e["episode_id"]][who] = (dst, eng)
    return out


def record(path: Path, ep: dict | None = None, takes: dict | None = None) -> str:
    ep = ep or load(path); d = home(path); d.mkdir(exist_ok=True); i = ep["episode_id"]; tmp = Path(tempfile.mkdtemp()); log = RunLogger(tmp / "voz.log.jsonl"); raw = tmp / "voice_raw.wav"
    kept = saved_voice(ep, d.parent / f"{i}.json", raw); times = d / f"{i}.words.json"
    if kept and times.exists():
        return f"{i}: ya estaba"
    wav, engine = kept or synthesize({**ep, "_takes": takes or {}}, raw, "gemini", log)
    if not str(engine).startswith("gemini"):
        raise RuntimeError(f"voz de respaldo ({engine}): no se guarda")
    timed, how = word_times(ep, wav, log)
    shutil.copyfile(wav, d / f"{i}.wav"); (d / f"{i}.json").write_text(json.dumps({"key": voice_key(ep), "engine": engine}), encoding="utf-8")
    times.write_text(json.dumps({"key": voice_key(ep), "how": how, "words": [[round(a, 3), round(b, 3), w] for a, b, w in timed]}), encoding="utf-8")
    return f"{i}: {engine}, {timed[-1][1]:.1f} s, tiempos {how}"


def only_the_good_one() -> None:
    """Por adelantado, solo el modelo bueno: todos los vídeos publicados llevan `gemini-3.8-flash-tts`. El de reserva (lite) es para no perder un vídeo a última hora, no para guardarlo la víspera (27-12-2026)."""
    from video_engine import voice

    from .run import load_config
    voice._CANDIDATES = [load_config()["voice"]["model"]]


def main() -> int:
    bad, eps = 0, []; args = [a for a in sys.argv[1:] if a != "--reserva"]
    if "--reserva" not in sys.argv:
        only_the_good_one()
    for a in args:
        try:
            eps.append((Path(a), load(Path(a))))
        except Exception as err:  # noqa: BLE001 — sin validar: se dice y se sigue con el siguiente
            bad += 1; print("::error::" + f"{a}: {str(err)[:300]}", flush=True)
    tmp = Path(tempfile.mkdtemp()); todo = [e for p, e in eps if not (saved_voice(e, home(p).parent / f"{e['episode_id']}.json", tmp / "x.wav") and (home(p) / f"{e['episode_id']}.words.json").exists())]
    joint = shared(todo, tmp, RunLogger(tmp / "voz.log.jsonl")) if len(todo) > 1 and force_align.ready() else {}
    for p, e in eps:
        try:
            print("OK", record(p, e, joint.get(e["episode_id"])), flush=True)
        except Exception as err:  # noqa: BLE001 — sin cupo: se dice y se sigue
            bad += 1; print("::error::" + f"{p}: {str(err)[:300]}", flush=True)
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
