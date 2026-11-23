"""Produce ONLY the neural narration WAV; no ffmpeg, no Remotion, no video.

This lets the owner complete an already-rendered film locally without
billing GitHub for another full 45-second animation.
"""
from __future__ import annotations
import argparse
import json
import wave
from pathlib import Path

from .config import load_config
from .log import RunLogger
from .validate import load_storyboard
from .voice import synthesize


def main():
    p=argparse.ArgumentParser()
    p.add_argument("storyboard")
    p.add_argument("--output-dir",required=True)
    args=p.parse_args()
    out=Path(args.output_dir)
    out.mkdir(parents=True,exist_ok=True)
    sb=load_storyboard(args.storyboard)
    segments=sb["narration"]["segments"]
    full=" ".join(x["text"] for x in segments)
    wav, engine=synthesize(sb,load_config(),out/"ORYNAX_BODOM_NEURAL_NARRATION.wav",
                          False,RunLogger(out),text=full)
    if not engine.startswith("gemini"):
        raise RuntimeError("Neural Gemini TTS is required; no robotic fallback.")
    with wave.open(str(wav),"rb") as handle:
        seconds=round(handle.getnframes()/handle.getframerate(),3)
        sample_rate=handle.getframerate()
    result={"engine":engine,"seconds":seconds,"sample_rate":sample_rate,
            "word_count":len(full.split()),"scene_count":len(segments),
            "used_video_rendering":False,"publication_authorized":False,
            "source_storyboard":sb["episode_id"]}
    (out/"VOICE_REPORT.json").write_text(
        json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result,ensure_ascii=False))
    return 0


if __name__=="__main__":
    raise SystemExit(main())
