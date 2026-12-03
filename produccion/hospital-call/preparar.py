"""Lock camera beats, voice, subtitles and the original hospital sound mix."""
import argparse
import json
from pathlib import Path
import re
import subprocess

from PIL import ImageFont
import numpy as np
from kokoro_onnx import Kokoro
from onnxruntime import InferenceSession, SessionOptions
from scipy.io.wavfile import write
from scipy.signal import butter, resample_poly, sosfilt

from video_engine.illustrated2d.horror_mix import mix_horror
from video_engine.illustrated2d.horror_score import render_score
from video_engine.illustrated2d.soundscape import render_soundscape
from video_engine.render3d.blender.local_voice import synthesize

HERE = Path(__file__).resolve().parent
FPS,RATE=30,48000
SHOTS=("call_light","nurse_pa","bed_overview","wristband","nurse_badge","hall_feed","stretcher","room_4",
       "iv_pole","empty_station","room_2","stopping_wheel","door_latch","lena_text","curtain","under_bed",
       "badge_return","wristband_zero","reach_button","rail_grab","choice")

# Contact offsets are measured on the shot clock at 30 fps.
CUES={
 "call_light": [("lift_chime",0,.43,-.15),("lift_chime",8,.37,-.13),("notification",39,.22,-.19)],
 "nurse_pa": [("switch",4,.36,.25)],
 "bed_overview": [("listener_breath",12,.34,.06),("cloth",22,.32,.28)],
 "wristband": [("paper",22,.61,-.11),("tap",39,.33,.06)],
 "nurse_badge": [("slide",23,.50,-.22)],
 "hall_feed": [("phone_tap",7,.35,.08)],
 "stretcher": [("scrape",7,.57,-.27),("cloth",38,.29,-.23)],
 "room_4": [("lift_chime",22,.26,-.44)],
 "iv_pole": [("metal_clink",21,.34,.24)],
 "empty_station": [("seat_creak",13,.41,-.29)],
 "room_2": [("lift_chime",19,.43,.29)],
 "stopping_wheel": [("scrape",12,.52,-.18),("box_set",43,.47,.12)],
 "door_latch": [("latch",23,.62,.18),("listener_breath",38,.46,-.20)],
 "lena_text": [("notification",7,.34,-.03)],
 "curtain": [("cloth",14,.68,.44),("listener_breath",47,.39,.33)],
 "under_bed": [("room_creak",5,.52,.33),("listener_breath",54,.58,.52)],
 "badge_return": [("tap",21,.32,-.25)],
 "wristband_zero": [("paper",14,.51,.09),("switch",28,.36,-.19)],
 "reach_button": [("drawer_slide",34,.41,-.25)],
 "rail_grab": [("tension_hit",13,.72,.21),("metal_clink",24,.72,.26)],
 "choice": [("lift_chime",57,.43,-.15),("lift_chime",65,.37,-.13)],
}
SYNONYMS={"slide":"glass_set","scrape":"pavement_scrape"}

HEADER="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Captions,DejaVu Sans,68,&H00FFFFFF,&H00FFFFFF,&H00121010,&H80100B05,-1,0,0,0,100,100,0,0,1,7,2,5,85,85,0,1
Style: Card,DejaVu Sans,71,&H00FFFFFF,&H00FFFFFF,&H00040A10,&H00040A10,-1,0,0,0,100,100,0,0,1,4,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def script():
    rows=[]
    for line in (HERE/"guion.md").read_text().splitlines():
        if not re.match(r"^\| \d+ \|",line):
            continue
        number,at,visual,voice,foley=[p.strip() for p in line.strip("|").split("|")]
        i=len(rows)
        if int(number)!=i+1 or float(at.replace(",", "."))!=i*2.5:
            raise ValueError(f"Unmatched shot clock at {number}")
        rows.append(dict(role=SHOTS[i],first=i*75,stop=(i+1)*75,visual=visual,voice=voice if voice!="—" else "",foley=foley))
    if len(rows)!=len(SHOTS):
        raise ValueError("Script and shot roster differ")
    return rows


def encode_line(engine,row):
    role=row["role"]
    identity="af_sarah" if role in {"nurse_pa","under_bed"} else "am_michael"
    text=row["voice"].replace("2:17 AM","Two seventeen A.M.")
    sound,rate=synthesize(engine,text,identity,1.08)
    if role=="nurse_pa":
        remote=sosfilt(butter(2,[300,2900],fs=rate,btype="bandpass",output="sos"),sound)
        sound=.68*remote+.37*sound
    elif role=="under_bed":
        lower=sosfilt(butter(2,2400,fs=rate,output="sos"),sound)
        sound=.73*lower+.26*sound
    if role=="bed_overview":
        lead=.08
    else:
        lead=.16 if role=="under_bed" else .075
    limit=2.44-lead
    speed=max(1.,len(sound)/rate/limit)
    if speed>1.28:
        raise ValueError(f"Narration overflow: {role} needs {speed:.2f}×")
    signal=subprocess.check_output(["ffmpeg","-v","error","-f","f32le","-ar",str(rate),"-ac","1","-i","pipe:0",
        "-af",f"atempo={speed:.6f},aresample={RATE}","-f","f32le","pipe:1"],input=np.asarray(sound,dtype="<f4").tobytes())
    return np.frombuffer(signal,"<f4"),round(lead*RATE)


