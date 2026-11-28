"""Night in a trailer, framed around the two versions of the same line."""
from itertools import accumulate

EPISODE_ID = "orynax-goatman-one-too-many"
SCENARIO = "goatman-trailer"
SHOTS = (
    (("arrival", .31), ("count", 1)),
    (("june", .32), ("cal", .66), ("eli", 1)),
    (("fourth", 1),),
    (("inside_voice", 1),),
    (("cal_silent", .52), ("knocks", 1)),
    (("outside_voice", 1),),
    (("check_cal", .49), ("turn_to_you", 1)),
    (("door_glass", .59), ("your_jacket", 1)),
)
KNOCKS = (.29, .44, .55)
QUOTE_FRAMES = 68
QUOTE_LEAD = 8
QUOTE_SPEECH = 39
DIALOGUE = {3: "inside_voice", 5: "outside_voice"}


def schedule(plan, view):
    lengths = [row["frames"] for row in plan.get("lines", ())]
    if plan.get("id") != EPISODE_ID or view != "pov" or len(lengths) != len(SHOTS):
        raise ValueError("Goatman requires its eight measured lines and first-person view")
    if any(type(n) is not int or not 24 <= n <= 750 for n in lengths):
        raise ValueError("Invalid measured narration lengths")
    boundaries = list(accumulate(lengths, initial=0))
    shots = []
    for line, sequence in enumerate(SHOTS):
        start = boundaries[line]
        for role, end in sequence:
            stop = boundaries[line] + round(lengths[line] * end)
            shots.append((role, start, stop, line))
            start = stop
    return shots, boundaries


def audio_timeline(shots, boundaries, view):
    lookup = {name: (start, stop) for name, start, stop, _ in shots}
    events = []

    def frame(role, u):
        start, stop = lookup[role]
        return start + round(u * (stop - start - 1))

    def cue(kind, role, u, gain, acoustic="near", **settings):
        events.append(dict(type=kind, frame=frame(role, u), gain=gain, acoustic=acoustic, **settings))

    for u in (.18, .44, .72):
        cue("step", "arrival", u, .48, "footwell", surface="grass")
    for u in KNOCKS:
        cue("knock", "knocks", u, .64, "distant", pan=.32)
    cue("cloth", "fourth", .53, .25, "passage", pan=.20)
    cue("cloth", "turn_to_you", .47, .32, "passage", pan=.20)
    cue("listener_gasp", "your_jacket", .65, .38, performance={"seconds": .47, "effort": .76})
    cue("step", "door_glass", .18, .46, "footwell", surface="wood")
    cue("step", "door_glass", .50, .42, "footwell", surface="wood")
    for role, u, effort in (("count", .16, .22), ("fourth", .75, .40), ("check_cal", .32, .50),
                            ("turn_to_you", .72, .68), ("door_glass", .42, .59)):
        cue("listener_breath", role, u, .36, performance={"seconds": .8, "effort": effort})
    inside = lookup["count"][0]
    return dict(id=EPISODE_ID, view=view, fps=30, frames=boundaries[-1],
                events=sorted(events, key=lambda event: event["frame"]),
                sections=[
                    {"from": 0, "to": inside, "ambience": "rain", "ambientGain": .72, "surface": "grass"},
                    {"from": inside, "to": boundaries[-1], "ambience": "rain", "ambientGain": .27, "surface": "wood"},
                ],
                score=[
                    {"from": frame("count", .35), "to": frame("fourth", .82), "kind": "unease", "energy": .29},
                    {"from": frame("turn_to_you", .32), "to": frame("your_jacket", .64), "kind": "dread", "energy": .33},
                ])
