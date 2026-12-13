"""Synthesize and align one continuous English performance of Margo's script."""
import base64
import json
import os
import re
import sys
import subprocess
import wave
from pathlib import Path

import numpy as np

from google import genai
from faster_whisper import WhisperModel

from pauses import check_voice, compress, read, write
from storyboard import read_plan

DIRECTIONS = (
    "Speak the script verbatim as Margo, in American English. Take thirty-one seconds to read the "
    "90 spoken words. Keep the same deliberate cadence from the first line through the last question. The speed is steady, about 175 words per minute. Each six-word sentence takes "
    "about two seconds of actual articulated speech. Sound like a relaxed, dry comedy actor who "
    "takes her time with each syllable; draw out the vowels slightly and make the consonants clear. "
    "Carry straight through commas. Leave only a tiny transition between sentences. Do not spend the "
    "timing budget on pauses. Finish the words of the question clearly. Do not read these directions.",
    "Read only the script in American English. Rehearse it at 175 words per minute and keep that "
    "pace in delivery, including the last five sentences. Take a little more time articulating the words in the second half. Thirty seconds of speech for all fifteen sentences. Give each short sentence "
    "two full seconds of speech. Enunciate every word, with relaxed vowels and a small comic change "
    "in expression. Keep talking through commas with no dramatic pauses. No improvised words.",
    "Voice Margo like normal conversation in a quiet room, not an excited announcer. The delivery "
    "is deliberately slow, about three clearly spoken words each second, so the complete ninety-word "
    "read takes thirty seconds. Stretch spoken vowels a little, keep tiny sentence gaps, and move "
    "smoothly through commas. Read the script verbatim and use no words outside the script.",
)


def synthesize(script, name, candidate, exhausted, direction):
    client = genai.Client(api_key=os.environ["GEMINI_API_KEY"],
                          http_options={"api_version":"v1beta", "timeout":90000, "retry_options":{"attempts":1}})
    models = ("gemini-2.5-flash-preview-tts", "gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts")
    model_names = models
    for model in model_names:
        if model in exhausted:
            continue
        try:
            if model.startswith("gemini-2.5"):
                answer = client.models.generate_content(
                    model=model, contents=f"{direction}\n\nScript:\n{script}",
                    config={"response_modalities":["AUDIO"], "speech_config":{"voice_config":{
                        "prebuilt_voice_config":{"voice_name":name}}}})
                part = next(p.inline_data for p in answer.candidates[0].content.parts if p.inline_data)
                data, rate = part.data, 24000
            else:
                result = client.interactions.create(model=model,
                    input=[{"type":"text", "text":script, "annotations":[{"type":"speech_metadata","style":direction}]}],
                    response_format={"type":"audio"}, generation_config={"speech_config":[{"voice":name}]})
                audio = result.output_audio
                if audio is None or not audio.data:
                    continue
                data, rate = audio.data, audio.sample_rate or 24000
        except Exception as exc:
            if not (type(exc).__module__.startswith("google.genai") or isinstance(exc, StopIteration)):
                raise
            code = getattr(exc, "code", getattr(exc, "status_code", "unknown"))
            print(f"{model}: Gemini respondió {code} ({type(exc).__name__})", flush=True)
            exhausted.add(model)
            continue
        if not isinstance(data, bytes):
            data = base64.b64decode(data)
        if data.startswith(b"RIFF"):
            candidate.write_bytes(data)
        else:
            with wave.open(str(candidate), "wb") as file:
                file.setparams((1, 2, rate, 0, "NONE", "not compressed"))
                file.writeframes(data)
        return model
    raise RuntimeError("Los modelos Gemini configurados no devolvieron audio con Achird")


def canonical(s):
    token = re.sub(r"[^a-z0-9]", "", s.casefold())
    # Whisper often writes the silent French terminal t in Margo.
    return "margo" if token == "margot" else token


