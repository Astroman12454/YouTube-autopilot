"""Prepare and check the locked narration, Foley and score before Blender starts."""
import argparse
import json
from pathlib import Path
import re
import subprocess

from PIL import ImageFont
import numpy as np
from kokoro_onnx import Kokoro
from onnxruntime import InferenceSession, SessionOptions
from scipy.io.wavfile import read, write
from scipy.signal import butter, resample_poly, sosfilt

from video_engine.illustrated2d.horror_mix import mix_horror
from video_engine.illustrated2d.horror_score import render_score
from video_engine.illustrated2d.soundscape import render_soundscape
from video_engine.render3d.blender.local_voice import synthesize

HERE = Path(__file__).resolve().parent
FPS = 30
RATE = 48000
SHOTS = ("ringing_phone", "cut_cable", "pool_overview", "key_handover", "whistle_on_desk",
         "security_feed", "shaking_ladder", "lane_4", "lane_3", "empty_chair", "lane_2", "lane_1",
         "water_at_gate", "maya_message", "empty_pool_photo", "gate_latch", "speaker", "key_in_hand",
         "whistle_return", "hand_over_gate", "choice")
CUES = {
    "ringing_phone": [("ring", 0, .63, -.14), ("ring", 30, .51, -.13)],
    "cut_cable": [("ring", 4, .31, -.32)],
    "pool_overview": [("fixture_buzz", 7, .31, .12)],
    "key_handover": [("metal_clink", 21, .53, -.16)],
    "whistle_on_desk": [("cloth", 22, .45, -.22)],
    "security_feed": [("phone_tap", 7, .37, .1)],
    "shaking_ladder": [("metal_clink", 12, .31, .21)],
    "empty_chair": [("seat_creak", 20, .43, -.31)],
    "water_at_gate": [("listener_breath", 36, .44, .09)],
    "maya_message": [("notification", 8, .50, .03)],
    "gate_latch": [("latch", 17, .70, .29), ("door_scrape", 20, .49, .19)],
    "speaker": [("switch", 5, .47, .28)],
    "key_in_hand": [("metal_clink", 26, .25, .16)],
    "whistle_return": [("ring", 31, .32, -.3)],
    "hand_over_gate": [("tension_hit", 10, .82, .13), ("metal_clink", 24, .45, .19)],
    "choice": [("ring", 58, .48, -.10)],
}
SPLASHES = {"shaking_ladder": (15, .12, .22), "lane_4": (22, .19, -.44), "lane_3": (22, .22, -.26),
            "lane_2": (22, .24, .05), "lane_1": (22, .28, .34), "water_at_gate": (16, .15, .19)}
ASS_HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Captions,DejaVu Sans,68,&H00FFFFFF,&H00FFFFFF,&H00121010,&H80100B05,-1,0,0,0,100,100,0,0,1,7,2,5,85,85,0,1
Style: Display,DejaVu Sans Mono,53,&H00DBECFD,&H00FFFFFF,&H0030241B,&H0014100E,-1,0,0,0,100,100,2,0,1,2,0,5,0,0,0,1
Style: Choice,DejaVu Sans,63,&H00FFFFFF,&H00FFFFFF,&H00040A10,&H00040A10,-1,0,0,0,100,100,0,0,1,4,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def script():
    rows = []
    for line in (HERE/"guion.md").read_text().splitlines():
        if not re.match(r"^\| \d+ \|", line):
            continue
        number, at, visual, voice, foley = [p.strip() for p in line.strip("|").split("|")]
        i = len(rows)
        assert int(number) == i+1 and float(at.replace(",", ".")) == i*2.5
        rows.append(dict(role=SHOTS[i], first=i*75, stop=(i+1)*75, visual=visual,
                         voice=voice if voice != "—" else "", foley=foley))
    assert len(rows) == len(SHOTS) and len({s['role'] for s in rows}) >= 12
    return rows


def make_events(rows):
    scenes = []
    for item in rows:
        for kind, at, gain, pan in CUES.get(item["role"], ()):
            scenes.append(dict(type=kind, frame=item["first"]+at, gain=gain, pan=pan, surface="tile"))
    return dict(id="orynax-the-pool-phone-en", view="pov", fps=FPS, frames=rows[-1]["stop"],
                events=scenes, musicDuckRatio=3.0,
                sections=[{"from":0,"to":rows[-1]["stop"],"ambience":"tile","ambientGain":.24}],
                score=[{"from":0,"to":rows[-1]["stop"],"kind":"after_hours","energy":.62,
                        "swells":[{"frame":x*FPS,"width":35} for x in (4,17,28,37,48)]}])


def add_pool_foley(rows, path):
    _, samples = read(path)
    bus = samples.astype(np.float32)/32768
    rng = np.random.default_rng(413)
    for row in rows:
        if row["role"] not in SPLASHES: continue
        frame, gain, pan = SPLASHES[row["role"]]
        local = np.arange(round(.61*RATE))/RATE
        crest = np.exp(-local*18)*np.minimum(1., local*710)
        foam = sosfilt(butter(2,[450,4900],fs=RATE,btype="bandpass",output="sos"),rng.standard_normal(len(local)))
        drop = np.sin(np.pi*2*(412*local-170*local*local))*np.exp(-local*34)
        reflection = np.r_[np.zeros(1120),foam[:-1120]*crest[:-1120]]
        wave = gain*(.61*foam*crest+.31*drop+.24*reflection)
        first = (row["first"]+frame)*1600
        bus[first:first+len(wave)] += wave[:,None]*np.array([.78-.3*pan,.78+.3*pan])
    speaker=next(row for row in rows if row["role"]=="speaker")
    t=np.arange(round(.34*RATE))/RATE
    phase=2*np.pi*(1225*t+57*t*t)
    breath=np.minimum(1,t*30)*np.minimum(1,(.34-t)*12)
    whistle=.07*breath*(np.sin(phase)+.12*np.sin(phase*2.013))
    first=(speaker["first"]+61)*1600
    bus[first:first+len(whistle)]+=whistle[:,None]*np.array([.61,1.0])
    write(path,RATE,(bus.clip(-.95,.95)*32767).astype("<i2"))


