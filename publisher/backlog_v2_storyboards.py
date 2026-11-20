#!/usr/bin/env python3
"""ORYNAX backlog v2 (20/11/2026): reescritura de los 9 guiones rechazados por la auditoría visual del 19/11.

Qué cambia respecto a la v1 (ver publisher/BACKLOG_VISUAL_QA_REVIEW.md):
- Gancho de 0–3 s: titular específico (style.hook_text) + primera frase ≤16 palabras con el dato más fuerte del caso.
- ≥60 % de escenas ilustradas; las tarjetas nunca van más de 2 seguidas; title_card solo como cierre.
- Decorados con los objetos clave del caso fijados a mano (staging.spec + spec_locked + required_props), para que
  el director visual no los sustituya por piezas genéricas (balsa de impermeables, cabezas señuelo, espejo espía…).
- Textos de pantalla completos (nada de recortes a 27 caracteres) y un solo estilo: illustrated_2d.
- Hechos: solo afirmaciones con fuente; cada frase de la narración apunta a sus claim_ids.

Uso: python publisher/backlog_v2_storyboards.py   (escribe storyboards/<episode_id>.json)
"""
from __future__ import annotations

import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "storyboards"
TODAY = "2026-11-20"
VOICE_STYLE = ("American English true-crime documentary narrator. Confident and brisk, about 2.8 words per second; "
                        "no long pauses; slightly faster first sentence; brief pause only after key numbers. "
                        "Respectful to victims. Do not read scene titles.")
NEG = "photorealism, gore, weapons in use, recognizable faces, logos, watermarks, fake official seals"


# ----------------------------------------------------------------------------------------------- piezas de decorado
def it(t, layer="mid", x=0.5, scale=1.0, y=None, color=None, flip=False):
    d = {"type": t, "layer": layer, "x": x, "scale": scale, "flip": flip}
    if y is not None:
        d["y"] = y
    if color:
        d["color"] = color
    return d


def interior(wall, wcol, floor, fcol, light, lcol, items, time="night", tint=None, shadow="soft", haze=False, lx=0.65, density="medium"):
    sp = {"kind": "interior", "time": time, "weather": "clear", "density": density,
          "wall": {"style": wall, "color": wcol}, "floor": {"style": floor, "color": fcol}, "backdrop": "none",
          "light": {"type": light, "x": lx, "color": lcol, "shadow": shadow, "haze": haze}, "items": items}
    if tint:
        sp["tint"] = tint
    return sp


def exterior(backdrop, floor, fcol, light, lcol, items, time="night", weather="clear", tint=None, haze=False, lx=0.7, density="medium"):
    sp = {"kind": "exterior", "time": time, "weather": weather, "density": density, "backdrop": backdrop,
          "floor": {"style": floor, "color": fcol}, "light": {"type": light, "x": lx, "color": lcol, "shadow": "hard", "haze": haze},
          "items": items}
    if tint:
        sp["tint"] = tint
    return sp


def fig(cast_id, x, z=0.2, pose=None, walk_to=None):
    f = {"cast_id": cast_id, "start": [x, z]}
    if pose:
        f["pose"] = pose
    if walk_to:
        f["path"] = [[x, z], walk_to]
    return f


# ----------------------------------------------------------------------------------------------------- escenas
def recon(sid, claims, prompt, spec=None, setting=None, figures=(), props=(), camera="dolly_in", required=(), lower_third=None):
    st = {"setting": "generated" if spec else setting, "camera": camera, "lighting": "lamp",
          "figures": list(figures), "props": list(props)}
    if spec:
        st["spec"] = spec
        st["spec_locked"] = True
    if required:
        st["required_props"] = list(required)
    return {"scene_id": sid, "duration_s": 4, "required": True, "shot_type": "reconstruction_3d",
            "character_action": "Illustrated reconstruction of the narrated moment, ORYNAX flat ink style",
            "camera": {"shot": "medium", "movement": camera}, "environment": {"location": setting or "generated", "lighting": "lamp"},
            "visual_prompt": "Illustrated 2D vector artwork, vertical 9:16, muted ink-and-paper palette. " + prompt,
            "evidence_basis": {"claim_ids": list(claims), "reconstruction_type": "illustrative"},
            "label": "Illustration", "lower_third": lower_third, "staging": st}


def board(sid, shot, claims, prompt, data, lower_third=None):
    return {"scene_id": sid, "duration_s": 4, "required": True, "shot_type": shot,
            "character_action": "Illustrative information panel with complete, source-backed text",
            "camera": {"shot": "insert", "movement": "push_in"}, "environment": {"location": "insert"},
            "visual_prompt": "Illustrated 2D vector artwork, vertical 9:16, muted ink-and-paper palette. " + prompt,
            "evidence_basis": {"claim_ids": list(claims), "reconstruction_type": "illustrative"},
            "label": "Illustration", "lower_third": lower_third, "board": data}


def assemble(base: dict, scenes: list[dict], lines: list[tuple[str, str, list[str]]], hook: str, title: str | None = None) -> dict:
    """lines: (scene_id, frase narrada, claim_ids). La narración completa es la concatenación de las frases."""
    sb = copy.deepcopy(base)
    for i, s in enumerate(scenes, 1):
        s["order"] = i
    sb["scenes"] = scenes
    sb.setdefault("style", {})
    sb["style"].update({"render_style": "illustrated_2d", "hook_text": hook, "violence_level": sb["style"].get("violence_level", "none"),
                        "look": "ORYNAX 2D illustrated investigative documentary, flat ink, hand-inked paper grain",
                        "global_negative": NEG})
    sb["style"].pop("allow_ai_images", None)
    if title:
        sb["case"]["title"] = title
    voice = {"style_prompt": VOICE_STYLE, "voice_name": ((sb.get("narration") or {}).get("voice") or {}).get("voice_name", "Charon")}
    sb["narration"] = {"full_text": " ".join(t for _, t, _ in lines), "voice": voice,
                       "segments": [{"scene_id": s, "text": t, "claim_ids": c} for s, t, c in lines]}
    sb["timing"] = "audio_led"
    sb["target_duration_s"] = 42
    sb.setdefault("provenance", {}).update({"revised_by": "claude", "revised_at": TODAY,
                                            "revision": "v2 retention + visual QA fixes (Issue #1, audit 2026-11-19)"})
    return sb


def common(episode_id, case, persons, cast, sources, claims, music):
    return {"schema_version": "1.3.0", "content_profile": "true_crime", "episode_id": episode_id, "language": "en-US",
            "target_duration_s": 42, "aspect_ratio": "9:16", "case": case, "persons": persons, "sources": sources,
            "claims": claims, "cast": cast,
            "style": {"music": music, "violence_level": "implied"},
            "audio": {"use_clip_ambient": False, "ambient_library_tags": [], "music": {"enabled": False, "track_id": None, "license_ref": None}},
            "subtitles": {"enabled": True, "style": "documentary_bold", "max_chars_per_line": 28, "position": "lower_safe"},
            "budget": {"currency": "USD", "max_total": 0.5, "max_attempts_per_scene": 2},
            "provider_preferences": {"video": ["render3d"], "resolution": "720p"},
            "disclosure": {"synthetic_visuals": True, "sources_in_description": True,
                           "reconstruction_note": "Illustrated dramatization of documented events, not documentary footage; people are anonymous figures."},
            "editorial_flags": {"minor_victim_reviewed": False},
            "provenance": {"created_by": "chatgpt+claude", "created_at": "2026-11-19"}}


def src(sid, publisher, url, group, primary=True, typ="government", title=None):
    s = {"source_id": sid, "type": typ, "primary": primary, "publisher": publisher, "url": url, "accessed_at": TODAY,
         "independence_group": group}
    if title:
        s["title"] = title
    return s


def claim(cid, text, sources, impact="medium", quote=None, status="verified_fact", attribution=None):
    c = {"claim_id": cid, "text": text, "status": status, "impact": impact, "source_ids": sources}
    if attribution:
        c["attribution"] = attribution
    if quote:
        c["evidence_quote"] = quote
    return c