def align_audio(model, path, lines):
    pcm = subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-vn","-ac","1","-ar","16000",
                                   "-f","f32le","-"])
    samples = np.frombuffer(pcm, dtype="<f4")
    if len(samples) < 16000:
        raise ValueError("El PCM para alinear está incompleto")
    segments, _ = model.transcribe(samples, language="en", word_timestamps=True, beam_size=5,
                                  vad_filter=False, condition_on_previous_text=False)
    aligned = [w for s in segments for w in s.words if canonical(w.word)]
    expected = [w for line in lines for w in line.split()]
    # The speech model can join a contraction with punctuation. Only accept genuine time stamps.
    names = [canonical(w) for w in expected]
    if [canonical(w.word) for w in aligned[:len(names)]] != names:
        actual = " ".join(w.word.strip() for w in aligned)
        raise ValueError(f"La transcripción no coincide con los 90 términos del guion: {actual}")
    extras = aligned[len(names):]
    if extras:
        y,sr=read(path)
        stop=round((aligned[len(names)-1].end+.025)*sr)
        tail=y[stop:]
        if len(tail) and np.max(np.abs(tail)) > .022:
            raise ValueError("Se detectó voz adicional después de la pregunta final")
        y=y[:min(len(y),stop)]
        fade=round(.012*sr)
        y[-fade:]*=np.linspace(1,0,fade)
        write(path,y,sr)
    words = [{"text":e, "s":w.start, "e":w.end} for e,w in zip(expected, aligned)]
    groups, cursor = [], 0
    for line in lines:
        n = len(line.split())
        group = words[cursor:cursor+n]
        groups.append(group)
        cursor += n
    return groups


def main(out):
    out.mkdir(parents=True, exist_ok=True)
    if not os.environ.get("GEMINI_API_KEY"):
        raise RuntimeError("Falta GEMINI_API_KEY en los secretos de ORYNAX")
    plan = read_plan()
    lines = [shot["dialogue"] for shot in plan["shots"]]
    engine = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2)
    last_error = None
    best = None
    exhausted = set()
    for attempt in range(1,4):
        try:
            provider = synthesize(" ".join(lines), plan["voice"]["name"], out/"voice-original.wav", exhausted, DIRECTIONS[attempt-1])
            stats=compress(out/"voice-original.wav", out/"voice.wav")
            if stats["longest_gap_s"] > .22:
                # The discrete 10 ms detector may still see a long gap after the overlap.
                # Reprocess only this existing take and verify its measured result.
                compress(out/"voice.wav", out/"voice-tight.wav")
                (out/"voice-tight.wav").replace(out/"voice.wav")
            check_voice(out/"voice.wav")
            groups = align_audio(engine, out/"voice.wav", lines)
        except (ValueError, RuntimeError) as err:
            print(f"Intento {attempt}: {err}", flush=True)
            last_error = err
            if len(exhausted) == 3:
                break
            continue
        report = {"voice": plan["voice"]["name"], "model":provider, "language":"en-US",
                  "groups": groups, "rates": [round(len(g)/(g[-1]["e"]-g[0]["s"]), 3) for g in groups]}
        rates = report["rates"]
        floor=max(1.,2.7/min(rates))
        ceiling=min(1.10,3.3/max(rates))
        if 1 < floor <= ceiling:
            tempo=(floor+ceiling)/2
            sped=out/"voice-sped.wav"
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(out/"voice.wav"),
                            "-af",f"atempo={tempo:.6f}",str(sped)],check=True)
            try:
                check_voice(sped)
                aligned=align_audio(engine,sped,lines)
            except ValueError:
                pass
            else:
                measured=[round(len(g)/(g[-1]["e"]-g[0]["s"]),3) for g in aligned]
                if all(2.7<=rate<=3.3 for rate in measured):
                    sped.replace(out/"voice.wav")
                    groups=aligned
                    report.update(groups=groups,rates=measured,global_tempo=tempo)
                    rates=measured
        score = sum(max(2.7-rate, rate-3.3, 0) ** 2 for rate in rates)
        print(f"Intento {attempt} ({provider}), duración de voz {groups[-1][-1]['e']:.2f} s, palabras/s por frase:",
              rates, flush=True)
        if best is None or score < best[0]:
            best = (score, report, (out/"voice.wav").read_bytes())
        if score == 0:
            break
    if best is None:
        raise RuntimeError("La voz no supera la validación") from last_error
    (out/"voice.wav").write_bytes(best[2])
    (out/"voice-report.json").write_text(json.dumps(best[1],indent=2)+"\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
