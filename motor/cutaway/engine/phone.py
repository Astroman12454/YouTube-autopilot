"""El móvil de cerca, vivo, en cualquier sitio (25-12-2026): beat `"phone": {"screen": "chat", "text": "MOM", "msgs": ["WHERE ARE YOU", ">5 MIN AWAY"]}`.

Un plano de detalle de su mano con el móvil (render/src/PhoneHand.ts) que cuenta media historia sin decirla. Pantallas: `chat` (los mensajes llegan uno a
uno; los suyos, con «>» delante), `call` (`text`: quién llama), `text` (`text`: una o dos palabras grandes; `bg`), `dead` (la batería se muere) y `flash`
(enciende la linterna). Aquí se apunta cuándo pasa cada cosa, para que la imagen y el sonido vayan a la vez.
"""
from __future__ import annotations

import re

SCREENS = ("chat", "call", "text", "dead", "flash")
MSG_MAX, MSGS, NAME_MAX, TEXT_MAX = 26, 3, 10, 18


def times(n: int, shot: float) -> list[float]:
    """Cuándo llega cada mensaje dentro del plano, que dura `shot` s: el último, con un segundo para leerlo (= `msgTimes` en PhoneHand.ts)."""
    step = min(0.95, max(0.25, (shot - 1.2) / max(1, n - 1)))
    return [round(0.2 + j * step, 3) for j in range(n)]


def _shot(vis: dict, k: int, end: float) -> float:
    """Lo que dura en pantalla el plano del móvil del beat `k`: hasta el siguiente corte."""
    shots = vis.get("shots") or []
    i = next((i for i, q in enumerate(shots) if q.get("beat") == k and not q.get("extra")), None)
    at = float(vis["beats"][k].get("at", 0.0))
    return (float(shots[i + 1]["at"]) if i is not None and i + 1 < len(shots) else end) - at


def apply(scenes: list[dict]) -> int:
    """Deja el beat listo para el render: es un plano de detalle y lleva apuntado cuándo llega cada mensaje."""
    n = 0
    for sc in scenes:
        vis = sc.get("visual") or {}
        beats = vis.get("beats") or []
        for k, b in enumerate(beats):
            if not isinstance(b, dict) or not isinstance(b.get("phone"), dict):
                continue
            end = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else float(sc.get("frames", 0)) / 30
            b["insert"] = "phone"
            b["phone"] = {**b["phone"], "at": times(min(MSGS, len(b["phone"].get("msgs") or [])), _shot(vis, k, end))}
            n += 1
    return n


# ------------------------------------------------- el móvil que lleva en la mano (26-12-2026)
# Con el móvil en la mano salían siempre los mismos globos de mensajes: «your phone rings», «your card is declined» y «you google it» eran el mismo dibujo.
# La pantalla (render/src/PhoneArt.ts) dice lo que dice la frase de ese momento, y si ahí no dice nada, sigue con lo que tenía. Suena la llamada, la alarma,
# el mensaje, la linterna y la batería que se muere. Por orden: gana la primera que encaja.
IN_HAND = {"smartphone", "phone", "mobile", "cellphone"}
AT_EAR = {"phone", "call", "phone_loud", "phone_whisper", "throw"}   # hablando o lanzándolo no se le ve la pantalla
SHOWS: tuple[tuple[str, str], ...] = (
    ("phone_dead", r"\bbatter(?:y|ies)\b[^.!?]{0,24}\b(?:dies|died|dead|dying|empty)\b|\b(?:dead|dying) (?:battery|phone)\b|\bphone\b[^.!?]{0,12}\b(?:dies|died|dead)\b|\b(?:1|one|0|zero) ?(?:%|percent)(?!\w)"),
    ("phone_light", r"\bflash ?lights?\b"),
    ("phone_alarm", r"(?<!smoke )(?<!fire )(?<!car )(?<!false )(?<!house )\balarms?\b|\bsnooz\w+\b|\btimers?\b"),
    ("phone_call", r"\b(?:phones?|cell|mobile) (?:rings?|rang|ringing|buzz\w*|vibrat\w*)\b|\bringing\b|\bvoice ?mails?\b|\bmissed calls?\b|\bincoming call\b|\bphone calls?\b"
                   r"|\bcall(?:s|ed|ing)?\b(?! (?:it|this|that|dibs|for|off|out|on)\b)(?! (?:him|her|you|me|them|us) (?:an?|the|my|your|his|her|their|names?|crazy|out)\b)(?! (?:my|your|his|her|their) names?\b)"),
    ("phone_chat", r"\btext(?:s|ed|ing)?\b|\bmessages?\b|\bdms?\b|\brepl(?:y|ies|ied)\b|\bgroup chat\b|\be-?mails?\b|\bnotifications?\b"),
    ("phone_broke", r"\bdeclin\w+|\boverdra\w+|\bbroke\b(?! (?:the|a|my|your|his|her|it|up|in|into|down|out))|\blow balance\b|\$0\b|\bno money\b|\bcharged\b|\bsubscriptions?\b"),
    ("phone_paid", r"\bbank\b|\bdeposit\w*\b|\bvenmo\w*\b|\bcash ?app\b|\bpay ?checks?\b|\bpay ?day\b|\brefund\w*\b"),
    ("phone_map", r"\bgps\b|\bmaps?\b|\bdirections\b|\brecalculating\b|\bubers?\b|\blyft\b|\blocation\b"),
    ("phone_photo", r"\bselfies?\b|\bphotos?\b|\bpictures?\b|\bpics?\b|\binstagram\b|\bcamera\b"),
    ("phone_video", r"\bvideos?\b|\btik ?toks?\b|\byou ?tube\b|\bnetflix\b|\bscroll\w*\b|\bstreaming\b|\btutorials?\b|\bviral\b|\bfilm(?:s|ed|ing)\b"),
    ("phone_love", r"\bdating\b|\btinder\b|\bswip\w+\b|\bmatch(?:es|ed)\b"),
    ("phone_search", r"\bgoogl\w+\b|\bsearch(?:es|ed|ing)?\b|\blook(?:s|ed)? (?:it|this|that) up\b|\bweb ?md\b|\binternet\b"),
    ("phone_shop", r"\bamazon\b|\bonline\b|\border(?:s|ed|ing)\b|\bbuy(?:s|ing)?\b|\bbought\b|\bcheckout\b"),
)
_SHOWS = [(p, re.compile(rx)) for p, rx in SHOWS]
RINGS = {"phone_call": "call", "phone_alarm": "alarm", "phone_dead": "dead", "phone_light": "light", "phone_chat": "text"}


