"""Transiciones del humor entre escenas (Luis, 19-12-2026: «meter transiciones chulas, que no sea un corte y ya está, que sigan el
dinamismo»; rehechas como dibujo de serie el 25-12-2026: render/src/Transitions.tsx). El render anima la escena que sale, la que entra
y el dibujo de en medio, centrado en la cara del protagonista:

- whippan: barrido rápido con brochazo y rayas de velocidad, en la dirección en que se movía el protagonista.
- whipv: barrido vertical (saltos, volar, subir o caer de lo alto: tejado, cielo, ascensor, cohete).
- punch: estrellón de tebeo que tapa la pantalla y se abre con la escena nueva (golpes, caídas, sustos, algo que se rompe).
- smash: fotograma de impacto dibujado y líneas de fuerza (el gag que irrumpe, `reveal`).
- swipe: el papel de la serie (gorras o huellas) pasa por delante (cambio de sitio).
- spin: un despertador cuya manecilla barre la pantalla (saltos de tiempo: «three days later», «on Thursday»); hacia atrás si es «ago».
- star: estrella que se asoma con su cara y se abre (celebrar, ganar, hacerse famoso o rico, bodas y premios).
- iris: círculo que se cierra sobre su cara y se abre en la nueva (final o giro gordo, como en los dibujos clásicos).
- blink: párpados que se cierran y se abren (despertarse, desmayarse, quedarse dormido, soñar).
- glitch: anillos de mareo de colores (fiesta, borrachera, zaza).
- poof: nube de humo que se hincha y se deshace en bolas (magia, desaparecer, convertirse en otra cosa, «suddenly»).
- splat: chorreo de salsa, queso, barro o baba, del color de lo que se dice (`tr_tint`).
Van centradas en el corte. Las que tapan la pantalla entera cortan en ese momento; las otras animan las dos escenas a la vez.

`auto` (o nada) en `visual.transition` → el motor elige con estas reglas sin repetir. `cut` sigue existiendo para el corte
seco a propósito, pero desde el 19-12-2026 en el humor solo se respeta con `"hard_cut": true` en la escena (la norma ya no es el corte).
"""
from __future__ import annotations

import re

HUMOR = ("whippan", "punch", "spin", "swipe", "glitch", "iris", "smash", "blink", "whipv", "star", "poof", "splat")
# iguales que HTR y PRE de Transitions.tsx (lo comprueba test_transitions.py)
FRAMES = {"whippan": 10, "punch": 10, "spin": 14, "swipe": 14, "glitch": 10, "iris": 16, "smash": 8, "blink": 14, "whipv": 10, "star": 14, "poof": 14, "splat": 14}
PRE = {"whippan": 5, "punch": 4, "spin": 7, "swipe": 6, "glitch": 5, "iris": 8, "smash": 0, "blink": 7, "whipv": 5, "star": 7, "poof": 5, "splat": 5}
LOOP = FRAMES["whippan"]   # fotogramas del barrido con el que el final en bucle vuelve al principio (Episode.tsx)


def pre(kind: str) -> int:
    """Fotogramas de la transición ANTES del corte (va centrada: el movimiento empuja el corte)."""
    return PRE.get(kind, 0)   # el impacto (smash) cae justo en el corte


FROM = "2026-12-19"

TIME_JUMP = re.compile(r"\b(wake(s)? up|woke up|later|next (day|morning|week|month|year|christmas|thanksgiving|summer)|years?|tomorrow|yesterday|morning|tonight|midnight|ago|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|"
                       r"(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|hours? later|days? later|by (noon|midnight|dawn)|in \d{4})\b")
