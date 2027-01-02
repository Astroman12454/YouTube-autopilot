"""Produce un episodio completo: valida → voz → tiempos por palabra → render Remotion → música → mezcla → QA.

Uso:
  python -m cutaway.engine.run episodes/<id>.json --out out/<id>
  opciones: --voice auto|gemini|kokoro|silence   --no-render (solo audio y props)   --frames 0-90 (render parcial)

Salida en --out: final.mp4, props.json, voice.wav, music.wav, contact.jpg, manifest.json, run.log.jsonl
"""
from __future__ import annotations

import argparse
import copy
import json
import os
import shutil
import subprocess
import sys
import time
import zlib
from pathlib import Path

from video_engine.config import load_config
from video_engine.log import RunLogger, write_job_summary

from . import qa, timeline
from video_engine.voice import audio_duration
from .validate import action_open, hook_header, opening_ready, auto_face, hook_upgrades, load_and_validate, words

ROOT = Path(__file__).resolve().parents[2]
RENDER = ROOT / "cutaway" / "render"
FPS = 30
STYLE = ("Gripping short-form documentary narrator in American English telling a real disaster or survival story: "
         "warm, expressive voice with a lively melodic range, brisk but unhurried pace of about 180 words per minute, short natural pauses between sentences, "
         "questions sound like questions, tension without sensationalism. Lean on the key number or name in each sentence, "
         "let the last words of a revelation land, and sound genuinely surprised at the twist.")
# Humor de Earl (Luis, 11-12-2026, Short de referencia @elrizoloco): voz masculina muy animada, rapidísima y casi sin pausas
# (medido: 96 % del tiempo hablando, una sola pausa de 0,28 s en 22,6 s), hablándole al espectador de tú y con remate en cada frase.
# 20-12-2026 (Luis: «los vídeos van demasiado rápido»): misma energía, pero con el tempo de alguien que cuenta algo a un amigo y deja
# caer cada remate (antes: «rapidísimo, sin pausas, directo a la siguiente frase»).
HUMOR_STYLE = ("Punchy comedic narrator talking straight to the viewer as 'you', in American English: animated and a bit sarcastic, "
               "big pitch swings, lively but relaxed conversational pace, like a real person telling a friend a crazy story: flow through commas, "
               "take a quick breath at the end of each sentence so the punchline lands, never rushed and never dragging; "
               "deadpan on the joke, then into the next line, like a viral TikTok storyteller.")
HUMOR_VOICE = "Achird"   # elegida por Luis (12-12-2026, por orden: Achird, Fenrir, Algenib, Puck)
# Voz natural (Luis, 12-12-2026: «la voz no me convence, hay cortes malos, no suena natural»): el humor ya no recorta las pausas a 0,12 s
# ni le mete silencios digitales por frase (acting); se quedan las respiraciones de la propia voz (hasta 0,3 s) y se acelera poco.
# 20-12-2026 (Luis: «los vídeos van demasiado rápido»): de 3,1 a 2,85 para que atempo no acelere y se coma la respiración que
# ahora queda tras cada frase (pauses.SENTENCE_KEEP). La voz del Earl de las 19:00 queda en 3,1 palabras/s sin acelerar.
HUMOR_WPS = 2.85
HUMOR_KEEP_PAUSE = 0.30
HUMOR_MAX_TEMPO = 1.10
HUMOR_MIN_TEMPO = 1.0    # el humor nunca se frena: atempo < 1 suena arrastrado (muestras de voz 12-12: Puck/Fenrir a ×0,9)
TARGET_WPS = 3.0      # punto medio pedido por Luis (24-11-2026) entre 2,0 (v1) y 3,6 (Shorts de referencia)
MAX_TEMPO = 1.25      # nunca acelerar más que esto (suena natural hasta ~1,25 con atempo)
MIN_TEMPO = 0.9       # ni frenar más que esto


# GUIONES LARGOS (24-12-2026, Earl y el borracho a la carrera: 191 palabras en 47 s = 4,1 palabras/s; los de 50–85 salen a 2,6–3,1): en
# un texto largo Gemini va cogiendo carrerilla y el estilo de la espiral le pide además «quick» y sin pausas. Ritmo tranquilo desde el
# principio y, si aun así pasa de FAST_WPS, se repite la toma (se queda la más pausada) y se alargan las respiraciones entre frases.
LONG_WORDS = 90
FAST_WPS = 3.3
CALM_STYLE = ("Tell a friend a ridiculous true-sounding story in conversational American English, amused and a bit sarcastic, no announcer "
              "voice. Slow, relaxed, unhurried pace from the first word to the last, about two and a half words per second: never speed up as "
              "the story goes on. Stop and take a full breath after every single sentence so each joke lands. Stress one unexpected word per "
              "line and stay deadpan on the punchline. No added words.")


def town(ep: dict) -> int:
    """La calle y las casas de este vídeo (render/src/Town.ts): un número fijo sacado de su identificador, el mismo en la vista previa y en el vídeo."""
    return zlib.crc32(str(ep.get("episode_id") or ep.get("id") or "").encode()) % 999983 + 1 if ep.get("format") == "humor" else 0


def narrator() -> str:
    """Personaje de humor del canal (channel.json → humor.narrator; motor común para 2 canales, 13-12-2026)."""
    return (channel().get("humor") or {}).get("narrator") or "earl"


def secondary() -> dict:
    """Personaje secundario fijo del canal (channel.json → humor.secondary: character, voice, style); {} si el canal no tiene (cast: secondary)."""
    return (channel().get("humor") or {}).get("secondary") or {}


def channel() -> dict:
    p = ROOT / "channel.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def narration_text(ep: dict) -> str:
    from . import bleep   # «^palabra» = taco que se tapa con un pitido (humor de Earl): la voz y la alineación leen el texto limpio
    return bleep.clean(" ".join(s["narration"].strip() for s in ep["scenes"]))


def family() -> dict:
    """Familia y mascotas del canal (channel.json → humor.family: {who: {name, voice, style}}; 18-12-2026)."""
    return (channel().get("humor") or {}).get("family") or {}


def other_voice(who: str) -> dict:
    """Voz de quien no es el narrador: el secundario o alguien de la familia."""
    return secondary() if who == "secondary" else (family().get(who) or {})


