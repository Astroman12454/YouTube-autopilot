"""Lock camera beats, voice, subtitles and the original underpass score."""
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

from video_engine.illustrated2d.horror_mix import mix_horror
from score import score
from video_engine.illustrated2d.soundscape import render_soundscape
from video_engine.render3d.blender.local_voice import synthesize

HERE = Path(__file__).resolve().parent
FPS,RATE=30,48000
SHOTS=("rise_hook","notice","fork","east_tile","puddle","umbrella","push_cone","fall",
       "choose_west","rail","umbrella_repeat","west_tile","drain","road","lights_out",
       "rise_repeat","landing","shadow","rail_choice","choice")
STARTS=tuple(range(0,1501,75))
CUES={
 "rise_hook":[("tap",10,.64,-.10),("tap",30,.66,0),("tap",50,.72,.10)],
 "notice":[("fixture_buzz",12,.38,-.2)],
 "fork":[("stair_step",9,.39,-.1),("stair_step",39,.32,.13)],
 "east_tile":[("switch",36,.50,.1)],
 "puddle":[("water_drip",9,.60,-.1),("water_drip",33,.48,.13)],
 "umbrella":[("cloth",11,.58,.21),("cloth",45,.47,.3)],
 "push_cone":[("stair_step",12,.43,-.14),("tap",40,.62,.22)],
 "fall":[("tap",12,.59,.22),("tap",31,.71,.12),("tap",51,.71,-.05)],
 "choose_west":[("switch",9,.56,-.11),("stair_step",40,.35,-.1)],
 "rail":[("stair_step",14,.68,-.1),("stair_step",42,.62,.12)],
 "umbrella_repeat":[("cloth",11,.58,.21),("cloth",45,.47,.3)],
 "west_tile":[("fixture_buzz",9,.40,-.20)],
 "drain":[("water_drip",13,.64,-.22),("water_drip",47,.48,.21)],
 "road":[("vehicle_pass",28,.56,.27)],
 "lights_out":[("switch",15,.52,-.1),("tap",58,.41,.13)],
 "rise_repeat":[("tap",10,.64,-.10),("tap",30,.66,0),("tap",50,.72,.10)],
 "landing":[("tap",16,.55,.27),("stair_step",32,.60,-.18)],
 "shadow":[("stair_step",34,.78,-.34)],
 "rail_choice":[("tension_hit",50,.66,.28)],
 "choice":[("tap",71,.80,0)],
}
SYNONYMS={"stair_step":"step","water_drip":"rain_drop","vehicle_pass":"train_roll"}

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
    sound,rate=synthesize(engine,row["voice"],"am_michael",1.08)
    lead=.085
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
    digits={"eleven":"11","two":"2","one":"1"}
    for a,b,raw in cues:
        if raw=="What do you do?":
            continue
        text=re.sub(r"\b(eleven|two|one)\b",lambda m:digits[m[1].lower()],raw,flags=re.I)
        # Keep a replaceable token such as a room label on the same line.
        words=text.split()
        if font.getlength(text)>860:
            options=[(" ".join(words[:i])," ".join(words[i:])) for i in range(1,len(words))
                     if not (words[i-1].lower() in {"room","the","a","to","your","from"})]
            left,right=min(options,key=lambda pair:max(map(font.getlength,pair)))
            text=left+r"\N"+right
        lines.append(dialogue(a,b,"Captions",r"{\pos(540,1286)}"+text))
    lines += [
        dialogue(47.5,50,"Card",r"{\move(540,544,540,652,0,2500)\1c&H004453E6&}WHAT DO YOU DO?"),
        dialogue(47.7,50,"Card",r"{\move(540,743,540,819,0,2300)\1c&H003BC3F6&}A  FOLLOW THE ARROW"),
        dialogue(47.7,50,"Card",r"{\move(540,886,540,970,0,2300)\1c&H00E0EBF8&}B  CLIMB THE RAIL"),
    ]
    (HERE/"subtitulos.ass").write_text(HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build=args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    frames=rows[-1]["stop"]
    events=[dict(type=SYNONYMS.get(kind,kind),frame=r["first"]+at,gain=gain,pan=pan,surface="tile",
                 acoustic="passage" if r["role"] in {"fork","rail","fall","rise_repeat","lights_out"} else "near")
            for r in rows for kind,at,gain,pan in CUES[r["role"]]]
    data=dict(id="orynax-the-other-exit-en",view="pov",fps=FPS,frames=frames,events=events,musicDuckRatio=2.9,
              sections=[{"from":0,"to":frames,"ambience":"rain","ambientGain":.33}],
              score=[{"from":0,"to":frames,"kind":"pressure","energy":.66,
                      "swells":[{"frame":x*FPS,"width":44} for x in (3,15,28,37,46)]}])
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
    score(build/"score.wav",frames/FPS)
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
