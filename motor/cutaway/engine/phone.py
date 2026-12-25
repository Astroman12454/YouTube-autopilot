"""El móvil de cerca, vivo, en cualquier sitio (25-12-2026): beat `"phone": {"screen": "chat", "text": "MOM", "msgs": ["WHERE ARE YOU", ">5 MIN AWAY"]}`.

Un plano de detalle de su mano con el móvil (render/src/PhoneHand.ts) que cuenta media historia sin decirla. Pantallas: `chat` (los mensajes llegan uno a
uno; los suyos, con «>» delante), `call` (`text`: quién llama), `text` (`text`: una o dos palabras grandes; `bg`), `dead` (la batería se muere) y `flash`
(enciende la linterna). Aquí se apunta cuándo pasa cada cosa, para que la imagen y el sonido vayan a la vez.
"""
from __future__ import annotations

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