def loop_music(wav: Path, duration: float, xf: float = 0.8) -> None:
    """Funde los últimos `xf` s de la música (hasta el final del vídeo) con sus primeros `xf` s: al repetirse el vídeo, el último
    compás ya suena como el primero y no hay salto ni silencio (final en bucle, 18-12-2026)."""
    import wave as _wave
    import numpy as _np
    with _wave.open(str(wav), "rb") as w:
        sr, ch, raw = w.getframerate(), w.getnchannels(), w.readframes(w.getnframes())
    x = _np.frombuffer(raw, dtype=_np.int16).reshape(-1, ch).astype(_np.float32)
    end, n = min(len(x), int(duration * sr)), int(xf * sr)
    if end < 2 * n:
        return
    fade = _np.linspace(0, 1, n)[:, None]
    x[end - n:end] = x[end - n:end] * (1 - fade) + x[:n] * fade
    with _wave.open(str(wav), "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(_np.clip(x, -32768, 32767).astype(_np.int16).tobytes())


def speaker_runs(ep: dict) -> list[tuple[str, list[dict]]]:
    """Tramos seguidos con la misma voz: [("main"|"secondary"|familia/reparto, trozos), …] (cast: secondary, 14-12-2026; familia,
    18-12-2026). Desde el 21-12-2026 el turno puede cambiar DENTRO de una escena con `says` (validate.says_pieces): cada trozo es
    {"id", "narration"} y las palabras de todos los trozos, en orden, son las de la narración (la alineación no cambia).
    A CORO (2-1-2027): `"with": "<otro>"` en la frase de `says` = la dicen los dos a la vez; va en su propio turno y la graban las dos voces."""
    from .validate import says_pieces
    runs: list[tuple[str, list[dict]]] = []
    for s in ep["scenes"]:
        both = {(str(q.get("who") or "main"), str(q.get("text") or "").strip()): str(q["with"]) for q in s.get("says") or [] if isinstance(q, dict) and q.get("with")}
        for k, (who, text) in enumerate(says_pieces(s)):
            piece = {"id": f"{s.get('id')}.{k}", "narration": text}
            if (who, text) in both:
                runs.append((who, [{**piece, "with": both[who, text]}])); continue
            if runs and runs[-1][0] == who and not runs[-1][1][-1].get("with"):
                runs[-1][1].append(piece)
            else:
                runs.append((who, [piece]))
    return runs


def delivery(ep: dict) -> str:
    """Una indicación por toma, respetando la voz configurada y el estilo del secundario."""
    if ep.get("voice", {}).get("style"):
        return ep["voice"]["style"]
    if ep.get("format") != "humor":
        return STYLE
    if ep.get("_calm") or (ep.get("scenes") and len(words(narration_text(ep))) > LONG_WORDS):
        return CALM_STYLE
    fmt = (ep.get("exp") or {}).get("format")
    if fmt == "spiral":
        return ("Tell a friend what just happened in conversational American English. Start mid-crisis, "
                "no announcer voice. Keep a quick connected rhythm through commas. Each consequence "
                "surprises you a little more. Stress one unexpected word per line, then land the "
                "last place name completely straight. No long pauses or added words.")
    if fmt == "pov_paranoia":
        return ("American English, close and confidential, as if a friend might overhear you. "
                "Start urgent and speak clearly at normal volume. Treat ordinary things like clues. "
                "Flow through commas, take tiny breaths, speed up as suspicions build. "
                "Deliver the last mistake with quiet embarrassment. No whispers or added words.")
    return HUMOR_STYLE


def voice_key(ep: dict) -> str:
    import hashlib
    return hashlib.sha256(json.dumps([[s.get("narration"), s.get("speaker"), s.get("says")] for s in ep.get("scenes") or []], ensure_ascii=False).encode()).hexdigest()


def saved_voice(ep: dict, ep_path: Path, dest: Path) -> tuple[Path, str] | None:
    """Voz de un render anterior (24-12-2026): `episodes/voz/<id>.wav` + `.json` {"key", "engine"}. Solo si la narración es la misma."""
    import shutil
    d = Path(ep_path).resolve().parent / "voz"
    wav, meta = d / f"{ep['episode_id']}.wav", d / f"{ep['episode_id']}.json"
    if not (wav.exists() and meta.exists()):
        return None
    m = json.loads(meta.read_text(encoding="utf-8"))
    if m.get("key") != voice_key(ep):
        return None
    shutil.copyfile(wav, dest)
    return dest, m.get("engine", "")


def better_voice(ep: dict, kept: tuple[Path, str] | None, out: Path, mode: str, log) -> tuple[Path, str] | None:
    """La voz guardada la víspera con un modelo de reserva (sin cupo del bueno) vale para la vista previa, no para el vídeo si se puede evitar: en el render se vuelve a pedir al bueno y, si sigue
    sin cupo, sale con la guardada. Así un vídeo nunca se pierde y nunca se queda con la voz peor por haberse adelantado (28-12-2026)."""
    good = load_config()["voice"]["model"]
    if not kept or mode not in ("auto", "gemini") or ep.get("format") != "humor" or kept[1] == good:
        return kept
    try:
        wav, engine = synthesize(ep, out / "voice_good.wav", "gemini", log)
    except Exception as err:  # noqa: BLE001 — sin cupo del bueno
        log.log("voice_better_error", error=str(err)[:200]); return kept
    log.log("voice_better", was=kept[1], now=engine)
    return (wav, engine) if engine == good else kept


def synthesize(ep: dict, dest: Path, mode: str, log: RunLogger) -> tuple[Path, str]:
    from video_engine import voice

    runs = speaker_runs(ep)
    if ep.get("format") == "humor" and any(w != "main" for w, _ in runs) and mode != "silence":
        # diálogo: cada tramo con su voz (el secundario o la familia con la suya y su estilo) y se pegan con una pausa corta de cambio de turno
        for w in {w for r in runs for w in (r[0], next((p["with"] for p in r[1] if p.get("with")), None)) if w and w != "main"}:
            if not other_voice(w).get("voice"):
                raise RuntimeError(f"speaker {w}: este canal no le tiene voz (channel.json → humor.secondary / humor.family.{w})")
        sec = secondary()
        def turns() -> tuple[list[Path], list[str]]:
            ps, es = [], []
            for i, (who, scs) in enumerate(runs):
                sub = {**ep, "scenes": [{**s, "speaker": None} for s in scs], "_calm": ep.get("_calm") or len(words(narration_text(ep))) > LONG_WORDS}   # un tramo = una sola voz; el ritmo lo decide el guion ENTERO
                if who != "main":
                    ov = other_voice(who)
                    sub["voice"] = {**(ep.get("voice") or {}), "name": ov["voice"], "style": ov.get("style") or HUMOR_STYLE}
                p, eng = synthesize(sub, dest.with_name(f"{dest.stem}_t{i:02d}.wav"), mode, log)
                ps.append(p); es.append(eng); w2 = next((s["with"] for s in scs if s.get("with")), None)
                if w2:          # a coro: la misma frase con la otra voz, encima
                    from . import dialogue
                    o2 = other_voice(w2) if w2 != "main" else {}
                    s2 = {**sub, "voice": {**(ep.get("voice") or {}), **({"name": o2["voice"], "style": o2.get("style") or HUMOR_STYLE} if o2 else {})}}
                    q, e2 = synthesize(s2, dest.with_name(f"{dest.stem}_u{i:02d}.wav"), mode, log); es.append(e2); dialogue.write(p, dialogue.together(dialogue.read(p), dialogue.read(q)))
            return ps, es

        def by_voice() -> tuple[list[Path], list[str]] | None:
            """Una petición por voz en vez de una por turno (27-12-2026, dialogue.py): «La moneda» pedía 20 y el cupo es de 10 al día."""
            from . import dialogue, force_align

            if not force_align.ready():
                return None
            calm = ep.get("_calm") or len(words(narration_text(ep))) > LONG_WORDS

            def say(who: str, lines: list[str], wav: Path) -> tuple[Path, str]:
                import shutil
                if who in (ep.get("_takes") or {}):          # ya grabado junto con las frases del mismo personaje en otros vídeos (voz.shared)
                    src, eng = ep["_takes"][who]; shutil.copyfile(src, wav); return wav, eng
                ov = other_voice(who) if who != "main" else {}
                style = (ov.get("style") or HUMOR_STYLE) if who != "main" else delivery({**ep, "_calm": calm})
                sub = {**ep, "scenes": [{"id": f"v{i}", "narration": x} for i, x in enumerate(lines)], "_text": "\n\n".join(lines),
                       "voice": {**(ep.get("voice") or {}), **({"name": ov["voice"]} if ov else {}), "style": style + (dialogue.NOTE if len(lines) > 1 else "")}}
                return synthesize(sub, wav, mode, log)

            try:
                return dialogue.one_take_per_voice(runs, dest, say, force_align.align, words, log, always=bool(ep.get("_takes")))
            except Exception as err:  # noqa: BLE001 — sin alineador (torch) o sin cupo: turno a turno, como siempre
                log.log("voice_by_voice_error", error=str(err)[:300])
                return None

        parts, order = by_voice() or turns()
        engines = set(order)
        if len(engines) > 1 and all(e.startswith("gemini") for e in engines):
            # 14-12-2026: un modelo de voz de Gemini se quedó sin cupo a mitad del vídeo y Earl y Gary salieron de modelos distintos.
            # Se rehace el diálogo entero con el último modelo que respondió (mismas voces), en vez de perder el vídeo.
            keep = next((e for e in reversed(order) if e not in voice._EXHAUSTED), order[-1])   # uno al que le quede cupo (27-12-2026: se quedaba con el agotado y se perdía la voz)
            voice._EXHAUSTED.update(engines - {keep})
            log.log("voice_dialogue_redo", models=sorted(engines), keep=keep); ep = {**ep, "_takes": {}}
            parts, order = by_voice() or turns()
            engines = set(order)
        if len(engines) > 1:   # nunca mezclar Gemini con la voz de reserva: sonarían dos motores distintos
            raise RuntimeError(f"cast secondary: los tramos salieron con motores distintos ({sorted(engines)})")
        gap = 0.18
        ins = sum((["-i", str(p)] for p in parts), [])
        chain = "".join(f"[{i}:a]aresample=24000,aformat=channel_layouts=mono,apad=pad_dur={gap if i < len(parts) - 1 else 0}[a{i}];" for i in range(len(parts)))
        chain += "".join(f"[a{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[out]"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", chain, "-map", "[out]", str(dest)], check=True)
        log.log("voice_dialogue", turns=len(parts), voices={w: other_voice(w).get("voice") for w, _ in runs if w != "main"}, secondary_voice=sec.get("voice"))
        return dest, engines.pop()

    cfg = copy.deepcopy(load_config())
    humor = ep.get("format") == "humor"
    cfg["voice"]["style_default"] = cfg["voice"]["style_by_language"]["en"] = delivery(ep)
    sb = {"language": "en-US", "narration": {"full_text": ep.get("_text") or narration_text(ep), "voice": {"voice_name": ep.get("voice", {}).get("name") or channel().get("humor", {}).get("voice") or HUMOR_VOICE} if humor else ({"voice_name": ep["voice"]["name"]} if ep.get("voice", {}).get("name") else {})}}
    engine = {"auto": None, "gemini": None, "kokoro": "kokoro", "silence": "silence"}[mode]
    return voice.synthesize(sb, cfg, dest, allow_fallback=mode != "gemini", log=log, engine=engine)


def word_times(ep: dict, audio: Path, log: RunLogger) -> tuple[list, str]:
    from video_engine.voice import audio_duration

    script = narration_text(ep)
    if os.environ.get("CUTAWAY_ALIGN", "forced") == "forced":
        try:   # alineación forzada del guion exacto (wav2vec2): todas las palabras con su tiempo real
            from . import force_align

            timed, match = force_align.align(words(script), audio)
            log.log("subtitles_forced", match=match, words=len(timed))
            if match >= 0.85:
                word_times.match = match
                return timed, "forced"
        except Exception as err:  # noqa: BLE001 — sin torch/transformers o sin modelo: Whisper
            log.log("forced_align_error", error=str(err)[:300])
    try:
        from video_engine import subtitles

        cfg = copy.deepcopy(load_config())
        sub = cfg["subtitles"]
        sub["language"] = "en"
        sub["whisper_model"] = os.environ.get("CUTAWAY_WHISPER_MODEL", "small.en")
        ws = words(script)
        # OJO: nada de initial_prompt con el guion: Whisper lo toma como «ya dicho» y se salta esa parte del audio.
        sub["expected_words"] = len(ws)
        names = sorted({w.strip(".,;:!?\"'()") for w in ws[1:] if w[:1].isupper() or any(c.isdigit() for c in w)})
        sub["hotwords"] = " ".join(n for n in names if n)[:300]          # nombres propios, fechas y cifras
        timed, method = subtitles.word_timings(audio, script, cfg, log)
        if method == "whisper":
            direct = len(getattr(subtitles.word_timings, "last_direct_match_indices", []) or [])
            word_times.match = round(direct / max(1, len(ws)), 3)
            return timed, method
    except Exception as err:  # noqa: BLE001 — sin Whisper: reparto proporcional
        log.log("align_error", error=str(err)[:300])
    word_times.match = 0.0
    return timeline.proportional(words(script), audio_duration(audio)), "proportional"


def tighten(voice_wav: Path, n_words: int, dest: Path, log: RunLogger, target_wps: float = TARGET_WPS, keep_pause: float = 0.3, max_tempo: float = MAX_TEMPO, min_tempo: float = MIN_TEMPO, natural: bool = False) -> Path:
    """Ritmo de Short: acorta los silencios (sin cortar palabras) y, si aún va lenta, acelera sin cambiar el tono."""
    tight = dest.with_name("voice_tight.wav")
    if natural:   # humor: cada hueco se acorta conservando principio y final, unido con fundido (pauses.py)
        from . import pauses
        log.log("voice_pauses", **pauses.compress(voice_wav, tight))
    else:
      subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(voice_wav), "-af",
                    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05:"
                    f"stop_periods=-1:stop_duration={keep_pause + 0.1:.2f}:stop_threshold=-42dB:stop_silence={keep_pause:.2f}", str(tight)], check=True)
    dur = audio_duration(tight)
    wps = n_words / max(dur, 0.1)
    tempo = min(max_tempo, max(min_tempo, target_wps / max(wps, 0.1)))
    if abs(tempo - 1) > 0.02:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tight), "-af", f"atempo={tempo:.3f}", str(dest)], check=True)
    else:
        shutil.copyfile(tight, dest)
    tighten.tempo = tempo if abs(tempo - 1) > 0.02 else 1.0
    log.log("voice_paced", raw_s=round(audio_duration(voice_wav), 2), tight_s=round(dur, 2), tempo=round(tempo, 3),
            wps=round(n_words / max(audio_duration(dest), 0.1), 2))
    return dest


