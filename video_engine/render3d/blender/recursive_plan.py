"""Timeline and story-specific Foley for SCP-970's first-person adaptation."""
from itertools import accumulate

if __package__:
    from .recursive_performance import CONTACT, LAMP_DIPS
else:
    from recursive_performance import CONTACT, LAMP_DIPS

EPISODE_ID="orynax-scp-970-the-recursive-room"
SCENARIO="scp970-recursive-room"
SHOTS=(
    (("through",.48),("same_room",1)),
    (("place_marker",.53),("second_crossing",1)),
    (("upright_marker",.57),("turned_chair",1)),
    (("knocks_ahead",.53),("knocks_behind",1)),
    (("turn_back",.47),("window",1)),
    (("back_away",.58),("double_raises",1)),
    (("run_through",.58),("missing_marker",1)),
    (("echo_walk",.65),("stop",1)),
)


def schedule(plan,view):
    lengths=[row["frames"] for row in plan.get("lines",[])]
    if plan.get("id")!=EPISODE_ID or view!="pov" or len(lengths)!=len(SHOTS):
        raise ValueError("SCP-970 expects its eight measured lines and the POV camera")
    if any(type(n) is not int or not 48<=n<=750 for n in lengths):
        raise ValueError("Invalid measured narration length")
    boundaries=list(accumulate(lengths,initial=0))
    shots=[]
    for line,sequence in enumerate(SHOTS):
        start=boundaries[line]
        for role,fraction in sequence:
            stop=boundaries[line]+round(lengths[line]*fraction)
            shots.append((role,start,stop,line))
            start=stop
    return shots,boundaries


def audio_timeline(shots,boundaries,view):
    lookup={name:(start,stop) for name,start,stop,_ in shots}
    events=[]

    def frame(name,fraction):
        a,b=lookup[name]
        return a+round((b-a-1)*fraction)

    def cue(type_,name,u,gain,acoustic="passage",**kwargs):
        events.append(dict(type=type_,frame=frame(name,u),gain=gain,acoustic=acoustic,**kwargs))

    for role in ("through","second_crossing","run_through"):
        cue("latch",role,.18,.61,pan=.20)
        cue("door",role,.27,.42,pan=.22)
        for i,u in enumerate((.26,.50,.72,.91)):
            cue("step",role,u,.76 if role=="run_through" else .51,pan=(-1)**i*.15,surface="tile",acoustic="footwell")
    for dip in LAMP_DIPS:
        cue("fixture_buzz","same_room",dip,.34,pan=-.28)
    cue("tap","place_marker",CONTACT,.54,pan=-.42,source="flashlight on laminate")
    cue("cloth","place_marker",.33,.48,acoustic="near")
    for role in ("knocks_ahead","knocks_behind"):
        for u in (.22,.34,.47):
            cue("knock",role,u,.52,acoustic="distant",pan=-.25 if role=="knocks_ahead" else .43,source="other side of the door")
    cue("latch","turn_back",.59,.37,pan=.26,acoustic="distant")
    cue("cloth","double_raises",.71,.29,acoustic="distant",pan=-.21)
    cue("listener_gasp","double_raises",.72,.50,acoustic="near",performance={"seconds":.45,"effort":.85})
    for role,u,duration,effort in (("through",.11,1.17,.24),("place_marker",.07,1.32,.27),
           ("second_crossing",.28,.91,.42),("knocks_behind",.60,1.24,.44),
           ("back_away",.18,1.16,.63),("run_through",.21,.82,.92),("missing_marker",.09,.98,.86),
           ("stop",.21,.94,.77)):
        a,b=lookup[role]
        length=min(duration,max(.22,(b-frame(role,u))/30))
        cue("listener_breath",role,u,.45+effort*.20,acoustic="near",durationFrames=round(30*length),
            performance={"seconds":length,"effort":effort})
    for u,pan in ((.11,-.62),(.28,-.37),(.46,-.10),(.63,.27),(.80,.52)):
        cue("step","echo_walk",u,.58,acoustic="distant",surface="tile",pan=pan,
            source="footsteps beyond the partition")
    return dict(id=EPISODE_ID,view=view,fps=30,frames=boundaries[-1],
        events=sorted(events,key=lambda e:e["frame"]),sections=[
            {"from":0,"to":lookup["knocks_ahead"][0],"ambience":"campus_quiet","ambientGain":.43,"surface":"tile"},
            {"from":lookup["knocks_ahead"][0],"to":lookup["run_through"][0],"ambience":"shaft_hushed","ambientGain":.23,"surface":"tile"},
            {"from":lookup["run_through"][0],"to":boundaries[-1],"ambience":"campus_quiet","ambientGain":.28,"surface":"tile"}],
        score=[
            {"from":frame("upright_marker",.10),"to":frame("turned_chair",.79),"kind":"unease","energy":.29},
            {"from":frame("turn_back",.23),"to":frame("window",.43),"kind":"dread","energy":.26},
            {"from":frame("run_through",.07),"to":lookup["missing_marker"][0],"kind":"pressure","energy":.39},
        ])