def captions(cues):
    font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",68)
    def stamp(s):
        c=round(s*100)
        return f"0:{c//6000:02}:{c//100%60:02}.{c%100:02}"
    def dialogue(a,b,sty,text):
        return f"Dialogue: 1,{stamp(a)},{stamp(b)},{sty},,0,0,0,,{text}"
    lines=[]
    digits={"zero":"0","one":"1","two":"2","three":"3","four":"4"}
    for a,b,raw in cues:
        if raw=="What do you do?":
            continue
        text=re.sub(r"\b(zero|one|two|three|four)\b",lambda m:digits[m[1].lower()],raw,flags=re.I)
        # Keep a replaceable token such as a room label on the same line.
        words=text.split()
        if font.getlength(text)>860:
            options=[(" ".join(words[:i])," ".join(words[i:])) for i in range(1,len(words))
                     if not (words[i-1].lower() in {"room","the","a","to","your","from"})]
            left,right=min(options,key=lambda pair:max(map(font.getlength,pair)))
            text=left+r"\N"+right
        lines.append(dialogue(a,b,"Captions",r"{\pos(540,1286)}"+text))
    lines += [
        dialogue(50,52.5,"Card",r"{\move(540,544,540,652,0,2500)\1c&H004453E6&}WHAT DO YOU DO?"),
        dialogue(50.2,52.5,"Card",r"{\move(540,743,540,819,0,2300)\1c&H003BC3F6&}A  PRESS CALL"),
        dialogue(50.2,52.5,"Card",r"{\move(540,886,540,970,0,2300)\1c&H00E0EBF8&}B  STAY STILL"),
    ]
    (HERE/"subtitulos.ass").write_text(HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build=args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    frames=rows[-1]["stop"]
    events=[dict(type=SYNONYMS.get(kind,kind),frame=r["first"]+at,gain=gain,pan=pan,surface="tile",
                 acoustic="passage" if r["role"] in {"stretcher","room_4","iv_pole","room_2","stopping_wheel"} else "near")
            for r in rows for kind,at,gain,pan in CUES[r["role"]]]
    data=dict(id="orynax-hospital-call-button-en",view="pov",fps=FPS,frames=frames,events=events,musicDuckRatio=2.9,
              sections=[{"from":0,"to":frames,"ambience":"horror_hall","ambientGain":.24}],
              score=[{"from":0,"to":frames,"kind":"after_hours","energy":.70,
                      "swells":[{"frame":x*FPS,"width":44} for x in (4,15,28,37,48)]}])
    options=SessionOptions()
    options.intra_op_num_threads=2
    options.inter_op_num_threads=1
    engine=Kokoro.from_session(InferenceSession(str(args.model),sess_options=options,providers=["CPUExecutionProvider"]),str(args.voices))
    pcm=np.zeros(frames*1600,dtype=np.float32)
    subtitle_cues=[]
    for row in rows:
        if not row["voice"]:
            continue
        sound,lead=encode_line(engine,row)
        at=row["first"]*1600+lead
        if at+len(sound)>row["stop"]*1600:
            raise ValueError(f'Timing exceeds {row["role"]}')
        pcm[at:at+len(sound)]=sound
        subtitle_cues.append((at/RATE,(at+len(sound))/RATE,row["voice"]))
    write(build/"voice.wav",RATE,(pcm.clip(-1,1)*32767).astype("<i2"))
    captions(subtitle_cues)
    (HERE/"episodio.json").write_text(json.dumps(dict(id=data["id"],fps=FPS,frames=frames,shots=rows),ensure_ascii=False,indent=2)+"\n")
    (HERE/"sonido.json").write_text(json.dumps(data,indent=2)+"\n")
    render_score(data,build/"score.wav")
    render_soundscape(data,build/"foley.wav")
    mix_horror(None,build/"voice.wav",build/"score.wav",build/"foley.wav",build/"mix.wav",
               timeline_seconds=frames/FPS,pov=True,music_duck_ratio=2.9,present_score=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(build/"mix.wav"),
                    "-af","alimiter=limit=0.68:level=false:latency=true","-c:a","aac","-b:a","160k",
                    str(build/"master.m4a")],check=True)
    for name in ("voice.wav","voice-master.wav","score.wav","foley.wav","mix.wav"):
        (build/name).unlink()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ("model","voices","output"):
        parser.add_argument(name,type=Path)
    prepare(parser.parse_args())