def calm_down(ep: dict, voice_wav: Path, engine: str, out: Path, mode: str, log: RunLogger) -> Path:
    """Voz demasiado rápida (> FAST_WPS): otra toma pausada con el MISMO motor y, si no basta, más respiración entre frases. Nunca atempo < 1."""
    n = len(words(narration_text(ep)))
    rate = lambda p: n / max(audio_duration(p), 0.1)
    if rate(voice_wav) <= FAST_WPS:
        return voice_wav
    first = rate(voice_wav)
    try:
        raw, eng = synthesize({**ep, "_calm": True}, out / "voice_raw_calm.wav", mode, log)
        if eng == engine:
            calm = tighten(raw, n, out / "voice_calm.wav", log, HUMOR_WPS, HUMOR_KEEP_PAUSE, HUMOR_MAX_TEMPO, HUMOR_MIN_TEMPO, True)
            if rate(calm) < rate(voice_wav):
                voice_wav = calm
    except Exception as err:  # noqa: BLE001 — sin cupo de voz: vale la primera toma, con más respiración
        log.log("voice_calm_error", error=str(err)[:200])
    if rate(voice_wav) > FAST_WPS - 0.2:
        from . import pauses
        slow = out / "voice_breath.wav"
        log.log("voice_breaths", **pauses.breathe(voice_wav, slow, n / (FAST_WPS - 0.2)))
        voice_wav = slow
    log.log("voice_calmed", before=round(first, 2), after=round(rate(voice_wav), 2))
    return voice_wav


