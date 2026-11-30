"""Narration-linked cues inside one continuous elevator take."""
from itertools import accumulate
import math

EPISODE_ID = "orynax-the-second-passenger"
SCENARIO = "second-passenger"


def schedule(plan,view):
    lengths=[line["frames"] for line in plan.get("lines",())]
    if view!="pov" or plan.get("id")!=EPISODE_ID or len(lengths)!=6:
        raise ValueError("The Second Passenger requires six measured lines and POV")
    if any(type(n) is not int or not 48<=n<=750 for n in lengths):
        raise ValueError("Invalid measured narration length")
    boundaries=list(accumulate(lengths,initial=0))
    return [("continuous",0,boundaries[-1],0)],boundaries


def marks(boundaries):
    def at(line,u):
        a,b=boundaries[line:line+2]
        return a+round((b-a-1)*u)

    return dict(two=at(0,.19), breath=at(0,.72), floor_three=at(1,.20),
                floor_four=at(1,.38), mark=at(1,.76), first_tap=at(2,.36),
                second_tap=at(2,.63), reveal=at(3,.25), look_up=at(3,.10),
                open=at(4,.12), walk=at(4,.28), arrival=at(4,.70), one=at(4,.77),
                turn=at(4,.54), close=at(5,.45), shut=at(5,.87),
                steps=[at(4,v) for v in (.34,.43,.53,.63,.69)])


def ease(current, start, stop):
    u=max(0.,min(1.,(current-start)/max(1,stop-start)))
    return u*u*u*(10+u*(-15+6*u))


def door_opening(cues, frame):
    open_duration=max(7,(cues["walk"]-cues["open"])*1.24)
    return ease(frame,cues["open"],cues["open"]+open_duration)*(1.-ease(frame,cues["close"],cues["shut"]))


def light_response(cues, frame):
    force=sum(math.exp(-((frame-cues[name])/2.9)**2) for name in ("first_tap","second_tap"))
    broken=ease(frame,cues["second_tap"],cues["second_tap"]+9)
    return max(.19,1.-.56*force-.25*broken),broken


def audio_timeline(shots,boundaries,view):
    cue=marks(boundaries)
    def item(kind,frame,gain,pan=0.,acoustic="near",**kwargs):
        return dict(type=kind,frame=frame,gain=gain,pan=pan,acoustic=acoustic,**kwargs)

    events=[
        item("lift_chime",cue["two"],.34,.30,"passage"),
        item("listener_breath",cue["breath"],.78,.58,performance={"seconds":.80,"effort":.57}),
        item("lift_chime",cue["floor_three"],.31,.30,"passage"),
        item("lift_chime",cue["floor_four"],.28,.30,"passage"),
        item("tap",cue["first_tap"],.76,.23,"passage",surface="metal"),
        item("tap",cue["second_tap"],.83,.31,"passage",surface="metal"),
        item("fixture_buzz",cue["second_tap"]+2,.51,.23,"passage"),
        item("listener_gasp",cue["reveal"]+2,.48,-.09,performance={"seconds":.51,"effort":.77}),
        item("door",cue["open"],.75,.0,"passage"),
        item("listener_breath",cue["walk"]+4,.40,-.22,performance={"seconds":.79,"effort":.70}),
        item("lift_chime",cue["one"],.25,0.,"distant"),
        item("door",cue["close"],.59,0.,"passage"),
        item("latch",cue["shut"]-1,.53,0.,"passage"),
        item("pipe_moan",cue["shut"],.44,0.,"distant"),
    ]
    for i,frame in enumerate(cue["steps"]):
        events.append(item("step",frame,.56 if i<3 else .64,(-1)**i*.15,"footwell",
                           surface="metal" if i<2 else "tile"))
    return dict(id=EPISODE_ID,view=view,fps=30,frames=boundaries[-1],
        events=sorted(events,key=lambda event:event["frame"]),
        sections=[
            {"from":0,"to":cue["arrival"],"ambience":"campus_quiet","ambientGain":.38,"surface":"metal"},
            {"from":cue["arrival"],"to":boundaries[-1],"ambience":"hall","ambientGain":.26,"surface":"tile"},
        ],
        score=[
            {"from":0,"to":cue["breath"]-6,"kind":"bedside","energy":.28},
            {"from":boundaries[1],"to":cue["first_tap"]-8,"kind":"bedside","energy":.32,
             "swells":[{"frame":cue["mark"],"width":37}]},
            {"from":cue["reveal"],"to":cue["reveal"]+11,"kind":"sting","energy":.55},
            {"from":cue["walk"],"to":cue["shut"],"kind":"bedside","energy":.29,
             "swells":[{"frame":cue["one"],"width":48}]},
        ])
