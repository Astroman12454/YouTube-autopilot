"""Vestuario y aspecto de cada personaje del Actor 2D, por época, papel y rasgos documentados.

`look_for(sb, cast)` devuelve un dict `Look` (render3d/src/Actor.tsx) determinista por personaje: el mismo
personaje tiene el mismo aspecto en todo el vídeo, y personajes distintos se distinguen por color y peinado.
- Época: año del caso (1900–hoy) → corte de ropa, sombrero y peinado.
- Papel: policía, detective/agente, preso, trabajador, ejecutivo, juez, tripulación, periodista, civil.
- Rasgos: solo los del storyboard (`traits`). Los genéricos no inventan rasgos identificativos.
- Siluetas (rol editorial): misma figura y vestuario, sin rasgos faciales (`silhouette: True`).
"""
from __future__ import annotations

import hashlib
import re

SKIN = {"very_light": "#f1d9c8", "light": "#e3c0a4", "medium": "#c99a76", "olive": "#b58c62", "brown": "#8d5b3c", "dark": "#5a3825"}
HAIR = {"black": "#1b1715", "dark_brown": "#3d2a1d", "brown": "#6b4529", "blond": "#c8a25e", "red": "#8e3d1f", "grey": "#8d8a86", "white": "#e4e1dc"}
NEUTRAL_SKINS = ["#e3c0a4", "#d9a982", "#c99a76", "#b58c62"]          # variedad sin atribuir rasgos concretos
NEUTRAL_HAIR = ["#2c1f18", "#3d2a1d", "#1b1715", "#6b4529"]

ROLE_WORDS = [
    ("police", r"\b(police(?:man|woman)?|officer|cop|patrol|constable|gendarme|trooper|sheriff|deputy|guard|warden|marshal)\b"),
    ("detective", r"\b(detective|inspector|investigator|agent|fbi|g-man|prosecutor)\b"),
    ("prisoner", r"\b(prisoner|inmate|convict|escapee|escaped)\b"),
    ("judge", r"\b(judge|magistrate)\b"),
    ("crew", r"\b(pilot|stewardess|flight attendant|crew|purser)\b"),
    ("worker", r"\b(worker|janitor|handyman|laborer|labourer|glazier|mechanic|porter|cleaner|employee)\b"),
    ("executive", r"\b(banker|executive|businessman|businesswoman|ceo|broker|financier|lawyer|attorney|accountant|chairman|investor)\b"),
    ("reporter", r"\b(reporter|journalist|editor|photographer)\b"),
]


def _h(key: str, n: int) -> int:
    return int(hashlib.sha1(key.encode()).hexdigest()[:8], 16) % n


def year_of(sb: dict, default: int = 1950) -> int:
    m = re.match(r"(\d{4})", str((sb.get("case") or {}).get("event_date") or ""))
    return int(m.group(1)) if m else default


def role_of(sb: dict, cast: dict) -> str:
    person = next((p for p in sb.get("persons", []) if p.get("person_id") == cast.get("person_id")), {})
    text = " ".join([str(cast.get("cast_id", "")), str(cast.get("visual_description", "")), str(person.get("role", ""))]).lower()
    for role, pat in ROLE_WORDS:
        if re.search(pat, text):
            return role
    return "civilian"


def is_female(cast: dict) -> bool:
    tr = cast.get("traits") or {}
    if tr.get("presentation") in ("female", "feminine"):
        return True
    if tr.get("presentation") in ("male", "masculine"):
        return False
    return bool(re.search(r"\b(woman|women|female|wife|mother|girl|lady|she|her|stewardess|actress|heiress)\b",
                          str(cast.get("visual_description", "")).lower()))


PRESET_ROLE = {"police": "police_officer", "prisoner": "prisoner", "judge": "judge", "worker": "worker", "executive": "banker",
               "reporter": "journalist", "civilian": "civilian"}


