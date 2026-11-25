"""Use existing ORYNAX audio/captions post-production. No TTS or publishing."""
import argparse
from pathlib import Path
from video_engine.editor import final_mix

def main():
    p=argparse.ArgumentParser();p.add_argument("visual",type=Path);p.add_argument("--voice",type=Path,required=True);p.add_argument("--captions",type=Path,required=True);p.add_argument("--music",type=Path);p.add_argument("--sfx",type=Path);p.add_argument("--output",type=Path,required=True);a=p.parse_args()
    if a.output.exists():raise FileExistsError(a.output)
    for f in (a.visual,a.voice,a.captions,a.music,a.sfx):
        if f is not None and not f.is_file():raise FileNotFoundError(f)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    final_mix(a.visual,a.voice,a.captions,a.output,0.0,0.0,-14.0,True,bed=False,sfx=a.sfx,music=a.music)
if __name__=="__main__":main()
