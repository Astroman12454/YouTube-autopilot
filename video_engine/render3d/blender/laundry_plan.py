"""Editorial and sound clock for the unplugged dryer."""
from itertools import accumulate

EPISODE_ID="orynax-out-of-order"
SCENARIO="out-of-order"
BEATS=(
    (("power",.38),("dead_dryer",1.)),
    (("first_knock",.56),("second_knock",1.)),
    (("lean",.52),("hand",1.)),
    (("latch",.36),("empty",1.)),
    (("recoil",.26),("look_back",.56),("door_knocks",1.)),
    (("bolt",.47),("crack",.82),("inside",1.)),
)


def ranges(bounds):
    result={}
    for i,sequence in enumerate(BEATS):
        start=bounds[i]
        for role,u in sequence:
            stop=bounds[i]+round((bounds[i+1]-bounds[i])*u)
            result[role]=(start,stop,i)
            start=stop
    return result


def schedule(plan,view):
    lengths=[line["frames"] for line in plan.get("lines",())]
    if plan.get("id")!=EPISODE_ID or view!="pov" or len(lengths)!=len(BEATS):
        raise ValueError("Out of Order needs its six timed voice fragments")
    if any(type(n) is not int or not 48<=n<=750 for n in lengths):
        raise ValueError("Invalid measured voice timing for the laundry")
    bounds=list(accumulate(lengths,initial=0))
    return [(role,start,stop,line) for role,(start,stop,line) in ranges(bounds).items()],bounds


def marks(bounds):
    spans=ranges(bounds)
    def at(role,u):
        start,stop,_=spans[role]
        return start+round((stop-start-1)*u)
    dryer1,dryer2=at("first_knock",.73),at("second_knock",.28)
    door1=at("door_knocks",.11)
    door2=min(door1+dryer2-dryer1,at("door_knocks",.84))
    return dict(dryer1=dryer1,dryer2=dryer2,
                approach=at("lean",.32),hand=at("hand",.16),gasp=at("hand",.31),
                latch=at("latch",.50),swing=at("empty",.16),retreat=at("recoil",.34),
                heel=at("look_back",.17),door1=door1,door2=door2,
                bolt=at("bolt",.69),crack=at("crack",.36),final=at("inside",.16),
                quiet=at("door_knocks",.01))


def audio_timeline(shots,bounds,view):
    m=marks(bounds)
    def event(kind,cue,gain,pan=0.,space="near",**kw):
        return dict(type=kind,frame=m[cue],gain=gain,pan=pan,acoustic=space,**kw)
    events=[
        event("knock","dryer1",.81,.06,"passage",surface="metal"),
        event("knock","dryer2",.89,.06,"passage",surface="metal"),
        event("listener_breath","approach",.68,-.10,performance={"seconds":.76,"effort":.43}),
        event("tap","hand",.78,.09,"passage",surface="glass"),
        event("listener_gasp","gasp",.63,-.16,performance={"seconds":.40,"effort":.68}),
        event("latch","latch",.75,.28,"passage"),
        event("door_scrape","swing",.58,.08,"passage"),
        event("step","retreat",.66,.15,"footwell",surface="concrete"),
        event("step","heel",.74,-.15,"footwell",surface="concrete"),
        event("knock","door1",.81,-.24,"passage",surface="metal"),
        event("knock","door2",.89,-.24,"passage",surface="metal"),
        event("metal_clink","bolt",.77,-.28,"passage"),
        event("listener_breath","crack",.86,-.56,performance={"seconds":.82,"effort":.71}),
        event("soft_impact","final",.69,-.21,"passage"),
    ]
    return dict(id=EPISODE_ID,view=view,fps=30,frames=bounds[-1],events=sorted(events,key=lambda e:e["frame"]),
        sections=[
            {"from":0,"to":m["quiet"],"ambience":"campus_quiet","ambientGain":.42,"surface":"concrete"},
            {"from":m["quiet"],"to":bounds[-1],"ambience":"shaft_hushed","ambientGain":.22,"surface":"concrete"},
        ],score=[
            {"from":0,"to":m["dryer1"]-6,"kind":"bedside","energy":.34},
            {"from":m["hand"],"to":m["hand"]+8,"kind":"sting","energy":.47},
            {"from":m["swing"],"to":m["quiet"],"kind":"pressure","energy":.34},
            {"from":m["final"],"to":bounds[-1],"kind":"sting","energy":.53},
        ])