def _preset(sb: dict, cast: dict, role: str, year: int, fem: bool) -> dict | None:
    from .asset_library import _fits, character_presets
    text = (str(cast.get("visual_description", "")) + " " + str(cast.get("cast_id", ""))).lower()
    person_role = next((p.get("role") for p in sb.get("persons", []) if p.get("person_id") == cast.get("person_id")), "")
    pr = PRESET_ROLE.get(role)
    if role == "detective":
        pr = "federal_agent" if re.search(r"\b(fbi|federal|agent|g-man)\b", text) else "detective"
    elif role == "executive" and re.search(r"\b(lawyer|attorney)\b", text):
        pr = "lawyer"
    elif role == "civilian":
        if re.search(r"\b(elderly|old|aged|grandmother|grandfather)\b", text):
            pr = "elderly"
        elif re.search(r"\b(young|teen|student)\b", text):
            pr = "young_adult"
        elif person_role in ("victim",):
            pr = "victim"
        elif person_role in ("witness",):
            pr = "witness"
        elif re.search(r"\b(thief|burglar|robber)\b", text):
            pr = "thief"
    if not pr:
        return None
    cands = [c for c in character_presets(pr) if any(_fits(p, year) for p in c.get("period_fit", ["1900-"]))
             and (c["presentation"] == "feminine") == fem]
    if not cands:
        return None
    return cands[_h(str(cast.get("cast_id", "x")), len(cands))]