# ============================================================================================ 1. Gardner Museum
def gardner():
    S = [src("fbi", "Federal Bureau of Investigation", "https://www.fbi.gov/history/cases-and-criminals/isabella-stewart-gardner-museum-heist", "fbi",
             title="Isabella Stewart Gardner Museum Heist")]
    C = [claim("c01", "In 1990, 13 artworks were seized from a Boston museum, the largest property crime in U.S. history.", ["fbi"], "high",
               "In 1990, 13 artworks were seized from a Boston museum, the largest property crime in U.S. history"),
         claim("c02", "On March 18, 1990, two men dressed as police officers rang the museum's night bell.", ["fbi"], "high",
               "On March 18, 1990, two men dressed as police officers rang the night bell"),
         claim("c03", "Once inside, they overpowered and tied up the security guards in the basement.", ["fbi"], "high",
               "Once inside, they overpowered and tied up the security guards in the basement."),
         claim("c04", "They spent the next 81 minutes seizing 13 works of art valued at over $500 million.", ["fbi"], "high",
               "they spent the next 81 minutes seizing 13 works of art valued at over $500 million at the time of the heist"),
         claim("c05", "The museum decided to display the empty frames in 1994.", ["fbi"], "medium",
               "The museum decided to display the empty frames in 1994, four years after the heist."),
         claim("c06", "The FBI Boston Field Office continues to investigate the case.", ["fbi"], "medium",
               "The FBI’s Boston Field Office continues to investigate the case"),
         claim("c07", "The museum offers a reward of up to $10 million for the return of the art in good condition.", ["fbi"], "high",
               "continues to offer a reward of up to $10 million for return of the art in good condition"),
         claim("c08", "The stolen artworks have not been returned.", ["fbi"], "medium",
               "a reminder that what was once there will someday return")]
    base = common("2026-11-18-gardner-museum-1990-01-en",
                  {"case_id": "gardner-museum-1990", "title": "13 Masterpieces, 81 Minutes, Never Found", "jurisdiction": "Boston, Massachusetts, United States",
                   "event_date": "1990-03-18", "judicial_status": "unsolved", "judicial_status_source_ids": ["fbi"], "judicial_status_checked_at": TODAY},
                  [{"person_id": "p_thieves", "role": "suspect", "named_in_video": False, "is_minor": False}],
                  [{"cast_id": "thief_1", "person_id": "p_thieves", "representation": "silhouette", "visual_description": "Anonymous silhouette in a uniform-style cap"},
                   {"cast_id": "thief_2", "person_id": "p_thieves", "representation": "silhouette", "visual_description": "Anonymous silhouette in a uniform-style cap"},
                   {"cast_id": "guard", "representation": "generic_figure", "visual_description": "Generic 1990 night guard", "traits": {"build": "average"}},
                   {"cast_id": "agent", "representation": "generic_figure", "visual_description": "Generic FBI investigator", "traits": {"build": "average"}}],
                  S, C, "mystery")
    gallery = lambda extra=(): interior("paneled", "#5a4a3c", "wood", "#4a3526", "spot", "#ffe1b0", [
        it("empty_frame", "wall", 0.2, 1.0, 0.35), it("empty_frame", "wall", 0.5, 1.15, 0.3), it("empty_frame", "wall", 0.8, 1.0, 0.35),
        it("bench", "mid", 0.5, 1.1, color="#6e5236"), it("rug", "back", 0.5, 1.2, color="#6a2a24"), *extra], tint="#2c3440", haze=True, lx=0.5)
    scenes = [
        recon("s01", ["c04", "c08"], "Boston museum gallery at night, three ornate empty gold frames on a dark paneled wall, single spotlight.",
              spec=gallery(), camera="dolly_in", required=["empty_frame"]),
        recon("s02", ["c02"], "1990 museum side door at night, two anonymous silhouettes in uniform-style caps under a streetlamp.",
              spec=exterior("city", "street", "#2a2b2e", "moon", "#a9c8d8", [it("door", "back", 0.5, 1.1, color="#3a2a20"),
                    it("streetlamp", "back", 0.15), it("car_sedan", "mid", 0.82, 0.9, color="#2f3a4a"), it("mailbox", "mid", 0.12, color="#3a4a6a")], haze=True),
              figures=[fig("thief_1", -0.85, 0.1), fig("thief_2", 0.85, 0.15)], camera="wide", required=["door"]),
        recon("s03", ["c03"], "Museum basement security room, empty guard chair, monitors and a desk lamp, non-violent.",
              setting="security_desk_night", figures=[fig("guard", 0.6, 0.1, "sit")], camera="pan_right"),
        recon("s04", ["c04"], "Dark gallery, two silhouettes moving between frames, wall clock showing the passing minutes.",
              spec=gallery([it("clock", "wall", 0.88, 0.8, 0.12)]), figures=[fig("thief_1", -0.9, 0.2, walk_to=[-0.2, 0.2]),
                                                                               fig("thief_2", 0.9, 0.1, walk_to=[0.3, 0.1])], camera="wide",
              required=["clock", "empty_frame"]),
        board("s05", "evidence_board", ["c01", "c04"], "Corkboard with notes about the theft totals.",
              {"title": "THE THEFT", "items": [{"type": "note", "text": "13 artworks"}, {"type": "document", "text": "81 minutes inside"},
                                               {"type": "photo_placeholder", "text": "Empty gold frame"}, {"type": "stamp", "text": "$500 MILLION"}],
               "links": [[0, 1], [1, 2]]}),
        recon("s06", ["c05"], "Close view of a single empty frame on the gallery wall, visitors' bench in front.",
              spec=interior("paneled", "#6a5844", "wood", "#4a3526", "window", "#ffe9c4", [it("empty_frame", "wall", 0.5, 1.5, 0.3),
                   it("bench", "mid", 0.5, 1.2, color="#6e5236"), it("plant", "back", 0.12, 1.0, color="#4f6b3a"), it("clock", "wall", 0.86, 0.7, 0.2)],
                   time="day", tint="#5a4430"), camera="dolly_in", required=["empty_frame"]),
        board("s07", "document", ["c06", "c08"], "Illustrative case summary sheet, no real seals.",
              {"title": "CASE STATUS", "lines": ["Stolen: March 18, 1990", "Artworks returned: none", "FBI: still investigating"]}),
        recon("s08", ["c06"], "FBI field office desk at night, investigator studying a pinned map and stacks of files.",
              spec=interior("plain", "#4a4f55", "carpet", "#3a3530", "lamp", "#ffd9a0", [it("desk", "mid", 0.55, 1.1, color="#5a4030"),
                   it("desk_lamp", "mid", 0.62), it("papers", "mid", 0.45), it("map_pinned", "wall", 0.5, 1.1, 0.25),
                   it("cabinet", "back", 0.12, color="#6a6e70"), it("file_boxes", "back", 0.86, 0.8, color="#a07a4c")], tint="#2e3440"),
              figures=[fig("agent", -0.6, 0.15, "point")], camera="pan_left", required=["map_pinned"]),
        board("s09", "evidence_board", ["c07"], "Reward notice pinned on a corkboard.",
              {"title": "STILL OPEN", "items": [{"type": "note", "text": "Reward: up to $10 million"}, {"type": "document", "text": "For the art, in good condition"},
                                                {"type": "stamp", "text": "UNSOLVED"}], "links": [[0, 1]]}),
        board("s10", "title_card", ["c08"], "Closing case folder card.", {"text": "Where are the 13 masterpieces?"}, lower_third="CASE UNSOLVED"),
    ]
    lines = [("s01", "Thirteen masterpieces vanished from a Boston museum, and none has ever come back.", ["c04", "c08"]),
             ("s02", "On March 18, 1990, two men dressed as police officers rang the night bell.", ["c02"]),
             ("s03", "Once inside, they overpowered the guards and tied them up in the basement.", ["c03"]),
             ("s04", "Then they spent eighty-one minutes taking works of art.", ["c04"]),
             ("s05", "Thirteen pieces, worth over five hundred million dollars: the largest property crime in U.S. history.", ["c01", "c04"]),
             ("s06", "Since 1994, the museum has displayed the empty frames.", ["c05"]),
             ("s07", "Not one of them has been returned.", ["c08"]),
             ("s08", "The FBI's Boston office is still investigating.", ["c06"]),
             ("s09", "And a reward of up to ten million dollars is still waiting.", ["c07"]),
             ("s10", "So where is the art today?", ["c08"])]
    return assemble(base, scenes, lines, "13 masterpieces. 81 minutes. *Never found.*")


