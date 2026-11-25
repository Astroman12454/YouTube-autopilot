"""Generate low-cost original Foley aligned to authored event frames and mix original narration/music."""
import argparse,json,math,random,subprocess,wave
from array import array
from pathlib import Path
RATE=48000
SOUNDS={"ring":(.45,720),"lift":(.12,170),"paper":(.24,650),"pen":(.10,900),"knock":(.13,120),"step":(.15,85),"door":(.30,110),"tap":(.09,450)}
def make_foley(data,dest):
    n=round(data["frames"]/data["fps"]*RATE)
    pcm=array("f",[0])*n
    for event in data["events"]:
        name=event["type"]; duration,freq=SOUNDS[name];start=round(event["frame"]/data["fps"]*RATE)
        rng=random.Random(event["frame"]); length=int(duration*RATE)
        for j in range(min(length,n-start)):
            t=j/RATE;env=min(1,t/.008)*max(0,1-j/length)**2
            if name=="ring": tone=.75*math.sin(2*math.pi*freq*t)+.25*math.sin(2*math.pi*freq*1.32*t)
            else: tone=.45*math.sin(2*math.pi*freq*t)+.55*rng.uniform(-1,1)
            pcm[start+j]+=tone*env*.13
    out=array("h",(round(max(-1,min(1,x))*32767) for x in pcm))
    with wave.open(str(dest),"wb") as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(out.tobytes())
def duration(p):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(p)],text=True))
def main():
    p=argparse.ArgumentParser()
    for name in ("visual","voice","music","events","output"):p.add_argument("--"+name,type=Path,required=True)
    a=p.parse_args(); data=json.loads(a.events.read_text());expected=data["frames"]/data["fps"]
    if a.output.exists():raise FileExistsError(a.output)
    for path in (a.visual,a.voice,a.music):
        if not path.is_file():raise FileNotFoundError(path)
    if abs(duration(a.voice)-expected)>.15 or abs(duration(a.visual)-expected)>.15:raise ValueError("Audio or video differs from measured clock")
    a.output.parent.mkdir(parents=True,exist_ok=True);fx=a.output.parent/"synchronized-foley.wav";make_foley(data,fx)
    # The CPU master is silent; add a silent track for the existing ORYNAX editor.
    base=a.output.parent/"silent-master-with-track.mp4"
    subprocess.run(["ffmpeg","-v","error","-n","-i",str(a.visual),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-t",str(expected),str(base)],check=True)
    from video_engine.editor import final_mix
    final_mix(base,a.voice,None,a.output,0.0,0.0,-14.0,False,bed=False,sfx=fx,music=a.music)
if __name__=="__main__":main()
