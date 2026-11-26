"""Original procedural stereo soundscape; no external samples or paid API."""
import math
import random
import wave
from array import array

RATE = 48000
SOUNDS = {"ring":(.66,720), "lift":(.12,180), "paper":(.28,850),
          "pen":(.12,1100), "knock":(.19,155), "step":(.22,95),
          "door":(.48,115), "tap":(.10,520), "cloth":(.20,380),
          "sip":(.28,260), "latch":(.12,630), "page":(.32,1250),
          "keyboard":(.065,1650), "phone_tap":(.065,900), "watch_tick":(.055,1850),
          "zipper":(.42,700), "metal_clink":(.42,1350), "glass_set":(.28,1900),
          "box_set":(.25,100), "seat_creak":(.38,125), "engine_start":(.85,64),
          "brake":(.64,410), "train_roll":(.85,55), "rain_drop":(.15,1100),
          "wind_gust":(.75,80), "breath":(.46,160), "heartbeat":(.78,48),
          "soft_impact":(.19,75), "notification":(.34,950), "switch":(.065,700),
          "drawer_slide":(.5,210), "cabinet_close":(.23,135)}
AMBIENCE = {"room":(52,.009,.014), "night":(43,.004,.009),
            "tile":(65,.008,.012), "hall":(58,.009,.018),
            "street":(74,.016,.031), "night_street":(61,.009,.021),
            "bus":(89,.023,.023), "market":(67,.012,.028),
            "silence":(0,0,0), "office":(58,.007,.013), "lobby":(62,.011,.021),
            "station":(47,.017,.033), "car":(81,.018,.017), "warehouse":(45,.009,.019),
            "rain":(38,.003,.055), "wind":(32,.005,.036)}
def clamp(x, lo=0., hi=1.):
    return min(hi,max(lo,x))
def effect(name, seed, surface="wood"):
    seconds,freq=SOUNDS[name]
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
        if name=="ring":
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

def render_soundscape(data, destination):
    fps=data["fps"]; n=round(data["frames"]/fps*RATE)
    pcm=array("f",[0.])*(2*n)
    for index,section in enumerate(data.get("sections",[])):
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
            pcm[2*j]+=a*(low+noise*left*5)
            pcm[2*j+1]+=a*(low+noise*right*5)
    for index,event in enumerate(data["events"]):
        start=round(event["frame"]/fps*RATE)
        if start<0 or start>=n:continue
        pan=clamp(event.get("pan",0),-1,1); gain=event.get("gain",1)
        left=math.sqrt((1-pan)/2)*gain; right=math.sqrt((1+pan)/2)*gain
        for j,v in enumerate(effect(event["type"],event["frame"]*997+index,event.get("surface","wood"))):
            if start+j>=n:break
            pcm[2*(start+j)]+=left*v; pcm[2*(start+j)+1]+=right*v
    peak=max((abs(v) for v in pcm),default=0)
    scale=min(1.,.65/max(peak,1e-9))
    out=array("h",(round(clamp(x*scale,-1,1)*32767) for x in pcm))
    with wave.open(str(destination),"wb") as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(out.tobytes())
    return {"peak_before_limit":peak,"gain":scale,"samples":n}

def music_expression(data):
    sections=data.get("sections",[])
    if not sections:return "1"
    fps=data["fps"]; prev=sections[0]["musicGain"]; terms=[str(prev)]
    for section in sections[1:]:
        gain=section["musicGain"]; delta=gain-prev
        if abs(delta)>1e-9:
            start=section["from"]/fps
            width=min(.25,(section["to"]-section["from"])/fps)
            terms.append(f"({delta:.6f})*clip((t-{start:.6f})/{max(.001,width):.6f},0,1)")
        prev=gain
    return "+".join(terms)
