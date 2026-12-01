"""Local English narration with a frame-exact PCM clock."""
import argparse
import json
from pathlib import Path
import subprocess
import wave

import numpy as np

from .timetable import FPS

RATE = 48000
SAMPLES_PER_FRAME = RATE // FPS


def synthesize(engine, text, identity, speed):
    samples, source_rate = engine.create(text, voice=identity, speed=speed, lang="en-us")
    voiced = np.flatnonzero(np.abs(samples) > .010)
    if len(voiced) == 0:
        raise ValueError("Speech model returned no audible material")
    start, stop = max(0, voiced[0]-400), min(len(samples), voiced[-1]+500)
    return samples[start:stop], source_rate


def place_samples(samples, rate, filters, length, lead):
    graph = (f"{filters},aresample={RATE},adelay={lead*SAMPLES_PER_FRAME}S:all=1,"
             f"apad,atrim=end_sample={length*SAMPLES_PER_FRAME}")
    return subprocess.check_output(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(rate),
        "-ac", "1", "-i", "pipe:0", "-af", graph, "-ac", "2", "-f", "s16le", "pipe:1"],
        input=np.asarray(samples,dtype="<f4").tobytes())


def render_narration(request, output, model, voices, identity, speed):
    from kokoro_onnx import Kokoro

    plan = json.loads(request.read_text())
    output.mkdir(parents=True, exist_ok=False)
    engine = Kokoro(str(model), str(voices))
    with wave.open(str(output/"voice.wav"), "wb") as master:
        master.setparams((2,2,RATE,0,"NONE","not compressed"))
        for line in plan["lines"]:
            if not line["text"].strip():
                frames=line["frames"]
                if type(frames) is not int or frames<=0:
                    raise ValueError("A narration rest needs a positive duration in frames")
                master.writeframes(bytes(frames*SAMPLES_PER_FRAME*4))
                continue
            spoken, rate = synthesize(engine, line["text"], identity, speed)
            lead = line.get("leadFrames",4)
            length = round(len(spoken)/rate*FPS)+lead+line.get("tailFrames",12)
            master.writeframes(place_samples(spoken,rate,"pan=stereo|c0=c0|c1=c0",length,lead))
            line["frames"] = length
    (output/"measured.json").write_text(json.dumps(plan, indent=2)+"\n")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("request",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("model",type=Path)
    cli.add_argument("voices",type=Path)
    cli.add_argument("--voice",default="af_heart")
    cli.add_argument("--speed",type=float,default=.96)
    args = cli.parse_args()
    render_narration(args.request,args.output,args.model,args.voices,args.voice,args.speed)


if __name__ == "__main__":
    main()
