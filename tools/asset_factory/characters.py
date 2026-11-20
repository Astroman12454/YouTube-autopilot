"""Personajes base de la biblioteca ORYNAX: presets del Actor 2D (render3d/src/Actor.tsx) por papel, época y aspecto.

Un personaje es un `Look` (vestuario, piel, pelo, vello, complexión, accesorios) que el Actor dibuja por partes
modulares (cabeza, pelo, barba, ojos, cejas, boca, torso, brazos, manos, piernas, pies, ropa, accesorios) y anima
con todas sus poses y acciones. Los presets dan variedad lista para usar; `video_engine/costume.py` elige el que
encaja con el reparto del storyboard y aplica encima los rasgos documentados.

Diversidad: siete tonos de piel y texturas de pelo variadas. Nunca se exageran rasgos faciales por origen: el
rostro es el mismo esquema para todos; cambian piel, pelo, vello y vestuario.
"""
from __future__ import annotations

SKIN = {"very_light": "#f1d9c8", "light": "#e3c0a4", "medium": "#c99a76", "olive": "#b58c62", "tan": "#a87650", "brown": "#8d5b3c", "dark": "#5a3825"}
HAIR = {"black": "#1b1715", "dark_brown": "#3d2a1d", "brown": "#6b4529", "blond": "#c8a25e", "red": "#8e3d1f", "grey": "#8d8a86", "white": "#e4e1dc"}
POSES = ["idle_3q", "walk", "run", "sit", "kneel", "talk", "listen", "phone", "point", "read", "write", "take_object", "stash_object",
         "manual_work", "carry", "nervous", "surprised", "relieved", "focused", "look_around", "blink", "breathe"]
ANIMS = ["walk_cycle", "run_cycle", "idle_breathing", "look_around", "reach_grab_ik", "lift_object", "hide_object", "open_lid",
         "phone_call_loop", "writing_loop", "talk_gestures", "point", "kneel", "sit", "blink", "head_turn", "work_strokes"]

