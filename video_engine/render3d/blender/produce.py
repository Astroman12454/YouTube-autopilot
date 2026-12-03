"""Produce a private ORYNAX video with the Blender backend and the existing Gemini WAV."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

from .timetable import FPS, VIEW_MODES
from .episodes import episode_for

ROOT=Path(__file__).resolve().parents[3]
SCRIPT=Path(__file__).with_name("render.py")


def run(args):
    subprocess.run([str(arg) for arg in args],cwd=ROOT,check=True)


def verify_visual(path, frames):
    probe=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
        "-show_entries","stream=width,height,avg_frame_rate,nb_frames", "-of","json",str(path)],text=True)
    (video,)=json.loads(probe)["streams"]
    if (video["width"],video["height"],video["avg_frame_rate"],int(video["nb_frames"]))!=(1080,1920,"30/1",frames):
        raise ValueError("Visual master must contain the complete clock at 1080×1920 and 30 FPS")


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("plan",type=Path)
    cli.add_argument("voice",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("--confirm",required=True,choices=["INICIAR"])
    cli.add_argument("--blender",default="blender")
    cli.add_argument("--backend",choices=("eevee","cycles","raster"))
    cli.add_argument("--assemble-visual",type=Path,help="Reuse a completed native 1080p render with matching frame count")
    cli.add_argument("--threads",type=int,default=4)
    cli.add_argument("--stills",action="store_true")
    cli.add_argument("--view",choices=VIEW_MODES,default="pov")
    cli.add_argument("--denoise",action="store_true",help="Enable Cycles denoising on Blender builds with OIDN")
    a=cli.parse_args()
    plan,voice,out=(p.resolve() for p in (a.plan,a.voice,a.output))
    if out.exists():
        cli.error("Use a new output directory for this production")
    measured=json.loads(plan.read_text())
    episode=episode_for(measured)
    a.backend=a.backend or episode.backend
    original=json.loads((ROOT/"preproduction"/episode.request).read_text())
    if [row["text"] for row in measured["lines"]] != [row["text"] for row in original["lines"]]:
        cli.error("Measured narration differs from the approved script")
    shots,boundaries=episode.schedule(measured,a.view)
    seconds=float(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0",
        "-show_entries","stream=duration","-of","csv=p=0",str(voice)],text=True).strip())
    if abs(seconds-boundaries[-1]/FPS)>.15:
        cli.error("Measured narration does not match the WAV duration")

    if a.assemble_visual:
        if a.stills:
            cli.error("Cannot assemble an existing visual and render stills together")
        visual=a.assemble_visual.resolve()
        verify_visual(visual,boundaries[-1])
        out.mkdir(parents=True)
        (out/"events.json").write_text(json.dumps(episode.audio_timeline(shots,boundaries,a.view),indent=2))
        (out/"shots.json").write_text(json.dumps([
            dict(name=name,first=start,stop=stop,line=line) for name,start,stop,line in shots],indent=2))
    else:
        settings=["--stills","--shots",*episode.stills] if a.stills else []
        if a.denoise:
            settings.append("--denoise")
        modules=["--python-use-system-env"] if a.backend=="raster" else []
        run([a.blender,"-b","-t",a.threads,*modules,"--python-exit-code",1,"-P",SCRIPT,"--",plan,out,
             "--threads",a.threads,"--backend",a.backend,"--view",a.view,*settings])
        if a.stills:
            return
        visual=out/"visual.mp4"
        if a.backend!="raster":
            run(["ffmpeg","-v","error","-n","-framerate",FPS,"-start_number",0,"-i",out/"frames/%05d.png",
                 "-frames:v",boundaries[-1],"-c:v","libx264","-preset","fast","-crf",17,"-pix_fmt","yuv420p",visual])
        verify_visual(visual,boundaries[-1])
    finished=out/"mix/finished.mp4"
    score_settings=["--present-score"] if a.view=="pov" else []
    run([sys.executable,"-m","video_engine.illustrated2d.finish","--visual",visual,
         "--voice",voice,"--events",out/"events.json","--cinematic-horror",*score_settings,"--output",finished])
    video=out/episode.output
    license_tag=["-metadata",f"copyright={episode.license}"] if episode.license else []
    run(["ffmpeg","-v","error","-n","-i",finished,"-map","0","-c","copy","-movflags","+faststart",
         "-metadata",f"title={episode.title}",
         *license_tag,"-metadata",f"comment={episode.credit}",video])
    run(["ffmpeg","-xerror","-v","error","-i",video,"-map","0:v:0","-map","0:a:0","-f","null","-"])
    print(video)


if __name__=="__main__":
    main()
