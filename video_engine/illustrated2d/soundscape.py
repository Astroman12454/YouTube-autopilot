"""Original procedural stereo soundscape; no external samples or paid API."""
import math
import random
import wave
from array import array
from pathlib import Path
from functools import lru_cache
import hashlib
import sys

from .listener_voice import close_breath, sob_below

RATE = 48000
SOUNDS = {"ring":(.66,720), "lift_chime":(.59,659.25), "lift":(.12,180), "paper":(.28,850),
          "pen":(.12,1100), "knock":(.19,155), "step":(.22,95),
          "door":(.48,115), "tap":(.10,520), "cloth":(.20,380),
          "sip":(.28,260), "latch":(.12,630), "page":(.32,1250),
          "keyboard":(.065,1650), "phone_tap":(.065,900), "watch_tick":(.055,1850),
          "zipper":(.42,700), "metal_clink":(.42,1350), "glass_set":(.28,1900),
          "box_set":(.25,100), "seat_creak":(.38,125), "engine_start":(.85,64),
          "brake":(.64,410), "train_roll":(.85,55), "rain_drop":(.15,1100),
          "wind_gust":(.75,80), "breath":(.46,160), "heartbeat":(.78,48),
          "soft_impact":(.19,75), "notification":(.34,950), "switch":(.065,700),
          "drawer_slide":(.5,210), "cabinet_close":(.23,135),
          "tension_hit":(.85,82), "signal_break":(.42,74), "tension_swell":(1.25,155), "room_creak":(.62,145),
          "door_scrape":(.73,390), "pavement_scrape":(.31,260), "wall_tick":(.57,158), "pipe_moan":(1.23,87),
          "fixture_buzz":(.52,116), "distant_cry":(2.66,610),
          "listener_breath":(1.6,0), "listener_gasp":(.73,0)}
AMBIENCE = {"room":(52,.009,.014), "night":(43,.004,.009),
            "tile":(65,.008,.012), "hall":(58,.009,.018),
            "street":(74,.016,.031), "night_street":(61,.009,.021),
            "bus":(89,.023,.023), "market":(67,.012,.028),
            "silence":(0,0,0), "office":(58,.007,.013), "lobby":(62,.011,.021),
            "station":(47,.017,.033), "car":(81,.018,.017), "warehouse":(45,.009,.019),
            "rain":(38,.003,.055), "wind":(32,.005,.036),
            "horror_room":(57,.028,.035), "horror_hall":(51,.034,.041), "horror_study":(61,.027,.03),
            "campus_quiet":(60,.009,.035), "shaft_air":(41,.003,.035),
            "shaft_hushed":(41,.0015,.021)}
def clamp(x, lo=0., hi=1.):
    return min(hi,max(lo,x))

def boot_on_concrete(seed, climbing):
    """A planted boot loads heel first downhill and spreads the toe uphill."""
    rng=random.Random(seed)
    low=mid=0.
    body=rng.uniform(79,97) if climbing else rng.uniform(66,82)
    toe_at=.034 if climbing else .062
    for sample in range(round(RATE*.211)):
        t=sample/RATE
        noise=rng.uniform(-1,1)
        low+=.065*(noise-low)
        mid+=.23*(noise-mid)
        attack=clamp(t/.0035)
        strike=math.sin(math.tau*(body*t-31*t*t))*math.exp(-t*(35 if climbing else 31))
        weight=(.53 if climbing else .78)*strike
        sole=(mid-low)*.78+(noise-mid)*.27
        toe=math.exp(-((t-toe_at)/.024)**2)
        grit=(noise-mid)*math.exp(-t*56)*(.27 if climbing else .36)
        yield attack*(weight+sole*toe*(1.15 if climbing else .83)+grit)*.191