# =========================================================================================== 2. Duquesne Spy Ring
def duquesne():
    S = [src("fbi", "Federal Bureau of Investigation", "https://www.fbi.gov/history/famous-cases/duquesne-spy-ring", "fbi", title="Duquesne Spy Ring"),
         src("fbi_archive", "Federal Bureau of Investigation (archived page)", "https://webarchive.library.unt.edu/web/20120925022910/http://www.fbi.gov/about-us/history/famous-cases/the-duquesne-spy-ring",
             "fbi", primary=True, title="The Duquesne Spy Ring (archived)"),
         src("wiki", "Wikipedia", "https://en.wikipedia.org/wiki/Duquesne_Spy_Ring", "wikipedia", primary=False, typ="encyclopedia")]
    C = [claim("c1", "Before the U.S. entered World War II, the FBI rolled up a ring of 33 Nazi spies operating on U.S. soil.", ["fbi"], "high",
               "Before America ever fired a shot in World War II, we had rolled up a massive ring of Nazi spies operating on U.S. soil—33 in all"),
         claim("c2", "Double agent William Sebold posed as diesel engineer consultant 'Harry Sawyer' in New York under FBI guidance.", ["fbi"], "high",
               "Sebold established residence in New York City as “Harry Sawyer,” using a cover as a diesel engineer consultant"),
         claim("c3", "The FBI helped set up an office for him in Manhattan where he could receive visiting spies.", ["fbi"], "high",
               "the FBI helped set up an office for “Harry” in Manhattan where he could receive visiting spies"),
         claim("c4", "Conversations in the office were captured by FBI surveillance through a two-way mirror.", ["fbi"], "high",
               "The conversation was captured on surveillance tape through a two-way mirror."),
         claim("c5", "The FBI ran a shortwave radio station in New York for the ring.", ["wiki", "fbi"], "medium",
               "For nearly two years, the FBI ran a shortwave radio station in New York for the ring."),
         claim("c6", "By December 13, 1941, six days after Pearl Harbor, every member had pleaded guilty or been convicted.", ["fbi_archive"], "high",
               "By December 13, 1941—just six days after Pearl Harbor—every member of the group had either pled guilty or been convicted at trial"),
         claim("c7", "On January 2, 1942, the 33 members were sentenced to a total of over 300 years in prison.", ["fbi", "wiki"], "high",
               "On January 2, 1942, the 33 members of the Nazi spy ring headed by Duquesne were sentenced to serve a total of over"),
         claim("c8", "It remains the largest espionage case in U.S. history that ended in convictions.", ["wiki"], "medium",
               "The Duquesne Spy Ring is the largest espionage case in the United States history that ended in convictions.")]
    base = common("2026-11-19-duquesne-spy-ring-1941-01-en",
                  {"case_id": "duquesne-spy-ring-1941", "title": "The FBI's Fake Office That Caught 33 Spies", "jurisdiction": "New York, United States",
                   "event_date": "1941-06-28", "judicial_status": "convicted_final", "judicial_status_source_ids": ["fbi", "fbi_archive"],
                   "judicial_status_checked_at": TODAY},
                  [{"person_id": "p_ring", "role": "convicted", "named_in_video": False, "is_minor": False, "conviction_source_ids": ["fbi", "fbi_archive"]},
                   {"person_id": "p_sebold", "role": "witness", "named_in_video": True, "is_minor": False}],
                  [{"cast_id": "spy_1", "person_id": "p_ring", "representation": "silhouette", "visual_description": "Anonymous 1940s silhouette, hat"},
                   {"cast_id": "spy_2", "person_id": "p_ring", "representation": "silhouette", "visual_description": "Anonymous 1940s silhouette"},
                   {"cast_id": "sebold", "person_id": "p_sebold", "representation": "generic_figure", "visual_description": "Generic 1940s office worker, suit",
                    "traits": {"build": "average", "hat": "fedora"}},
                   {"cast_id": "agent", "representation": "generic_figure", "visual_description": "Generic 1940s FBI agent", "traits": {"build": "average", "hat": "fedora"}}],
                  S, C, "conspiracy")
    office = lambda extra=(): interior("paneled", "#6b5a45", "wood", "#4a3526", "lamp", "#ffd9a0", [
        it("two_way_mirror", "wall", 0.25, 1.0, 0.3), it("clock", "wall", 0.82, 0.8, 0.15), it("desk", "mid", 0.62, 1.1, color="#5a4030"),
        it("phone", "mid", 0.7), it("papers", "mid", 0.55), it("chair", "mid", 0.38, 1.0, color="#4a3a2a"), *extra], tint="#2e3a30")
    scenes = [
        recon("s01", ["c1", "c4"], "1941 Manhattan office, a large wall mirror, two hatted silhouettes at a desk; the mirror hides watchers.",
              spec=office([it("coat_rack", "back", 0.1, color="#4a3a2a")]), figures=[fig("spy_1", 0.4, 0.2, "sit"), fig("sebold", -0.4, 0.1, "stand")],
              camera="dolly_in", required=["two_way_mirror"]),
        recon("s02", ["c2"], "1940s New York street at night, generic man in a fedora walking past office buildings.",
              spec=exterior("city", "street", "#2a2b2e", "streetlamp", "#ffd9a0", [it("streetlamp", "back", 0.2), it("phone_booth", "back", 0.82, 0.9, color="#7a2a24"),
                    it("car_sedan", "mid", 0.75, 0.9, color="#2a2a2a"), it("hydrant", "mid", 0.15, color="#9a2a24")]),
              figures=[fig("sebold", -1.0, 0.2, walk_to=[0.2, 0.2])], camera="pan_right"),
        board("s03", "document", ["c2", "c3"], "Illustrative cover-identity card.",
              {"title": "COVER IDENTITY", "lines": ["Name used: Harry Sawyer", "Cover: diesel engineer", "Office: Manhattan"]}),
        recon("s04", ["c4"], "Behind the mirror: a dark observation room, an agent with a film camera on a tripod and headphones on the desk.",
              spec=interior("plain", "#2c2f33", "concrete", "#2a2a2a", "spot", "#cfe2ff", [it("two_way_mirror", "wall", 0.5, 1.4, 0.3),
                   it("camera_tripod", "mid", 0.35, 1.1, color="#3a3a3a"), it("table", "mid", 0.75, 1.0, color="#4a3a2a"), it("headphones", "mid", 0.78),
                   it("radio", "mid", 0.7)], tint="#1e2a33", lx=0.5),
              figures=[fig("agent", 1.1, 0.0, "stand")], camera="static", required=["two_way_mirror", "camera_tripod"]),
        recon("s05", ["c5"], "Night radio room with a 1940s shortwave set, headphones and a pinned map.",
              spec=interior("plain", "#3a3f3a", "wood", "#3a2a1e", "lamp", "#b8e0c8", [it("table", "mid", 0.5, 1.2, color="#4a3a2a"), it("radio", "mid", 0.45),
                   it("headphones", "mid", 0.58), it("map_pinned", "wall", 0.5, 1.1, 0.25), it("clock", "wall", 0.85, 0.7, 0.15),
                   it("cabinet", "back", 0.12, color="#5a5e5a")], tint="#1e3430"),
              figures=[fig("agent", -0.5, 0.15, "sit")], camera="dolly_in", required=["radio", "headphones"]),
        recon("s06", ["c1"], "June 1941 street at night, agents and a dark sedan outside an office building, arrest implied, no weapons.",
              setting="street_night", figures=[fig("agent", -0.6, 0.2, "point"), fig("spy_2", 0.6, 0.1)], camera="wide"),
        board("s07", "timeline", ["c6", "c7"], "Timeline of the case outcome.",
              {"title": "HOW IT ENDED", "events": [{"date": "June 1941", "text": "Agents arrest the ring"},
                                                   {"date": "Dec 7, 1941", "text": "Pearl Harbor"},
                                                   {"date": "Dec 13, 1941", "text": "All 33 convicted or pleaded guilty"},
                                                   {"date": "Jan 2, 1942", "text": "Over 300 years of sentences"}]}),
        recon("s08", ["c7"], "1941 federal courtroom, judge bench and wooden pews, two silhouettes at the defense table.",
              setting="courtroom", figures=[fig("spy_1", -0.4, 0.2), fig("spy_2", 0.3, 0.2)], camera="pan_left"),
        board("s09", "title_card", ["c8"], "Closing case folder card.", {"text": "The largest U.S. spy case to end in convictions"}, lower_third="CASE CLOSED"),
    ]
    lines = [("s01", "Before Pearl Harbor, a fake office helped the FBI catch thirty-three Nazi spies.", ["c1", "c4"]),
             ("s02", "The bait was William Sebold, a double agent working for the FBI.", ["c2"]),
             ("s03", "As 'Harry Sawyer,' a diesel engineer, he welcomed spies to his Manhattan office.", ["c2", "c3"]),
             ("s04", "Behind a two-way mirror, agents were recording every meeting.", ["c4"]),
             ("s05", "The FBI even ran the ring's shortwave radio station.", ["c5"]),
             ("s06", "In June 1941, agents moved in.", ["c1"]),
             ("s07", "Six days after Pearl Harbor, every member had pleaded guilty or been convicted.", ["c6"]),
             ("s08", "Together, they were sentenced to more than three hundred years in prison.", ["c7"]),
             ("s09", "It is still the largest U.S. espionage case to end in convictions.", ["c8"])]
    return assemble(base, scenes, lines, "33 Nazi spies walked into an *FBI trap*")


