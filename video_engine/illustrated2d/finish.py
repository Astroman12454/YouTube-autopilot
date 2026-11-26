"""Generate low-cost original Foley aligned to authored event frames and mix original narration/music."""
import argparse,json,math,random,subprocess,wave,time
from array import array
from pathlib import Path
from video_engine.illustrated2d.soundscape import render_soundscape, music_expression

def make_foley(data,dest,library=None):
    return render_soundscape(data,dest,library)
def duration(p):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(p)],text=True))
def main():
    p=argparse.ArgumentParser()
    for name in ("visual","voice","music","events","output"):p.add_argument("--"+name,type=Path,required=True)
    p.add_argument('--foley-library',type=Path,default=None,help='Optional local licensed PCM WAV library')
    p.add_argument('--music-volume',type=float,default=.14,help='Music level before voice ducking; default preserves the existing mix')
    p.add_argument('--lufs',type=float,default=-14.0,choices=[-14.0,-13.0,-12.0])
    p.add_argument('--cinematic-horror',action='store_true',help='Use the narration-first horror mix')
    a=p.parse_args()
    if not math.isfinite(a.music_volume) or not 0 <= a.music_volume <= .5:
        p.error('--music-volume must be between 0 and 0.5')
    started=time.monotonic()
    data=json.loads(a.events.read_text());expected=data["frames"]/data["fps"]
    if a.output.exists():raise FileExistsError(a.output)
    for path in (a.visual,a.voice,a.music):
        if not path.is_file():raise FileNotFoundError(path)
    if abs(duration(a.voice)-expected)>.15 or abs(duration(a.visual)-expected)>.15:raise ValueError("Audio or video differs from measured clock")
    a.output.parent.mkdir(parents=True,exist_ok=True);fx=a.output.parent/"synchronized-foley.wav";stats=make_foley(data,fx,a.foley_library)
    print(json.dumps({"soundscape":stats,"stage":"foley","elapsedSeconds":round(time.monotonic()-started,2)}),flush=True)
    shaped=a.music
    if data.get("sections"):
        shaped=a.output.parent/"directed-music.wav"
        expr=music_expression(data)
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(a.music),"-af",f"volume='{expr}':eval=frame,apad,atrim=0:{expected}","-ar","48000","-ac","2",str(shaped)],check=True)
    if a.cinematic_horror:
        from video_engine.illustrated2d.horror_mix import mix_horror
        mix_horror(a.visual,a.voice,shaped,fx,a.output,timeline_seconds=expected)
        verified=a.output
    else:
        # The CPU master is silent; add a silent track for the existing ORYNAX editor.
        base=a.output.parent/"silent-master-with-track.mp4"
        subprocess.run(["ffmpeg","-v","error","-n","-i",str(a.visual),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-t",str(expected),str(base)],check=True)
        from video_engine.editor import final_mix
        final_mix(base,a.voice,None,a.output,0.0,0.0,a.lufs,False,bed=False,sfx=fx,music=shaped,music_volume=a.music_volume)
        # Decode the finished audio, not just inspect the existence of a stream.
        # Force ordinary AAC-LC stereo and fast-start MP4 without re-encoding the picture.
        verified=a.output.with_name(a.output.stem+"-compatible.mp4")
        subprocess.run(["ffmpeg","-v","error","-n","-i",str(a.output),"-map","0:v:0","-map","0:a:0","-c:v","copy","-c:a","aac","-profile:a","aac_low","-b:a","192k","-ac","2","-ar","48000","-movflags","+faststart",str(verified)],check=True,timeout=90)
    probe=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(verified),"-map","0:a:0","-af","volumedetect,ebur128=framelog=verbose:peak=true","-f","null","-"],capture_output=True,text=True,check=True,timeout=60)
    import re
    mean=re.search(r"mean_volume:\s*(-?[\d.]+) dB",probe.stderr)
    peak=re.search(r"max_volume:\s*(-?[\d.]+) dB",probe.stderr)
    if not mean or not peak or float(mean.group(1)) < -40:
        raise RuntimeError("Final decoded audio is silent or too quiet; retaining original for diagnosis")
    integrated=re.search(r"^\s+I:\s*(-?[\d.]+) LUFS",probe.stderr,re.MULTILINE)
    true_peak=re.search(r"^\s+Peak:\s*(-?[\d.]+) dBFS",probe.stderr,re.MULTILINE)
    mono=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(verified),"-map","0:a:0","-af","pan=mono|c0=0.5*c0+0.5*c1,volumedetect","-f","null","-"],capture_output=True,text=True,check=True,timeout=60)
    mono_mean=re.search(r"mean_volume:\s*(-?[\d.]+) dB",mono.stderr)
    if verified != a.output:
        verified.replace(a.output)
    print(json.dumps({"stage":"audio_finish","wallSeconds":round(time.monotonic()-started,2),"meanDbfs":float(mean.group(1)),"peakDbfs":float(peak.group(1)),"integratedLufs":float(integrated.group(1)) if integrated else None,"truePeakDbtp":float(true_peak.group(1)) if true_peak else None,"codec":"aac-lc-stereo","monoMeanDbfs":float(mono_mean.group(1)) if mono_mean else None}),flush=True)
if __name__=="__main__":main()
