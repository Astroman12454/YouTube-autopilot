"""Cada uno, vestido de lo que dice la frase (26-12-2026): «THE MAILMAN HAD IT» y salía su padre con los tirantes de siempre. Si la frase presenta a alguien por su oficio y en el
plano solo hay otra persona, que es de la familia o del reparto y va sin nada en la cabeza, se le pone el gorro de ese oficio; y lo lleva mientras siga en pantalla."""
from __future__ import annotations

import re

HATS: tuple[tuple[str, str], ...] = (
    ("mail", r"mail ?(?:man|woman|carrier|guy|lady)|postman|post office guy"), ("chef", r"chef|cook"), ("helmet", r"astronaut|cosmonaut"), ("captain", r"captain|pilot"), ("cowboy", r"cowboy|cowgirl"),
    ("santa", r"santa(?: claus)?"), ("crown", r"king|queen"), ("veil", r"bride"), ("army", r"soldier|army guy|general(?! (?:public|store|manager|contractor))|sergeant"), ("fedora", r"detective"), ("headset", r"dispatcher|operator|call center (?:guy|lady|girl)"),
)
# quien ya va vestido de su papel (Toon3D.OUTFITS…) no cambia de oficio
DRESSED = {"earl", "rocco", "cashier", "doctor", "boss", "police", "cop", "santa", "judge", "teacher", "nurse", "dog", "cat", "gary"}
_INTRO = r"^\W*(?:(?:and|so|but|then|now|even|because)\s+)*(?:it's\s+|that's\s+|here comes\s+)?(?:the|a|an|your|my|this|one)\s+(?:\w+\s+)?"
_RULES = [(hat, re.compile(_INTRO + rf"(?:{rx})\b(?!'s\b)", re.I)) for hat, rx in HATS]


def hat_for(text: str) -> str | None:
    """El gorro de quien protagoniza la frase, si la frase lo presenta por su oficio («the mailman had it»; no «you call the mailman» ni «the mailman's truck»)."""
    return next((hat for hat, rx in _RULES if rx.search(text.replace("’", "'"))), None)


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    if ep.get("format") != "humor" or ep.get("auto_roles") is False:
        return 0
    from .gags import beat_texts
    n, worn = 0, {}
    for sc in scenes:
        vis = sc.get("visual") or {}
        beats = vis.get("beats") or []
        if vis.get("kind") != "info" or not beats:
            worn = {}
            continue
        for b, text in zip(beats, beat_texts(vis, sc.get("words") or [], sc["start"], fps)):
            gs = b.get("graphic")
            if gs is None:
                continue
            who = [g for g in (gs if isinstance(gs, list) else [gs]) if isinstance(g, dict) and g.get("type") == "mascot" and str(g.get("who") or "earl") not in ("earl", "rocco")]
            here = {}
            for g in who:
                name = str(g["who"])
                if g.get("hat") or g.get("outfit") or name in DRESSED:
                    continue
                hat = (hat_for(f"{b.get('head') or ''} {b.get('hi') or ''}".strip()) or hat_for(text)) if len(who) == 1 else None
                hat = hat or worn.get(name)
                if hat:
                    g["hat"] = here[name] = hat
                    n += 1
            worn = here
    return n
