"""Narration-first horror mix. All timing follows the measured video clock."""
import subprocess
from pathlib import Path

VOICE_FILTER=("aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,"
              "equalizer=f=280:t=q:w=1.2:g=-2,equalizer=f=2700:t=q:w=1:g=3,"
              "acompressor=threshold=0.055:ratio=3:attack=8:release=100:makeup=2.5,"
              "loudnorm=I=-13:TP=-3.0:LRA=4,aresample=48000")


def mix_graph(first, pov, music_duck_ratio=2.8, silence=(), present_score=False):
    voice, score, foley=(f"[{index}:a]" for index in range(first,first+3))
    lead=f"{voice}asplit={3 if pov else 2}[v][vm]{'[vf]' if pov else ''};"
    music_level=.88 if pov else 1.15
    score_tone=""
    threshold=.07
    if present_score:
        music_level*=1.38
        score_tone=",equalizer=f=390:t=q:w=0.9:g=2.5"
        threshold=.06
    music=(f"{score}volume={music_level:g}{score_tone},equalizer=f=2300:t=q:w=1.1:g=-4[m];"
           f"[m][vm]sidechaincompress=threshold={threshold:g}:ratio={music_duck_ratio:g}:attack=18:release=300[md];")
    if pov:
        # The dry air and room cues remain audible under most narration.
        effects=(f"{foley}volume=2.55[fx];"
                 "[fx][vf]sidechaincompress=threshold=0.10:ratio=1.55:attack=20:release=145[f];")
    else:
        effects=f"{foley}volume=2.4[f];"
    mute=""
    for start,stop in silence:
        gate=f"between(t,{start:.6f},{stop:.6f})"
        mute+=f",aeval=exprs='if({gate},0,val(0))|if({gate},0,val(1))':channel_layout=stereo"
    return (lead+music+effects+"[v][md][f]amix=inputs=3:normalize=0:duration=first,"
            "alimiter=limit=0.69:attack=2:release=70:level=false:latency=true,aresample=48000"+mute+"[a]")


def mix_horror(visual, voice, music, foley, output, *, timeline_seconds=None, pov=False, music_duck_ratio=2.8,
               silence=(), present_score=False):
    voice_master=Path(output).parent/"voice-master.wav"
    # Pad the normalized voice before it becomes the input and sidechain clock.
    align = (f",apad,atrim=end_sample={round(timeline_seconds * 48000)}"
             if timeline_seconds is not None else "")
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(voice),"-af",VOICE_FILTER+align,
                    "-c:a","pcm_s16le",str(voice_master)],check=True,timeout=90)
    picture=["-i",str(visual)] if visual is not None else []
    if picture:
        encoding=["-map","0:v:0","-map","[a]","-c:v","copy","-c:a","aac",
                  "-profile:a","aac_low","-b:a","192k","-movflags","+faststart"]
    else:
        encoding=["-map","[a]","-c:a","pcm_s16le"]
    subprocess.run(["ffmpeg","-v","error","-n",*picture,"-i",str(voice_master),
                    "-i",str(music),"-i",str(foley),"-filter_complex",
                    mix_graph(bool(picture),pov,music_duck_ratio,silence,present_score),
                    *encoding,"-ac","2","-ar","48000",str(output)],check=True,timeout=120)
    return voice_master
