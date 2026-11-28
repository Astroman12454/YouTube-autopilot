"""Pressure, moving light and breath timed against a single POV edit."""
from itertools import accumulate

EPISODE_ID = "orynax-the-weight-at-the-foot"
SCENARIO = "bedroom-weight"
SHOTS = (
    (("wake", .43), ("look_feet", 1)),
    (("seam", .45), ("release", 1)),
    (("first_light", .49), ("passing_head", 1)),
    (("dark_door", 1),),
    (("pillow_weight", 1),),
    (("listen", 1),),
)
FOOT_CONTACT = .17
FOOT_RELEASE = .27
PILLOW_CONTACT = .25
CLOSE_BREATH = .53
PRESSURE_CENTERS = ((.40, 1.69), (.44, .43))


def schedule(plan, view):
    durations = [line["frames"] for line in plan.get("lines", ())]
    if plan.get("id") != EPISODE_ID or view != "pov" or len(durations) != len(SHOTS):
        raise ValueError("The Weight at the Foot needs its six measured narration lines and POV")
    if any(type(n) is not int or not 48 <= n <= 750 for n in durations):
        raise ValueError("Invalid measured narration length")
    boundaries = list(accumulate(durations, initial=0))
    shots = []
    for i,(duration,sequence) in enumerate(zip(durations,SHOTS)):
        offset = boundaries[i]
        start = offset
        for role,end in sequence:
            stop = offset + round(duration*end)
            shots.append((role,start,stop,i))
            start = stop
    return shots,boundaries


def audio_timeline(shots,boundaries,view):
    lookup = {name:(start,stop) for name,start,stop,_ in shots}
    events = []

    def frame(role,u):
        start,stop=lookup[role]
        return start+round((stop-start-1)*u)

    def cue(kind,role,u,gain,acoustic="near",**kwargs):
        events.append(dict(type=kind,frame=frame(role,u),gain=gain,acoustic=acoustic,**kwargs))

    cue("seat_creak","wake",FOOT_CONTACT,.54,pan=.15,surface="wood")
    cue("cloth","wake",FOOT_CONTACT+.08,.67,pan=.24,surface="fabric")
    cue("cloth","release",FOOT_RELEASE,.39,pan=.22,surface="fabric")
    cue("engine_start","first_light",.15,.20,"distant",pan=-.48)
    cue("wind_gust","first_light",.63,.34,"distant",pan=-.34)
    cue("wind_gust","passing_head",.26,.24,"distant",pan=.28)
    cue("seat_creak","pillow_weight",PILLOW_CONTACT,.65,pan=.55,surface="wood")
    cue("cloth","pillow_weight",PILLOW_CONTACT+.03,.54,pan=.61,surface="fabric")
    cue("listener_breath","look_feet",.60,.37,pan=-.12,performance={"seconds":.85,"effort":.33})
    cue("listener_breath","dark_door",.68,.24,pan=-.12,performance={"seconds":.65,"effort":.23})
    cue("listener_gasp","pillow_weight",.60,.31,pan=-.13,performance={"seconds":.39,"effort":.61})
    cue("listener_breath","listen",CLOSE_BREATH,.81,pan=.92,performance={"seconds":.89,"effort":.76})
    return dict(id=EPISODE_ID,view=view,fps=30,frames=boundaries[-1],
                events=sorted(events,key=lambda e:e["frame"]),
                sections=[
                  {"from":0,"to":lookup["listen"][0],"ambience":"night","ambientGain":.45,"surface":"wood"},
                  {"from":lookup["listen"][0],"to":boundaries[-1],"ambience":"night","ambientGain":.15,"surface":"wood"},
                ],
                score=[
                    {"from":0,"to":frame("listen",.37),"kind":"bedside","energy":.31,
                     "swells":[
                         {"frame":frame("look_feet",.40),"width":39},
                         {"frame":frame("passing_head",.40),"width":58},
                         {"frame":frame("pillow_weight",.45),"width":55},
                     ]},
                ])
