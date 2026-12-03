"""Lock camera beats, voice, subtitles and the original archive sound mix."""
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
SHOTS=("opening_copy","sam_rule","archive_overview","badge_slide","sealed_door","hall_feed","page_4",
       "empty_aisle","page_3","empty_chair","page_2","sliding_folder","page_1","sam_message",
       "door_handle","speaker","badge_in_hand","seal_return","last_page","copy_tray_grab","choice")

CUES={
 "opening_copy":[("fixture_buzz",0,.44,-.12),("lift_chime",7,.42,-.10),("paper",22,.56,-.11)],
 "sam_rule":[("cloth",11,.29,.12)],
 "archive_overview":[("metal_clink",12,.25,-.23),("listener_breath",30,.32,.11)],
 "badge_slide":[("glass_set",23,.49,.09)],
 "sealed_door":[("paper",22,.43,.20)],
 "hall_feed":[("phone_tap",7,.39,.1)],
 "page_4":[("fixture_buzz",8,.37,-.31),("paper",26,.44,-.29)],
 "empty_aisle":[("switch",17,.37,.31),("listener_breath",41,.36,.25)],
 "page_3":[("paper",25,.52,.06),("fixture_buzz",37,.25,.19)],
 "empty_chair":[("seat_creak",13,.41,-.29)],
 "page_2":[("paper",24,.59,.22),("soft_impact",34,.41,.19)],
 "sliding_folder":[("paper",18,.54,.24),("tap",39,.43,.29)],
 "page_1":[("fixture_buzz",5,.53,-.29),("paper",25,.53,.26),("listener_breath",37,.43,-.22)],
 "sam_message":[("notification",8,.44,-.06)],
 "door_handle":[("latch",23,.62,.18),("door_scrape",27,.43,.21)],
 "speaker":[("switch",5,.41,.25)],
 "badge_in_hand":[("tap",24,.28,.13)],
 "seal_return":[("paper",22,.50,-.15)],
 "last_page":[("fixture_buzz",9,.52,-.22),("paper",25,.62,-.13)],
 "copy_tray_grab":[("tension_hit",14,.81,.19),("tap",27,.61,.28)],
 "choice":[("lift_chime",61,.42,-.10)],
}
SYNONYMS={}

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
    identity="am_adam" if role in {"sam_rule","speaker"} else "am_michael"
    text=row["voice"].replace("2:06 AM","Two oh six A.M.")
    sound,rate=synthesize(engine,text,identity,1.08)
    if role=="speaker":
        remote=sosfilt(butter(2,[300,2900],fs=rate,btype="bandpass",output="sos"),sound)
        sound=.68*remote+.37*sound
    if role=="archive_overview":
        lead=.08
    else:
        lead=.16 if role=="sam_rule" else .075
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
        dialogue(50.2,52.5,"Card",r"{\move(540,743,540,819,0,2300)\1c&H003BC3F6&}A  TAKE THE PAGE"),
        dialogue(50.2,52.5,"Card",r"{\move(540,886,540,970,0,2300)\1c&H00E0EBF8&}B  LEAVE IT"),
    ]
    (HERE/"subtitulos.ass").write_text(HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build=args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    frames=rows[-1]["stop"]
    events=[dict(type=SYNONYMS.get(kind,kind),frame=r["first"]+at,gain=gain,pan=pan,surface="tile",
                 acoustic="passage" if r["role"] in {"page_4","empty_aisle","page_3","page_2","sliding_folder","door_handle"} else "near")
            for r in rows for kind,at,gain,pan in CUES[r["role"]]]
    data=dict(id="orynax-the-last-copy-en",view="pov",fps=FPS,frames=frames,events=events,musicDuckRatio=2.9,
              sections=[{"from":0,"to":frames,"ambience":"horror_hall","ambientGain":.24}],
              score=[{"from":0,"to":frames,"kind":"pressure","energy":.66,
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