BACK = re.compile(r"\b(ago|earlier|yesterday|back then|used to|flashback|last (night|week|month|year|time|christmas|thanksgiving|summer))\b")
SLEEP = re.compile(r"\b(wake(s)? up|woke up|pass(es)? out|passed out|black(s)? out|blacked out|fall(s)? asleep|fell asleep|dream(s|ing|ed)?|blink|nap|coma)\b")
VERTICAL = re.compile(r"\b(jump(s|ed)?|fly|flies|flew|launch(es|ed)?|rocket|roof|sky|elevator|upstairs|downstairs|space|orbit|parachute|bungee|moon|ladder|balloon|climb(s|ed)?)\b")
WIN = re.compile(r"\b(win(s)?|won|champion|famous|rich|millionaire|billionaire|celebrat(e|es|ed|ing)|crown(ed)?|king|queen|president|viral|legend|genius|hero|promot(ed|ion)|married)\b")
PARTY = re.compile(r"\b(zaza|cooked|hammered|wasted|drunk|beers?|shots?|party|rave|club|glitch|dizzy|hangover|tequila|edibles?|hypnoti\w+)\b")
BREAK = re.compile(r"\b(crash(es|ed)?|explode(s|d)?|breaks?|broke|broken|short-circuit|slam(s|med)?|smash(es|ed)?|boom|falls? apart|collapse(s|d)?|punch(es|ed)?|hits?|kick(s|ed)?)\b")
MAGIC = re.compile(r"\b(magic(al|ally)?|poof|disappear(s|ed)?|vanish(es|ed)?|gone|turn(s|ed)? into|becomes?|became|transform(s|ed)?|out of nowhere|suddenly|invisible|ghosts?|genie|wizard|witch|spell|wish(es)?|clones?|cloned|smokes?|now it's|now you're)\b")
# lo que chorrea, y su color (nunca rojo: resbalando por la pantalla parecería sangre)
TINTS = ((re.compile(r"\b(mustard|cheese|queso|nachos?|mac and cheese|honey|butter|eggs?|omelet|lemonade|beer cheese)\b"), "#FFC23A"),
         (re.compile(r"\b(ketchup|salsa|tomato|pizza|spaghetti|chili|wings|hot sauce|sauce|tacos?|burgers?|ribs|marinara|spicy)\b"), "#F57A2C"),
         (re.compile(r"\b(guac(amole)?|slime|puke(s|d)?|vomit(s|ed)?|thr(ow|ows|ew) up|pickles?|booger|snot|pesto|toxic|swamp)\b"), "#9BDB3F"),
         (re.compile(r"\b(mud(dy)?|poops?|diapers?|chocolate|coffee|latte|espresso|gravy|syrup|brownies?|bbq|barbecue|cocoa|sewer|toilet overflow\w*)\b"), "#8A5430"),
         (re.compile(r"\b(milk|mayo|ice cream|frosting|cake|yogurt|ranch|pudding|whipped cream|mashed potatoes|eggnog|casserole|soup|oatmeal|batter)\b"), "#FFEFCF"),
         (re.compile(r"\b(paint(s|ed)?|smoothie|milkshake|jam|jelly|bubble ?gum|shampoo|glitter)\b"), "#FF86B5"))


def tint(text: str) -> str:
    """Color del chorreo según lo que se dice ("" si no chorrea nada)."""
    t = text.lower()
    return next((c for rx, c in TINTS if rx.search(t)), "")


def _hero(b: dict) -> dict:
    g = b.get("graphic")
    for x in (g if isinstance(g, list) else [g] if isinstance(g, dict) else []):
        if isinstance(x, dict) and x.get("type") == "mascot":
            return x
    return {}


def _indoor(bg: str) -> bool | None:
    try:
        from .validate import kit_indoor
        return kit_indoor(bg)
    except Exception:   # noqa: BLE001 — sin catálogo, no se decide por dentro/fuera
        return None


def _place(bg: str) -> str:
    """El sitio, sin sus variantes («toon_kitchen_wrap» y «toon_kitchen» son la misma cocina)."""
    return "_".join(bg.split("_")[:2])


ROTA = ("whippan", "swipe", "punch", "whipv", "poof", "swipe", "whippan", "punch")   # sin motivo en la historia: las que no cuentan nada concreto