def look_for(sb: dict, cast: dict) -> dict:
    cid = str(cast.get("cast_id", "x"))
    year = year_of(sb)
    role = role_of(sb, cast)
    fem = is_female(cast)
    tr = cast.get("traits") or {}
    k = _h(cid, 97)
    look: dict = {
        "skin": SKIN.get(tr.get("skin"), NEUTRAL_SKINS[k % len(NEUTRAL_SKINS)]),
        "hair": HAIR.get(tr.get("hair_color"), NEUTRAL_HAIR[(k // 3) % len(NEUTRAL_HAIR)]),
        "shoes": "#2a1e16", "hat": "none",
    }
    # peinado: el documentado; si no, el habitual de la época
    hs = tr.get("hair_style")
    if hs in ("short", "long", "bald", "receding"):
        look["hairStyle"] = hs
    elif fem:
        look["hairStyle"] = "bun" if year < 1920 else "bob" if year < 1935 else "long"
    else:
        # pelo largo de época solo en figuras anónimas: a una persona real no se le asigna un aspecto al azar
        look["hairStyle"] = "long" if 1968 <= year <= 1979 and k % 3 == 0 and not cast.get("person_id") else "short"
    if tr.get("facial_hair") in ("mustache",):
        look["mustache"] = True
    if tr.get("facial_hair") in ("beard", "full_beard"):
        look["beard"] = True
    if tr.get("glasses"):
        look["glasses"] = True
    if tr.get("build") == "heavy":
        look["build"] = 1.18
    elif tr.get("build") == "slim":
        look["build"] = 0.9

    dark = ["#2e3440", "#3a3530", "#2f3b33", "#40342c", "#33323a"]
    mid = ["#5c4a3a", "#4c5a6e", "#6b4a36", "#5a5f4a", "#6a4a52"]
    if role == "police":
        col = "#1f2a44" if year < 1980 else "#2a3550"
        look.update(top=col, topShade="#151d30", legs="#1a2136", hat="police", hatColor="#141c30", badge=True,
                    shirt="#c9d3e0" if year >= 1940 else None, tie="#111" if year >= 1940 else None)
    elif role == "detective":
        look.update(top=dark[k % 5], topShade="#1d2026", legs=dark[(k + 1) % 5], shirt="#ece6da", tie=["#6a1f22", "#1f2a44", "#3a3a3a"][k % 3],
                    hat="fedora" if year < 1965 else "none", hatColor="#2a2622", badge=year >= 1930 and k % 2 == 0)
    elif role == "prisoner":
        if year < 1935:
            look.update(top="#d9d4c4", topShade="#bdb6a2", legs="#d9d4c4", stripes="#2a2a2a")
        else:
            look.update(top="#7f9bb8", topShade="#5f7c99", legs="#3c4a63", shirt=None)
    elif role == "judge":
        look.update(top="#141414", topShade="#000", legs="#141414", skirt=True, shirt="#f2f2f2")
    elif role == "crew":
        look.update(top="#1f2a44", topShade="#141c30", legs="#1f2a44", shirt="#f2f2f2", tie="#111", hat="cap" if not fem else "none",
                    hatColor="#1f2a44", skirt=fem)
    elif role == "worker":
        if year < 1945:
            look.update(top="#ebe5d6", topShade="#c9c0ad", legs="#3b3b45", hat="cap" if k % 2 else "none", hatColor="#3b332c")
        else:
            look.update(top="#5a6a7a", topShade="#46525e", legs="#3a4450", hat="none")
    elif role == "executive":
        look.update(top=dark[k % 5], topShade="#1d2026", legs=dark[k % 5], shirt="#f2efe8", tie=["#6a1f22", "#1f3a5a", "#4a3a1a"][k % 3],
                    hat="fedora" if year < 1960 and not fem else "none", hatColor="#2a2622", skirt=fem)
    elif role == "reporter":
        look.update(top=mid[k % 5], topShade="#3a3028", legs="#33302c", shirt="#ece6da", tie="#4a2a1a" if year < 1975 else None,
                    hat="fedora" if year < 1960 else "none", hatColor="#4a3a2a")
    else:   # civil de la época
        if fem:
            dress = ["#4c5a6e", "#6a3f4a", "#3f5a4a", "#7a5a3a"][k % 4] if year < 1960 else ["#b5523a", "#3a6a8a", "#c49a3a", "#5a3a6a"][k % 4]
            look.update(top=dress, topShade="#2e2a33", legs="#d9b8a0", skirt=True, hat="cloche" if 1920 <= year < 1935 else "none", hatColor=dress)
        elif year < 1960:
            look.update(top=mid[k % 5], topShade="#3a3028", legs=dark[k % 5], shirt="#ece6da", tie=["#6a1f22", "#2f3b33", "#40342c"][k % 3],
                        hat="fedora" if year >= 1925 else "bowler" if year < 1915 else "cap", hatColor="#3a3028")
        elif year < 1980:
            look.update(top=["#8a6a3e", "#6a4a32", "#4a5a3a", "#7a3a2a"][k % 4], topShade="#3a2a1c", legs="#3a3a4a", shirt="#e9dfc6")
        else:
            look.update(top=["#3a4a6a", "#5a5a5a", "#6a3a3a", "#2f4a3f"][k % 4], topShade="#2a2a2a", legs="#2a3040")
    # Biblioteca ORYNAX: el preset del papel y época aporta el vestuario (más variado y revisado). En personajes
    # genéricos también aporta piel/pelo variados; en personas reales del caso solo se toma la ropa (no se asigna un
    # aspecto al azar a alguien real: cuentan los rasgos documentados o el aspecto neutro de arriba).
    preset = _preset(sb, cast, role, year, fem)
    if preset:
        keep = {"skin", "hair", "hairStyle", "mustache", "beard", "goatee", "stubble", "build"}
        real = bool(cast.get("person_id"))
        for k2, v in preset["look"].items():
            if k2 in keep and (real or tr.get({"skin": "skin", "hair": "hair_color", "hairStyle": "hair_style"}.get(k2, "_"))):
                continue
            if k2 == "skirt" and not fem:
                continue
            look[k2] = v
        look["_preset"] = preset["asset_id"]
    if tr.get("hat") == "fedora":
        look["hat"] = "fedora"
    for key in ("top", "topShade", "legs"):
        look.setdefault(key, "#3b4250")
    if cast.get("representation") == "silhouette":
        look["silhouette"] = True
        look.pop("glasses", None)
    return {k2: v for k2, v in look.items() if v is not None}
