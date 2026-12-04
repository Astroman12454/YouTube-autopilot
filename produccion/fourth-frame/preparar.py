"""Lock camera beats, voice, subtitles and the original storefront score."""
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

from video_engine.illustrated2d.horror_mix import VOICE_FILTER, mix_graph
from score import score
from video_engine.illustrated2d.soundscape import render_soundscape
from video_engine.render3d.blender.local_voice import synthesize

HERE = Path(__file__).resolve().parent
FPS,RATE=30,48000
SHOTS=("hook","note","shop","fall","lit","shot_two","photo_two","lights_out",
       "sill","shot_three","photo_three","cuff","behind","knuckles","flip",
       "paused","counter","break_pause","choice")
STARTS=tuple(range(0,1426,75))
CUES={
 "hook":[("switch",0,.66,-.06),("drawer_slide",6,.34,.11)],
 "note":[("fixture_buzz",10,.38,-.2)],
 "shop":[("rain_drop",23,.50,-.13)],
 "fall":[("soft_impact",30,.86,.19),("tap",42,.48,.12)],
 "lit":[("fixture_buzz",14,.52,.23)],
 "shot_two":[("switch",12,.68,-.10),("drawer_slide",20,.61,.12)],
 "photo_two":[("paper",12,.50,-.18)],
 "lights_out":[("switch",22,.72,.24),("signal_break",25,.32,.15)],
 "sill":[("paper",14,.34,-.20),("rain_drop",37,.65,.13)],
 "shot_three":[("drawer_slide",17,.73,.11),("cloth",41,.24,-.3)],
 "photo_three":[("paper",16,.51,.10)],
 "cuff":[("cloth",16,.52,-.30)],
 "behind":[("wall_tick",19,.47,.23)],
 "knuckles":[("glass_set",39,.53,.27)],
 "flip":[("paper",21,.72,-.16),("tap",46,.40,.12)],
 "paused":[("soft_impact",9,.52,.24),("rain_drop",32,.57,-.15)],
 "counter":[("drawer_slide",25,.55,.18)],
 "break_pause":[("wind_gust",12,.69,-.20),("glass_set",47,.65,.31),("tension_hit",50,.72,.16)],
 "choice":[("switch",72,.66,-.06)],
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
    digits={"seventeen":"17","two":"2","one":"1"}
    for a,b,raw in cues:
        if raw=="What do you do?":
            continue
        text=re.sub(r"\b(seventeen|two|one)\b",lambda m:digits[m[1].lower()],raw,flags=re.I)
        # Keep a replaceable token such as a room label on the same line.
        words=text.split()
        if font.getlength(text)>860:
            options=[(" ".join(words[:i])," ".join(words[i:])) for i in range(1,len(words))
                     if not (words[i-1].lower() in {"room","the","a","to","your","from"})]
            left,right=min(options,key=lambda pair:max(map(font.getlength,pair)))
            text=left+r"\N"+right
        lines.append(dialogue(a,b,"Captions",r"{\pos(540,1286)}"+text))
    lines += [
        dialogue(45,47.5,"Card",r"{\move(540,544,540,652,0,2500)\1c&H004453E6&}WHAT DO YOU DO?"),
        dialogue(45.2,47.5,"Card",r"{\move(540,743,540,819,0,2300)\1c&H003BC3F6&}A  TAKE ONE MORE"),
        dialogue(45.2,47.5,"Card",r"{\move(540,886,540,970,0,2300)\1c&H00E0EBF8&}B  HOLD IT DOWN"),
    ]
    (HERE/"subtitulos.ass").write_text(HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build=args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    frames=rows[-1]["stop"]
    events=[dict(type=SYNONYMS.get(kind,kind),frame=r["first"]+at,gain=gain,pan=pan,surface="tile",
                 acoustic="passage" if r["role"] in {"fall","lights_out","behind","knuckles"} else "near")
            for r in rows for kind,at,gain,pan in CUES[r["role"]]]
    data=dict(id="orynax-the-fourth-frame-en",view="pov",fps=FPS,frames=frames,events=events,musicDuckRatio=2.9,
              sections=[{"from":0,"to":frames,"ambience":"rain","ambientGain":.33}],
              score=[{"from":0,"to":frames,"kind":"pressure","energy":.66,
                      "swells":[{"frame":x*FPS,"width":44} for x in (3,15,25,37,44)]}])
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
    voice, normalized = build/"voice.wav", build/"voice.flac"
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(voice),
                    "-af",VOICE_FILTER+f",apad,atrim=end_sample={frames*1600}",
                    "-c:a","flac",str(normalized)],check=True)
    voice.unlink()
    score_wav, score_flac = build/"score.wav", build/"score.flac"
    score(score_wav,frames/FPS)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(score_wav),"-c:a","flac",str(score_flac)],check=True)
    score_wav.unlink()
    foley=build/"foley.wav"
    render_soundscape(data,foley)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(normalized),"-i",str(score_flac),"-i",str(foley),
                    "-filter_complex",mix_graph(False,True,2.9,present_score=True),"-map","[a]",
                    "-c:a","aac","-b:a","160k",str(build/"master.m4a")],check=True)
    for path in (normalized,score_flac,foley):
        path.unlink()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ("model","voices","output"):
        parser.add_argument(name,type=Path)
    prepare(parser.parse_args())