def shows(text: str) -> str | None:
    """La pantalla que toca para esas palabras (nombre del objeto de mano), o None si no dicen nada del móvil."""
    low = text.lower().replace("’", "'")
    return next((p for p, rx in _SHOWS if rx.search(low)), None)


def in_hand(scenes: list[dict], fps: int = 30) -> int:
    """El móvil que lleva alguien en la mano enseña lo que dice la frase. Deja en el beat `phone_says` lo que tiene que sonar."""
    from .gags import beat_texts
    n, now = 0, {}
    for sc in scenes:
        vis = sc.get("visual") or {}
        beats = vis.get("beats") or []
        if vis.get("kind") != "info" or not beats:
            now = {}
            continue
        for b, text in zip(beats, beat_texts(vis, sc.get("words") or [], sc["start"], fps)):
            gs = b.get("graphic")
            if gs is None:
                continue
            seen = {}
            for g in gs if isinstance(gs, list) else [gs]:
                if not isinstance(g, dict) or g.get("type") != "mascot" or str(g.get("prop")) not in IN_HAND or str(g.get("pose")) in AT_EAR:
                    continue
                who, said = str(g.get("who") or "earl"), shows(text) or shows(f"{b.get('head') or ''} {b.get('hi') or ''}")
                p = said or now.get(who)
                if not p:
                    continue
                g["prop"] = seen[who] = p
                n += 1
                if said in RINGS and (said != now.get(who) or said == "phone_chat") and "phone_says" not in b:
                    b["phone_says"] = RINGS[said]
            now = seen   # si suelta el móvil, la próxima vez empieza de cero
    return n


def errors(b: dict, where: str, in3d: bool) -> list[str]:
    p = b.get("phone")
    if p is None:
        return []
    how = '{"screen": "chat|call|text|dead|flash", "text": "MOM", "msgs": ["WHERE ARE YOU", ">5 MIN AWAY"]}'
    if not in3d or not isinstance(p, dict) or p.get("screen", "chat") not in SCREENS:
        return [f"{where}: phone = {how}, solo en escenarios 3D"]
    out, kind, text, msgs = [], p.get("screen", "chat"), p.get("text"), p.get("msgs")
    if kind == "chat" and (not isinstance(msgs, list) or not 1 <= len(msgs) <= MSGS or any(not isinstance(m, str) or not 1 <= len(m.lstrip("> ")) <= MSG_MAX for m in msgs)):
        out.append(f"{where}: phone chat lleva `msgs`, 1–{MSGS} mensajes de ≤ {MSG_MAX} letras (los suyos, con «>» delante)")
    if kind in ("chat", "call") and (not isinstance(text, str) or not 2 <= len(text) <= NAME_MAX):
        out.append(f"{where}: phone {kind} lleva `text`: quién escribe o llama (2–{NAME_MAX} letras: MOM, BOSS…)")
    if kind == "text" and (not isinstance(text, str) or not 2 <= len(text) <= TEXT_MAX):
        out.append(f"{where}: phone text lleva `text`: una o dos palabras grandes (2–{TEXT_MAX} letras)")
    gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
    if b.get("stage") or b.get("insert") not in (None, "phone") or any(isinstance(g, dict) and g.get("pov") for g in gs):
        out.append(f"{where}: phone es un plano de detalle: sin `stage`, `insert` ni `pov` en ese beat")
    if b.get("call") or b.get("typing") or b.get("texts"):
        out.append(f"{where}: phone ya enseña el móvil: quita el rótulo call/typing/texts de ese beat")
    return out