# (papel, descripción, presentación, época, ropa → campos Look)
DARK = ["#2e3440", "#3a3530", "#2f3b33", "#40342c", "#33323a"]
ROLES = [
    ("police_officer", "Uniformed police officer", "any", "classic", dict(top="#1f2a44", topShade="#151d30", legs="#1a2136", hat="police", hatColor="#141c30", badge=True, shirt="#c9d3e0", tie="#111")),
    ("police_officer", "Uniformed police officer", "any", "modern", dict(top="#2a3550", topShade="#1d263a", legs="#1a2136", hat="police", hatColor="#141c30", badge=True, shirt="#c9d3e0", tie="#111")),
    ("detective", "Plain-clothes detective with fedora", "any", "classic", dict(top="#3a3530", topShade="#26221e", legs="#2e3440", shirt="#ece6da", tie="#6a1f22", hat="fedora", hatColor="#2a2622", coat=True)),
    ("detective", "Plain-clothes detective", "any", "modern", dict(top="#33323a", topShade="#222128", legs="#2a2d35", shirt="#ece6da", tie="#1f2a44", badge=True)),
    ("federal_agent", "Federal agent in dark suit", "any", "any", dict(top="#1d2026", topShade="#121418", legs="#1d2026", shirt="#f2efe8", tie="#111", badge=True)),
    ("journalist", "Reporter with notebook", "any", "classic", dict(top="#5c4a3a", topShade="#46372b", legs="#33302c", shirt="#ece6da", tie="#4a2a1a", hat="fedora", hatColor="#4a3a2a")),
    ("journalist", "Reporter", "any", "modern", dict(top="#6a5a4a", topShade="#4a3e32", legs="#2a3040", shirt="#e9dfc6")),
    ("lawyer", "Lawyer in suit", "any", "any", dict(top="#2f3b33", topShade="#1f2822", legs="#2f3b33", shirt="#f2efe8", tie="#1f3a5a")),
    ("judge", "Judge in black robe", "any", "any", dict(top="#141414", topShade="#000", legs="#141414", skirt=True, shirt="#f2f2f2")),
    ("prison_guard", "Prison guard", "any", "any", dict(top="#4a4f44", topShade="#363a32", legs="#3a3e36", hat="police", hatColor="#2a2e28", badge=True, shirt="#c8c8b8")),
    ("prisoner", "Prisoner (striped uniform)", "masculine", "early", dict(top="#d9d4c4", topShade="#bdb6a2", legs="#d9d4c4", stripes="#2a2a2a")),
    ("prisoner", "Prisoner (denim uniform)", "any", "modern", dict(top="#7f9bb8", topShade="#5f7c99", legs="#3c4a63")),
    ("prisoner_orange", "Prisoner (orange jumpsuit)", "any", "late", dict(top="#d86a2a", topShade="#b0521e", legs="#d86a2a")),
    ("witness", "Witness (civilian clothes)", "any", "any", dict(top="#6b4a36", topShade="#523626", legs="#33302c")),
    ("victim", "Victim (civilian, no injuries shown)", "any", "any", dict(top="#4c5a6e", topShade="#384456", legs="#33323a")),
    ("suspect", "Suspect in jacket", "any", "any", dict(top="#3a3a3a", topShade="#262626", legs="#2a2a30", scarf=None)),
    ("thief", "Thief in dark clothes and gloves", "any", "any", dict(top="#1d1d22", topShade="#111114", legs="#1d1d22", gloves="#111", hat="cap", hatColor="#1a1a1a")),
    ("killer_generic", "Unknown culprit in long dark coat (no weapon shown)", "any", "any", dict(top="#1a1a1e", topShade="#0e0e10", legs="#1a1a1e", coat=True, hat="fedora", hatColor="#111", gloves="#111")),
    ("civilian", "Civilian (street clothes)", "any", "classic", dict(top="#5c4a3a", topShade="#46372b", legs="#33323a", shirt="#ece6da", tie="#6a1f22", hat="fedora", hatColor="#3a3028")),
    ("civilian", "Civilian (street clothes)", "any", "seventies", dict(top="#8a6a3e", topShade="#6a4e2c", legs="#3a3a4a", shirt="#e9dfc6")),
    ("civilian", "Civilian (street clothes)", "any", "modern", dict(top="#3a4a6a", topShade="#2a3650", legs="#2a3040")),
    ("worker", "Worker / employee (work smock)", "any", "classic", dict(top="#ebe5d6", topShade="#c9c0ad", legs="#3b3b45", hat="cap", hatColor="#3b332c")),
    ("worker", "Worker (coverall)", "any", "modern", dict(top="#5a6a7a", topShade="#46525e", legs="#3a4450")),
    ("driver", "Chauffeur / driver", "any", "any", dict(top="#1f2a2a", topShade="#141c1c", legs="#1f2a2a", hat="cap", hatColor="#141c1c", gloves="#d8d4c4")),
    ("art_dealer", "Art dealer / collector", "any", "any", dict(top="#4a3a52", topShade="#36293c", legs="#2e2a33", shirt="#f2efe8", tie="#c9a24f", scarf="#8a2a2a", glasses=True)),
    ("banker", "Banker / businessman", "any", "classic", dict(top="#26282e", topShade="#18191d", legs="#26282e", shirt="#f2efe8", tie="#6a1f22", hat="bowler", hatColor="#18191d")),
    ("banker", "Executive", "any", "modern", dict(top="#2a3040", topShade="#1c2130", legs="#2a3040", shirt="#f2efe8", tie="#1f3a5a")),
    ("hacker", "Programmer / hacker", "any", "late", dict(top="#3a3a40", topShade="#26262a", legs="#2a3040", glasses=True)),
    ("scientist", "Forensic scientist (lab coat)", "any", "any", dict(top="#f2f4f4", topShade="#cfd6d8", legs="#3a3e44", coat=True, gloves="#e8f0f4", glasses=True)),
    ("spy", "Spy / military intelligence (trench coat)", "any", "classic", dict(top="#8a7a5a", topShade="#6a5c42", legs="#3a3530", coat=True, hat="fedora", hatColor="#4a3f30", scarf="#3a2a22")),
    ("soldier", "Soldier (generic uniform, no insignia)", "masculine", "classic", dict(top="#5a6040", topShade="#424730", legs="#4a5036", hat="cap", hatColor="#424730")),
    ("young_adult", "Young adult (casual)", "any", "modern", dict(top="#6a3a3a", topShade="#4e2a2a", legs="#2a3a5a")),
    ("elderly", "Elderly person", "any", "any", dict(top="#6a6a5a", topShade="#4e4e42", legs="#3a3a36", glasses=True, scarf="#5a4a3a")),
]
ERA = {"early": "1900-1935", "classic": "1920-1965", "seventies": "1966-1985", "modern": "1966-", "late": "1985-", "any": "1900-"}
VARIANTS = [   # (sufijo, presentación, piel, pelo, color pelo, vello, complexión)
    ("a", "masculine", "light", "short", "dark_brown", None, 1.0),
    ("b", "feminine", "brown", "curly", "black", None, 0.95),
    ("c", "masculine", "dark", "buzz", "black", "goatee", 1.12),
    ("d", "feminine", "olive", "bun", "dark_brown", None, 0.92),
    ("e", "masculine", "tan", "wavy", "black", "mustache", 1.0),
    ("f", "masculine", "very_light", "receding", "grey", "beard", 1.18),
    ("g", "feminine", "medium", "long", "brown", None, 1.0),
    ("h", "masculine", "medium", "afro", "black", "stubble", 0.95),
]