def effect(name, seed, surface="wood", *, performance=None):
    seconds,freq=SOUNDS[name]
    voice=performance or {}
    if name=="step" and voice.get("style")=="boot":
        yield from boot_on_concrete(seed,voice.get("climb",False))
        return
    if name in {"listener_breath","listener_gasp"}:
        yield from close_breath(RATE,clamp(voice.get("seconds",seconds),.15,3.2),
                                clamp(voice.get("effort",.45)),seed,gasp=name=="listener_gasp")
        return
    if name=="distant_cry" and voice.get("style")=="sob":
        yield from sob_below(RATE,seed)
        return
    if name == "distant_cry":
        # An offscreen voice and its stairwell reflections. Gain/distance belong to the event.
        total = round(seconds * RATE)
        samples = array("f", [0.0]) * total
        for at, length, pitch in ((.07, .54, freq), (.82, .35, freq - 76), (1.32, .61, freq - 16)):
            phase = 0.0
            for i in range(round(length * RATE)):
                elapsed = i / RATE
                u = elapsed / length
                phase += math.tau * (pitch + 90 * math.sin(math.pi * u) - 117 * u
                                     + 13 * math.sin(elapsed * 42)) / RATE
                env = math.sin(math.pi * u) ** 1.6
                signal = (math.sin(phase) + .18 * math.sin(2 * phase)
                          + .08 * math.sin(3 * phase)) * env
                for delay, gain in ((0, .10), (.092, .041), (.19, .024), (.321, .011), (.51, .007)):
                    j = round((at + delay) * RATE) + i
                    if j < total:
                        samples[j] += signal * gain
        yield from samples
        return
    n=round(seconds*RATE)
    rng=random.Random(seed)
    slow=0.
    for j in range(n):
        t=j/RATE; u=j/n
        white=rng.uniform(-1,1)
        slow=.91*slow+.09*white
        high=white-slow
        attack=clamp(t/.004)
        env=attack*(1-u)**2
        if name=="signal_break":
            envelope=min(1.,t/.006)*math.exp(-t*15.)
            transient=math.exp(-t*49.)*(.25*high+.18*slow)
            thud=.25*math.sin(math.tau*(freq*t-30*t*t))
            yield (thud+transient)*envelope
        elif name=="tension_hit":
            tone=math.sin(math.tau*(freq*t-18*t*t))+.35*math.sin(math.tau*freq*2.17*t)
            yield (tone*.66+slow*.4)*min(1.,t/.018)*math.exp(-t*5.5)*.17
        elif name=="tension_swell":
            tone=math.sin(math.tau*(freq*t+30*t*t))*.19+slow*.8
            yield tone*math.sin(math.pi*u)**2*.13
        elif name=="room_creak":
            tone=math.sin(math.tau*(freq*t+36*t*t))*.35+slow*.6
            yield tone*math.sin(math.pi*u)**2*.11
        elif name=="pavement_scrape":
            skid=math.exp(-((t-.094)/.062)**2)
            grit=.53*high+.47*slow
            rasp=grit*(.72+.28*math.sin(math.tau*41*t)**2)
            yield (.23*rasp*skid+.083*math.sin(math.tau*78*t)*math.exp(-t*39))*attack
        elif name=="door_scrape":
            strokes=sum(math.exp(-((u-at)/width)**2) for at,width in ((.20,.07),(.48,.09),(.77,.08)))
            grain=.67+.33*math.sin(math.tau*(t*24+t*t*18))
            yield (high*.38+slow*.55+.065*math.sin(math.tau*(freq*t-78*t*t)))*strokes*grain*.085
        elif name=="wall_tick":
            hits=sum(math.exp(-max(0,t-b)*62)*clamp((t-b)/.004) for b in (.022,.19,.35) if t>b)
            yield (slow*.52+math.sin(math.tau*freq*t)*.43)*hits*.076
        elif name=="pipe_moan":
            fundamental=math.tau*(freq*t+6*math.sin(t*2))
            tone=math.sin(fundamental)*.55+math.sin(fundamental*1.51)*.22
            yield (tone+slow*.27)*math.sin(math.pi*u)**3*.075
        elif name=="fixture_buzz":
            tone=math.sin(math.tau*freq*t)*.5+math.sin(math.tau*freq*2*t)*.31
            tremor=.38+.62*(.5+.5*math.sin(math.tau*(t*13+t*t*7)))
            yield (tone+high*.18)*tremor*math.sin(math.pi*u)**2*.072
        elif name=="lift_chime":
            bell=math.sin(math.tau*freq*t)+.25*math.sin(math.tau*freq*2.01*t)
            relay=math.sin(math.tau*freq*3.03*t)*.13*math.exp(-t*38)
            yield (.117*bell+relay)*min(1.,t/.014)*math.exp(-t*11)
        elif name=="ring":
            gate=1. if t<.24 or .34<t<.58 else 0.
            tone=(math.sin(math.tau*freq*t)+.42*math.sin(math.tau*freq*1.33*t))*.65
            yield tone*gate*min(1.,t/.014)*min(1.,(seconds-t)/.025)*.12
        elif name=="step":
            f=freq*({"tile":1.4,"pavement":.9,"carpet":.72,"gravel":1.12,"grass":.68,"metal":1.65,"concrete":1.08,"stairs":1.13,"glass":1.5,"fabric":.65}.get(surface,1.))
            heel=math.sin(math.tau*f*t)*math.exp(-t*37)
            toe=math.exp(-abs(t-.075)*39)*(slow*.9+high*.18)
            texture={"gravel":.65,"grass":.37,"carpet":.13,"fabric":.1,"metal":.25}.get(surface,.2)
            gain={"carpet":.46,"grass":.65,"fabric":.4,"metal":1.1}.get(surface,1.)
            yield (heel*.58+toe+high*texture*math.exp(-t*23))*attack*.16*gain
        elif name in ("keyboard","phone_tap","watch_tick","switch"):
            click=(high*.65+math.sin(math.tau*freq*t)*.35)*math.exp(-t*(95 if name=="keyboard" else 70))
            yield click*attack*.10
        elif name in ("metal_clink","glass_set","notification"):
            ratios=(1,2.76,4.08) if name=="metal_clink" else (1,2.12,3.41) if name=="glass_set" else (1,1.5,2)
            tone=sum(math.sin(math.tau*freq*r*t)*math.exp(-t*(9+i*7))/(i+1) for i,r in enumerate(ratios))
            yield (tone*.65+high*.09)*attack*(1-u)*.10
        elif name in ("box_set","soft_impact","cabinet_close"):
            yield (math.sin(math.tau*freq*t)*math.exp(-t*31)*.75+slow*.45+high*.1)*env*.16
        elif name in ("zipper","drawer_slide","seat_creak","brake"):
            motion=math.sin(math.pi*u)**2; pulse=.5+.5*math.sin(math.tau*(32 if name=="zipper" else 9)*t)**2
            yield (slow*.65+high*.29+math.sin(math.tau*(freq*t+45*t*t))*.22)*motion*pulse*.13
        elif name in ("engine_start","train_roll"):
            hz=freq*(.65+.45*u);tone=math.sin(math.tau*hz*t)+.28*math.sin(math.tau*hz*2*t)
            yield (tone*.55+slow*.65)*math.sin(math.pi*u)**2*.13
        elif name in ("wind_gust","breath","rain_drop"):
            yield (slow*.8+high*(.65 if name=="rain_drop" else .12))*math.sin(math.pi*u)**2*.12
        elif name=="heartbeat":
            pulse=math.exp(-abs(t-.06)*42)+.62*math.exp(-abs(t-.24)*44)
            yield math.sin(math.tau*freq*t)*pulse*.13
        elif name in ("knock","tap","latch"):
            body=math.sin(math.tau*freq*t)*math.exp(-t*27)
            yield (body*.75+high*.24*math.exp(-t*65))*attack*.17
        elif name in ("paper","page","cloth","pen"):
            texture=(.65*high+.35*slow)*(0.5+0.5*math.sin(math.tau*(14 if name=="pen" else 8)*t)**2)
            yield texture*env*(.11 if name=="cloth" else .15)
        elif name=="door":
            creak=math.sin(math.tau*(freq*t+90*t*t))*.28
            yield (creak+slow*.8)*math.sin(math.pi*u)**2*.16
        elif name=="sip":
            yield (slow*.8+high*.12)*math.sin(math.pi*u)**2*.12
        else:
            yield (slow*.8+math.sin(math.tau*freq*t)*.25)*env*.13

