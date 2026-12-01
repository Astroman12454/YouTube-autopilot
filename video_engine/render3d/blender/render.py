"""Blender entry point for ORYNAX's native 3D backend."""
import argparse
from bisect import bisect_right
import json
from pathlib import Path
import sys
from importlib import import_module
import subprocess
import time

sys.path.insert(0,str(Path(__file__).resolve().parent))
from timetable import FPS, VIEW_MODES
from episodes import episode_for


def main(args):
    cli=argparse.ArgumentParser()
    cli.add_argument("plan",type=Path)
    cli.add_argument("out",type=Path)
    cli.add_argument("--check",action="store_true")
    cli.add_argument("--view",choices=VIEW_MODES,default="pov")
    cli.add_argument("--stills",action="store_true")
    cli.add_argument("--shots",nargs="+",help="When taking stills, select named shots")
    cli.add_argument("--frame",action="append",type=int,help="Review an exact zero-based frame as a still")
    cli.add_argument("--limit",type=int,help="Render the first N frames for a render smoke test")
    cli.add_argument("--preview",action="store_true")
    cli.add_argument("--samples",type=int)
    cli.add_argument("--scale",type=int,choices=(25,33,40,50,75,100),help="Percentage of the 1080×1920 delivery raster")
    cli.add_argument("--denoise",action="store_true")
    cli.add_argument("--backend",choices=("eevee","cycles","raster"))
    cli.add_argument("--range",nargs=2,type=int,metavar=("START","STOP"),help="Zero-based half-open frame range")
    cli.add_argument("--threads",type=int,default=2)
    options=cli.parse_args(args)
    plan=json.loads(options.plan.read_text())
    episode=episode_for(plan)
    options.backend=options.backend or episode.backend
    shots,sentences=episode.schedule(plan,options.view)
    options.out.mkdir(parents=True,exist_ok=True)
    timeline=episode.audio_timeline(shots,sentences,options.view)
    (options.out/"events.json").write_text(json.dumps(timeline,indent=2))
    (options.out/"shots.json").write_text(json.dumps([dict(name=n,first=a,stop=b,line=l) for n,a,b,l in shots],indent=2))
    print(f"ORYNAX 3D: {len(shots)} shots, {timeline['frames']} frames, {len(timeline['events'])} audio events.",flush=True)
    if options.check:
        return
    import bpy
    Stage=import_module(episode.stage_module).Stage
    if getattr(Stage,"raster_only",False) and options.backend!="raster":
        cli.error("The found-footage stage requires the raster backend")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine="BLENDER_EEVEE_NEXT" if options.backend=="eevee" else "CYCLES"
    s.eevee.taa_render_samples=options.samples or (8 if options.preview else 32)
    s.eevee.use_raytracing=False
    s.unit_settings.system="METRIC"
    s.render.threads_mode="FIXED"
    s.render.threads=options.threads
    s.cycles.samples=options.samples or (3 if options.preview else 18)
    s.cycles.use_denoising=options.denoise and options.backend=="cycles"
    s.cycles.max_bounces=3 if options.preview else 5
    s.cycles.diffuse_bounces=1 if options.preview else 2
    s.cycles.glossy_bounces=1
    s.cycles.transmission_bounces=1
    s.cycles.sample_clamp_indirect=2.0
    s.render.resolution_x=1080
    s.render.resolution_y=1920
    s.render.resolution_percentage=options.scale or (40 if options.preview else 100)
    s.render.fps=FPS
    s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGB"
    s.render.image_settings.compression=10
    s.render.use_persistent_data=True
    s.view_settings.view_transform="AgX"
    s.view_settings.look="AgX - Medium High Contrast"
    s.view_settings.exposure=.76
    s.world=bpy.data.worlds.new("Night · weak indirect ambient")
    s.world.use_nodes=True
    node=s.world.node_tree.nodes.get("Background")
    node.inputs["Color"].default_value=(.24,.32,.38,1)
    node.inputs["Strength"].default_value=.10
    frame_dir=options.out/("stills" if options.stills else "frames")
    frame_dir.mkdir(exist_ok=True)
    stage=Stage(options.view)
    configure_timeline=getattr(stage,"configure_timeline",None)
    if configure_timeline is not None:
        configure_timeline(sentences)
    starts=[row[1] for row in shots]
    first,stop=options.range or (0,timeline["frames"])
    if not 0<=first<stop<=timeline["frames"]:
        cli.error("Frame range is outside the episode")
    if options.shots and (not options.stills or set(options.shots)-{name for name,*_ in shots}):
        cli.error("--shots requires --stills and known shot names")
    frames=[(a+b-1)//2 for name,a,b,_ in shots if first<=(a+b-1)//2<stop and (not options.shots or name in options.shots)] if options.stills else range(first,min(stop,first+(options.limit or stop-first)))
    if options.frame:
        if not options.stills or any(f<first or f>=stop for f in options.frame):
            cli.error("--frame requires --stills and frames inside the selected range")
        frames=sorted(set(options.frame))
    if options.backend=="raster":
        from raster import Raster
        width=s.render.resolution_x*s.render.resolution_percentage//100
        height=s.render.resolution_y*s.render.resolution_percentage//100
        raster=Raster(stage,width,height)
        write_raster(raster,stage,shots,starts,frames,options,frame_dir)
        return
    for f in frames:
        name,a,b,_=shots[bisect_right(starts,f)-1]
        s.frame_set(f+1)
        stage.frame(name,(f-a)/max(1,b-a-1),f)
        final=frame_dir/(f"{f:05d}-{name}.png" if options.stills else f"{f:05d}.png")
        temp=final.with_name(final.stem+".part.png")
        s.render.filepath=str(temp.resolve())
        bpy.ops.render.render(write_still=True)
        temp.replace(final)
        if options.stills or f%30==0:
            print(f"ORYNAX 3D: frame {f+1}/{timeline['frames']} {name}",flush=True)


def write_raster(raster,stage,shots,starts,frames,options,frame_dir):
    args=["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgba",
          "-video_size",f"{raster.width}x{raster.height}","-framerate",str(FPS),"-i","pipe:0"]
    target=options.out/"visual.mp4"
    partial=target.with_name("visual.part.mp4")
    if not options.stills and target.exists():
        raise FileExistsError(target)
    started=time.monotonic()
    encoder=None
    try:
        if not options.stills:
            encoder=subprocess.Popen([*args,"-vf","vflip","-an","-c:v","libx264","-threads","2",
                                      "-preset","veryfast","-crf","17","-pix_fmt","yuv420p",str(partial)],
                                     stdin=subprocess.PIPE)
        for count,f in enumerate(frames,1):
            name,start,stop,_=shots[bisect_right(starts,f)-1]
            stage.frame(name,(f-start)/max(1,stop-start-1),f)
            pic=raster.render(name)
            if encoder:
                encoder.stdin.write(pic)
            else:
                subprocess.run([*args,"-vf","vflip","-frames:v","1","-threads","1",
                                str(frame_dir/f"{f:05d}-{name}.png")],input=pic,check=True)
            if options.stills or count%30==0 or count==len(frames):
                print(f"ORYNAX raster: {count}/{len(frames)} {name} ({time.monotonic()-started:.1f}s)",flush=True)
        if encoder:
            encoder.stdin.close()
            if encoder.wait()!=0:
                raise RuntimeError("FFmpeg could not encode the rendered frames")
            partial.replace(target)
    except BaseException:
        if encoder and encoder.poll() is None:
            encoder.terminate()
            encoder.wait()
        raise


if __name__=="__main__":
    main(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:])