# ========================================================================================== 3. Baby Face Nelson
def nelson():
    S = [src("fbi", "Federal Bureau of Investigation (archived famous case)", "https://webarchive.library.unt.edu/web/20120925022314/http://www.fbi.gov/about-us/history/famous-cases/baby-face-nelson",
             "fbi", title="\"Baby Face\" Nelson"),
         src("fbi_byte", "Federal Bureau of Investigation (A Byte Out of History, archived)", "https://webarchive.library.unt.edu/eot2008/20080917061238/http:/www.fbi.gov/page2/nov04/babyface112904.htm",
             "fbi", title="Man on the Run: The Last Hours of \"Baby Face\" Nelson"),
         src("fbi_honor", "Federal Bureau of Investigation, Hall of Honor", "https://www.fbi.gov/history/hall-of-honor/samuel-p-cowley", "fbi", title="Samuel P. Cowley"),
         src("current_fbi", "Federal Bureau of Investigation", "https://www.fbi.gov/history/cases-and-criminals/lester-gillis-baby-face-nelson", "fbi")]
    C = [claim("c1", "Nelson ended up killing three FBI agents, more than anyone in history.", ["fbi_byte"], "high",
               "Nelson ended up killing three FBI agents, more than anyone in history."),
         claim("c2", "Baby Face Nelson was born Lester M. Gillis on December 6, 1908, in Chicago.", ["fbi"], "medium",
               "\"Baby Face\" Nelson was born Lester M. Gillis on December 6, 1908, in Chicago, Illinois."),
         claim("c3", "Despite his boyish looks, which gave him the nickname, he was violent; eventually even Dillinger refused to rob banks with him.", ["fbi_byte"], "high",
               "his boyish looks (thus the nickname), Nelson was a callous killer with a violent temper. Eventually even Dillinger refused to rob banks with him."),
         claim("c4", "On November 27, 1934, Nelson was seen driving a stolen car; two agents spotted it near Barrington, Illinois.", ["fbi"], "high",
               "On November 27, 1934, Cowley received word that Nelson had been seen driving a stolen car. Two Special Agents spotted the vehicle near Barrington, Illinois."),
         claim("c5", "Inspector Samuel Cowley and Special Agent Herman Hollis pursued Nelson.", ["fbi"], "high",
               "Inspector Cowley and Special Agent Herman Edward Hollis approached in another automobile and began pursuing Nelson and Chase."),
         claim("c6", "The gun battle lasted only four or five minutes; Hollis was killed and Cowley was mortally wounded.", ["fbi"], "high",
               "Special Agent Hollis was killed during the gun battle which lasted only four or five minutes. Inspector Cowley, mortally wounded,"),
         claim("c7", "Cowley died the following day.", ["fbi_honor"], "high", "SA Hollis died the same day and Inspector Cowley died the following day."),
         claim("c8", "Nelson was severely wounded and his body was later found in a ditch near a cemetery.", ["fbi_byte"], "high",
               "a ditch near a cemetery.")]
    base = common("2026-11-19-baby-face-nelson-1934-01-en",
                  {"case_id": "baby-face-nelson-1934", "title": "The Gangster Who Killed Three FBI Agents", "jurisdiction": "Illinois, United States",
                   "event_date": "1934-11-27", "judicial_status": "closed_no_charges", "judicial_status_source_ids": ["fbi"], "judicial_status_checked_at": TODAY},
                  [{"person_id": "p_nelson", "role": "suspect", "named_in_video": True, "is_minor": False},
                   {"person_id": "p_agents", "role": "victim", "named_in_video": True, "is_minor": False}],
                  [{"cast_id": "nelson", "person_id": "p_nelson", "representation": "silhouette", "visual_description": "Anonymous 1930s silhouette, flat cap"},
                   {"cast_id": "agent_1", "person_id": "p_agents", "representation": "generic_figure", "visual_description": "Generic 1934 federal agent, fedora",
                    "traits": {"build": "average", "hat": "fedora"}},
                   {"cast_id": "agent_2", "person_id": "p_agents", "representation": "generic_figure", "visual_description": "Generic 1934 federal agent, fedora",
                    "traits": {"build": "average", "hat": "fedora"}}],
                  S, C, "pursuit")
    road = lambda extra=(), time="dusk": exterior("hills", "street", "#3a3a36", "sun", "#ffb878", [it("fence", "back", 0.5, 1.0, color="#6e5236"),
                                                   it("pine", "back", 0.15, color="#3a5a3a"), it("tree", "back", 0.85, color="#4a6a3a"), *extra], time=time)
    scenes = [
        recon("s01", ["c1"], "1934 country road at dusk, a dark sedan parked by a fence, lone silhouette in a flat cap beside it.",
              spec=road([it("car_sedan", "mid", 0.62, 1.1, color="#2a2a2a")]), figures=[fig("nelson", -0.5, 0.25)], camera="close_up", required=["car_sedan"]),
        recon("s02", ["c2", "c3"], "1920s Chicago street at night, brick buildings, streetlamp, young silhouette under a wanted poster.",
              spec=exterior("city", "street", "#2a2b2e", "streetlamp", "#ffd9a0", [it("streetlamp", "back", 0.2), it("wanted_poster", "wall", 0.72, 1.1, 0.45),
                    it("fence", "back", 0.75, 0.9, color="#3a3a3a"), it("trash_can", "mid", 0.12, color="#4a4a4a"), it("car_sedan", "back", 0.55, 0.8, color="#3a3a3a")]),
              figures=[fig("nelson", -0.2, 0.2)], camera="dolly_in", required=["wanted_poster"]),
        recon("s03", ["c3"], "1934 small-town bank lobby with counter and safe, two silhouettes leaving, no weapons shown.",
              spec=interior("paneled", "#7a6a50", "tile", "#8a8070", "window", "#ffe1b0", [it("counter", "mid", 0.55, 1.0, color="#6e5236"),
                   it("safe", "back", 0.85, 1.0, color="#4a4f55"), it("clock", "wall", 0.5, 0.8, 0.15), it("window", "wall", 0.18, 1.0, 0.3),
                   it("cash_register", "mid", 0.55)], time="day", tint="#3a3020"),
              figures=[fig("nelson", -0.8, 0.25, walk_to=[-1.4, 0.25])], camera="pan_left", required=["safe"]),
        recon("s04", ["c4"], "Highway near Barrington at dusk: an agents' sedan behind a dark stolen car, 1934 road signs.",
              spec=road([it("car_sedan", "back", 0.25, 0.8, color="#4a4f55"), it("car_sedan", "mid", 0.78, 0.85, color="#2a2a2a")]),
              camera="pan_right", required=["car_sedan"]),
        board("s05", "map", ["c4", "c5"], "Simplified illustrative map of the chase, not a real map.",
              {"title": "NOV. 27, 1934", "points": [{"label": "Car spotted", "x": 0.2, "y": 0.25}, {"label": "Pursuit", "x": 0.55, "y": 0.5},
                                                     {"label": "Barrington, Illinois", "x": 0.75, "y": 0.78}], "route": [0, 1, 2]}),
        recon("s06", ["c5", "c6"], "Two agents' sedan stopped at a park entrance, smoke-free, tense standoff implied, no weapons shown.",
              spec=road([it("car_sedan", "back", 0.2, 0.8, color="#4a4f55"), it("car_sedan", "back", 0.82, 0.8, color="#2a2a2a", flip=True),
                         it("bush", "front", 0.88, 0.8, color="#3a5a3a")], time="day"),
              figures=[fig("agent_1", -0.9, 0.2), fig("agent_2", 0.2, 0.3)], camera="wide"),
        board("s07", "document", ["c6", "c7"], "Illustrative memorial card for the two agents.",
              {"title": "IN THE LINE OF DUTY", "lines": ["Agent Herman E. Hollis", "Died: November 27, 1934", "Insp. Samuel P. Cowley",
                                                         "Died: November 28, 1934"]}),
        recon("s08", ["c8"], "Lonely roadside ditch near a cemetery fence at night, an abandoned car; no body shown.",
              spec=exterior("hills", "grass", "#2a3324", "moon", "#a9c8d8", [it("fence", "back", 0.5, 1.0, color="#4a4a44"), it("pine", "back", 0.2, color="#2a4030"),
                    it("rock", "mid", 0.75, 1.0, color="#5a5a52"), it("car_sedan", "back", 0.82, 0.8, color="#3a3a3a"), it("streetlamp", "back", 0.1)]),
              camera="dolly_in"),
        board("s09", "title_card", ["c1"], "Closing case folder card.", {"text": "Two agents never came home"}, lower_third="CASE CLOSED 1934"),
    ]
    lines = [("s01", "Baby Face Nelson killed three FBI agents, more than anyone in history.", ["c1"]),
             ("s02", "Born Lester Gillis in Chicago, he got his nickname from his boyish looks.", ["c2", "c3"]),
             ("s03", "He was so violent that eventually even John Dillinger refused to rob banks with him.", ["c3"]),
             ("s04", "On November 27, 1934, agents spotted his stolen car near Barrington, Illinois.", ["c4"]),
             ("s05", "Inspector Samuel Cowley and Agent Herman Hollis raced after him.", ["c5"]),
             ("s06", "The gun battle lasted four or five minutes.", ["c6"]),
             ("s07", "Hollis died that day. Cowley died the next.", ["c6", "c7"]),
             ("s08", "Nelson was badly wounded too, and his body was later found in a ditch near a cemetery.", ["c8"]),
             ("s09", "The FBI still honors both agents in its Hall of Honor.", ["c7"])]
    return assemble(base, scenes, lines, "He killed *three FBI agents*")


