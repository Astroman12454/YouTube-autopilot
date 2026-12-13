"""Assemble the aligned Margo render, with measured output and a delivery gate."""
from __future__ import annotations

import json
import math
import subprocess as sp
from bisect import bisect_right
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from pauses import read, write
from storyboard import read_plan

FPS = 30
FONT = Path(__file__).with_name("montserrat-latin-900-normal.woff2")
YELLOW = "#ffe14d"


def schedule(speech: Path, out: Path):
    plan = read_plan()
    voice = json.loads((speech / "voice-report.json").read_text())
    outside = [(i+1, rate) for i,rate in enumerate(voice["rates"]) if not 2.7 <= rate <= 3.3]
    if outside:
        raise ValueError(f"Voz fuera de 2,7–3,3 palabras/s antes del render: {outside}")
    audio, sr = read(speech / "voice.wav")
    end_voice = voice["groups"][-1][-1]["e"]
    frames = max(750, math.ceil((end_voice + .25) * FPS))
    shots = len(plan["shots"])
    if frames > 35 * FPS:
        raise ValueError(f"{frames/FPS:.2f} s de voz exceden la duración acordada")
    groups = [[{**word, "s": round(word["s"]*FPS), "e":round(word["e"]*FPS)}
               for word in group] for group in voice["groups"]]
    required = math.ceil(frames/FPS/2.2-1e-9)
    inserts = [2,7][:max(0,required - (shots-1))]
    maxima = [100 if i in inserts else 66 for i in range(shots)]
    cuts = [0]
    for i, group in enumerate(groups[1:], 1):
        earliest = max(cuts[-1] + 30, frames - sum(maxima[i:]))
        latest = min(cuts[-1]+maxima[i-1], frames-45-(shots-i-1)*30)
        preferred = group[0]["s"] if i == shots-1 else group[0]["s"] - 2
        if earliest > latest:
            raise ValueError("No se pueden mantener los cortes dentro del ritmo acordado")
        cuts.append(max(earliest,min(latest,preferred)))
    cuts.append(frames)
    extra_cuts = {i:cuts[i]+2*round((cuts[i+1]-cuts[i])/4) for i in inserts}
    # Derive the mouth opening from the actual aligned soundtrack and its short-term envelope.
    signal = np.abs(audio)
    mouth = []
    for frame in range(frames):
        t = frame/FPS
        chunk = signal[int(sr*t):int(sr*(t+1/FPS))]
        level = float(np.sqrt(np.mean(chunk**2))) if len(chunk) else 0
        mouth.append(float(np.clip((level - .015)*5.5, 0, .87)))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"cuts":cuts, "extra_cuts":extra_cuts, "mouth":mouth, "groups":groups, "rates":voice["rates"]})+"\n")


def track(pitch, length, sr, noise, drop=False):
    t = np.arange(round(length*sr))/sr
    sweep = np.sin(2*np.pi*pitch*(t - t*t*(.8 if drop else .25)))
    attack = np.minimum(1, t/.006)
    release = np.exp(-t*(16 if drop else 12))
    return (sweep*.74 + noise[:len(t)]*.26)*attack*release


def mix(speech, dest, cuts, editorial):
    voice, sr = read(speech / "voice.wav")
    samples = round(cuts[-1] * sr / FPS)
    mix = np.zeros(samples, dtype=np.float32)
    source = voice[:samples] * (.58 / max(.035, float(np.max(np.abs(voice)))))
    mix[:len(source)] += source
    voice_rms = float(np.sqrt(np.mean(source*source)))
    music = np.zeros_like(mix)
    noise = np.random.default_rng(42).standard_normal(sr)
    for i, frame in enumerate(range(0,cuts[-1],11)):
        position = round(frame*sr/FPS)
        notes = (114, 142, 171, 152, 100, 133, 152, 128)
        effect = track(notes[i%len(notes)], .29, sr, noise*0.05)
        n = min(len(effect), samples-position)
        music[position:position+n] += effect[:n]
    music *= voice_rms * 10**(-19/20) / max(float(np.sqrt(np.mean(music*music))), .001)
    music *= np.minimum(1, np.arange(samples)[::-1]/(sr*.24))
    mix += music
    for cut in editorial[:-1]:
        start=round(cut*sr/FPS)
        t=np.arange(round(.09*sr))/sr
        swoosh=noise[:len(t)]*np.sin(np.pi*t/.09)**2
        n=min(len(swoosh),samples-start)
        mix[start:start+n]+=swoosh[:n]*.027
    for i,(begin,end) in enumerate(zip(cuts,cuts[1:])):
        p=.07 if i<13 else .50 if i==13 else .68
        frame=begin+round(p*(end-begin))
        at=round(frame*sr/FPS)
        pitch=(220,380,530,950,260,630,900,740,260,170,135,90,280,215,608)[i]
        effect=track(pitch,.29 if i==13 else .19,sr,noise,drop=i==14)
        n=min(len(effect),samples-at)
        mix[at:at+n]+=effect[:n]*.10
    write(dest, np.clip(mix,-.92,.92), sr)
    return 20*math.log10(voice_rms/float(np.sqrt(np.mean(music*music))))


def wrap(indices, group, face, draw, limit=850):
    rows, row, width = [], [], 0
    for i in indices:
        word = group[i]["text"].upper().strip(".,!")
        length = draw.textlength(word,font=face)
        if length > limit:
            raise ValueError(f"Palabra no cabe en zona segura: {word}")
        if row and width + 24 + length > limit:
            rows.append(row)
            row,width = [],0
        row.append((i, word, length))
        width += length + 24
    return rows+[row] if row else rows