def pick(prev_vis: dict, cur_vis: dict, narration: str, recent: list[str], i: int, seed: int = 0, used: dict[str, int] | None = None) -> tuple[str, int]:
    """(transición, dirección ±1) para entrar en la escena `cur` viniendo de `prev`. Primero lo que cuenta la frase; luego el movimiento; luego el sitio."""
    pb = (prev_vis.get("beats") or [{}])[-1] if prev_vis.get("beats") else {}
    cb = (cur_vis.get("beats") or [{}])[0] if cur_vis.get("beats") else {}
    ph, ch = _hero(pb), _hero(cb)
    text = narration.lower()
    used = used or {}
    d = 1 if i % 2 else -1
    path = ph.get("path") or []
    if len(path) >= 2:
        d = 1 if path[-1][0] >= path[0][0] else -1
    want: list[str] = []
    if cur_vis.get("reveal") or cb.get("drop"):
        want.append("smash")
    if SLEEP.search(text):
        want.append("blink")
    if TIME_JUMP.search(text):
        want.append("spin")
    if ph.get("pose") in ("run", "walk") or ch.get("pose") in ("run", "walk") or pb.get("cam") in ("whip", "track"):
        want.append("whippan")
    if ph.get("pose") == "jump" or ch.get("pose") == "jump" or VERTICAL.search(text):
        want.append("whipv")
    if "fall" in (ph.get("pose"), ch.get("pose")) or pb.get("drop") or BREAK.search(text):
        want.append("punch")
    if MAGIC.search(text):
        want.append("poof")
    if ch.get("pose") == "cheer" or cb.get("stage", "").split(":")[0] in ("award", "wedding", "graduation", "hired") or WIN.search(text):
        want.append("star")
    if PARTY.search(text) or cb.get("lights") == "party":
        want.append("glitch")
    if tint(text):
        want.append("splat")
    if ph.get("mood") in ("shock", "scared") or ch.get("mood") == "shock" or cb.get("weather") == "storm":
        want.append("punch")
    pbg, cbg = str(prev_vis.get("bg", "")), str(cur_vis.get("bg", ""))
    a, b = _indoor(pbg), _indoor(cbg)
    if a is not None and b is not None and a != b or pbg and cbg and _place(pbg) != _place(cbg):
        want.append("swipe")
    rota = [ROTA[(i * 3 + seed + k) % len(ROTA)] for k in range(len(ROTA))]
    out = next((t for t in want + rota if t not in recent and used.get(t, 0) < 2), None) or next((t for t in want + rota if t not in recent), "whippan")   # ninguna más de dos veces por vídeo mientras haya otra que valga
    if out == "whipv":   # sube: la escena nueva entra desde arriba; cae: desde abajo
        d = 1 if ch.get("pose") == "jump" or re.search(r"\b(fall|falls|fell|drop|drops|down|downstairs|parachute)\b", text) else -1
    elif out == "spin":
        d = -1 if BACK.search(text) else 1
    return out, d


def choose(ep: dict, scenes: list[dict]) -> None:
    """Pone `transition` y `tr_dir` a cada escena del humor (en los props del render), salvo la primera y las de corte seco pedido."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < FROM:
        return
    src = {s["id"]: s for s in ep.get("scenes") or []}
    recent: list[str] = []
    used: dict[str, int] = {}
    seed = sum(map(ord, str(ep.get("episode_id", ""))))
    n = len(scenes)
    for i in range(1, n):
        cur, prev = scenes[i]["visual"] or {}, scenes[i - 1]["visual"] or {}
        sc = src.get(scenes[i]["id"], {})
        tr, said = cur.get("transition"), str(sc.get("narration", ""))
        if tr == "cut" and sc.get("hard_cut"):
            recent = (recent + ["cut"])[-3:]
            continue
        if tr in HUMOR:
            t, d = tr, cur.get("tr_dir") or (1 if i % 2 else -1)
        else:
            t, d = pick(prev, cur, said, recent, i, seed, used)
            if i == n - 1 and t not in ("smash", "punch", "star", "blink") and not cur.get("reveal"):
                t = "iris"   # el remate final entra como en los dibujos clásicos
        cur["transition"], cur["tr_dir"] = t, d
        if t == "splat" and not cur.get("tr_tint"):
            cur["tr_tint"] = tint(said) or "#FFC23A"
        used[t] = used.get(t, 0) + 1
        recent = (recent + [t])[-3:]
