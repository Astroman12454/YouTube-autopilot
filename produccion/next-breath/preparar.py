"""Lock camera beats, voice, subtitles and the original recording-booth score."""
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
from breath_track import add_pattern, score
from video_engine.illustrated2d.soundscape import render_soundscape
from video_engine.render3d.blender.local_voice import synthesize

HERE = Path(__file__).resolve().parent
FPS,RATE=30,48000
SHOTS=("opening_meter","talkback","booth","headphones","held_breath","held_meter","cut_return",
       "return_off","headphones_down","glass","unplug","dead_input_meter","condensation","empty_control",
       "reels","ear","armed_rec","reflection","erase_controls","close_presence","choice")
STARTS=(0,75,135,210,285,375,450,510,585,660,750,825,900,975,1050,1110,1200,1275,1350,1425,1500,1575)

CUES={
 "opening_meter":[("switch",0,.48,-.10)],
 "talkback":[("switch",6,.34,.22)],
 "booth":[("fixture_buzz",11,.27,.12)],
 "headphones":[("cloth",15,.38,-.16)],
 "held_breath":[("tap",18,.23,-.04)],
 "held_meter":[],
 "cut_return":[("switch",23,.71,.12)],
 "return_off":[("soft_impact",5,.22,-.12)],
 "headphones_down":[("tap",24,.53,-.18),("cloth",31,.27,-.18)],
 "glass":[("window_tick",35,.24,.31)],
 "unplug":[("metal_clink",26,.53,-.14)],
 "dead_input_meter":[("fixture_buzz",10,.27,.09)],
 "condensation":[],
 "empty_control":[("fixture_buzz",28,.30,-.10)],
 "reels":[("fixture_buzz",5,.45,-.08),("tap",22,.22,.21)],
 "ear":[],
 "armed_rec":[("paper",17,.22,-.24)],
 "reflection":[("room_creak",22,.44,.28)],
 "erase_controls":[("cloth",34,.41,-.14)],
 "close_presence":[("tension_hit",16,.65,.31),("tap",29,.59,.22)],
 "choice":[("switch",65,.48,-.10)],
}
SYNONYMS={"window_tick":"wall_tick"}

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
        if int(number)!=i+1 or round(float(at.replace(",", "."))*FPS)!=STARTS[i]:
            raise ValueError(f"Unmatched shot clock at {number}")
        rows.append(dict(role=SHOTS[i],first=STARTS[i],stop=STARTS[i+1],visual=visual,voice=voice if voice!="—" else "",foley=foley))
    if len(rows)!=len(SHOTS):
        raise ValueError("Script and shot roster differ")
    return rows


def encode_line(engine,row):
    role=row["role"]
    identity="am_adam" if role=="talkback" else "am_michael"
    text=row["voice"].replace("2:06 AM","Two oh six A.M.")
    sound,rate=synthesize(engine,text,identity,1.08)
    if role=="talkback":
        remote=sosfilt(butter(2,[300,2900],fs=rate,btype="bandpass",output="sos"),sound)
        sound=.68*remote+.37*sound
    if role=="booth":
        lead=.08
    else:
        lead=.16 if role=="talkback" else .075
    limit=(row["stop"]-row["first"])/FPS-.055-lead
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
    digits={"six":"6","one":"1"}
    for a,b,raw in cues:
        if raw=="Keep recording, or erase it?":
            continue
        text=re.sub(r"\b(six|one)\b",lambda m:digits[m[1].lower()],raw,flags=re.I)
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
        dialogue(50.2,52.5,"Card",r"{\move(540,743,540,819,0,2300)\1c&H003BC3F6&}A  KEEP RECORDING"),
        dialogue(50.2,52.5,"Card",r"{\move(540,886,540,970,0,2300)\1c&H00E0EBF8&}B  ERASE THE TAKE"),
    ]
    (HERE/"subtitulos.ass").write_text(HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build=args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    frames=rows[-1]["stop"]
    events=[dict(type=SYNONYMS.get(kind,kind),frame=r["first"]+at,gain=gain,pan=pan,surface="tile",
                 acoustic="passage" if r["role"] in {"glass","empty_control","reflection"} else "near")
            for r in rows for kind,at,gain,pan in CUES[r["role"]]]
    data=dict(id="orynax-the-next-breath-en",view="pov",fps=FPS,frames=frames,events=events,musicDuckRatio=2.9,
              sections=[{"from":0,"to":frames,"ambience":"room","ambientGain":.24}],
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
    render_soundscape(data,build/"foley.wav")
    control=add_pattern(rows,build/"foley.wav")
    (HERE/"respiracion.json").write_text(json.dumps(control,indent=2)+"\n")
    score(build/"score.wav",frames/FPS,control)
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