@lru_cache(maxsize=128)
def load_recording(path):
    """Read a local, authorized PCM sample, normalize to mono and resample to RATE."""
    try:
        with wave.open(str(path), "rb") as src:
            channels, width, rate = src.getnchannels(), src.getsampwidth(), src.getframerate()
            count = src.getnframes()
            if channels not in (1, 2) or width != 2 or not 8000 <= rate <= 192000 or not 0 < count <= rate * 8:
                return None
            raw = array("h")
            raw.frombytes(src.readframes(count))
        if sys.byteorder != "little":
            raw.byteswap()
        mono = [sum(raw[i:i+channels])/(32768*channels) for i in range(0, len(raw), channels)]
        if not mono or max(map(abs, mono)) < .001:
            return None
        peak = max(map(abs, mono))
        gain = min(2., .18/peak)
        n = max(1, round(len(mono)*RATE/rate))
        out = []
        fade = max(1, min(round(.008*RATE), n//2))
        for j in range(n):
            p = min(len(mono)-1, j*rate/RATE)
            k = int(p)
            u = p-k
            value = mono[k]*(1-u) + mono[min(k+1,len(mono)-1)]*u
            envelope = min(1., j/fade, (n-1-j)/fade)
            out.append(value*gain*envelope)
        return tuple(out)
    except (OSError, EOFError, wave.Error, ValueError):
        return None

def recorded_effect(library, name, surface, seed):
    if library is None or name not in SOUNDS:
        return None
    root = Path(library).resolve()
    if not root.is_dir():
        return None
    # Only recognized event and surface names select files; no remote fetches.
    candidates = [root / name]
    if surface in ("wood","tile","pavement","carpet","gravel","grass","metal","concrete","stairs","glass","fabric"):
        candidates.insert(0, root / name / surface)
    for folder in candidates:
        paths = sorted(p for p in folder.glob("*.wav") if p.is_file() and p.resolve().is_relative_to(root))
        if not paths:
            continue
        digest = hashlib.sha256(str(seed).encode()).digest()
        offset = int.from_bytes(digest[:4],"little") % len(paths)
        for p in paths[offset:] + paths[:offset]:
            sample = load_recording(str(p.resolve()))
            if sample is not None:
                return sample
    return None

def ambience_runs(sections):
    """Keep the room tone continuous through music-only or effect-only edits."""
    runs = []
    for section in sections:
        prev = runs[-1] if runs else None
        if (prev and prev["to"] == section["from"]
                and prev["ambience"] == section["ambience"]
                and prev["ambientGain"] == section["ambientGain"]):
            prev["to"] = section["to"]
        else:
            runs.append(dict(section))
    return runs

def event_sample_limit(event, fps, remaining):
    """An optional authored stop prevents a sustained effect masking its next action."""
    frames = event.get("durationFrames")
    if isinstance(frames, (int, float)) and not isinstance(frames, bool) and math.isfinite(frames) and frames > 0:
        return min(remaining, max(1, round(frames * RATE / fps)))
    return remaining

# Reflection times approximate rooms, not camera cuts. A near breath stays mostly dry.
ACOUSTICS = {
    "near": (.82, ()),
    "footwell": (.64, ((.044,.19,-.22),(.103,.095,.34),(.162,.042,-.18))),
    "passage": (.54, ((.038,.18,-.32),(.087,.08,.38))),
    "shaft": (.37, ((.056,.23,-.45),(.121,.13,.47),(.197,.075,-.28))),
    "distant": (.17, ((.076,.20,-.26),(.163,.10,.23),(.285,.055,-.18))),
}


def mix_spatial(pcm, samples, start, limit, gain, pan, profile):
    lowpass, reflections=ACOUSTICS[profile]
    # Interaural time difference, bounded to the travel time across a human head.
    right_delay=round(max(0, -pan)*.00062*RATE)
    left_delay=round(max(0, pan)*.00062*RATE)
    attenuate=.83 if profile=="distant" else 1.0
    left=math.sqrt((1-pan)/2)*gain*attenuate
    right=math.sqrt((1+pan)/2)*gain*attenuate
    taps=[(0,left,right,left_delay,right_delay)]
    for seconds,level,side in reflections:
        reflection_pan=clamp(pan*.6+side,-1,1)
        taps.append((round(seconds*RATE),math.sqrt((1-reflection_pan)/2)*gain*level,
                     math.sqrt((1+reflection_pan)/2)*gain*level,0,0))
    low=0.0
    filtered=array("f")
    for j,v in enumerate(samples):
        if j>=limit:
            break
        low+=lowpass*(v-low)
        filtered.append(low)
    fade=max(1,min(round(.012*RATE),limit//2))
    for delay,l,r,dl,dr in taps:
        for channel, extra, level in ((0,dl,l),(1,dr,r)):
            offset=delay+extra
            length=min(len(filtered),limit-offset)
            for j in range(length):
                envelope=min(1.,(limit-1-offset-j)/fade)
                pcm[2*(start+offset+j)+channel]+=filtered[j]*level*envelope


def render_soundscape(data, destination, library=None):
    fps=data["fps"]; n=round(data["frames"]/fps*RATE)
    pcm=array("f",[0.])*(2*n)
    for index,section in enumerate(ambience_runs(data.get("sections",[]))):
        kind=section["ambience"]
        hz,hum,noise=AMBIENCE[kind]
        if kind=="silence" or section["ambientGain"]==0:continue
        start=max(0,round(section["from"]/fps*RATE))
        stop=min(n,round(section["to"]/fps*RATE))
        rng=random.Random(1000+index); left=right=0.
        fade=max(1,min(round(.16*RATE),(stop-start)//2))
        for j in range(start,stop):
            t=j/RATE
            left=.992*left+.008*rng.uniform(-1,1)
            right=.992*right+.008*rng.uniform(-1,1)
            a=min(1.,(j-start)/fade,(stop-1-j)/fade)*section["ambientGain"]
            low=hum*(math.sin(math.tau*hz*t)*.55+math.sin(math.tau*hz*2.013*t)*.25)
            if kind in {"shaft_air","shaft_hushed","campus_quiet"}:
                current=.74+.15*math.sin(t*.52)+.11*math.sin(t*1.37+.6)
                if kind=="campus_quiet":
                    low+=hum*.12*math.sin(math.tau*120*t+.055*math.sin(t*2))
                left_noise=left*current
                right_noise=right*(current+.07*math.sin(t*2.21))
            else:
                left_noise,right_noise=left,right
            if kind.startswith("horror_"):
                low+=hum*.30*math.sin(math.tau*(hz*1.07*t+.07*math.sin(.6*t)))
                low+=hum*.14*math.sin(math.tau*hz*3.1*t)*(.5+.5*math.sin(.4*t))
            pcm[2*j]+=a*(low+noise*left_noise*5)
            pcm[2*j+1]+=a*(low+noise*right_noise*5)
    recorded=0; synthesized=0
    for index,event in enumerate(data["events"]):
        start=round(event["frame"]/fps*RATE)
        if start<0 or start>=n:continue
        pan=clamp(event.get("pan",0),-1,1); gain=event.get("gain",1)
        left=math.sqrt((1-pan)/2)*gain; right=math.sqrt((1+pan)/2)*gain
        seed=event["frame"]*997+index
        surface=event.get("surface","wood")
        recording=recorded_effect(library,event["type"],surface,seed)
        if recording is not None:
            recorded+=1
            samples=recording
        else:
            synthesized+=1
            samples=effect(event["type"],seed,surface,performance=event.get("performance"))
        limit=event_sample_limit(event,fps,n-start)
        if event.get("acoustic") in ACOUSTICS:
            mix_spatial(pcm,samples,start,limit,gain,pan,event["acoustic"])
            continue
        fade=max(1,min(round(.012*RATE),limit//2))
        for j,v in enumerate(samples):
            if j>=limit:break
            envelope=min(1.,(limit-1-j)/fade)
            pcm[2*(start+j)]+=left*v*envelope; pcm[2*(start+j)+1]+=right*v*envelope
    peak=max((abs(v) for v in pcm),default=0)
    scale=min(1.,.65/max(peak,1e-9))
    out=array("h",(round(clamp(x*scale,-1,1)*32767) for x in pcm))
    with wave.open(str(destination),"wb") as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(out.tobytes())
    return {"peak_before_limit":peak,"gain":scale,"samples":n,"recorded_events":recorded,"synthesized_events":synthesized}

def music_expression(data):
    sections=data.get("sections",[])
    if not sections:return "1"
    fps=data["fps"]; prev=sections[0]["musicGain"]; terms=[str(prev)]
    for section in sections[1:]:
        gain=section["musicGain"]; delta=gain-prev
        if abs(delta)>1e-9:
            start=section["from"]/fps
            width=min(section.get("musicRampFrames", .25*fps),(section["to"]-section["from"]))/fps
            terms.append(f"({delta:.6f})*clip((t-{start:.6f})/{max(.001,width):.6f},0,1)")
        prev=gain
    return "+".join(terms)
