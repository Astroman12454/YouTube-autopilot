"""A short edit of The Second Passenger that lets sound carry the pauses."""
from itertools import accumulate

EPISODE_ID="orynax-the-second-passenger-intense"
SCENARIO="second-passenger-intense"
BEATS=(
    (("seam",.34),("count_two",1.)),
    (("hold",.42),("listen",.76),("tap",1.)),
    (("cover",.21),("drop",.38),("recoil",.58),("open",.80),("sill",1.)),
    (("bolt",.58),("threshold",1.)),
    (("count_one",.56),("closing",1.)),
    (("quiet",.61),("whip",.82),("dark",1.)),
)


def schedule(plan,view):
    lengths=[line["frames"] for line in plan.get("lines",())]
    if plan.get("id")!=EPISODE_ID or view!="pov" or len(lengths)!=len(BEATS):
        raise ValueError("This edit needs its six timed voice fragments")
    if any(type(n) is not int or not 48<=n<=750 for n in lengths):
        raise ValueError("Invalid measured voice timing")
    bounds=list(accumulate(lengths,initial=0))
    return [(role,start,stop,line) for role,(start,stop,line) in ranges(bounds).items()],bounds


def ranges(bounds):
    result={}
    for i,sequence in enumerate(BEATS):
        start=bounds[i]
        for role,u in sequence:
            stop=bounds[i]+round((bounds[i+1]-bounds[i])*u)
            result[role]=(start,stop,i)
            start=stop
    return result


def cue_marks(bounds):
    spans=ranges(bounds)
    def at(role,u):
        start,stop,_=spans[role]
        return start+round((stop-start-1)*u)

    return dict(two=at("count_two",.11), exhale=at("hold",.30), held=at("hold",.73),
                breath=at("listen",.21), tap1=at("tap",.14), tap2=at("cover",.32),
                reveal=at("drop",.12), recoil=at("recoil",.15), open=at("open",.07), sill=at("sill",.08),
                bolt=at("bolt",0.), hallway=at("threshold",.96), one=at("count_one",.20),
                close=at("closing",.10), closed=at("closing",.91), reply=at("quiet",.80),
                final_hit=at("dark",.18), steps=[at("bolt",.11),at("bolt",.34),at("bolt",.57),
                       at("bolt",.81),at("threshold",.22),at("threshold",.55)])


def audio_timeline(shots,bounds,view):
    m=cue_marks(bounds)

    def e(kind,cue,gain,pan=0.,space="near",**more):
        return dict(type=kind,frame=m[cue],gain=gain,pan=pan,acoustic=space,**more)

    events=[
        e("lift_chime","two",.66,.14,"passage"),
        e("listener_breath","exhale",.64,-.10,performance={"seconds":.52,"effort":.43}),
        e("listener_breath","breath",1.0,.76,performance={"seconds":.93,"effort":.70}),
        e("tap","tap1",.74,.23,"passage",surface="metal"),
        e("tap","tap2",.92,.17,"passage",surface="metal"),
        e("fixture_buzz","tap2",.55,.18,"passage"),
        e("pavement_scrape","reveal",.57,.52,"passage",surface="metal"),
        e("listener_gasp","recoil",.69,-.12,performance={"seconds":.59,"effort":.92}),
        e("door","open",.85,.02,"passage"),
        e("latch","sill",.37,.07,"footwell"),
        e("cloth","bolt",.59,-.14),
        e("listener_breath","hallway",.67,-.08,performance={"seconds":.71,"effort":.82}),
        e("lift_chime","one",.43,.07,"passage"),
        e("door","close",.64,.0,"passage"),
        e("latch","closed",.66,0.,"passage"),
        e("listener_breath","reply",1.17,-.87,performance={"seconds":1.02,"effort":.73}),
        e("soft_impact","final_hit",.58,-.34),
    ]
    for i,frame in enumerate(m["steps"]):
        events.append(dict(type="step",frame=frame,gain=.74,pan=(-1)**i*.19,
                           acoustic="footwell",surface="metal" if i<3 else "tile"))
    return dict(id=EPISODE_ID,view=view,fps=30,frames=bounds[-1],
        events=sorted(events,key=lambda event:event["frame"]),
        sections=[
            {"from":0,"to":m["held"],"ambience":"campus_quiet","ambientGain":.58,"surface":"metal"},
            {"from":m["held"],"to":m["reveal"],"ambience":"shaft_hushed","ambientGain":.11,"surface":"metal"},
            {"from":m["reveal"],"to":m["hallway"],"ambience":"campus_quiet","ambientGain":.43,"surface":"metal"},
            {"from":m["hallway"],"to":m["closed"],"ambience":"hall","ambientGain":.38,"surface":"tile"},
            {"from":m["closed"],"to":bounds[-1],"ambience":"shaft_hushed","ambientGain":.10,"surface":"tile"},
        ],
        score=[
            {"from":0,"to":m["held"],"kind":"bedside","energy":.38},
            {"from":m["reveal"],"to":m["reveal"]+9,"kind":"sting","energy":.65},
            {"from":m["open"],"to":m["hallway"],"kind":"pressure","energy":.47},
            {"from":m["one"],"to":m["closed"],"kind":"bedside","energy":.32},
            {"from":m["final_hit"],"to":bounds[-1],"kind":"sting","energy":.57},
        ])