def needs_webgl(props: Path) -> bool:
    try:
        scenes = json.loads(Path(props).read_text(encoding="utf-8"))["scenes"]
        # 3D: estilo investigación y escenarios 3D de dibujos del humor (bg "toon_*")
        return any(s["visual"].get("kind") == "inv" or str(s["visual"].get("bg", "")).startswith("toon_")
                   or any(str(b.get("bg", "")).startswith("toon_") for b in s["visual"].get("beats", [])) for s in scenes)
    except (OSError, ValueError, KeyError):
        return False


def render_split(props: Path, out: Path, log: RunLogger, procs: int) -> bool:
    """3D en varios procesos (11-12-2026, Luis: «los vídeos no deberían tardar más de 10 minutos»). Varias pestañas en UN Chrome con
    WebGL por software dan fotogramas rotos; varios Chrome separados (uno por proceso, una pestaña cada uno) no: cada uno dibuja un
    tramo y se unen sin recodificar (la mezcla final solo usa la imagen). Medido en local: 2 procesos = mitad de tiempo, 0 rotos."""
    try:
        total = int(json.loads(Path(props).read_text(encoding="utf-8"))["total_frames"])
    except (OSError, ValueError, KeyError):
        return False
    if procs < 2 or total < 60:
        return False
    tmp = out.parent / f".{out.stem}_parts"; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True)
    bundle = tmp / "bundle"
    subprocess.run(["npx", "remotion", "bundle", "src/index.ts", f"--out-dir={bundle}", "--log=error"], cwd=RENDER, check=True, timeout=900)
    cuts = [round(total * i / procs) for i in range(procs + 1)]
    jobs, parts = [], []
    for i in range(procs):
        part = tmp / f"p{i}.mp4"; parts.append(part)
        cmd = ["npx", "remotion", "render", str(bundle), "Episode", str(part), f"--props={props}", "--log=error", "--concurrency=1",
               f"--frames={cuts[i]}-{cuts[i + 1] - 1}", "--gl=swangle", "--muted", *CAPTURE_Q]
        if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
            cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
        jobs.append(subprocess.Popen(cmd, cwd=RENDER))
    ok = all(j.wait(timeout=5400) == 0 for j in jobs)
    if ok:
        lst = tmp / "list.txt"; lst.write_text("".join(f"file '{p}'\n" for p in parts), encoding="utf-8")
        ok = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out)]).returncode == 0
    shutil.rmtree(tmp, ignore_errors=True)
    log.log("render_split", procs=procs, ok=ok)
    return ok


# Calidad de la captura (21-12-2026, Luis: «que los vídeos se vean de más calidad»): Remotion capturaba cada fotograma en JPEG al 80 % y
# lo codificaba con CRF 18 antes de la mezcla final, que vuelve a codificar: dos pasadas con pérdida. Ahora JPEG al 95 % y vídeo
# intermedio casi sin pérdida (CRF 12); la final va con CRF 16 y preset slow. Medido con 30 fotogramas frente a PNG sin pérdida:
# SSIM 0,9866 → 0,9889 y PSNR 44,6 → 45,4 dB, mismo tiempo de render (la codificación final tarda algo más).
CAPTURE_Q = ["--jpeg-quality=95", "--crf=12"]


# Tope de un render entero (26-12-2026): estaba en 1 h y ese día cuatro vídeos seguidos se quedaron a medias al cumplirla. Solo corta uno colgado.
RENDER_MAX_S = 6900


def render(props: Path, out: Path, log: RunLogger, frames: str | None = None) -> None:
    if frames is None and needs_webgl(props):
        t0 = time.time(); procs = int(os.environ.get("CUTAWAY_PROCS", min(4, os.cpu_count() or 1)))
        if render_split(props, out, log, procs):
            from .qa import broken_frames
            bad = broken_frames(out)
            if not bad:
                log.log("render_done", seconds=round(time.time() - t0, 1)); return
            log.log("render_retry", reason="broken_frames_split", n=len(bad), first=bad[:5])
    cmd = ["npx", "remotion", "render", "src/index.ts", "Episode", str(out), f"--props={props}", "--log=error", *CAPTURE_Q,
           f"--concurrency={os.environ.get('CUTAWAY_CONCURRENCY', '100%')}"]
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    if frames:
        cmd.append(f"--frames={frames}")
    if needs_webgl(props):   # estilo investigación: decorados 3D con Three.js → WebGL por software (SwiftShader), sin GPU
        cmd.append("--gl=swangle")
    t0 = time.time()
    try:
        subprocess.run(cmd, cwd=RENDER, check=True, timeout=RENDER_MAX_S)
    except subprocess.CalledProcessError:
        # Chrome puede caerse por memoria («Target closed») con escenas de mucha gente: reintento con un solo hilo.
        log.log("render_retry", reason="browser_crash", concurrency=1)
        cmd = [c for c in cmd if not c.startswith("--concurrency=")] + ["--concurrency=1"]
        subprocess.run(cmd, cwd=RENDER, check=True, timeout=RENDER_MAX_S)
    if needs_webgl(props) and "--concurrency=1" not in cmd:
        # WebGL por software con varias pestañas a la vez puede devolver fotogramas rotos (imagen repetida en bandas, 11-12-2026):
        # si aparece alguno se repite el render con una sola pestaña, que no los produce.
        from .qa import broken_frames
        bad = broken_frames(out)
        if bad:
            log.log("render_retry", reason="broken_frames", n=len(bad), first=bad[:5], concurrency=1)
            cmd = [c for c in cmd if not c.startswith("--concurrency=")] + ["--concurrency=1"]
            subprocess.run(cmd, cwd=RENDER, check=True, timeout=RENDER_MAX_S)
    log.log("render_done", seconds=round(time.time() - t0, 1))


# Niveles medidos en los Shorts de referencia: música ~20 dB bajo la voz, efectos con picos ~12 dB bajo la voz, master −14 LUFS.
VOICE_LUFS, MUSIC_LUFS, SFX_LUFS = -16, -36, -28
MUSIC_LOUD_LUFS = -27   # exp.mix loud: música ~11 dB bajo la voz, como los virales medidos (8–12 dB; antes ~20 dB)


def music_level(ep: dict) -> float:
    return MUSIC_LOUD_LUFS if (ep.get("exp") or {}).get("mix") == "loud" else MUSIC_LUFS


# Etiquetas de color estándar de vídeo HD (shorts-kit, 18-12-2026): sin ellas algunas apps leen el color como otro espacio y se ve lavado.
BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]


