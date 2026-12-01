"""One continuous theatre shot with a musical bed and contact-driven sound."""
from itertools import accumulate

EPISODE_ID="orynax-row-seven"
SCENARIO="row-seven"


def schedule(plan,view):
    lengths=[line["frames"] for line in plan.get("lines",())]
    if plan.get("id")!=EPISODE_ID or view!="pov" or len(lengths)!=5:
        raise ValueError("Row Seven needs five measured narration lines and POV")
    if any(type(n) is not int or not 48<=n<=750 for n in lengths):
        raise ValueError("Invalid measured voice timing for the cinema")
    bounds=list(accumulate(lengths,initial=0))
    return [("continuous",0,bounds[-1],0)],bounds


def marks(bounds):
    def at(line,u):
        return bounds[line]+round((bounds[line+1]-bounds[line]-1)*u)

    return dict(light=at(0,.43),stop=at(1,.26), walk_start=at(0,.36),
                shadow_start=at(1,.39),shadow_stop=at(2,.68), seat=at(3,.39),
                pan=at(3,.67),reveal=at(4,.51),turn=at(4,.77),
                steps=[at(0,.40),at(0,.52),at(0,.65),at(0,.78),at(0,.91),at(1,.09),at(1,.20)],
                other=[at(1,.46),at(1,.66),at(1,.86),at(2,.12),at(2,.33),at(2,.52)])


def audio_timeline(shots,bounds,view):
    m=marks(bounds)
    events=[
        dict(type="switch",frame=m["light"],gain=.62,acoustic="distant",pan=-.16),
        dict(type="fixture_buzz",frame=m["light"]+4,gain=.46,acoustic="passage",pan=-.19),
        dict(type="listener_breath",frame=m["stop"]+3,gain=.51,acoustic="near",pan=.03,
             performance={"seconds":.76,"effort":.43}),
        dict(type="seat_creak",frame=m["seat"],gain=.77,acoustic="near",pan=.63,surface="fabric"),
        dict(type="cloth",frame=m["seat"]+5,gain=.51,acoustic="near",pan=.54,surface="fabric"),
        dict(type="listener_breath",frame=m["pan"]+8,gain=.70,acoustic="near",pan=.16,
             performance={"seconds":.81,"effort":.62}),
        dict(type="listener_breath",frame=m["turn"],gain=.81,acoustic="near",pan=.47,
             performance={"seconds":.86,"effort":.73}),
    ]
    for i,frame in enumerate(m["steps"]):
        events.append(dict(type="step",frame=frame,gain=.66,pan=(-1)**i*.14,acoustic="footwell",surface="carpet"))
    for i,frame in enumerate(m["other"]):
        events.append(dict(type="step",frame=frame,gain=.44+i*.035,pan=-.37+i*.15,
                           acoustic="passage",surface="wood"))
    return dict(id=EPISODE_ID,view=view,fps=30,frames=bounds[-1],events=sorted(events,key=lambda e:e["frame"]),musicDuckRatio=1.55,
        sections=[{"from":0,"to":bounds[-1],"ambience":"hall","ambientGain":.24,"surface":"carpet"}],
        score=[{"from":0,"to":bounds[-1],"kind":"after_hours","energy":.59,
                "swells":[{"frame":m["light"],"width":38},{"frame":m["shadow_stop"],"width":67},
                          {"frame":m["seat"],"width":57},{"frame":m["turn"],"width":48}]}])
