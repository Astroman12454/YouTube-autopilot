"""Shared cue clock for the sensor lights, the microphone and the final cut."""
from itertools import accumulate

EPISODE_ID="orynax-level-b2"
SCENARIO="level-b2"


def schedule(plan,view):
    lengths=[line["frames"] for line in plan.get("lines",())]
    if plan.get("id")!=EPISODE_ID or view!="pov" or len(lengths)!=4:
        raise ValueError("Level B2 needs four measured lines in first person")
    if any(type(n) is not int or not 65<=n<=750 for n in lengths):
        raise ValueError("Invalid Level B2 narration timing")
    bounds=list(accumulate(lengths,initial=0))
    return [("continuous",0,bounds[-1],0)],bounds


def marks(bounds):
    def at(line,u):
        return bounds[line]+round((bounds[line+1]-bounds[line]-1)*u)

    end=bounds[-1]
    hush=max(at(3,.57),end-82)
    reveal=max(hush+max(8,(end-hush)//2),end-38)
    return dict(hook=0, stop=at(0,.35), ring=at(0,.61), far=bounds[1]+13, far_flicker=at(1,.58),
                first_step=at(1,.76), mid=bounds[2]+12, second_step=at(2,.52),
                near=bounds[3]+16, last_step=at(3,.35), hush=hush, reveal=reveal,
                strike=max(reveal+2,end-16), cut=end-6, steps=[at(0,.08),at(0,.19),at(0,.29)])


def audio_timeline(shots,bounds,view):
    c=marks(bounds)
    events=[]
    hush=c["hush"]
    def hit(effect,name,gain,pan=0.,space="near",frames=None,**extra):
        e=dict(type=effect,frame=c[name],gain=gain,pan=pan,acoustic=space,**extra)
        if frames is not None:
            e["durationFrames"]=frames
        events.append(e)

    hit("switch","hook",.71,.14,"distant")
    hit("metal_clink","ring",.46,-.37,"distant")
    hit("fixture_buzz","far",.52,.24,"distant")
    hit("switch","far_flicker",.38,.22,"distant")
    hit("step","first_step",.64,.33,"distant",surface="concrete")
    hit("fixture_buzz","mid",.53,-.11,"passage")
    hit("step","second_step",.73,.27,"passage",surface="concrete")
    hit("fixture_buzz","near",.62,.21,"passage")
    if c["last_step"]<hush-22:
        hit("step","last_step",.72,.35,"passage",frames=14,surface="concrete")
    for i,frame in enumerate(c["steps"]):
        events.append(dict(type="step",frame=frame,gain=.46,acoustic="footwell",pan=(-1)**i*.14,surface="concrete"))
    for frame,gain,pan,space,seconds,effort in (
        (c["stop"]+10,.36,-.09,"near",.61,.25),
        (c["far"]+41,.66,.28,"distant",.68,.37),
        (c["mid"]+34,1.08,.43,"passage",.78,.53),
        (hush-43,1.77,.77,"near",.90,.73),
    ):
        if frame+round(seconds*30)<hush:
            events.append(dict(type="listener_breath",frame=frame,gain=gain,acoustic=space,pan=pan,
                               durationFrames=round(seconds*30),performance={"seconds":seconds,"effort":effort}))
    hit("signal_break","strike",.87,.44,"near",frames=10)
    hit("switch","cut",.67,.17,"near",frames=6)
    return dict(id=EPISODE_ID,view=view,fps=30,frames=bounds[-1],events=sorted(events,key=lambda e:e["frame"]),
        musicDuckRatio=1.65,
        masterSilence=[{"from":hush,"to":c["reveal"]}],
        sections=[
            {"from":0,"to":hush,"ambience":"night","ambientGain":.42,"surface":"concrete"},
            {"from":hush,"to":bounds[-1],"ambience":"silence","ambientGain":0.,"surface":"concrete"},
        ],score=[
            {"from":0,"to":hush,"kind":"approach","energy":.51},
            {"from":c["strike"],"to":c["cut"],"kind":"sting","energy":.55},
        ])