def build() -> list[dict]:
    out = []
    for i, (role, desc, pres_rule, era, clothes) in enumerate(ROLES):
        for j, (suf, pres, skin, hair, hcol, fh, build) in enumerate(VARIANTS):
            if pres_rule != "any" and pres != pres_rule:
                continue
            if (i + j) % 3 != 0 and j > 2:          # 3–4 variantes por papel: variedad sin multiplicar sin control
                continue
            if role == "elderly":
                hcol = "white" if j % 2 else "grey"
            if pres == "feminine" and era == "early" and hair in ("buzz", "afro"):
                hair = "bun"
            look = {"skin": SKIN[skin], "hair": HAIR[hcol], "shoes": "#2a1e16", "hairStyle": hair, "build": build, **clothes}
            if fh == "mustache":
                look["mustache"] = True
            elif fh == "beard":
                look["beard"] = True
            elif fh in ("goatee", "stubble"):
                look[fh] = True
            if pres == "feminine" and look.get("hat") in ("fedora", "bowler"):
                look["hat"] = "cloche" if era in ("early", "classic") else "none"       # sombrero de época de mujer
            if pres == "feminine" and role not in ("judge",) and era in ("early", "classic"):
                look["skirt"] = True
                look.pop("tie", None)
                look["legs"] = "#d9b8a0" if role in ("civilian", "witness", "victim", "journalist", "art_dealer") else look.get("legs")
            aid = f"chr_{role}_{era}_{suf}"
            out.append({"asset_id": aid, "category": "character", "subcategory": f"base/{role}", "title": f"{desc} — {pres}, {skin} skin, {hair} hair",
                        "role": role, "presentation": pres, "skin_tone": skin, "hair": f"{hair}/{hcol}", "facial_hair": fh or "none",
                        "build": {0.92: "slim", 0.95: "slim", 1.0: "average", 1.12: "heavy", 1.18: "heavy"}.get(build, "average"),
                        "clothing": desc, "accessories": [k for k in ("hat", "glasses", "badge", "tie", "scarf", "gloves", "coat") if look.get(k)],
                        "period_fit": [ERA[era]], "look": {k: v for k, v in look.items() if v is not None},
                        "poses_available": POSES, "animations_available": ANIMS})
    return out


CHARACTERS = build()
