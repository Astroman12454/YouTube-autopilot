"""The narration clock is shared by picture, contacts, Foley, and score."""
from itertools import accumulate
import math

if __package__:
    from .pov_audio import breathing, subjective_ambience, subjective_score
    from .stair_gait import STAIR_SHOTS, contacts, travel_for
else:
    from pov_audio import breathing, subjective_ambience, subjective_score
    from stair_gait import STAIR_SHOTS, contacts, travel_for

FPS = 30
VIEW_MODES = ("pov","cinematic")
POV_DOOR_START = .32
LUNGE_START = .27
LUNGE_END = .53
EPISODE = "orynax-scp-087-the-stairwell"
SCENARIO = "scp087-exploration"
SHOTS = (
    (("threshold", .39), ("equipment", .73), ("door", 1)),
    (("weak_beam", .66), ("hall_comparison", 1)),
    (("thirteen_steps", .53), ("switchback", 1)),
    (("deeper_steps", .52), ("same_cry", 1)),
    (("search", .40), ("reveal", 1)),
    (("still_face", .66), ("reaction", 1)),
    (("lunge", .25), ("retreat", .78), ("silence", 1)),
    (("collapse", .69), ("empty_exit", 1)),
)


def gait_distance(u):
    return (1-math.cos(math.pi*u))*.5


def gait_contact(index, count):
    return math.acos(1-2*index/count)/math.pi


def entity_lunge(u):
    t=min(1,max(0,(u-LUNGE_START)/(LUNGE_END-LUNGE_START)))
    return t*t*(3-2*t)


def schedule(plan,view="cinematic"):
    lines = plan.get("lines", [])
    if plan.get("id") != EPISODE or plan.get("scenario") != SCENARIO or len(lines) != len(SHOTS):
        raise ValueError("Expected the SCP-087 Exploration I narration plan")
    lengths = [line["frames"] for line in lines]
    if any(type(n) is not int or not 48 <= n <= 750 for n in lengths):
        raise ValueError("Invalid measured sentence length")
    boundaries = list(accumulate(lengths, initial=0))
    shots = []
    for beat, split in enumerate(SHOTS):
        if view=="pov" and beat==6:
            split=(("lunge",.25),("turn_to_run",.41),("retreat",.78),("silence",1))
        start, length = boundaries[beat], lengths[beat]
        for name, proportion in split:
            stop = boundaries[beat]+round(length*proportion)
            shots.append((name,start,stop,beat))
            start = stop
    return shots, boundaries


def audio_timeline(shots, boundaries, view="cinematic"):
    pov=view=="pov"
    by_name = {s[0]:s for s in shots}
    events = []

    def cue(kind, name, fraction, gain, **kwargs):
        _,a,b,_ = by_name[name]
        events.append(dict(type=kind,frame=a+round((b-a-1)*fraction),gain=gain,**kwargs))

    cue("latch","door",.28 if pov else .10,.7,source="steel door",
        **({"pan":.34,"acoustic":"passage"} if pov else {}))
    cue("door","door",POV_DOOR_START if pov else .29,.58,source="steel door",
        **({"pan":.25,"acoustic":"passage"} if pov else {}))
    cue("switch","weak_beam",.08,.55,source="floodlamp",
        **({"pan":-.30,"acoustic":"near"} if pov else {}))
    for name in STAIR_SHOTS:
        climbing=name=="retreat"
        for step,when in contacts(travel_for(name,pov)):
            weight=(1.07 if step%4==0 else .97 if step%2 else 1.)
            details={"acoustic":"footwell","performance":{"style":"boot","climb":climbing,"tread":step}} if pov else {}
            cue("step",name,when,(.78 if climbing else .65)*weight,
                surface="concrete",pan=(.17 if pov else .10)*(1 if step%2 else -1),**details)
    if pov:
        for name,count,surface in (("threshold",6,"tile"),("switchback",4,"concrete")):
            for step in range(1,count):
                cue("step",name,gait_contact(step,count),.51,surface=surface,
                    pan=.14*(1 if step%2 else -1),acoustic="shaft" if name=="switchback" else "passage")
        cue("cloth","equipment",.23,.38,pan=-.25,acoustic="near")
        cue("cloth","door",.23,.46,pan=-.26,acoustic="near")
        cue("cloth","lunge",.37,.63,pan=.18,acoustic="near")
        cue("step","turn_to_run",.58,.57,surface="concrete",pan=.14,acoustic="shaft")
        cue("cloth","turn_to_run",.54,.56,pan=-.22,acoustic="near")
        cue("cloth","collapse",.43,.70,pan=-.18,acoustic="near")
        events.extend(breathing(by_name,FPS))
        cue("fixture_buzz","threshold",.44,.20,pan=-.32,source="fluorescent far end",acoustic="passage")
        cue("pipe_moan","deeper_steps",.73,.32,pan=.58,source="conduit beside rail",acoustic="shaft")
        cue("room_creak","same_cry",.58,.23,pan=.64,source="pipe behind rail",acoustic="shaft")
        cue("wall_tick","search",.12,.22,pan=-.52,source="stairwell beyond lamp",acoustic="shaft")
        cue("metal_clink","reaction",.21,.16,pan=-.61,source="loose fitting in the shaft",acoustic="shaft")
    for name, when in [("switchback",.64),("same_cry",.19),("still_face",.44),("retreat",.50)]:
        part = by_name[name]
        options = {"durationFrames":by_name["silence"][1]-(part[1]+round((part[2]-part[1]-1)*when))} if name=="retreat" else {}
        pan={"switchback":-.58,"same_cry":-.24,"still_face":.06,"retreat":.46}[name] if pov else -.10
        if pov:
            options.update(acoustic="distant",performance={"style":"sob"})
        cue("distant_cry",name,when,.83,pan=pan,source="stairwell below",**options)
    cue("tension_hit","lunge",.31,.43 if pov else .72,source="face motion")
    cue("soft_impact","collapse",.65 if pov else .51,.80,source="corridor floor",
        **({"acoustic":"passage"} if pov else {}))
    end=boundaries[-1]
    sting=by_name["lunge"][1]+round((by_name["lunge"][2]-by_name["lunge"][1]-1)*.31)
    silence=by_name["silence"][1]
    sting_stop=min(sting+24,silence-1)
    events.sort(key=lambda e:e["frame"])
    if pov:
        return {"id":EPISODE,"view":view,"fps":FPS,"frames":end,"events":events,
                "sections":subjective_ambience(by_name,end),"score":subjective_score(by_name)}
    return {"id":EPISODE,"view":view,"fps":FPS,"frames":end,"events":events,
            "sections":[{"from":0,"to":boundaries[1],"surface":"tile","ambience":"hall","ambientGain":.52},
                        {"from":boundaries[1],"to":silence,"surface":"concrete","ambience":"horror_hall","ambientGain":.45},
                        {"from":silence,"to":end,"surface":"concrete","ambience":"hall","ambientGain":.24}],
            "score":[dict(kind="unease",energy=.50,**{"from":0,"to":boundaries[4]}),
                     dict(kind="dread",energy=.49,**{"from":boundaries[4],"to":sting}),
                     dict(kind="sting",energy=.73,**{"from":sting,"to":sting_stop}),
                     dict(kind="pressure",energy=.61,**{"from":sting_stop, "to":silence})]}
