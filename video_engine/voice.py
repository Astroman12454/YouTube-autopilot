"""Narración: Gemini TTS (principal) con respaldo espeak-ng o silencio para pruebas.

ESTADO de Gemini TTS: escrito según el cookbook oficial (Get_started_TTS, API Interactions de google-genai>=2.24),
NO probado aún con la clave real.
"""
from __future__ import annotations

import base64
import shutil
import subprocess
import wave
from pathlib import Path

from .config import secret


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

    client = genai.Client(api_key=secret("GEMINI_API_KEY"), http_options={"api_version": "v1beta", "timeout": 180_000})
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


def _gemini_tts(text: str, style: str, voice_name: str, model: str, dest: Path, log=None) -> Path:
    try:
        return _gemini_tts_interactions(text, style, voice_name, model, dest)
    except Exception as first:  # noqa: BLE001
        if log:
            log.log("voice_interactions_failed", model=model, error=str(first)[:300])
        try:
            return _gemini_tts_rest(text, style, voice_name, model, dest)
        except Exception as second:  # noqa: BLE001
            raise RuntimeError(f"interactions: {str(first)[:200]} | generateContent: {str(second)[:200]}")


def _espeak(text: str, dest: Path) -> Path:
    subprocess.run(["espeak-ng", "-v", "es", "-s", "150", "-w", str(dest), text], check=True, timeout=600)
    return dest


def _silence(seconds: float, dest: Path) -> Path:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                    f"anullsrc=r=24000:cl=mono", "-t", f"{seconds:.2f}", str(dest)], check=True, timeout=600)
    return dest


def synthesize(sb: dict, cfg: dict, dest: Path, allow_fallback: bool, log) -> tuple[Path, str]:
    """Devuelve (ruta_wav, motor_usado)."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    vcfg = cfg["voice"]
    text = sb["narration"]["full_text"]
    voice = sb["narration"].get("voice", {}) or {}
    style = voice.get("style_prompt") or vcfg["style_default"]
    voice_name = voice.get("voice_name") or vcfg["voice_name"]

    if vcfg["provider"] == "gemini":
        candidates = [m for m in (vcfg["model"], vcfg.get("fallback_model")) if m]
        try:
            from .diagnose import find_models

            available = find_models("tts")
            log.log("voice_models_available", models=available)
            # Primero los configurados que existan; después cualquier otro modelo TTS disponible
            candidates = [m for m in candidates if m in available] + [m for m in available if m not in candidates]
        except Exception as err:  # noqa: BLE001
            log.log("voice_models_list_error", error=str(err)[:200])
        for model in candidates[:4]:
            try:
                return _gemini_tts(text, style, voice_name, model, dest, log), model
            except Exception as err:  # noqa: BLE001 — registramos y probamos el siguiente
                log.log("voice_error", model=model, error=str(err)[:300])
        if not allow_fallback:
            raise RuntimeError("Gemini TTS falló y el respaldo está desactivado")
    if shutil.which("espeak-ng"):
        return _espeak(text, dest), "espeak-ng"
    return _silence(sb["target_duration_s"] * 0.9, dest), "silence"