# ============================================================================================ 4. John Dillinger
def dillinger():
    S = [src("fbi_byte_escape", "Federal Bureau of Investigation (archived)", "https://webarchive.library.unt.edu/eot2008/20090512023806/http://www.fbi.gov/page2/march09/dillinger_030609.html",
             "fbi", title="Dillinger's Crown Point escape"),
         src("fbi_byte_fall", "Federal Bureau of Investigation", "https://www.fbi.gov/news/stories/2004/july/dillinger_072304/", "fbi",
             title="A Byte Out of History: Fall of John Dillinger"),
         src("fbi_podcast", "Federal Bureau of Investigation", "https://www.fbi.gov/news/podcasts/inside/public-enemy-1.mp3/view", "fbi", title="Public Enemy #1"),
         src("britannica", "Encyclopaedia Britannica", "https://www.britannica.com/print/article/163575", "britannica", primary=False, typ="encyclopedia"),
         src("pbs", "PBS American Experience", "https://www.pbs.org/wgbh/americanexperience/features/dillinger-john-dillinger-timeline", "pbs", primary=False, typ="media"),
         src("chm", "Chicago History Museum", "https://www.chicagohistory.org/public-enemy-number-one-the-complicated-historical-legacy-of-john-dillinger/", "chm",
             primary=False, typ="museum")]
    C = [claim("c1", "On March 3, 1934, Dillinger escaped from the Lake County Jail in Crown Point, Indiana, considered escape-proof.", ["fbi_byte_escape", "britannica"], "high",
               "Dillinger was extradited to Indiana and lodged in the Crown Point jail, which was considered escape-proof. However, on March 3, 1934"),
         claim("c2", "Dillinger escaped with the help of a wooden gun he claimed to have carved.", ["pbs"], "medium",
               "Dillinger escapes from Crown Point with the help of a wooden gun he claims to have carved from a washboard", status="reported_allegation",
               attribution="Dillinger's own claim, as reported by PBS American Experience"),
         claim("c3", "He drove a stolen car, the sheriff's, across a state line into Illinois, a federal offense.", ["fbi_podcast", "britannica"], "high",
               "drove a stolen car across a state line (the sheriff's car he stole when making his escape from the jail at Crown Point, Indiana and driving it into Illinois)"),
         claim("c4", "He became the chief target of the FBI, then called the Bureau of Investigation, and was deemed Public Enemy #1.", ["fbi_podcast"], "high",
               "he became the chief target of the FBI (then called the Bureau of Investigation) in the spring of 1934"),
         claim("c5", "A tip from Anna Sage helped agents close in on Dillinger.", ["chm"], "medium",
               "thanks to a tip from Ana Cumpănaș, an associate of Dillinger, Hoover’s agents were able to close in on Dillinger"),
         claim("c6", "On July 22, 1934, he saw the crime film Manhattan Melodrama at Chicago's Biograph Theater.", ["fbi_byte_fall"], "medium",
               "The movie playing at the Biograph Theater on this hot, muggy summer night was Manhattan Melodrama"),
         claim("c7", "Leaving the theater, he attempted to escape and was shot by agents.", ["britannica", "chm"], "high",
               "He attempted to escape but was shot to death in the alley."),
         claim("c8", "His escape from Crown Point to his death lasted 141 days (March 3 to July 22, 1934).", ["fbi_byte_escape", "fbi_byte_fall"], "low",
               "Calculated from documented dates: March 3, 1934 and July 22, 1934.")]
    base = common("2026-11-19-john-dillinger-1934-01-en",
                  {"case_id": "john-dillinger-1934", "title": "The Escape-Proof Jail That Couldn't Hold Dillinger", "jurisdiction": "Indiana and Illinois, United States",
                   "event_date": "1934-07-22", "judicial_status": "closed_no_charges", "judicial_status_source_ids": ["fbi_byte_fall"], "judicial_status_checked_at": TODAY},
                  [{"person_id": "p_dillinger", "role": "suspect", "named_in_video": True, "is_minor": False},
                   {"person_id": "p_sage", "role": "witness", "named_in_video": True, "is_minor": False}],
                  [{"cast_id": "dillinger", "person_id": "p_dillinger", "representation": "silhouette", "visual_description": "Anonymous 1930s silhouette, straw hat"},
                   {"cast_id": "informant", "person_id": "p_sage", "representation": "generic_figure", "visual_description": "Generic 1930s woman, dress",
                    "traits": {"build": "average", "presentation": "female"}},
                   {"cast_id": "agent", "representation": "generic_figure", "visual_description": "Generic 1934 federal agent, fedora", "traits": {"build": "average", "hat": "fedora"}},
                   {"cast_id": "guard", "representation": "generic_figure", "visual_description": "Generic 1934 jail guard", "traits": {"build": "average"}}],
                  S, C, "dread")
    cell = interior("concrete", "#6a6e70", "concrete", "#4a4a48", "overhead", "#e8d8b0", [it("bars", "wall", 0.5, 1.5, 0.3),
                    it("bench", "mid", 0.25, 1.0, color="#5a4a3a"), it("clock", "wall", 0.88, 0.7, 0.12), it("trash_can", "mid", 0.85, 0.8, color="#4a4a4a")],
                    tint="#3a2c1e")
    scenes = [
        recon("s01", ["c1"], "1934 county jail cell block, heavy bars, a lone silhouette behind them under a hard overhead lamp.",
              spec=cell, figures=[fig("dillinger", 0.0, 0.1)], camera="close_up", required=["bars"]),
        recon("s02", ["c1", "c2"], "Jail corridor, guard figure looking away, silhouette slipping past toward the exit door; no weapon visible.",
              setting="prison_corridor", figures=[fig("guard", 0.8, 0.0), fig("dillinger", -0.8, 0.25, walk_to=[-1.4, 0.25])], camera="pan_left"),
        recon("s03", ["c3"], "Country road in daylight, the sheriff's sedan speeding away from Indiana toward Illinois.",
              # la fuga fue de día (3 de marzo de 1934); la versión nocturna con bruma salió casi sin bordes y la puerta visual la bloqueó
              spec=exterior("hills", "street", "#4a4a46", "sun", "#ffe1b0", [it("car_sedan", "mid", 0.55, 1.1, color="#2f3a4a"), it("mailbox", "mid", 0.12, color="#3a4a6a"),
                    it("pine", "back", 0.85, color="#2a4030"), it("fence", "back", 0.5, 1.0, color="#6e5236"), it("tree", "back", 0.2, color="#4a6a3a")],
                    time="day", haze=False),
              camera="pan_right", required=["car_sedan"]),
        board("s04", "document", ["c3", "c4"], "Illustrative case note about federal jurisdiction.",
              {"title": "FEDERAL CASE", "lines": ["Stolen car", "Crossed a state line", "Bureau of Investigation", "joins the hunt"]}),
        recon("s05", ["c4"], "1934 newsroom: wanted poster on the wall, typewriters, newspapers stacked on desks.",
              spec=interior("plain", "#8a8068", "wood", "#5a4632", "overhead", "#ffe1b0", [it("wanted_poster", "wall", 0.5, 1.3, 0.25),
                   it("desk", "mid", 0.3, 1.0, color="#5a4030"), it("typewriter", "mid", 0.3), it("desk", "mid", 0.78, 1.0, color="#5a4030"),
                   it("papers", "mid", 0.78), it("clock", "wall", 0.85, 0.7, 0.12)], time="day", tint="#4a3a24"),
              camera="dolly_in", required=["wanted_poster"]),
        recon("s06", ["c5"], "Dim 1934 apartment kitchen, a woman on the telephone, agent's notepad on the table.",
              spec=interior("wallpaper", "#6a5a48", "wood", "#4a3526", "lamp", "#ffd9a0", [it("table", "mid", 0.6, 1.0, color="#6e5236"), it("phone", "mid", 0.62),
                   it("radio", "back", 0.15), it("window", "wall", 0.8, 0.9, 0.3), it("clock", "wall", 0.3, 0.7, 0.15)], tint="#3a2c1e"),
              figures=[fig("informant", 0.4, 0.2, "phone")], camera="close_up"),
        board("s07", "calendar", ["c6"], "Calendar page for the night at the theater.",
              {"title": "Biograph Theater, Chicago", "date": {"month": "JULY", "day": "22", "year": "1934"}}),
        recon("s08", ["c6", "c7"], "Chicago theater entrance at night, glowing marquee lights, agents waiting in the shadows, a lone silhouette walking out.",
              spec=exterior("city", "street", "#2a2b2e", "streetlamp", "#ffd46a", [it("marquee", "back", 0.5, 1.1, color="#7a2a24"),
                    it("streetlamp", "mid", 0.12), it("car_sedan", "mid", 0.85, 0.9, color="#2a2a2a")], haze=True),
              figures=[fig("dillinger", 0.0, 0.1, walk_to=[0.5, 0.2]), fig("agent", -1.1, 0.3), fig("agent", 1.2, 0.35)], camera="wide",
              required=["marquee"]),
        board("s09", "title_card", ["c8"], "Closing case folder card.", {"text": "His freedom lasted 141 days"}, lower_third="CASE CLOSED 1934"),
    ]
    lines = [("s01", "In 1934, John Dillinger broke out of a jail called escape-proof.", ["c1"]),
             ("s02", "He reportedly bluffed his way out with a gun carved from wood.", ["c2"]),
             ("s03", "Then he took the sheriff's own car and drove it across the state line into Illinois.", ["c3"]),
             ("s04", "That made it a federal case, and the Bureau of Investigation joined the hunt.", ["c3", "c4"]),
             ("s05", "He became Public Enemy Number One.", ["c4"]),
             ("s06", "Months later, a woman named Anna Sage tipped off agents.", ["c5"]),
             ("s07", "On July 22, 1934, Dillinger went to see a gangster movie at Chicago's Biograph Theater.", ["c6"]),
             ("s08", "Agents were waiting outside. When he tried to run, they shot him.", ["c7"]),
             ("s09", "From escape to the end, his freedom lasted just one hundred forty-one days.", ["c8"])]
    return assemble(base, scenes, lines, "He broke out of an *escape-proof* jail")


