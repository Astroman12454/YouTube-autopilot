"""Produce this episode's English narration and two placements of the same recording.

Requires kokoro-onnx and the matching Kokoro v1.0 model and voice bundle.
"""
import argparse
import json
from pathlib import Path
import subprocess
import wave

import numpy as np

from .goatman_plan import DIALOGUE, EPISODE_ID, QUOTE_FRAMES, QUOTE_LEAD, QUOTE_SPEECH

FPS = 30
RATE = 48000
SAMPLES_PER_FRAME = RATE // FPS


def render_voice(request, output, model_path, voices_path):
    from kokoro_onnx import Kokoro

    plan = json.loads(request.read_text())
    if plan.get("id") != EPISODE_ID:
        raise ValueError("This recording recipe is specific to One Too Many")
    lines = plan["lines"]
    first, second = DIALOGUE
    if lines[first]["text"] != lines[second]["text"]:
        raise ValueError("Both locations must use the same spoken words")
    output.mkdir(parents=True, exist_ok=False)
    engine = Kokoro(str(model_path), str(voices_path))

    def read(text, identity, speed):
        samples, source_rate = engine.create(text, voice=identity, speed=speed, lang="en-us")
        voiced = np.flatnonzero(np.abs(samples) > .010)
        if len(voiced) == 0:
            raise ValueError("Speech model returned no audible material")
        start, stop = max(0, voiced[0]-400), min(len(samples), voiced[-1]+500)
        return samples[start:stop], source_rate

    def place(samples, rate, filters, length, lead):
        graph = (f"{filters},aresample={RATE},adelay={lead*SAMPLES_PER_FRAME}S:all=1,"
                 f"apad,atrim=end_sample={length*SAMPLES_PER_FRAME}")
        return subprocess.check_output(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(rate),
            "-ac", "1", "-i", "pipe:0", "-af", graph, "-ac", "2", "-f", "s16le", "pipe:1"],
            input=np.asarray(samples,dtype="<f4").tobytes())

    phrase, phrase_rate = read(lines[first]["text"], "am_michael", 1.)
    stretch=len(phrase)/phrase_rate/(QUOTE_SPEECH/FPS)
    with wave.open(str(output/"voice.wav"), "wb") as master:
        master.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        for index,line in enumerate(lines):
            if index in DIALOGUE:
                spatial = ("pan=stereo|c0=0.72*c0|c1=1.00*c0" if index==first else
                           "highpass=f=175,lowpass=f=1250,aecho=0.8:0.88:39:0.18,"
                           "pan=stereo|c0=0.45*c0|c1=0.80*c0")
                length = QUOTE_FRAMES
                recorded=place(phrase,phrase_rate,f"atempo={stretch:.5f},{spatial}",length,QUOTE_LEAD)
            else:
                samples,rate=read(line["text"],"am_puck",.96)
                lead=4
                tail={0:8,1:7,2:12,4:10,6:12,7:30}[index]
                length=round(len(samples)/rate*FPS)+lead+tail
                recorded=place(samples,rate,"pan=stereo|c0=c0|c1=c0",length,lead)
            master.writeframes(recorded)
            line["frames"]=length
    (output/"measured.json").write_text(json.dumps(plan,indent=2)+"\n")


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("request",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("model",type=Path)
    cli.add_argument("voices",type=Path)
    args=cli.parse_args()
    render_voice(args.request,args.output,args.model,args.voices)


if __name__ == "__main__":
    main()
