"""Narración: Gemini TTS (principal) con respaldo Kokoro (local, gratis), espeak-ng o silencio para pruebas.

ESTADO de Gemini TTS: escrito según el cookbook oficial (Get_started_TTS, API Interactions de google-genai>=2.24),
NO probado aún con la clave real.
"""
from __future__ import annotations

import base64
import re
import shutil
import subprocess
import wave
from pathlib import Path

from .config import secret

# Kokoro-82M (Apache-2.0) vía kokoro-onnx (MIT): voz neuronal local en CPU, sin clave ni coste.
# Respaldo cuando Gemini falla o agota cuota; suena bastante mejor que espeak-ng.
_KOKORO_BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
_KOKORO_FILES = {
    "kokoro-v1.0.int8.onnx": "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
_KOKORO_LANG = {"en": "en-us", "es": "es", "fr": "fr-fr", "it": "it", "pt": "pt-br"}
_kokoro = None


def audio_duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True, timeout=600).stdout.strip()
    return float(out)


def _write_pcm(dest: Path, data: bytes, rate: int = 24000) -> None:
    if data[:4] == b"RIFF":
        dest.write_bytes(data)
        return
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(data)


def _gemini_tts_interactions(text: str, style: str, voice_name: str, model: str, dest: Path) -> Path:
    from google import genai

    client = genai.Client(api_key=secret("GEMINI_API_KEY"), http_options={"api_version": "v1beta", "timeout": 90_000,
                                        "retry_options": {"attempts": 1}})
    interaction = client.interactions.create(
        model=model,
        input=[{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": style}]}],
        response_format={"type": "audio"},
        generation_config={"speech_config": [{"voice": voice_name}]},
    )
    audio = interaction.output_audio
    if audio is None or not audio.data:
        raise RuntimeError("Gemini TTS no devolvió audio")
    data = audio.data if isinstance(audio.data, bytes) else base64.b64decode(audio.data)
    _write_pcm(dest, data, rate=audio.sample_rate or 24000)
    return dest


def _gemini_tts_rest(text: str, style: str, voice_name: str, model: str, dest: Path) -> Path:
    """Vía clásica generateContent con salida AUDIO (PCM 24 kHz).

    El texto enviado es SOLO el guion. El estilo va en systemInstruction; si el modelo no lo admite,
    se repite sin estilo (mejor una voz neutra que una voz que lee instrucciones).
    """
    import json
    import urllib.error
    import urllib.request

    def call(with_style: bool) -> dict:
        body = {
            "contents": [{"parts": [{"text": text}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}},
            },
        }
        if with_style:
            body["systemInstruction"] = {"parts": [{"text": f"Speaking style (do not read aloud): {style}"}]}
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=json.dumps(body).encode(), method="POST",
            headers={"x-goog-api-key": secret("GEMINI_API_KEY"), "Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=180) as resp:
            return json.load(resp)

    try:
        result = call(with_style=True)
    except urllib.error.HTTPError:
        result = call(with_style=False)
    for part in result["candidates"][0]["content"]["parts"]:
        inline = part.get("inlineData") or part.get("inline_data")
        if inline and inline.get("data"):
            _write_pcm(dest, base64.b64decode(inline["data"]))
            return dest
    raise RuntimeError("generateContent no devolvió audio")


HARD_TIMEOUT_S = 120


def _run_with_hard_timeout(fn, timeout: float):
    """Ejecuta fn en un hilo daemon; si no responde a tiempo, lanza TimeoutError (el hilo se abandona)."""
    import threading

    box: dict = {}

    def target():
        try:
            box["value"] = fn()
        except BaseException as err:  # noqa: BLE001
            box["error"] = err

    th = threading.Thread(target=target, daemon=True)
    th.start()
    th.join(timeout)
    if th.is_alive():
        raise TimeoutError(f"sin respuesta en {timeout:.0f}s")
    if "error" in box:
        raise box["error"]
    return box["value"]


def _gemini_tts(text: str, style: str, voice_name: str, model: str, dest: Path, log=None) -> Path:
    try:
        return _run_with_hard_timeout(
            lambda: _gemini_tts_interactions(text, style, voice_name, model, dest), HARD_TIMEOUT_S)
    except Exception as first:  # noqa: BLE001
        if log:
            log.log("voice_interactions_failed", model=model, error=str(first)[:300])
        try:
            return _run_with_hard_timeout(
                lambda: _gemini_tts_rest(text, style, voice_name, model, dest), HARD_TIMEOUT_S)
        except Exception as second:  # noqa: BLE001
            raise RuntimeError(f"interactions: {str(first)[:200]} | generateContent: {str(second)[:200]}")


def _espeak(text: str, dest: Path, lang: str = "en") -> Path:
    voice = {"en": "en-us", "es": "es"}.get(lang, lang)
    subprocess.run(["espeak-ng", "-v", voice, "-s", "150", "-w", str(dest), text], check=True, timeout=600)
    return dest


def _kokoro_files() -> tuple[Path, Path]:
    import hashlib
    import os
    import urllib.request
    base = Path(os.environ.get("ORYNAX_MODEL_DIR", Path.home() / ".cache" / "orynax" / "models"))
    base.mkdir(parents=True, exist_ok=True)
    for name, digest in _KOKORO_FILES.items():
        path = base / name
        ok = path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == digest
        if not ok:
            tmp = path.with_suffix(".part")
            with urllib.request.urlopen(_KOKORO_BASE + name, timeout=180) as resp, open(tmp, "wb") as out:
                shutil.copyfileobj(resp, out)
            if hashlib.sha256(tmp.read_bytes()).hexdigest() != digest:
                tmp.unlink(missing_ok=True)
                raise RuntimeError(f"kokoro: checksum incorrecto en {name}")
            tmp.replace(path)
    return base / "kokoro-v1.0.int8.onnx", base / "voices-v1.0.bin"


def _kokoro_tts(text: str, dest: Path, lang: str, vcfg: dict) -> Path:
    global _kokoro
    import numpy as np
    from kokoro_onnx import Kokoro
    if lang not in _KOKORO_LANG:
        raise RuntimeError(f"kokoro: idioma no soportado ({lang})")
    if _kokoro is None:
        model, voices = _kokoro_files()
        _kokoro = Kokoro(str(model), str(voices))
    kcfg = vcfg.get("kokoro") or {}
    voice = (kcfg.get("voices") or {}).get(lang) or {"es": "em_alex"}.get(lang, "am_michael")
    audio, rate = _kokoro.create(text, voice=voice, speed=float(kcfg.get("speed", 0.95)), lang=_KOKORO_LANG[lang])
    pcm = (np.clip(np.asarray(audio, dtype=np.float32), -1.0, 1.0) * 32767).astype("<i2").tobytes()
    _write_pcm(dest, pcm, int(rate))
    return dest


def _silence(seconds: float, dest: Path) -> Path:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                    f"anullsrc=r=24000:cl=mono", "-t", f"{seconds:.2f}", str(dest)], check=True, timeout=600)
    return dest


_CANDIDATES: list[str] | None = None


def _gemini_candidates(cfg: dict, log) -> list[str]:
    global _CANDIDATES
    if _CANDIDATES is not None:
        return _CANDIDATES
    vcfg = cfg["voice"]
    candidates = [m for m in (vcfg["model"], vcfg.get("fallback_model")) if m]
    try:
        from .diagnose import find_models

        available = find_models("tts")
        log.log("voice_models_available", models=available)
        # Primero los configurados que existan; después cualquier otro modelo TTS disponible
        candidates = [m for m in candidates if m in available] + [m for m in available if m not in candidates]
    except Exception as err:  # noqa: BLE001
        log.log("voice_models_list_error", error=str(err)[:200])
    _CANDIDATES = candidates[:4]
    return _CANDIDATES


_EXHAUSTED: set[str] = set()


def _is_quota(err: Exception) -> bool:
    msg = str(err)
    return any(k in msg for k in ("429", "RESOURCE_EXHAUSTED", "quota", "sin respuesta en"))


RATE_TRIES = 4   # esperas como mucho por petición


def _rate_wait(err: Exception, tries: int) -> float | None:
    """Segundos que conviene esperar antes de repetir; None = no merece la pena. Google lo dice en el propio error:
    «limit: 3 requests per minute… retry in 56s» se arregla esperando; «10 requests per day… retry in 19h» no (se prueba una vez más al minuto: la
    otra vía de la API lleva su propia cuenta). 27-12-2026: con 15 s de espera para un límite de un minuto se daba el modelo por agotado y se volvían a
    pedir todas las voces al otro: dos vídeos a la vez gastaron el cupo del día y «Igualmente» se quedó sin voz."""
    m = str(err)
    if "per day" in m:
        return 61.0 if tries == 0 else None
    x = re.search(r"retry in (?:(\d+)m)?(\d+(?:\.\d+)?)s", m)
    if x:
        w = 60 * int(x.group(1) or 0) + float(x.group(2)) + 3
        return w if w <= 95 and tries < RATE_TRIES else None
    return 15.0 if tries == 0 else (61.0 if tries < 3 else None)


def _with_rate_retry(fn, log, model: str):
    """Repite ante un 429 esperando lo que pide Google; si no se arregla, el modelo se marca agotado para toda la ejecución."""
    import time

    tries = 0
    while True:
        try:
            return fn()
        except Exception as err:  # noqa: BLE001
            if not _is_quota(err):
                raise
            wait = _rate_wait(err, tries)
            if wait is None:
                _EXHAUSTED.add(model)
                log.log("voice_model_exhausted", model=model)
                raise
            tries += 1
            log.log("voice_rate_limited", model=model, wait_s=round(wait), error=str(err)[:200])
            time.sleep(wait)


def synthesize(sb: dict, cfg: dict, dest: Path, allow_fallback: bool, log,
               text: str | None = None, engine: str | None = None) -> tuple[Path, str]:
    """Sintetiza `text` (por defecto, el guion completo). Devuelve (ruta_wav, motor_usado).

    Si se indica `engine`, se usa ese mismo motor (coherencia de voz entre segmentos).
    """
    dest.parent.mkdir(parents=True, exist_ok=True)
    vcfg = cfg["voice"]
    text = text or sb["narration"]["full_text"]
    voice = sb["narration"].get("voice", {}) or {}
    lang = sb.get("language", "en-US").split("-")[0]
    style = voice.get("style_prompt") or vcfg.get("style_by_language", {}).get(lang) or vcfg["style_default"]
    voice_name = voice.get("voice_name") or vcfg["voice_name"]

    if engine in (None, "gemini") or (engine and engine.startswith("gemini")):
        if vcfg["provider"] == "gemini" and engine not in ("espeak-ng", "silence"):
            models = _gemini_candidates(cfg, log)
            if engine and engine.startswith("gemini"):
                models = [engine] + [m for m in models if m != engine]
            for model in [m for m in models if m not in _EXHAUSTED]:
                try:
                    path = _with_rate_retry(lambda: _gemini_tts(text, style, voice_name, model, dest, log), log, model)
                    return path, model
                except Exception as err:  # noqa: BLE001 — registramos y probamos el siguiente
                    log.log("voice_error", model=model, error=str(err)[:300])
            if not allow_fallback:
                raise RuntimeError("Gemini TTS falló y el respaldo está desactivado")
    kokoro_on = bool((vcfg.get("kokoro") or {}).get("enabled", True))
    if kokoro_on and engine not in ("espeak-ng", "silence"):
        try:
            return _kokoro_tts(text, dest, lang, vcfg), "kokoro"
        except Exception as err:  # noqa: BLE001 — sin modelo o sin red: seguimos con espeak
            log.log("voice_error", model="kokoro", error=str(err)[:300])
    if engine != "silence" and shutil.which("espeak-ng"):
        return _espeak(text, dest, lang), "espeak-ng"
    return _silence(max(len(text.split()) / 2.2, 1.0), dest), "silence"