# ===================================================================================================== 5. Enron
def enron():
    S = [src("fbi", "Federal Bureau of Investigation", "https://www.fbi.gov/history/famous-cases/enron", "fbi", title="Enron"),
         src("doj", "U.S. Department of Justice", "https://www.usdoj.gov/opa/pr/2006/September/06_crm_647.html", "doj", title="DOJ press release 06-647"),
         src("fbi_houston", "FBI Houston", "https://www.fbi.gov/resolveuid/61d2a4c8a4d04aad8441b773c752cce2/view", "fbi", title="FBI Houston Marks 10-Year Anniversary of Enron Case"),
         src("fbi_2006", "Federal Bureau of Investigation (archived)", "https://webarchive.library.unt.edu/eot2008/20090512005445/http:/www.fbi.gov/page2/dec06/enron121306.htm",
             "fbi", title="A Look Back at the Enron Case")]
    C = [claim("c1", "Enron was once the nation's seventh largest company, with stock trading as high as $80 per share in August 1999.", ["doj"], "high",
               "Enron, once the nation’s seventh largest company with stock trading as high as $80 per share in August 1999"),
         claim("c2", "Enron filed for bankruptcy protection on December 2, 2001, and its stock became virtually worthless.", ["doj", "fbi"], "high",
               "filed for bankruptcy protection on Dec. 2, 2001, and its stock became virtually worthless."),
         claim("c3", "Enron used a web of partnerships to generate false profits and hide its true debt.", ["fbi"], "high",
               "using a web of partnerships to generate false profits and hiding Enron’s true debt"),
         claim("c4", "More than 3,000 boxes of evidence and more than four terabytes of digitized data were collected by FBI agents.", ["fbi"], "high",
               "More than 3,000 boxes of evidence and more than four terabytes of digitized data were collected by FBI agents"),
         claim("c5", "The collapse led to the most complex white-collar crime investigation in the FBI's history and a multi-agency Enron Task Force.", ["fbi"], "high",
               "precipitated what would become the most complex white-collar crime investigation in the FBI’s history"),
         claim("c6", "Jeffrey Skilling was convicted on 19 of 28 counts.", ["fbi_houston"], "high",
               "Jeffrey Skilling was convicted on 19 of 28 counts."),
         claim("c7", "The bankruptcy took with it the nest eggs of thousands of employees and stockholders.", ["fbi_2006"], "medium",
               "took with it the nest eggs of thousands of employees and stockholders")]
    base = common("2026-11-19-enron-2001-01-en",
                  {"case_id": "enron-2001", "title": "The $80 Stock That Became Worthless", "jurisdiction": "Houston, Texas, United States",
                   "event_date": "2001-12-02", "judicial_status": "convicted_final", "judicial_status_source_ids": ["fbi_houston", "doj"],
                   "judicial_status_checked_at": TODAY},
                  [{"person_id": "p_skilling", "role": "convicted", "named_in_video": True, "is_minor": False, "conviction_source_ids": ["fbi_houston"]},
                   {"person_id": "p_staff", "role": "victim", "named_in_video": False, "is_minor": False}],
                  [{"cast_id": "exec", "person_id": "p_skilling", "representation": "silhouette", "visual_description": "Anonymous executive silhouette, suit"},
                   {"cast_id": "agent", "representation": "generic_figure", "visual_description": "Generic 2002 FBI agent", "traits": {"build": "average"}},
                   {"cast_id": "employee", "person_id": "p_staff", "representation": "generic_figure", "visual_description": "Generic office employee",
                    "traits": {"build": "average"}}],
                  S, C, "conspiracy")
    tower = interior("plain", "#4a5560", "carpet", "#2e3440", "neon", "#5fd8ff", [it("ticker_board", "wall", 0.5, 1.3, 0.2),
                     it("desk", "mid", 0.3, 1.0, color="#3a3f48"), it("computer_crt", "mid", 0.3), it("desk", "mid", 0.78, 1.0, color="#3a3f48"),
                     it("monitors", "wall", 0.82, 0.8, 0.55), it("plant", "back", 0.1, color="#3a6a4a")], tint="#1e1838")
    scenes = [
        recon("s01", ["c1", "c2"], "2001 trading floor at night, a stock ticker board glowing red, an executive silhouette staring at it.",
              spec=tower, figures=[fig("exec", 0.0, 0.2)], camera="close_up", required=["ticker_board"]),
        recon("s02", ["c1"], "Glass office tower lobby at day, corporate desks and monitors, busy and prosperous.",
              spec=interior("tiles", "#9aa4ae", "tile", "#8a8f96", "window", "#e8f0ff", [it("counter", "mid", 0.5, 1.1, color="#4a4f55"), it("computer_crt", "mid", 0.42),
                   it("plant", "back", 0.12, color="#3a6a4a"), it("plant", "back", 0.88, color="#3a6a4a"), it("window", "wall", 0.25, 1.0, 0.3),
                   it("window", "wall", 0.75, 1.0, 0.3)], time="day", tint="#45505c"),
              figures=[fig("employee", -0.7, 0.2), fig("employee", 0.8, 0.1)], camera="wide"),
        recon("s03", ["c3"], "Accounting office at night: ledgers, papers and a desk lamp, charts pinned on the wall.",
              spec=interior("plain", "#3a4048", "carpet", "#2a2e34", "lamp", "#b8e0c8", [it("desk", "mid", 0.55, 1.1, color="#3a3f48"), it("ledger", "mid", 0.5),
                   it("papers", "mid", 0.62), it("desk_lamp", "mid", 0.68), it("map_pinned", "wall", 0.5, 1.0, 0.25), it("shredder", "mid", 0.15, 0.9, color="#4a4f55")],
                   tint="#1e3430"), figures=[fig("exec", 0.7, 0.1, "sit")], camera="dolly_in", required=["ledger"]),
        board("s04", "calendar", ["c2"], "Calendar page of the bankruptcy date.",
              {"title": "Enron files for bankruptcy", "date": {"month": "DEC", "day": "2", "year": "2001"}}),
        recon("s05", ["c4"], "Office corridor stacked with evidence boxes, FBI agents carrying more boxes out.",
              spec=interior("plain", "#5a6068", "carpet", "#3a3f48", "overhead", "#e8e0c8", [it("file_boxes", "mid", 0.25, 1.2, color="#b38f5a"),
                   it("file_boxes", "mid", 0.78, 1.1, color="#a07a4c"), it("boxes", "front", 0.5, 1.0, color="#c49d68"), it("door", "back", 0.5, 1.0, color="#4a4f55")],
                   tint="#2e3440"), figures=[fig("agent", -0.3, 0.2), fig("agent", 0.4, 0.1)], camera="pan_right", required=["file_boxes"]),
        recon("s06", ["c4"], "Forensic computer lab, rows of monitors and CRT computers, an analyst at work.",
              spec=interior("plain", "#2e3440", "tile", "#3a3f48", "tv", "#9ad0ff", [it("monitors", "wall", 0.5, 1.2, 0.3), it("desk", "mid", 0.5, 1.2, color="#3a3f48"),
                   it("computer_crt", "mid", 0.42), it("computer_crt", "mid", 0.6), it("cabinet", "back", 0.12, color="#4a4f55")], tint="#22384f"),
              figures=[fig("agent", 0.0, 0.2, "sit")], camera="dolly_in", required=["computer_crt"]),
        board("s07", "evidence_board", ["c4", "c5"], "Corkboard summary of the investigation scale.",
              {"title": "THE INVESTIGATION", "items": [{"type": "note", "text": "3,000+ boxes"}, {"type": "document", "text": "4+ terabytes of data"},
                                                       {"type": "stamp", "text": "TASK FORCE"}], "links": [[0, 1]]}),
        recon("s08", ["c6"], "2006 federal courtroom, judge's bench and jury box, executive silhouette at the defense table.",
              setting="courtroom", figures=[fig("exec", 0.2, 0.2)], camera="pan_left"),
        board("s09", "title_card", ["c7"], "Closing case folder card.", {"text": "Thousands lost their savings"}, lower_third="CASE CLOSED"),
    ]
    lines = [("s01", "Enron stock once sold for eighty dollars. By December 2001, it was almost worthless.", ["c1", "c2"]),
             ("s02", "It had been America's seventh largest company.", ["c1"]),
             ("s03", "Behind it, a web of partnerships created false profits and hid billions in debt.", ["c3"]),
             ("s04", "On December 2, 2001, Enron filed for bankruptcy.", ["c2"]),
             ("s05", "FBI agents hauled away more than three thousand boxes of evidence,", ["c4"]),
             ("s06", "plus over four terabytes of digital data.", ["c4"]),
             ("s07", "It became the most complex white-collar investigation in FBI history.", ["c5"]),
             ("s08", "Former chief executive Jeffrey Skilling was convicted on nineteen counts.", ["c6"]),
             ("s09", "And thousands of employees and stockholders lost their nest eggs.", ["c7"])]
    sb = assemble(base, scenes, lines, "An *$80* stock that became worthless")
    # "billions in debt" no figura literalmente en la fuente: la frase se ajusta a lo documentado
    sb["narration"]["segments"][2]["text"] = "Behind it, a web of partnerships created false profits and hid its true debt."
    sb["narration"]["full_text"] = " ".join(s["text"] for s in sb["narration"]["segments"])
    return sb