def to709(video: Path) -> str:
    """EL COLOR QUE DIBUJA EL MOTOR (27-12-2026): Remotion entrega los fotogramas en BT.601 de rango completo y aquí solo se les ponía la etiqueta BT.709: todos los vídeos salían con los verdes un 14 % más oscuros y los rojos
    tirando a naranja. Se convierte de verdad; si el vídeo ya viene en 709, solo se ajusta el rango."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=pix_fmt,color_space,color_range", "-of", "json", str(video)], capture_output=True, text=True, timeout=60)
    v = ((json.loads(r.stdout or "{}").get("streams") or [{}])[0]); fmt = str(v.get("pix_fmt") or "yuv420p"); full = v.get("color_range") == "pc" or fmt.startswith("yuvj")
    head = "" if fmt in ("yuv420p", "yuvj420p", "yuv422p", "yuvj422p", "yuv444p", "yuvj444p") else "format=yuv420p,"
    return (f"{head}colorspace=space=bt709:range=tv:primaries=bt709:trc=bt709:iprimaries=bt709:itrc=bt709"
            f":ispace={'bt709' if v.get('color_space') == 'bt709' else 'bt470bg'}:irange={'pc' if full else 'tv'},format=yuv420p")


# Tope de bitrate (3-12-2026): el acabado «ink» con CRF 22 dio 108 MB en 56 s (Koepcke) y GitHub rechaza archivos de >100 MB en `renders`.
# 8 Mb/s → ~60 MB por minuto; QA bloquea si final.mp4 pasa de MAX_FILE_MB.
MAX_VIDEO_RATE = "10M"   # 21-12-2026: 8 → 10 Mb/s con CRF 16 (Luis: «más calidad»); 70 s al tope siguen cabiendo en MAX_FILE_MB


def _commit() -> str:
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=Path(__file__).resolve().parent, capture_output=True, text=True, timeout=20).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return ""


def mix(video: Path, voice_wav: Path, music_wav: Path, dest: Path, duration: float, sfx_wav: Path | None = None, *, lead_s: float = timeline.LEAD_S, music_lufs: float = MUSIC_LUFS, audio: Path | None = None, copy: bool = False) -> None:
    """`copy`: la imagen ya viene como va en el final (unión de tomas, takes.py): se junta con el sonido sin tocarla."""
    from . import takes
    lead = round(lead_s * 1000)
    voice = (f"[1:a]adelay={lead}|{lead},aformat=channel_layouts=stereo,"
             f"acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2,loudnorm=I={VOICE_LUFS}:TP=-2:LRA=6,aresample=48000,apad=whole_dur={duration + 0.5:.3f}[v]")
    # 10-12-2026 (Indianapolis): en ffmpeg 6.1 (Ubuntu 24.04) loudnorm saca 192 kHz y sidechaincompress con dos ritmos de muestreo
    # distintos se queda colgado (30 min hasta el timeout); ffmpeg 8 no. aresample=48000 tras cada loudnorm + apad con duración fija.
    music = f"[2:a]aformat=channel_layouts=stereo,loudnorm=I={music_lufs}:TP=-9:LRA=11,aresample=48000[m0]"
    if audio is not None:   # ya mezclado (mixdown.py): solo se junta con la imagen
        graph, inputs = f"[1:a]apad=whole_dur={duration + 0.5:.3f}[a]", ["-i", str(video), "-i", str(audio)]
    elif sfx_wav is not None:
        graph = (f"{voice};{music};[3:a]aformat=channel_layouts=stereo,loudnorm=I={SFX_LUFS}:TP=-6:LRA=18,aresample=48000[s];[v]asplit[v1][v2];"
                 f"[m0][v2]sidechaincompress=threshold=0.05:ratio=3:attack=20:release=400[md];"
                 f"[v1][md][s]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-2:LRA=9[a]")
        inputs = ["-i", str(video), "-i", str(voice_wav), "-i", str(music_wav), "-i", str(sfx_wav)]
    else:
        graph = (f"{voice};{music};[v]asplit[v1][v2];"
                 f"[m0][v2]sidechaincompress=threshold=0.05:ratio=3:attack=20:release=400[md];"
                 f"[v1][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-2:LRA=9[a]")
        inputs = ["-i", str(video), "-i", str(voice_wav), "-i", str(music_wav)]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs,
                    "-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-t", f"{takes.frames_in(video) / FPS if copy else duration:.4f}",
                    *(["-c:v", "copy"] if copy else ["-vf", to709(video), "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-maxrate", MAX_VIDEO_RATE, "-bufsize", "20M", "-pix_fmt", "yuv420p", *BT709]),
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(dest)], check=True, timeout=1800)
    if dest.stat().st_size / 1e6 > FIT_MB:
        fit(video, dest, duration)


# 28-12-2026 («todo el mundo corre»): un vídeo de 107 s salió a 95 MB, perfecto, y el control lo rechazó por el peso (GitHub no guarda más de 100). Bajar el tope de todos era quitar calidad a los cortos:
# solo el que se pasa se vuelve a codificar, DESDE lo dibujado (no desde el ya comprimido), en dos pasadas y con el ajuste más lento, que reparte los mismos bits mejor. El sonido no se toca.
FIT_MB = 89.0


def fit(video: Path, dest: Path, duration: float, target_mb: float = 87.0) -> None:
    rate = int((target_mb * 8e6 - 192_000 * duration) / duration); tmp = dest.with_suffix(".fit.mp4"); log = str(dest.with_suffix(".2pass"))
    enc = ["-t", f"{duration:.3f}", "-vf", to709(video), "-c:v", "libx264", "-preset", "slower", "-b:v", str(rate), "-maxrate", "14M", "-bufsize", "28M", "-pix_fmt", "yuv420p", *BT709, "-passlogfile", log]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-map", "0:v", *enc, "-pass", "1", "-an", "-f", "null", os.devnull], check=True, timeout=2400)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-i", str(dest), "-map", "0:v", "-map", "1:a", *enc, "-pass", "2", "-c:a", "copy", "-movflags", "+faststart", str(tmp)], check=True, timeout=2400)
    os.replace(tmp, dest)
    for f in dest.parent.glob(dest.with_suffix(".2pass").name + "*"):
        f.unlink(missing_ok=True)


def polish(ep: dict, voice_raw: Path, engine: str, out: Path, mode: str, log: RunLogger, tempo: float | None = None) -> tuple[Path, list, str, float]:
    """De la toma a la voz del vídeo: pausas y ritmo, tiempo de cada palabra, actuación y pitidos. `tempo`: el de otra toma, para que una frase suelta vaya a su mismo paso (patch_voice.py)."""
    humor, silent = ep.get("format") == "humor", engine == "silence"; tighten.tempo = 1.0
    if silent:
        voice_wav = voice_raw
    else:
        pace = (HUMOR_WPS, HUMOR_KEEP_PAUSE, 1.0 if ep.get("own_pace") else HUMOR_MAX_TEMPO, HUMOR_MIN_TEMPO, True) if humor else ()   # `own_pace` (2-1-2027): un diálogo que se actúa, sin narrador, va a su paso; acelerado un 10 % se comía las pausas del padre
        if tempo is not None:
            pace = (HUMOR_WPS if humor else TARGET_WPS, HUMOR_KEEP_PAUSE if humor else 0.3, tempo, tempo, humor)
        voice_wav = tighten(voice_raw, len(words(narration_text(ep))), out / "voice.wav", log, *pace)
    used = tighten.tempo
    if humor and not silent and tempo is None:
        voice_wav = calm_down(ep, voice_wav, engine, out, mode, log)
    timed, method = word_times(ep, voice_wav, log)
    from . import acting, bleep   # pausas antes de revelaciones y ritmo por escena, sobre la voz ya alineada
    if not silent and acting.needed(ep):
        voice_wav, timed = acting.perform(ep, voice_wav, timed, out / "voice_acted.wav")
        log.log("voice_acted", duration_s=round(timed[-1][1], 2))
    if not silent and bleep.flagged(ep):
        voice_wav, timed = bleep.apply(ep, voice_wav, timed, out / "voice_bleeped.wav")
        log.log("bleeps", n=len(bleep.flagged(ep)))
    return voice_wav, timed, method, used


def takes_props(ep_id: str) -> dict | None:
    """Los planos del último render guardado de este vídeo."""
    from . import takes
    raw = takes._raw(os.environ.get("GITHUB_REPOSITORY", ""), f"contents/cutaway_out/{ep_id}/props.json?ref=renders", os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or "") if os.environ.get("GITHUB_REPOSITORY") else None
    return json.loads(raw) if raw else None


def mended(ep: dict, out: Path, mode: str, log: RunLogger) -> dict | None:
    """La voz del último render con solo las frases nuevas grabadas (patch_voice.py), o `None` si hay que grabarla entera."""
    from . import patch_voice
    try:
        was = patch_voice.previous(ep["episode_id"], out / "voz_antes.wav")
        if not was or not patch_voice.same_voice(str(was.get("engine") or ""), mode, load_config()["voice"]["model"]):
            return None
        def record(sub: dict, tempo: float | None):
            d = out / "remiendo"; d.mkdir(exist_ok=True); raw, engine = synthesize(sub, d / "voice_raw.wav", mode, log); wav, timed, method, _ = polish(sub, raw, engine, d, mode, log, tempo or 1.0)
            if method not in ("forced", "whisper"):
                raise RuntimeError(f"sin el tiempo de cada palabra ({method})")
            return wav, timed, engine
        fix = patch_voice.mend(ep, was, out / "voz_antes.wav", out, record, log)
        if fix:
            word_times.match = was.get("match")
        return fix and {**fix, "engine": was["engine"], "method": was.get("method") or "forced", "tempo": was.get("tempo") or 1.0}
    except Exception as exc:   # noqa: BLE001 — si no encaja, la toma entera, como siempre
        log.log("voice_mend_failed", error=f"{type(exc).__name__}: {exc}"[:300]); return None


def produce(ep_path: Path, out: Path, voice_mode: str = "auto", do_render: bool = True, frames: str | None = None, stage: str = "all") -> dict:
    out = Path(out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    log = RunLogger(out)
    ep = load_and_validate(ep_path)
    log.log("episode_valid", episode=ep["episode_id"], scenes=len(ep["scenes"]), words=len(words(narration_text(ep))))

    from . import patch_voice
    kept = saved_voice(ep, ep_path, out / "voice_raw.wav")   # la misma narración ya se grabó bien: no se gasta otra petición (cupo de 10 al día)
    fix = None if kept or voice_mode == "silence" else mended(ep, out, voice_mode, log)   # solo cambian unas frases: se graban esas y se encajan en la voz del último render (29-12-2026)
    if fix:
        voice_wav, timed, engine, method, tempo = fix["wav"], fix["timed"], fix["engine"], fix["method"], fix["tempo"]
    else:
        kept = better_voice(ep, kept, out, voice_mode, log)
        voice_raw, engine = kept or synthesize(ep, out / "voice_raw.wav", voice_mode, log)
        log.log("voice_done", engine=engine, reused=bool(kept))
        voice_wav, timed, method, tempo = polish(ep, voice_raw, engine, out, voice_mode, log)
    from . import photos   # fotos reales (dominio público / CC) que pida el episodio
    got = photos.fetch(ep, log); need = sum(1 for _ in photos._graphics(ep))
    log.log("photos", available=got, requested=need)
    if got < need:   # nunca publicar el marco de muestra: mejor fallar antes de gastar el render
        raise RuntimeError(f"faltan {need - got} foto(s) reales: revisa url/licencia en el episodio (run.log.jsonl: photo_error)")
    ep.setdefault("_id", ep_path.stem)
    tl = timeline.build(ep, timed, FPS)
    log.log("timeline", method=method, duration_s=round(tl["duration_s"], 2), cuts=[round(c, 2) for c in tl["cuts_s"]])
    if engine != "silence":
        patch_voice.keep(ep, voice_wav, timed, tl["lead_s"], engine, tempo, out, method, getattr(word_times, "match", None))

    ch = channel()
    props = {"fps": FPS, "width": 1080, "height": 1920, "total_frames": tl["total_frames"],
             "title": {"text": ep["title"], "part": ep.get("part") if (ep.get("parts") or 1) > 1 else None, "seconds": ep.get("title_seconds", 2.4)} if ep.get("title_card", ep.get("style") not in ("infographic", "investigation")) else None,
             "captions": ep.get("captions", True) and ep.get("captions_style") != "none", "captionsStyle": ep.get("captions_style", "chunk"), "captionsPosition": ep.get("captions_position", "bottom"), "loop": bool(ep.get("loop")), "frame": ep.get("frame"),
             "characters": {c["id"]: c for c in ep["characters"]}, "motionBlur": ep.get("motion_blur", True),
             "scenes": tl["scenes"], "watermark": ep.get("watermark"), "header": ep.get("header"), "hookHeader": hook_header(ep), "countdown": ep.get("format") == "humor", "narrator": narrator(), "town": town(ep), "secondary": secondary().get("character"), "upgrades": hook_upgrades(ep), "hookAction": action_open(ep), "hookReady": opening_ready(ep), "autoFace": auto_face(ep), "teaser": tl.get("teaser")}
    if ep.get("format") == "humor" and engine != "silence":
        from . import foley
        from .lips import envelope, headline_words, track
        foley.VOICE = None   # los golpes de la voz de este vídeo, para que los sonidos de los gestos caigan donde el gesto
        props["voiceLevel"] = envelope(voice_wav, FPS, tl["total_frames"], tl["lead_s"])
        try:   # la boca por sonidos y los golpes de la voz (26-12-2026); si algo falla, la boca de siempre por letras
            m = track([w for s in tl["scenes"] for w in s.get("words") or []], tl["total_frames"], FPS, tl["lead_s"], voice_wav, props["voiceLevel"], headline_words(tl["scenes"]))
            props.update(mouth=m["mouth"], voiceLevel=m["level"], accents=m["accents"])
            if fix and (was := takes_props(ep["episode_id"])):
                patch_voice.restore(props, was, fix["kept"])
            foley.VOICE = props["accents"]; log.log("mouth", shapes=len(set(m["mouth"])), accents=len(m["accents"]))
        except Exception as exc:   # noqa: BLE001
            log.log("mouth_failed", error=f"{type(exc).__name__}: {exc}"[:300])
    from .shots import check_props   # norma de ritmo (Luis, 2-12-2026): nunca renderizar un 3D con planos de más de 2,2 s
    from .locations import check_props as check_locs   # norma de Luis (2-12-2026): el fondo también cambia, ≥8 escenarios por vídeo
    rhythm = check_props(props, FPS) + check_locs(props)
    if rhythm:
        raise RuntimeError("ritmo: " + "; ".join(rhythm))
    props_path = out / "props.json"
    props_path.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")

    from video_engine import music

    music_wav = None
    if ep.get("music") == "comedy":   # música de dibujos que sigue la historia (score.py, 25-12-2026); si faltara la pieza, la de suspense de siempre
        from cutaway.engine import score
        try:
            scored = score.write(ep, tl["scenes"], FPS, tl["duration_s"] + 0.5, out / "music.wav")
        except Exception as exc:   # noqa: BLE001 — un fallo de la música no para el vídeo: la pieza entera, como antes
            log.log("score_failed", error=f"{type(exc).__name__}: {exc}"[:300]); scored = score.write({**ep, "score": False}, tl["scenes"], FPS, tl["duration_s"] + 0.5, out / "music.wav")
        music_wav = scored[0] if scored else None
        log.log("comedy_music", ok=music_wav is not None, **(scored[1] if scored else {}))
    if music_wav is None:
        style_m = ep.get("music", "pursuit" if ep.get("style") == "infographic" else "dread")
        music_wav = music.write_track(tl["duration_s"] + 0.5, out / "music.wav", "mystery" if style_m == "comedy" else style_m, sorted(set(tl["cuts_s"] + info_beat_times(tl))))   # infografía: música con pulso y acentos en cada titular
    if ep.get("loop"):   # final en bucle (18-12-2026): el final de la música se funde con su principio
        loop_music(music_wav, tl["duration_s"])
    sfx_wav = None
    if ep.get("sfx", True):
        from cutaway.engine import sfx
        cam_sfx = sfx.quiet_titles(ep)
        punch = ep.get("format") == "humor" and "punch_sfx" in (ep.get("upgrades") or [])
        sfx_wav = sfx.write(tl["scenes"], FPS, tl["duration_s"] + 0.5, out / "sfx.wav", cam_sfx=cam_sfx, punch=punch, loop=bool(ep.get("loop")), hear=ep.get("heard") is not False)
        log.log("sfx_done", cam_sfx=cam_sfx, punch_sfx=punch)
    from cutaway.engine import payoff
    reveals = payoff.apply(ep, tl, FPS, music_wav, sfx_wav)   # silencio antes de la revelación y golpe en ella
    if reveals:
        log.log("payoff", at=[round(x, 2) for x in reveals])
    manifest = {"episode_id": ep["episode_id"], "title": ep["title"], "part": ep.get("part"), "brand": ch.get("brand"),
                "voice_engine": engine, "alignment": method, "alignment_match": getattr(word_times, "match", None), "duration_s": round(tl["duration_s"], 2),
                "scenes": [{"id": s["id"], "start_s": round(s["start"] / FPS, 2), "seconds": round(s["frames"] / FPS, 2)} for s in tl["scenes"]],
                "sources": ep["sources"], "claims": ep["claims"], "metadata": ep.get("metadata", {}), "synthetic_media": True}
    st = {"ep": ep, "tl": tl, "manifest": manifest, "engine": engine, "method": method, "voice": Path(voice_wav), "music": Path(music_wav), "sfx": Path(sfx_wav) if sfx_wav else None}
    if stage == "prep":   # render repartido (26-12-2026): esta máquina deja todo listo y decide qué planos hay que dibujar (takes.py, 29-12-2026); otras los dibujan y la última lo monta
        import pickle
        from . import takes
        (out / "state.pkl").write_bytes(pickle.dumps(st)); takes.prepare(ep, props, out, log, os.environ.get("CUTAWAY_SOLO", ""), int(os.environ.get("CUTAWAY_MACHINES", 4)))
        return manifest
    return finish(st, out, log, frames, do_render)


def render_part(out: Path, i: int) -> int:
    """Dibuja las tomas que le tocan a esta máquina (`parts.json`: una lista por máquina) → parts/<toma>.mp4."""
    from . import takes
    out = Path(out).resolve(); parts = json.loads((out / "parts.json").read_text(encoding="utf-8"))
    if i >= len(parts):
        print(f"máquina {i}: no hace falta ({len(parts)})"); return 0
    d = out / "parts"; d.mkdir(exist_ok=True); log = RunLogger(d); t0 = time.time()
    _photos_here(out, log); takes.work(out, parts[i], log)
    log.log("part_done", part=i, pieces=len(parts[i]), seconds=round(time.time() - t0, 1))
    return 0


def _photos_here(out: Path, log: RunLogger) -> None:
    """Las fotos reales que pida el episodio viven junto al motor, no en `out`: en otra máquina hay que traerlas otra vez (el humor no lleva)."""
    import pickle
    from . import photos
    ep = pickle.loads((out / "state.pkl").read_bytes())["ep"]
    if any(True for _ in photos._graphics(ep)):
        photos.fetch(ep, log)


def finish(st: dict, out: Path, log: RunLogger, frames: str | None = None, do_render: bool = True) -> dict:
    """La imagen (dibujada aquí o en varias máquinas), la mezcla, el control y la ficha del vídeo."""
    ep, tl, manifest, engine, method, voice_wav, music_wav, sfx_wav = (st[k] for k in ("ep", "tl", "manifest", "engine", "method", "voice", "music", "sfx"))
    props_path = out / "props.json"
    if do_render:
        from . import takes
        silent, rehearsal, made = out / "silent.mp4", None, None
        if not frames and not (out / "plan.json").exists():   # todo en esta máquina
            takes.prepare(ep, json.loads(props_path.read_text(encoding="utf-8")), out, log, os.environ.get("CUTAWAY_SOLO", ""), 1)
        if not frames:
            takes.settle(out)
        spans = takes.fresh(out) if not frames else None   # solo los planos nuevos; None = el vídeo entero
        if ep.get("format") == "humor" and not frames and spans != [] and os.environ.get("CUTAWAY_ENSAYO", "1") != "0":   # C-75 y C-76 (26-12-2026): el vídeo entero medido sin dibujarlo (un minuto); solo avisa
            from concurrent.futures import ThreadPoolExecutor
            from cutaway.engine import ensayo
            rehearsal = ThreadPoolExecutor(1).submit(ensayo.check, props_path, out / "ensayo.json", log, *([spans] if spans is not None else []))
            if not (out / "parts").exists():   # dibujándolo aquí mismo, primero el ensayo; con las tomas ya hechas en otras máquinas, mientras se une y se mezcla
                rehearsal.result()
        if not frames:
            try:
                _photos_here(out, log); made = takes.join(out, silent, log)
                if os.environ.get("GITHUB_RUN_ID"):
                    from .pool import Pool
                    Pool().clear()
            except Exception as exc:   # noqa: BLE001 — si las tomas fallan, el vídeo se dibuja entero como siempre: tarda más, pero sale
                log.log("takes_failed", error=f"{type(exc).__name__}: {exc}"[:500])
        if made is None:
            render(props_path, silent, log, frames)
        redone: list[float] = made["redrawn"] if made else []
        if made is None and ep.get("format") == "humor" and not frames and os.environ.get("CUTAWAY_REPAIR", "1") != "0":   # un fotograma suelto con el suelo o la pared mal puestos (26-12-2026): se vuelve a dibujar y se cambia (con tomas, ya lo ha hecho cada máquina)
            from cutaway.engine import repair
            redone = repair.apply(silent, props_path, log)
        if ep.get("look", "clean") == "ink":   # acabado de tinta y papel, aplicado con ffmpeg (barato) tras Remotion
            from cutaway.engine import ink
            t_ink = time.time()
            inked = out / "silent_ink.mp4"
            ink.apply(silent, inked, ep.get("captions_position", "bottom"))
            inked.replace(silent)
            log.log("ink_done", seconds=round(time.time() - t_ink, 1))
        final = out / "final.mp4"
        dur_s, audio = tl["duration_s"] if not frames else qa.duration(silent), None
        if ep.get("format") == "humor" and ep.get("mix_v2") is not False:   # la mezcla del humor (25-12-2026): pensada para el altavoz del móvil, con el ambiente de cada sitio
            from cutaway.engine import mixdown
            try:
                info = mixdown.build(voice_wav, music_wav, sfx_wav, dur_s, tl["lead_s"], tl["scenes"], FPS, music_level(ep), out / "mix.wav", ambient=ep.get("ambience") is not False)
                audio = out / "mix.wav"; log.log("mixdown", **info)
            except Exception as exc:   # noqa: BLE001 — si la mezcla nueva falla, sale con la de siempre: el vídeo no se queda sin hacer
                log.log("mixdown_failed", error=f"{type(exc).__name__}: {exc}"[:300])
        mix(silent, voice_wav, music_wav, final, dur_s, sfx_wav, lead_s=tl["lead_s"], music_lufs=music_level(ep), audio=audio, copy=bool(made) and ep.get("look", "clean") != "ink")
        (out / "mix.wav").unlink(missing_ok=True)   # 10 MB que ya van dentro del vídeo: que no acaben en la rama `renders`
        silent.unlink(missing_ok=True)
        from cutaway.engine import motion_qa
        report = qa.check(final, tl["duration_s"] if not frames else None, engine, method, "humor" if ep.get("format") == "humor" else ep.get("style", "cutaway"), still=motion_qa.still_windows(tl, FPS))
        report["warnings"] = [*report.get("warnings", []), *(rehearsal.result() if rehearsal else [])]
        if ep.get("format") == "humor" and not frames:   # 18-12-2026: media pantalla de pared lisa (avión de los reposabrazos) bloquea
            from cutaway.engine import review
            if empty := review.empty_frames(final, tl):
                report["problems"] = [*report.get("problems", []), *empty]
                report["passed"] = False
        if ep.get("format") == "humor" and not frames:   # fogonazos del fondo (26-12-2026): apuntados en la ficha para mirarlos; no bloquean
            from cutaway.engine import flashes
            try:
                report["flashes"] = flashes.seconds(final, tl["cuts_s"], FPS)
            except Exception as exc:   # noqa: BLE001
                log.log("flashes_failed", error=f"{type(exc).__name__}: {exc}"[:200])
            report["redrawn"] = redone
        qa.contact_sheet(final, out / "contact.jpg")
        cover_at = cover_time(tl)
        if ep.get("format") == "humor":   # portada con la cara más exagerada y más acción (19-12-2026, mejora 9)
            from cutaway.engine.packaging import cover_time as best_cover
            cover_at = best_cover(tl) or cover_at
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{cover_at:.2f}", "-i", str(final), "-frames:v", "1", "-q:v", "2", str(out / "cover.jpg")], check=False)
        manifest["cover_s"] = cover_at
        manifest["qa"] = report
        if made:
            manifest["takes"] = {k: made["tally"][k] for k in ("pieces", "draw_s", "keep_s")}; (out / "takes.json").write_text(json.dumps({**made["takes"], "commit": _commit()}, ensure_ascii=False), encoding="utf-8")
        manifest["commit"] = _commit()   # 25-12-2026: con esto se puede programar más tarde ESTE render sin repetirlo (lanzar-lote.yml)
        try:   # librosa (beats.py): % de cortes que caen en un golpe de la voz; informativo, nunca para el render
            from cutaway.engine import beats
            manifest["audio_sync"] = beats.sync(tl["cuts_s"], voice_wav)
        except Exception as e:  # noqa: BLE001
            manifest["audio_sync"] = {"error": str(e)[:200]}
        log.log("qa", **report)
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    write_job_summary(f"### {ep['episode_id']}\n- duración: {manifest['duration_s']} s · voz: {engine} · alineación: {method}\n"
                      + (f"- QA: {'OK' if manifest['qa']['passed'] else 'FALLA'} {manifest['qa'].get('problems', [])}\n" if do_render else ""))
    return manifest


def info_beat_times(tl: dict) -> list[float]:
    """Cambios de titular de las escenas info (s absolutos): la música marca un acento en cada uno, como en los explicativos."""
    out = []
    for s in tl["scenes"]:
        if s["visual"].get("kind") in ("info", "inv"):
            out += [s["start"] / 30 + float(b.get("at", 0)) for b in (s["visual"].get("beats") or [])[1:]]
    return out


def cover_time(tl: dict) -> float:
    """Portada (26-11-2026): el fotograma donde el gancho ya está completo. En infografía, el final del primer titular
    (texto entero + gráfico entrado); en el resto, 1,4 s (después de la entrada del primer plano)."""
    s0 = tl["scenes"][0]; fps = tl.get("fps", 30)
    beats = (s0["visual"].get("beats") or []) if s0["visual"].get("kind") == "info" else []
    if beats:
        nxt = beats[1]["at"] if len(beats) > 1 else s0["frames"] / fps
        return round(max(0.8, min(nxt - 0.15, 2.5)), 2)
    return round(min(1.4, s0["frames"] / fps * 0.8), 2)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--out", default=None)
    ap.add_argument("--voice", default="auto", choices=["auto", "gemini", "kokoro", "silence"])
    ap.add_argument("--no-render", action="store_true")
    ap.add_argument("--frames", default=None)
    ap.add_argument("--stage", default="all", choices=["all", "prep", "part", "finish"], help="render repartido en varias máquinas: prep (voz, planos, sonido) → part (mirar y dibujar unas tomas) → finish (unir, mezclar, controlar)")
    ap.add_argument("--solo", default=None, help="volver a dibujar solo eso: s7, s7.2 o 41-46 (segundos); todo = el vídeo entero")
    ap.add_argument("--part", type=int, default=0)
    a = ap.parse_args(argv)
    ep_path = Path(a.episode)
    out = Path(a.out) if a.out else ROOT / "out" / ep_path.stem
    if a.solo is not None:
        os.environ["CUTAWAY_SOLO"] = a.solo
    if a.stage == "part":
        return render_part(out, a.part)
    if shutil.which("npx") is None and not a.no_render:
        print("Falta Node/npx para renderizar", file=sys.stderr)
        return 2
    if a.stage == "finish":
        import pickle
        m = finish(pickle.loads((out / "state.pkl").read_bytes()), out.resolve(), RunLogger(out))
    else:
        m = produce(ep_path, out, a.voice, not a.no_render, a.frames, a.stage)
    ok = m.get("qa", {}).get("passed", True)
    print(json.dumps({"episode": m["episode_id"], "duration_s": m["duration_s"], "voice": m["voice_engine"], "qa_passed": ok}))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
