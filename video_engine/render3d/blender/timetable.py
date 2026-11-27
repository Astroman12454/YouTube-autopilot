"""The narration clock is shared by picture, contacts, Foley, and score."""
from itertools import accumulate

FPS = 30
STAIR_FIRST_STEP = .38
STAIR_MOVEMENT_STEPS = 11.88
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


def schedule(plan):
    lines = plan.get("lines", [])
    if plan.get("id") != EPISODE or plan.get("scenario") != SCENARIO or len(lines) != len(SHOTS):
        raise ValueError("Expected the SCP-087 Exploration I narration plan")
    lengths = [line["frames"] for line in lines]
    if any(type(n) is not int or not 48 <= n <= 750 for n in lengths):
        raise ValueError("Invalid measured sentence length")
    boundaries = list(accumulate(lengths, initial=0))
    shots = []
    for beat, split in enumerate(SHOTS):
        start, length = boundaries[beat], lengths[beat]
        for name, proportion in split:
            stop = boundaries[beat]+round(length*proportion)
            shots.append((name,start,stop,beat))
            start = stop
    return shots, boundaries


def audio_timeline(shots, boundaries):
    by_name = {s[0]:s for s in shots}
    events = []

    def cue(kind, name, fraction, gain, **kwargs):
        _,a,b,_ = by_name[name]
        events.append(dict(type=kind,frame=a+round((b-a-1)*fraction),gain=gain,**kwargs))

    cue("latch","door",.10,.7,source="steel door")
    cue("door","door",.29,.58,source="steel door")
    cue("switch","weak_beam",.08,.55,source="floodlamp")
    for name in ("thirteen_steps","deeper_steps","retreat"):
        for step in range(1, int(STAIR_FIRST_STEP+STAIR_MOVEMENT_STEPS)+1):
            when=(step-STAIR_FIRST_STEP)/STAIR_MOVEMENT_STEPS
            cue("step",name,when,.76 if name=="retreat" else .58,
                surface="concrete",pan=.1*(1 if step%2 else -1))
    for name, when in [("switchback",.64),("same_cry",.19),("still_face",.44),("retreat",.50)]:
        part = by_name[name]
        options = {"durationFrames":by_name["silence"][1]-(part[1]+round((part[2]-part[1]-1)*when))} if name=="retreat" else {}
        cue("distant_cry",name,when,.83,pan=-.10,source="stairwell below",**options)
    cue("tension_hit","lunge",.31,.72,source="face motion")
    cue("soft_impact","collapse",.51,.80,source="corridor floor")
    end=boundaries[-1]
    sting=by_name["lunge"][1]+round((by_name["lunge"][2]-by_name["lunge"][1]-1)*.31)
    silence=by_name["silence"][1]
    sting_stop=min(sting+24,silence-1)
    return {"id":EPISODE,"fps":FPS,"frames":end,"events":sorted(events,key=lambda e:e["frame"]),
            "sections":[{"from":0,"to":boundaries[1],"surface":"tile","ambience":"hall","ambientGain":.52},
                        {"from":boundaries[1],"to":silence,"surface":"concrete","ambience":"horror_hall","ambientGain":.45},
                        {"from":silence,"to":end,"surface":"concrete","ambience":"hall","ambientGain":.24}],
            "score":[dict(kind="unease",energy=.50,**{"from":0,"to":boundaries[4]}),
                     dict(kind="dread",energy=.49,**{"from":boundaries[4],"to":sting}),
                     dict(kind="sting",energy=.73,**{"from":sting,"to":sting_stop}),
                     dict(kind="pressure",energy=.61,**{"from":sting_stop, "to":silence})]}