# ============================================================================== 6–9. Guiones existentes (parche dirigido)
def load(ep):
    return json.loads((OUT / f"{ep}.json").read_text(encoding="utf-8"))


def lindbergh():
    sb = load("2026-11-18-lindbergh-ransom-1932-02-en")
    segs = {s["scene_id"]: s for s in sb["narration"]["segments"]}
    segs["s01"]["text"] = "A ladder, a ransom note, and an empty nursery. This was the Lindbergh kidnapping."
    sc = {s["scene_id"]: s for s in sb["scenes"]}
    # El render del 20/11 mostró que el director visual sustituía el exterior con la escalera por un dormitorio
    # (sin escalera en el gancho) y componía una noche con niebla sin bordes: se fijan las escenas clave.
    for sid, cam in (("s01", "dolly_in"), ("s04", "wide")):
        st = sc[sid]["staging"]
        st.update({"setting": "nursery_exterior_1932", "spec_locked": True, "required_props": ["ladder"], "camera": cam})
        st["props"] = sorted(set(st.get("props") or []) | {"ladder"})
        st.pop("spec", None)
    sc["s03"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["window"], "figures": [],
                                 "spec": interior("wallpaper", "#6a6a5a", "wood", "#4a3526", "moon", "#a9c8d8", [
                                     it("window", "wall", 0.5, 1.2, 0.3), it("bed", "mid", 0.5, 0.8, color="#d8d0c0"),
                                     it("rug", "back", 0.5, 1.0, color="#6a4a3a"), it("frame", "wall", 0.18, 0.7, 0.3),
                                     it("armchair", "mid", 0.15, 0.9, color="#5a6a5a")], tint="#2c4450")})
    sc["s06"]["board"] = {"title": "FOLLOWING THE MONEY", "items": [{"type": "note", "text": "Ransom paid in gold certificates"},
                                                                    {"type": "document", "text": "Serial numbers tracked"},
                                                                    {"type": "photo_placeholder", "text": "Ransom money"}], "links": [[0, 1], [1, 2]]}
    sc["s10"]["board"] = {"text": "A gas station bill led to an arrest"}
    sc["s10"]["lower_third"] = "CASE CLOSED 1936"
    return refresh(sb, "A *ladder* was left at the window")


