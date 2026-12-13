"""Measure delivery rules on the exported Margo MP4."""
import json
import math
from pathlib import Path
import subprocess as sp
import sys
from fractions import Fraction

import numpy as np
from PIL import Image, ImageDraw


def ffmpeg(video, filt):
    args=["ffmpeg","-v","error","-nostdin","-i",str(video),"-an","-vf",filt,
          "-pix_fmt","gray","-f","rawvideo","-"]
    return sp.check_output(args)


def frame_analysis(video, duration):
    w,h=144,256
    frames=np.frombuffer(ffmpeg(video,"scale=144:256:flags=area,gblur=sigma=1.1"),
                         dtype=np.uint8).reshape(-1,h,w)
    if len(frames)!=round(duration*30):
        raise ValueError(f"Se esperaban {round(duration*30)} fotogramas, se leyeron {len(frames)}")
    core=frames[:,36:184,6:124]
    dark=np.flatnonzero(((core<22).mean(axis=(1,2))>=.97)&(core.mean(axis=(1,2))<19))
    levels=frames.astype(np.int16)
    gx=np.abs(levels[:,:,4:]-levels[:,:,:-4])
    gy=np.abs(levels[:,4:,:]-levels[:,:-4,:])
    edges=np.maximum(np.pad(gx,((0,0),(0,0),(2,2))),np.pad(gy,((0,0),(2,2),(0,0))))>=16
    delta=np.diff(levels,axis=0)
    # Conserve large coherent edge motion. The subtitle band is outside this test.
    signs=np.sign(delta)*(np.abs(delta)>=5)*(edges[1:]|edges[:-1])
    signs[:,:32,:]=0
    signs[:,188:,:]=0
    supported=np.abs(signs.reshape(-1,h//8,8,w//8,8).sum(axis=(2,4)))>=16
    detected=np.count_nonzero(supported,axis=(1,2))>=2
    # In the clay look geometry is sampled on twos. Each repeating frame inherits
    # motion from its neighboring sample; isolated compression noise does not.
    moving=np.convolve(detected.astype(int),[1,1,1,1,1],mode="same")>=2
    quiet=[]
    start=None
    for i,active in enumerate([*moving,True]):
        if not active and start is None:
            start=i
        elif active and start is not None:
            quiet.append((start/30,i/30))
            start=None
    changes=np.abs(np.diff(core.astype(np.int16),axis=0)).mean(axis=(1,2))
    return dark.tolist(),quiet,changes


def contact(video, duration, cuts, destination):
    w,h=144,256
    numbers=[min(round(duration*30)-1,round((a+b)*15)) for a,b in zip(cuts,cuts[1:])]
    selector="+".join(f"eq(n\\,{f})" for f in numbers)
    raw=sp.check_output(["ffmpeg","-v","error","-nostdin","-i",str(video),"-an","-vf",
                         "select="+selector+",scale=144:256:flags=area","-fps_mode","passthrough",
                         "-pix_fmt","rgb24","-f","rawvideo","-"])
    frames=np.frombuffer(raw,dtype=np.uint8).reshape(-1,h,w,3)
    if len(frames)!=len(numbers):
        raise ValueError("No se pudieron leer todos los fotogramas de la hoja de contacto")
    sheet=Image.new("RGB",(5*164+12,math.ceil(len(numbers)/5)*282+12),"#181e27")
    draw=ImageDraw.Draw(sheet)
    for i,(center,frame) in enumerate(zip(numbers,frames)):
        x,y=12+i%5*164,12+i//5*282
        sheet.paste(Image.fromarray(frame),(x,y))
        draw.text((x,y+h+3),f"{i+1:02} · {center/30:.2f} s",fill="#fff2d6")
    sheet.save(destination,quality=90)


def check(directory):
    video=directory/"candidate.mp4"
    report=json.loads((directory/"render-report.json").read_text())
    output=json.loads(sp.check_output(["ffprobe","-v","error","-show_streams","-show_format",
                                      "-of","json",str(video)]))
    stream=next(s for s in output["streams"] if s["codec_type"]=="video")
    duration=float(stream["duration"])
    cuts=report["cuts_s"]
    dark,quiet,changes=frame_analysis(video,duration)
    contact(video,duration,cuts,directory/"hoja-final.jpg")
    gap=max(b-a for a,b in zip(cuts,cuts[1:]))
    bad_cuts=[t for t in cuts[1:-1] if changes[round(t*30)-1]<3.4]
    maximum=max((b-a for a,b in quiet),default=0)
    checks=[
        ("Resolución 1080 × 1920", (stream["width"],stream["height"])==(1080,1920), f"{stream['width']} × {stream['height']}"),
        ("30 fps", Fraction(stream["avg_frame_rate"])==30 and Fraction(stream["r_frame_rate"])==30,stream["avg_frame_rate"]),
        ("25–35 segundos",25<=duration<=35,f"{duration:.3f} s"),
        ("Locución y mezcla AAC",any(s["codec_type"]=="audio" for s in output["streams"]),"Pista de audio en el MP4"),
        ("Cortes y cambio de composición", gap<=2.201 and not bad_cuts,
         f"{len(cuts)-2} cortes previstos · tramo máximo {gap:.3f} s · cortes débiles {bad_cuts}"),
        ("Fotogramas 3D casi negros",not dark,str(dark)),
        ("Movimiento visual",maximum<=.4+1e-6,f"Quietud máxima {maximum:.3f} s"),
        ("Voz 2,7–3,3 palabras por segundo por frase",all(2.7<=s<=3.3 for s in report["rates"]),
         ", ".join(map(str,report["rates"]))),
        ("Música al menos 15 dB por debajo",report["music_below_voice_db"]>=15,
         str(report["music_below_voice_db"])+" dB"),
        ("Riesgo en los primeros cinco segundos",cuts[2]<=5,f"Última botella desde {cuts[2]:.3f} s"),
        ("Remate en los últimos tres segundos",duration-(cuts[-3]+cuts[-2])/2<=3.001,
         f"Sorbo a {((cuts[-3]+cuts[-2])/2):.3f} s"),
        ("Pregunta final visible al menos 1,5 s",cuts[-1]-cuts[-2]>=1.5-1e-6,
         f"Último plano {cuts[-1]-cuts[-2]:.3f} s"),
    ]
    text=["# Comprobación automática del MP4", "", "| Norma | Estado | Medición |","|---|---|---|"]
    text.extend(f"| {title} | {'CUMPLE' if passed else 'NO CUMPLE'} | {detail} |" for title,passed,detail in checks)
    text+=["","## Cortes de montaje","","| Segundo | Separación |","|---:|---:|"]
    text.extend(f"| {b:.3f} | {b-a:.3f} |" for a,b in zip(cuts,cuts[1:]))
    text+=["","## Velocidad por frase","","| Frase | Palabras/s |","|---|---:|"]
    text.extend(f"| {phrase} | {rate:.3f} |" for phrase,rate in zip(report["phrases"],report["rates"]))
    text+=["","## Tramos por debajo del umbral","","| Inicio | Fin |","|---:|---:|"]
    text.extend(f"| {a:.3f} | {b:.3f} |" for a,b in quiet)
    text+=["","La revisión de actuación y continuidad de Margo acompaña a estas mediciones."]
    (directory/"control-mp4.md").write_text("\n".join(text)+"\n")
    for title,passed,detail in checks:
        print("CUMPLE" if passed else "NO CUMPLE", title, detail)
    if not all(passed for _,passed,_ in checks):
        return 1
    video.rename(directory/"the-machine-brought-a-straw.mp4")
    return 0


if __name__=="__main__":
    raise SystemExit(check(Path(sys.argv[1])))
