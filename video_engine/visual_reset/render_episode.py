"""Render original source-kit visuals only after explicit owner approval."""
from pathlib import Path
import argparse,json,os,shutil,subprocess
try:
    from .build_project import build,verify_source
except ImportError:
    from build_project import build,verify_source
ROOT=Path(__file__).resolve().parent

def render(ep,output,frames,*,confirmation):
    if confirmation!="INICIAR":raise ValueError("Explicit owner start required")
    verify_source()
    ep=Path(ep).resolve();output=Path(output).resolve();frames=Path(frames).resolve()
    if output.exists() or frames.exists():raise FileExistsError("Use fresh render paths; no stale frames")
    if (ep/"web").exists():raise FileExistsError("Remove old build manually or use a fresh episode directory")
    web=build(ep)
    data=subprocess.check_output(["node","--input-type=module","-e",'import {TOTAL,SHOTS} from "./story.js";console.log(JSON.stringify({frames:TOTAL,shots:SHOTS}));'],cwd=web,text=True)
    meta=json.loads(data);n=meta["frames"];shots=meta["shots"]
    if not isinstance(n,int) or n<=0 or n>3600 or not shots or shots[0]["a"]!=0 or shots[-1]["b"]!=n-1 or any(x["a"]!=y["b"]+1 for y,x in zip(shots,shots[1:])):raise ValueError("Invalid authored 30 fps timeline")
    if shutil.which("ffmpeg") is None:raise RuntimeError("ffmpeg required")
    renderer=ROOT/"render.mjs"
    shutil.copy2(ROOT/"upstream/tools/render.mjs",renderer)
    env={**os.environ,"WEB":str(web)};env.pop("RESUME",None)
    subprocess.run(["node",str(renderer),str(frames),f"0-{n-1}","1","0.96"],cwd=ROOT,env=env,check=True)
    if any(not (frames/f"f{i:04d}.jpg").is_file() for i in range(n)):raise RuntimeError("Missing frame: no partial MP4 assembly")
    output.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-n","-framerate","30","-i",str(frames/"f%04d.jpg"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-frames:v",str(n),"-t",str(n/30),"-c:v","libx264","-preset","medium","-crf","19","-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-movflags","+faststart",str(output)],check=True)
    return output

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("episode",type=Path);p.add_argument("--output",type=Path,required=True);p.add_argument("--frames",type=Path,required=True);p.add_argument("--confirm",required=True);a=p.parse_args();print(render(a.episode,a.output,a.frames,confirmation=a.confirm))
