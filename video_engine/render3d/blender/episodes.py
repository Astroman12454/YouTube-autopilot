"""Private native episode registry shared by preparation and Blender."""
from dataclasses import dataclass
from typing import Callable

if __package__:
    from . import bedroom_plan, cinema_plan, elevator_cut_plan, goatman_plan, last_bus_plan, laundry_plan, parking_plan, recursive_plan, second_passenger_plan, timetable
else:
    import bedroom_plan
    import cinema_plan
    import elevator_cut_plan
    import goatman_plan
    import last_bus_plan
    import laundry_plan
    import parking_plan
    import recursive_plan
    import second_passenger_plan
    import timetable


@dataclass(frozen=True)
class Episode:
    request: str
    stage_module: str
    schedule: Callable
    audio_timeline: Callable
    stills: tuple[str, ...]
    title: str
    output: str
    credit: str
    license: str | None = "CC BY-SA 3.0"
    backend: str = "eevee"


EPISODES={
    parking_plan.SCENARIO: Episode(
        "level-b2-voice-request.json", "parking", parking_plan.schedule,
        parking_plan.audio_timeline, ("continuous",),
        "ORYNAX | Level B2", "ORYNAX-Level-B2-POV.mp4",
        "Original ORYNAX fiction, characters, animation and score.", license=None, backend="raster",
    ),
    cinema_plan.SCENARIO: Episode(
        "row-seven-voice-request.json", "cinema", cinema_plan.schedule,
        cinema_plan.audio_timeline, ("continuous",),
        "ORYNAX | Row Seven", "ORYNAX-Row-Seven-POV.mp4",
        "Original ORYNAX fiction, characters, animation and score.", license=None,
    ),
    laundry_plan.SCENARIO: Episode(
        "out-of-order-voice-request.json", "laundry", laundry_plan.schedule,
        laundry_plan.audio_timeline, ("power", "hand", "empty", "bolt", "crack", "inside"),
        "ORYNAX | Out of Order", "ORYNAX-Out-of-Order-POV.mp4",
        "Original ORYNAX fiction, characters, animation and sound.", license=None,
    ),
    elevator_cut_plan.SCENARIO: Episode(
        "second-passenger-intense-voice-request.json", "elevator_cut", elevator_cut_plan.schedule,
        elevator_cut_plan.audio_timeline, ("count_two", "tap", "drop", "threshold", "count_one", "dark"),
        "ORYNAX | The Second Passenger", "ORYNAX-The-Second-Passenger-POV-Intense.mp4",
        "Original ORYNAX fiction, characters, animation and sound.", license=None,
    ),
    second_passenger_plan.SCENARIO: Episode(
        "second-passenger-voice-request.json", "second_passenger", second_passenger_plan.schedule,
        second_passenger_plan.audio_timeline, ("continuous",),
        "ORYNAX | The Second Passenger", "ORYNAX-The-Second-Passenger-POV.mp4",
        "Original ORYNAX fiction, characters, animation and sound.", license=None,
    ),
    last_bus_plan.SCENARIO: Episode(
        "last-bus-home-voice-request.json", "last_bus", last_bus_plan.schedule, last_bus_plan.audio_timeline,
        ("continuous",),
        "ORYNAX | The Last Bus Home", "ORYNAX-The-Last-Bus-Home-POV.mp4",
        "Original ORYNAX fiction inspired by The Smiling Man by blue_tidal; original characters and ending.",
        license=None,
    ),
    bedroom_plan.SCENARIO: Episode(
        "weight-at-the-foot-voice-request.json", "bedroom", bedroom_plan.schedule, bedroom_plan.audio_timeline,
        ("wake", "look_feet", "release", "passing_head", "pillow_weight", "listen"),
        "ORYNAX | The Weight at the Foot", "ORYNAX-The-Weight-at-the-Foot-POV.mp4",
        "Original ORYNAX fiction in the bedside-creature creepypasta tradition.",
        license=None,
    ),
    goatman_plan.SCENARIO: Episode(
        "goatman-voice-request.json", "goatman_trailer", goatman_plan.schedule, goatman_plan.audio_timeline,
        ("arrival", "count", "cal", "fourth", "knocks", "outside_voice", "turn_to_you", "door_glass", "your_jacket"),
        "ORYNAX | One Too Many", "ORYNAX-One-Too-Many-Goatman-POV.mp4",
        "Original ORYNAX script inspired by the internet campfire story Anansi's Goatman Story.",
        license=None,
    ),
    timetable.SCENARIO: Episode("scp-087-voice-request.json","scp087",timetable.schedule,
        timetable.audio_timeline,("threshold","thirteen_steps","switchback","reveal","reaction","lunge"),
        "ORYNAX | SCP-087 | Exploration I | 3D","ORYNAX-SCP-087-Exploration-I-3D.mp4",
        "Adapted from SCP-087 by Zaeyde and Exploration I from the SCP Wiki. "
        "https://scp-wiki.wikidot.com/scp-087 | https://scp-wiki.wikidot.com/document-087-i"),
    recursive_plan.SCENARIO: Episode("scp-970-voice-request.json","recursive_room",recursive_plan.schedule,
        recursive_plan.audio_timeline,("same_room","place_marker","upright_marker","window","double_raises","stop"),
        "ORYNAX | SCP-970 | The Recursive Room","ORYNAX-SCP-970-The-Recursive-Room-POV.mp4",
        "Adapted from SCP-970 by Freudian, from the SCP Wiki. https://scp-wiki.wikidot.com/scp-970 "
        "| CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/"),
}


def episode_for(plan):
    try:
        return EPISODES[plan.get("scenario")]
    except KeyError:
        raise ValueError("No native stage registered for this episode") from None