def overlay(frame, image, plan, index, line_group, face, headline):
    draw=ImageDraw.Draw(image)
    final = index==len(plan["shots"])-1
    if not final:
        title_group=[{"text":w} for w in plan["shots"][index]["title"].split()]
        for n,row in enumerate(wrap(range(len(title_group)),title_group,headline,draw)):
            total=sum(x[2] for x in row)+24*(len(row)-1)
            x=(964-total)/2
            for _,word,length in row:
                draw.text((x,320+n*104),word,anchor="lt",font=headline,
                          fill="#ffcf3a",stroke_width=9,stroke_fill="#141319")
                x+=length+24
    if not line_group and not final:
        return
    active = next((i for i,w in enumerate(line_group) if w["s"]<=frame<w["e"]),None)
    current = max([i for i,w in enumerate(line_group) if w["s"]<=frame] or [0])
    start=0 if final else current//3*3
    indices=range(start,min(len(line_group),start+(6 if final else 3)))
    if final:
        groups=[list(indices)[:4],list(indices)[4:]]
        rows=[[(i,line_group[i]["text"].upper().strip(".,!"),0) for i in items] for items in groups]
        rows=[[(i,word,draw.textlength(word,font=face)) for i,word,_ in row] for row in rows]
    else:
        rows=wrap(indices,line_group,face,draw)
    for j,row in enumerate(rows):
        if not row:
            continue
        total=sum(length for _,_,length in row)+24*(len(row)-1)
        scale=min(1.,830/total) if final else 1.
        x=(964-total*scale)/2
        y=1464 - 106*(len(rows)-1-j)
        for i,word,length in row:
            text_color=YELLOW if i==active else "#ffffff"
            bbox=draw.textbbox((x,y),word,font=face,anchor="lt",stroke_width=7)
            if not (0 <= bbox[0] and x+scale*(bbox[2]-x) <= 930 and bbox[3] <= 1570 and bbox[3]-bbox[1]>=70):
                raise ValueError(f"Texto fuera del control de entrega: {word} {bbox}")
            if scale < 1:
                width=math.ceil(length)+20
                glyph=Image.new("RGBA",(width,108))
                ImageDraw.Draw(glyph).text((9,9),word,font=face,anchor="lt",stroke_width=7,
                                           stroke_fill="#141319",fill=text_color)
                glyph=glyph.resize((round(width*scale),108), Image.Resampling.LANCZOS)
                image.paste(glyph,(round(x-9*scale),y-9),glyph)
            else:
                draw.text((x,y),word,font=face,anchor="lt",stroke_width=7,stroke_fill="#141319",fill=text_color)
            x += (length+24)*scale



def finalize(speech, timeline, directory, out):
    out.mkdir(parents=True,exist_ok=True)
    plan=read_plan()
    data=json.loads(timeline.read_text())
    cuts=data["cuts"]
    duration=cuts[-1]/FPS
    editorial=sorted([*cuts,*data["extra_cuts"].values()])
    if not (25<=duration<=35 and all(b-a<=66 for a,b in zip(editorial,editorial[1:]))
            and len(editorial)-2>=math.ceil(duration/2.2-1e-9)):
        raise ValueError("Duración o separación de cortes fuera de rango")
    if cuts[-1]-cuts[-2] < 45:
        raise ValueError("La pregunta final queda menos de 1,5 s en pantalla")
    voice_rms_margin=mix(speech,out/"mix.wav",cuts,editorial)
    output=out/"candidate.mp4"
    args=["ffmpeg","-v","error","-y","-f","rawvideo","-pixel_format","rgb24","-video_size","1080x1920",
          "-framerate","30","-i","-","-i",str(out/"mix.wav"),"-c:v","libx264","-preset","veryfast",
          "-crf","20","-maxrate","8M","-bufsize","16M","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k",
          "-movflags","+faststart","-t",str(duration),str(output)]
    face,headline=ImageFont.truetype(str(FONT),105),ImageFont.truetype(str(FONT),109)
    frames=0
    starts=[group[0]["s"] for group in data["groups"]]
    with sp.Popen(args,stdin=sp.PIPE) as run:
        for index,(begin,end) in enumerate(zip(cuts,cuts[1:])):
            for f in range(begin,end):
                src=begin+2*((f-begin)//2)
                with Image.open(directory/f"frame-{src:04}.jpg") as raw:
                    image=raw.convert("RGB").resize((1080,1920),Image.Resampling.BICUBIC)
                audible = max(0,bisect_right(starts,f)-1)
                group=data["groups"][-1 if index==len(plan["shots"])-1 else audible]
                overlay(f,image,plan,index,group,face,headline)
                run.stdin.write(image.tobytes())
                frames+=1
        run.stdin.close()
        if run.wait():
            raise RuntimeError("Falló la mezcla FFmpeg")
    metadata={"duration":duration,"frames":frames,"music_below_voice_db":round(voice_rms_margin,2),
              "rates":data["rates"],"cuts_s":[round(c/FPS,3) for c in editorial],
              "phrases":[s["dialogue"] for s in plan["shots"]]}
    (out/"render-report.json").write_text(json.dumps(metadata,indent=2)+"\n")


if __name__=="__main__":
    if sys.argv[1]=="schedule":
        schedule(Path(sys.argv[2]),Path(sys.argv[3]))
    else:
        finalize(*map(Path,sys.argv[2:6]))
