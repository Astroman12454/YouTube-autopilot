"""Narration-first horror mix. All timing follows the measured video clock."""
import subprocess
from pathlib import Path

VOICE_FILTER=("aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,"
              "equalizer=f=280:t=q:w=1.2:g=-2,equalizer=f=2700:t=q:w=1:g=3,"
              "acompressor=threshold=0.055:ratio=3:attack=8:release=100:makeup=2.5,"
              "loudnorm=I=-10.5:TP=-2.0:LRA=4,aresample=48000")

def mix_horror(visual, voice, music, foley, output):
    voice_master=Path(output).parent/"voice-master.wav"
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(voice),"-af",VOICE_FILTER,
                    "-c:a","pcm_s16le",str(voice_master)],check=True,timeout=90)
    graph=("[1:a]asplit=3[v][vm][vf];"
           "[2:a]volume=1.15,equalizer=f=2300:t=q:w=1.1:g=-4[m];"
           "[m][vm]sidechaincompress=threshold=0.07:ratio=2.8:attack=18:release=300[md];"
           "[3:a]volume=3.0[f];"
           "[f][vf]sidechaincompress=threshold=0.12:ratio=1.8:attack=8:release=150[fd];"
           "[v][md][fd]amix=inputs=3:normalize=0:duration=first,"
           "alimiter=limit=0.78:attack=2:release=70:level=false,aresample=48000[a]")
    subprocess.run(["ffmpeg","-v","error","-n","-i",str(visual),"-i",str(voice_master),
                    "-i",str(music),"-i",str(foley),"-filter_complex",graph,
                    "-map","0:v:0","-map","[a]","-c:v","copy","-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-ac","2","-ar","48000",
                    "-movflags","+faststart",str(output)],check=True,timeout=120)
    return voice_master
