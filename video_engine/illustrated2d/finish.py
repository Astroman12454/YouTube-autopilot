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
    # The CPU master is silent; add a silent track for the existing ORYNAX editor.
    base=a.output.parent/"silent-master-with-track.mp4"
    subprocess.run(["ffmpeg","-v","error","-n","-i",str(a.visual),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-t",str(expected),str(base)],check=True)
    from video_engine.editor import final_mix
    final_mix(base,a.voice,None,a.output,0.0,0.0,-14.0,False,bed=False,sfx=fx,music=shaped,music_volume=a.music_volume)
    print(json.dumps({"stage":"audio_finish","wallSeconds":round(time.monotonic()-started,2)}),flush=True)
if __name__=="__main__":main()