def capone():
    sb = load("2026-11-19-al-capone-1931-01-en")
    segs = {s["scene_id"]: s for s in sb["narration"]["segments"]}
    segs["s01"]["text"] = "Al Capone seemed untouchable, until investigators followed his money."
    sc = {s["scene_id"]: s for s in sb["scenes"]}
    sc["s08"]["board"] = {"title": "SENTENCE", "lines": ["October 1931", "Federal income tax evasion", "11 years in prison"]}
    # s04: inserto con dinero; s09: oficina con libros de cuentas (objetos que cuentan la historia)
    sc["s04"]["staging"]["props"] = ["cash_stack"]
    sc["s09"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["ledger"],
                                 "spec": interior("paneled", "#5a4a3c", "wood", "#3a2a1e", "lamp", "#ffd9a0", [
                                     it("desk", "mid", 0.55, 1.1, color="#5a4030"), it("ledger", "mid", 0.5), it("cash", "mid", 0.62),
                                     it("desk_lamp", "mid", 0.68), it("cabinet", "back", 0.12, color="#5a4a3c"), it("clock", "wall", 0.8, 0.7, 0.15),
                                     it("blinds", "wall", 0.35, 1.0, 0.3)], tint="#3a2c1e")})
    sb["style"]["music"] = "dread"   # "noir" desatura casi a blanco y negro: rompía la paleta del canal
    return refresh(sb, "Not a gunfight. *Taxes* took him down")


def alcatraz():
    sb = load("2026-11-19-alcatraz-escape-1962-03-en")
    sc = {s["scene_id"]: s for s in sb["scenes"]}
    cellblock = lambda extra=(), figs=(): interior("concrete", "#6a6e70", "concrete", "#4a4a48", "overhead", "#d6dde6", [
        it("bars", "wall", 0.5, 1.5, 0.3), *extra], tint="#2c4450", haze=True)
    sc["s01"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["raincoat_raft"],
                                 "spec": exterior("water", "sand", "#5a5a52", "moon", "#a9c8d8", [it("raincoat_raft", "front", 0.5, 1.1),
                                     it("rock", "mid", 0.15, 1.0, color="#4a4a44"), it("rock", "mid", 0.85, 1.2, color="#5a5a52")], weather="fog", haze=True)})
    if not any(c["cast_id"] == "west" for c in sb["cast"]):
        sb["cast"].append({"cast_id": "west", "person_id": "p_escapees", "representation": "silhouette", "visual_description": "Anonymous silhouette"})
    sc["s03"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["vent_grille"],
                                 "figures": [fig("west", 0.5, 0.15, "stand")],
                                 "spec": cellblock([it("vent_grille", "wall", 0.3, 1.1, 0.7), it("bed", "mid", 0.75, 0.9, color="#5a6a7a"),
                                                    it("wall_shelf", "wall", 0.75, 0.8, 0.15, color="#5a4a3a")])})
    sc["s04"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["vent_grille", "spoon_tools"],
                                 "spec": cellblock([it("vent_grille", "wall", 0.3, 1.0, 0.75), it("table", "mid", 0.7, 0.9, color="#5a4a3a"),
                                                    it("spoon_tools", "mid", 0.7), it("bed", "mid", 0.28, 0.9, color="#5a6a7a")])})
    sc["s05"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["dummy_bed"], "figures": [],
                                 "spec": cellblock([it("dummy_bed", "mid", 0.5, 1.2, color="#6a7a8a"), it("vent_grille", "wall", 0.85, 0.8, 0.8)])})
    sc["s06"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["raincoat_raft"],
                                 "spec": interior("concrete", "#5a5e60", "concrete", "#3a3a38", "lamp", "#d8c9a3", [
                                     it("raincoat_raft", "mid", 0.5, 1.2), it("crate", "back", 0.15, 0.9, color="#6e5236"),
                                     it("boxes", "back", 0.85, 0.8, color="#8a7050"), it("vent_grille", "wall", 0.5, 0.9, 0.3)], tint="#2c4450")})
    # s07: el tejado de la prisión de noche (antes: una calle de ciudad genérica)
    sc["s07"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["fence"],
                                 "figures": [fig("escapee_1", -0.8, 0.1), fig("escapee_2", 0.0, 0.2), fig("escapee_3", 0.8, 0.1)],
                                 "spec": exterior("water", "concrete", "#4a4a48", "moon", "#a9c8d8", [it("fence", "back", 0.5, 1.2, color="#3a3a38"),
                                     it("barrel", "mid", 0.12, 0.8, color="#4a4a44"), it("crate", "mid", 0.88, 0.8, color="#5a4a3a")], haze=True)})
    # s08: West se queda atrás, junto a su rejilla sin terminar (antes: pasillo vacío, marcado como plano vacío por la puerta visual)
    sc["s08"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["vent_grille"],
                                 "figures": [fig("west", 0.45, 0.2, "stand")],
                                 "spec": cellblock([it("vent_grille", "wall", 0.25, 1.2, 0.75), it("bed", "mid", 0.78, 0.9, color="#5a6a7a"),
                                                    it("spoon_tools", "mid", 0.2)])})
    sc["s09"]["staging"].update({"setting": "generated", "spec_locked": True, "required_props": ["raincoat_raft"],
                                 "spec": exterior("water", "sand", "#4a4a44", "moon", "#a9c8d8", [it("raincoat_raft", "front", 0.55, 1.0),
                                     it("rock", "mid", 0.2, 1.1, color="#4a4a44")], weather="fog", haze=True)})
    sc["s10"]["board"] = {"title": "WHAT WAS FOUND", "items": [{"type": "note", "text": "Scattered equipment recovered"},
                                                               {"type": "photo_placeholder", "text": "Pieces of the raincoat raft"},
                                                               {"type": "note", "text": "Fate never established"}, {"type": "stamp", "text": "UNSOLVED"}],
                          "links": [[0, 1], [1, 2]]}
    for sid in ("s01", "s04", "s05", "s06", "s09"):
        sc[sid]["shot_type"] = "reconstruction_3d"
    return refresh(sb, "Three men vanished from *Alcatraz*")


def jarabo():
    sb = load("2026-11-18-jarabo-drycleaner-04-en")
    segs = {s["scene_id"]: s for s in sb["narration"]["segments"]}
    segs["s01"]["text"] = "Madrid, July 1958: a man drops off a grey suit at a dry cleaner's."
    sc = {s["scene_id"]: s for s in sb["scenes"]}
    for sid in ("s01", "s02"):   # la tintorería (rótulo ya legible y barra de trajes): el director la cambiaba por una oficina
        sc[sid]["staging"]["spec_locked"] = True
    sc["s05"]["board"]["items"] = [{"type": "note", "text": "4 victims"}, {"type": "document", "text": "Madrid, July 1958"},
                                   {"type": "stamp", "text": "INVESTIGATION"}]
    sb["style"]["music"] = "dread"   # sin tónica explícita salía "noir" (casi blanco y negro)
    return refresh(sb, "A *stained suit* gave a killer away")


def refresh(sb, hook):
    sb["narration"]["full_text"] = " ".join(s["text"] for s in sb["narration"]["segments"])
    sb["narration"].setdefault("voice", {})["style_prompt"] = VOICE_STYLE
    sb.setdefault("style", {}).update({"render_style": "illustrated_2d", "hook_text": hook,
                                       "look": "ORYNAX 2D illustrated investigative documentary, flat ink, hand-inked paper grain"})
    sb["style"].pop("allow_ai_images", None)
    sb["timing"] = "audio_led"
    sb.setdefault("provenance", {}).update({"revised_by": "claude", "revised_at": TODAY,
                                            "revision": "v2 retention + visual QA fixes (Issue #1, audit 2026-11-19)"})
    return sb


BUILDERS = [gardner, duquesne, nelson, dillinger, enron, lindbergh, capone, alcatraz, jarabo]


def main():
    import sys
    sys.path.insert(0, str(ROOT))
    from video_engine.validate import validate_storyboard
    from video_engine.visual_gate import blocking, lint_storyboard
    for b in BUILDERS:
        sb = b()
        validate_storyboard(sb)
        bl = blocking(lint_storyboard(sb))
        if bl:
            raise SystemExit(f"{sb['episode_id']}: {bl}")
        path = OUT / f"{sb['episode_id']}.json"
        path.write_text(json.dumps(sb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        words = len(sb["narration"]["full_text"].split())
        print(f"OK {sb['episode_id']}: {len(sb['scenes'])} escenas, {words} palabras, gancho «{sb['style']['hook_text']}»")


if __name__ == "__main__":
    main()
