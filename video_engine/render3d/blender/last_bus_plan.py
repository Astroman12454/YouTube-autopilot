"""Sentence clock, gait contacts and stereo cues for the midnight shelter."""
from itertools import accumulate

EPISODE_ID = "orynax-the-last-bus-home"
SCENARIO = "last-bus-home"
BEATS = (
    (("walking", .73), ("stop", 1.)),
    (("look_across", .36), ("under_lamp", 1.)),
    (("hurry", .61), ("lamp_again", 1.)),
    (("still_shoes", .48), ("extra_step", 1.)),
    (("empty_bench", .54), ("near_breath", 1.)),
    (("near_face", .70), ("two_men", 1.)),
)
CONTACTS = {"walking": (.10,.26,.43,.61,.80), "hurry": (.07,.20,.35,.52,.69,.86)}
BREATH = .43
SCRAPE = .64
REVEAL = .31


def schedule(plan, view):
    durations = [line["frames"] for line in plan.get("lines", ())]
    if plan.get("id") != EPISODE_ID or view != "pov" or len(durations) != len(BEATS):
        raise ValueError("The Last Bus Home needs its six measured narration lines and POV")
    if any(type(n) is not int or not 48 <= n <= 750 for n in durations):
        raise ValueError("Invalid measured narration length")
    boundaries = list(accumulate(durations, initial=0))
    return [("continuous", 0, boundaries[-1], 0)], boundaries


def beat_ranges(boundaries):
    result = {}
    for offset, limit, sequence in zip(boundaries, boundaries[1:], BEATS):
        start = offset
        for role, end in sequence:
            stop = offset + round((limit - offset) * end)
            result[role] = (start, stop)
            start = stop
    return result


def beat_frame(beats, role, u):
    start, stop = beats[role]
    return start + round((stop - start - 1) * u)


def walking_contacts(beats):
    return {role: tuple(beat_frame(beats, role, u) for u in contacts)
            for role, contacts in CONTACTS.items()}


def audio_timeline(shots, boundaries, view):
    lookup = beat_ranges(boundaries)
    events = []

    def frame(role,u):
        return beat_frame(lookup, role, u)

    def cue(kind,role,u,gain,acoustic="near",**settings):
        events.append(dict(type=kind,frame=frame(role,u),gain=gain,acoustic=acoustic,**settings))

    for role, contacts in CONTACTS.items():
        for index,u in enumerate(contacts):
            cue("step",role,u,.56 if role=="walking" else .72,"footwell",pan=(-1)**index*.16,
                surface="pavement")
            if role=="walking" and index<4:
                cue("step",role,u+.10,.41,"distant",pan=.40,surface="pavement")
    cue("step","stop",.23,.51,"passage",pan=.56,surface="pavement")
    cue("pavement_scrape","extra_step",SCRAPE,.67,"passage",pan=.65,surface="pavement")
    cue("cloth","hurry",.59,.49,pan=.01,surface="fabric")
    cue("listener_breath","hurry",.37,.59,pan=-.13,performance={"seconds":.81,"effort":.67})
    cue("listener_breath","lamp_again",.19,.49,pan=-.13,performance={"seconds":.98,"effort":.58})
    cue("listener_breath","near_breath",BREATH,.90,pan=-.91,performance={"seconds":.84,"effort":.77})
    cue("listener_gasp","near_face",REVEAL+.06,.44,pan=-.14,performance={"seconds":.44,"effort":.86})
    quiet=frame("near_breath",.13)
    return dict(id=EPISODE_ID,view=view,fps=30,frames=boundaries[-1],
                events=sorted(events,key=lambda event:event["frame"]),
                sections=[
                  {"from":0,"to":quiet,"ambience":"night_street","ambientGain":.55,"surface":"pavement"},
                  {"from":quiet,"to":boundaries[-1],"ambience":"night_street","ambientGain":.21,"surface":"pavement"},
                ],
                score=[
                  {"from":0,"to":quiet,"kind":"bedside","energy":.31,
                   "swells":[{"frame":frame("under_lamp",.67),"width":45},
                             {"frame":frame("hurry",.70),"width":55},
                             {"frame":frame("still_shoes",.65),"width":47}]},
                  {"from":frame("near_face",REVEAL),"to":frame("near_face",REVEAL+.18),
                   "kind":"sting","energy":.41},
                ])
