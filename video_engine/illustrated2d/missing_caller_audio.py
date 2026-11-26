"""Produce a new, sentence-aligned US English narration, without paid API calls."""
import argparse
import json
import math
import subprocess
from pathlib import Path
from video_engine.config import load_config
from video_engine.voice import _kokoro_tts, audio_duration
from video_engine.music import write_track
from video_engine.illustrated2d.horror_score import write_horror_score
from video_engine.illustrated2d.dialogue_timing import parts,join_pcm,measured_cue

def main():
    p=argparse.ArgumentParser()
    p.add_argument("script", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("--episode", default="missing-caller-orynax-01-en")
    p.add_argument("--music-style", choices=["mystery","dread","psycho","horror_atmosphere"], default="mystery")
    a=p.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    script=json.loads(a.script.read_text())
    cfg=load_config()["voice"]
    lines=script["lines"]
    if not lines or script["id"]!=a.episode:
        raise ValueError("Incorrect episode")
    raw=[]
    for i,line in enumerate(lines):
        fragments=[]
        for j,(words,speaker,mode) in enumerate(parts(line,script["cast"])):
            dest=a.out/f"sentence-{i:02d}-{j:02d}.wav"
            _kokoro_tts(words,dest,"en",cfg)
            d=audio_duration(dest)
            if not math.isfinite(d) or d<=0:
                raise ValueError("Empty narration")
            fragments.append((dest,d,speaker,mode))
        raw.append((fragments,sum(q[1] for q in fragments)))
    words=sum(len(l["text"].split()) for l in lines)
    factor=max(.75,min(1.35,sum(d for _,d in raw)/(words/3)))
    segments=[];dialogue=[];cursor=0
    for i,(line,(fragments,d)) in enumerate(zip(lines,raw)):
        # Use a common tempo for the whole episode and place each line at an
        # actual frame boundary. No invented word-level timestamps.
        old=line["frames"]
        lengths=[max(1,math.ceil(q[1]/factor*30)) for q in fragments]
        frames=max(15,sum(lengths)+2)
        if script.get("retimeAuthored"):
            def frame(v):
                return max(0,min(frames-1,round(v*(frames-1)/max(1,old-1))))
            for sound in line.get("sounds",[]):
                sound["frame"]=frame(sound.get("frame",0))
                if "durationFrames" in sound:
                    sound["durationFrames"]=max(1,round(sound["durationFrames"]*frames/old))
            for item in [*line.get("actors",[]),*line.get("props",[])]:
                for keys in item.get("tracks",{}).values():
                    for key in keys:key["f"]=frame(key["f"])
                    # Very short beats can collapse adjacent keys.
                    keys[:]=list({key["f"]:key for key in keys}.values())
                for contact in item.get("contacts",[]):
                    if "from" in contact:contact["from"]=frame(contact["from"])
                    if "to" in contact:contact["to"]=frame(contact["to"])
                    for name in ("fadeIn","fadeOut"):
                        if name in contact:contact[name]=max(0,round(contact[name]*frames/old))
            mirror=line.get("environment",{}).get("mirror")
            if mirror and "delayFrames" in mirror:mirror["delayFrames"]=max(0,min(90,round(mirror["delayFrames"]*frames/old)))
            if "narrativeBeat" in line and "frame" in line["narrativeBeat"]:
                line["narrativeBeat"]["frame"]=frame(line["narrativeBeat"]["frame"])
        frames+=max(0,min(45,int(line.get("holdFrames",0))))
        line["frames"]=frames
        segment=a.out/f"aligned-{i:02d}.wav"
        chunks=[];offset=0
        for j,((src,_,speaker,mode),count) in enumerate(zip(fragments,lengths)):
            chunk=a.out/f"aligned-{i:02d}-{j:02d}.wav"
            treatment=",highpass=f=250,lowpass=f=3400,volume=0.80" if line.get("voiceTreatment")=="whisper" and (speaker or len(fragments)==1) else ""
            # Resample before sample-count trim: exact 800 samples/frame at 24 kHz.
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(src),"-af",f"atempo={factor}{treatment},aresample=24000,apad,atrim=end_sample={count*800}","-ac","1","-c:a","pcm_s16le",str(chunk)],check=True,timeout=45)
            chunks.append(chunk)
            if speaker:dialogue.append(measured_cue(chunk,speaker,cursor+offset,mode))
            offset+=count
        if frames>offset:
            import wave
            pad=a.out/f"pause-{i:02d}.wav"
            with wave.open(str(pad),"wb") as out:
                out.setparams((1,2,24000,0,"NONE","not compressed"))
                out.writeframes(bytes((frames-offset)*800*2))
            chunks.append(pad)
        join_pcm(chunks,segment)
        segments.append(segment);cursor+=frames
    listing=a.out/"voice-list.txt"
    listing.write_text("".join(f"file '{f.resolve()}'\n" for f in segments))
    voice=a.out/"voice.wav"
    subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",str(listing),"-c:a","pcm_s16le",str(voice)],check=True,timeout=60)
    total=sum(l["frames"] for l in lines)
    if abs(audio_duration(voice)-total/30)>.035:
        raise ValueError("Narration clock mismatch")
    (a.out/"timed.narrative.json").write_text(json.dumps(script,indent=2))
    (a.out/"dialogue.json").write_text(json.dumps({"fps":30,"cues":dialogue},indent=2))
    if a.music_style=="horror_atmosphere":
        cursor=0;cues=[]
        for line in lines:
            if line.get("scoreReveal"):cues.append(cursor/30)
            cursor+=line["frames"]
        write_horror_score(total/30,a.out/"music.wav",cues)
    else:
        write_track(total/30,a.out/"music.wav",style=a.music_style)
    print(json.dumps({"voice":"kokoro/am_michael","words":words,"frames":total,"seconds":total/30,"wordsPerSecond":words/(total/30),"tempo":factor,"timing":"measured_sentence"}),flush=True)

if __name__=="__main__":
    main()