def encode_line(engine, row):
    voice = "af_sarah" if row["role"] in ("cut_cable","speaker") else "am_michael"
    s, rate = synthesize(engine, row["voice"], voice, 1.06)
    lead = .08
    if row["role"] == "speaker":
        lead=.22
        radio=sosfilt(butter(2,[270,3200],fs=rate,btype="bandpass",output="sos"),s)
        s=.71*radio+.41*s
    speed = max(1., len(s)/rate/(2.39-lead))
    if speed > 1.31: raise ValueError(f'Trim narration for {row["role"]} ({speed:.2f}×)')
    signal = subprocess.check_output(["ffmpeg","-v","error","-f","f32le","-ar",str(rate),"-ac","1","-i","pipe:0",
        "-af",f"atempo={speed:.6f},aresample={RATE}","-f","f32le","pipe:1"],input=np.asarray(s,dtype="<f4").tobytes())
    return np.frombuffer(signal,"<f4"), round(lead*RATE)


def captions(build, cues):
    font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",68)
    def stamp(s):
        c=round(s*100)
        return f"0:{c//6000:02}:{c//100%60:02}.{c%100:02}"
    def ass(a,b,sty,text):
        return f"Dialogue: 1,{stamp(a)},{stamp(b)},{sty},,0,0,0,,{text}"
    lines=[]
    digits={"four":"4","three":"3","two":"2","one":"1"}
    for a,b,raw in cues:
        text=re.sub(r"(lane) (four|three|two|one)",lambda m:m[1]+" "+digits[m[2].lower()],raw,flags=re.IGNORECASE)
        if raw=="Closing shift. Four lanes. One way out.":
            text="Closing shift. 4 lanes. 1 way out."
        if raw=="What do you do?": continue
        words=text.split()
        if font.getlength(text)>860:
            options=[(" ".join(words[:i])," ".join(words[i:])) for i in range(1,len(words))]
            l,r=min(options,key=lambda pair:max(map(font.getlength,pair)))
            text=l+r"\N"+r
        lines.append(ass(a,b,"Captions",r"{\pos(540,1286)}"+text))
    lines += [
        ass(35,37.5,"Display",r"{\pos(540,240)\fs53}MAYA'S PHOTO"),
        ass(50,52.5,"Display",r"{\move(540,550,540,642,0,2500)\fs71\1c&H004453E6&}WHAT DO YOU DO?"),
        ass(50.2,52.5,"Choice",r"{\move(540,755,540,819,0,2300)\1c&H003BC3F6&}A  PICK UP"),
        ass(50.2,52.5,"Choice",r"{\move(540,900,540,968,0,2300)\1c&H00E0EBF8&}B  WALK AWAY"),
    ]
    build.write_text(ASS_HEADER+"\n".join(lines)+"\n")


def prepare(args):
    build = args.output
    build.mkdir(parents=True,exist_ok=True)
    rows=script()
    data=make_events(rows)
    options=SessionOptions()
    options.intra_op_num_threads=2
    options.inter_op_num_threads=1
    engine=Kokoro.from_session(InferenceSession(str(args.model),sess_options=options,providers=["CPUExecutionProvider"]),str(args.voices))
    pcm=np.zeros(data["frames"]*1600,dtype=np.float32)
    subtitles=[]
    for row in rows:
        if not row["voice"]: continue
        sound, lead=encode_line(engine,row)
        at=row["first"]*1600+lead
        if at+len(sound)>row["stop"]*1600:raise ValueError(f'Narration overlaps after {row["role"]}')
        pcm[at:at+len(sound)]=sound
        subtitles.append((at/RATE,(at+len(sound))/RATE,row["voice"]))
    write(build/"voice.wav",RATE,(pcm.clip(-1,1)*32767).astype("<i2"))
    captions(HERE/"subtitulos.ass", subtitles)
    (HERE/"episodio.json").write_text(json.dumps(dict(id=data["id"],fps=FPS,frames=data["frames"],shots=rows),ensure_ascii=False,indent=2)+"\n")
    (HERE/"sonido.json").write_text(json.dumps(data,indent=2)+"\n")
    render_score(data,build/"score.wav")
    render_soundscape(data,build/"foley.wav")
    add_pool_foley(rows,build/"foley.wav")
    mix_horror(None,build/"voice.wav",build/"score.wav",build/"foley.wav",build/"mix.wav",
               timeline_seconds=data["frames"]/FPS,pov=True,music_duck_ratio=3,present_score=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(build/"mix.wav"),
                    "-af","alimiter=limit=0.68:level=false:latency=true","-c:a","aac","-b:a","160k",
                    str(build/"master.m4a")],check=True)
    for stem in ("voice.wav","voice-master.wav","score.wav","foley.wav","mix.wav"):
        (build/stem).unlink()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ("model","voices","output"):parser.add_argument(name,type=Path)
    prepare(parser.parse_args())
