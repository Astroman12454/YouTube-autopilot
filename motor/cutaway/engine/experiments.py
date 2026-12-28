"""Experimentos del humor (Luis, 14-12-2026): «si hacemos todo el rato lo mismo no encontraremos la fórmula; 6 intentos al día,
ver cuál coge más visitas y retención, repetir lo que sobresale y analizar lo que va mal».

Cada vídeo de humor lleva `"exp": {pieza: opción}` con una opción de cada pieza del banco (`cutaway/experiments.json`).
- `check(ep)` / `check_release(ep, rel)`: la opción elegida se cumple de verdad en el guion y la ficha (lo usa el validador).
- `python -m cutaway.engine.experiments plan`: propone la combinación del siguiente vídeo. 2 de cada 3 vídeos EXPLOTAN (lo que va
  ganando en cada pieza, cambiando solo una) y 1 de cada 3 EXPLORA (2–3 piezas con las opciones menos probadas).
- `python -m cutaway.engine.experiments report`: cada opción con sus vídeos y su puntuación (cifras de `_performance.json`).
"""
from __future__ import annotations

import datetime as dt
import json
import random
import re
import statistics
import sys
from pathlib import Path

from . import learn
from .learn import age_hours as _age_h  # compatibilidad con el colector de cifras

ROOT = Path(__file__).resolve().parents[2]
BANK_FILE = ROOT / "cutaway" / "experiments.json"
EP_DIR = ROOT / "episodes"
EXP_FROM = "2026-12-14"                                   # humor desde aquí: "exp" obligatorio
EXP_EXEMPT = {"2026-12-14-car-wash-washed-earl-01-en"}    # producido antes de que existiera el banco
EXPLORE_EVERY = 3                                         # 1 de cada 3 vídeos explora
MIN_AGE_H = 24
MIN_SAMPLE = 3
# 21-12-2026: producción se puntuaba con las visitas de YouTube, que son casi iguales en todos los vídeos (~1.000: el reparto inicial
# de Shorts) y no distinguen opciones. Ahora se puntúa con el % visto: cada red frente a SU mediana (sin mezclar unidades) y la media de
# las redes que tenga el vídeo. YouTube entra solo cuando haya retención (token con yt-analytics). Sin % visto se vuelve a las visitas.
TARGET = {"main": "retention", "test": "tiktok.avg_view_pct"}
RETENTION = ("youtube.avg_view_pct", "instagram.avg_view_pct", "tiktok.avg_view_pct")
# El % visto solo premia a los vídeos cortos por pura aritmética (en TikTok la gente ve 3–6 s dure lo que dure: 15 s → 25 %, 33 s → 10 %)
# y los segundos vistos premian un poco a los largos: cada red puntúa con la media de los dos, cada uno frente a su mediana.
RETENTION_S = {"instagram.avg_view_pct": "instagram.avg_view_s", "tiktok.avg_view_pct": "tiktok.avg_view_s"}
FALLBACK = {"retention": "youtube.views"}
RATIO_CAP = 2.0
TARGET_NAMES = {"retention": "retención (% visto y segundos vistos, cada red frente a su mediana)"}
FLAT_BAND = 0.3   # si la mitad central de los vídeos cabe en ±15 % de la mediana, la cifra apenas distingue un vídeo de otro


def focus(lane: str = "main") -> dict:
    """Opciones fijadas por el canal (channel.json → humor.focus_exp, p. ej. {"topic": "us_satire"}): el plan las usa SIEMPRE
    mientras estén ahí (Luis, 14-12-2026: «que los siguientes vídeos sean de este estilo»). Se quitan del channel.json para volver a explorar."""
    try:
        h = json.loads((ROOT / "channel.json").read_text(encoding="utf-8")).get("humor") or {}
        # las PRUEBAS (Luis, 15-12-2026: «esto es para los vídeos de prueba; todas estas cosas hay que ir probándolas») tienen su propio
        # foco (humor.test_focus_exp, por defecto solo el tema) para que exploren formatos, cámaras, marcos y subtítulos
        f = (h.get("test_focus_exp") if lane == "test" and "test_focus_exp" in h else h.get("focus_exp")) or {}
    except (OSError, ValueError):
        return {}
    return f if isinstance(f, dict) else {}


def has_secondary() -> bool:
    """¿Tiene este canal personaje secundario construido? (channel.json → humor.secondary). Sin él, «cast: secondary» no se planifica."""
    p = ROOT / "channel.json"
    try:
        return bool(((json.loads(p.read_text(encoding="utf-8")).get("humor") or {}).get("secondary") or {}).get("character"))
    except (OSError, ValueError):
        return False


NO_PAIR = {"toon_highway"}   # = Toon3D.tsx NO_PAIR: la acera no deja sitio a los dos personajes en todos los planos


def catchphrases() -> dict[str, str]:
    try:
        h = json.loads((ROOT / "channel.json").read_text(encoding="utf-8")).get("humor", {})
        cps = dict(h.get("catchphrases") or {})
        if not h.get("mocker_approved"):   # el burlón no sale hasta que Luis apruebe su aspecto y voz (20-12-2026)
            cps.pop("mocker", None)
        return cps
    except (OSError, ValueError, NameError):
        return {}


def _recurring_errors(ep: dict) -> list[str]:
    """Personaje fijo (cast: recurring): sale con su gráfico y dice su coletilla tal cual en una escena suya."""
    cps = catchphrases()
    norm = lambda t: re.sub(r"[^a-z ]", "", t.lower().replace("’", "'").replace("'", ""))
    for s in ep.get("scenes") or []:
        for who, phrase in cps.items():
            spk = s.get("speaker")
            said = [str(q.get("text", "")) for q in s.get("says") or [] if isinstance(q, dict) and q.get("who") == who]   # o con says (21-12-2026)
            if (norm(phrase) in norm(s.get("narration", "")) and spk == who) or any(norm(phrase) in norm(t) for t in said):
                shown = any(isinstance(m, dict) and m.get("who") == who for b in ((s.get("visual") or {}).get("beats") or [])
                            for m in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]))
                return [] if shown else [f"exp.cast recurring: {who} dice su coletilla en {s.get('id')} pero no sale en sus beats (gráfico who \"{who}\")"]
    return [f"exp.cast recurring: un personaje fijo dice su coletilla tal cual en una escena con speaker = él: {json.dumps(cps, ensure_ascii=False)}"]


def _cast_errors(ep: dict, cast: str) -> list[str]:
    """Reparto: con «secondary» el secundario sale (gráfico mascota who "secondary", solo en escenarios 3D toon_) y habla con su voz
    (escenas speaker "secondary"); con «solo»/«crowd» no aparece ni habla."""
    errs: list[str] = []
    sc = ep.get("scenes") or []
    spk = [s for s in sc if s.get("speaker") == "secondary" or any(isinstance(q, dict) and q.get("who") == "secondary" for q in s.get("says") or [])]
    from .validate import FAMILY_PEOPLE
    bad = [s.get("id") for s in sc if s.get("speaker") not in (None, "main", "secondary", *FAMILY_PEOPLE)]
    if bad:
        errs.append(f"speaker: «main», «secondary» o alguien de la familia {sorted(FAMILY_PEOPLE)} (escenas {bad})")
    if cast == "solo" and any(s.get("speaker") in FAMILY_PEOPLE or any(isinstance(q, dict) and q.get("who") in FAMILY_PEOPLE for q in s.get("says") or []) for s in sc):
        errs.append("exp.cast solo: la familia puede salir pero no hablar (solo habla el personaje del canal)")
    beats = [(s, b) for s in sc for b in ((s.get("visual") or {}).get("beats") or [])]
    def mascots(b: dict) -> list[dict]:
        g = b.get("graphic")
        return [x for x in (g if isinstance(g, list) else [g] if g else []) if isinstance(x, dict) and x.get("type") == "mascot"]
    sec_beats = [(s, b) for s, b in beats if any(m.get("who") == "secondary" for m in mascots(b))]
    if cast != "secondary":
        if spk or sec_beats:
            errs.append(f"exp.cast {cast}: sin personaje secundario (ni speaker «secondary» ni mascota who «secondary»)")
        return errs
    if not has_secondary():
        errs.append("exp.cast secondary: este canal aún no tiene personaje secundario (channel.json → humor.secondary)")
    if not spk:
        errs.append("exp.cast secondary: al menos una escena la dice el secundario (\"speaker\": \"secondary\")")
    if len(spk) == len(sc):
        errs.append("exp.cast secondary: es un diálogo; el personaje del canal también habla")
    for s in spk:
        if not any(m.get("who") == "secondary" for b in ((s.get("visual") or {}).get("beats") or []) for m in mascots(b)):
            errs.append(f"exp.cast secondary: la escena {s.get('id')} la dice el secundario y no sale (mascota who «secondary»)")
    for s, b in sec_beats:
        bg = b.get("bg") or (s.get("visual") or {}).get("bg") or ""
        if not str(bg).startswith("toon_"):
            errs.append(f"exp.cast secondary: el secundario solo existe en 3D (escena {s.get('id')}: fondo «{bg}»)")
        elif any(str(bg) == n or str(bg).startswith(n + "_") for n in NO_PAIR):
            errs.append(f"exp.cast secondary: en «{bg}» no caben los dos personajes (NO_PAIR); el secundario sale en otro escenario")
        ms = mascots(b)
        xs = [m.get("x", 0.5) for m in ms if not m.get("move")]
        if len(xs) >= 2 and max(xs) - min(xs) < 0.3:
            errs.append(f"exp.cast secondary: escena {s.get('id')}: los dos personajes a menos de 0,3 de distancia (x) se pisan")
    return errs


def bank() -> dict:
    return json.loads(BANK_FILE.read_text(encoding="utf-8"))["dims"]


def _sentences(text: str) -> list[str]:
    return [x.strip() for x in re.split(r"(?<=[.!?])\s+", str(text).strip()) if x.strip()]


def _words(text: str) -> list[str]:
    return [w for w in str(text).split() if re.search(r"[A-Za-z0-9]", w)]


def required(ep: dict) -> bool:
    eid = str(ep.get("episode_id", ""))
    return ep.get("format") == "humor" and eid[:10] >= EXP_FROM and eid not in EXP_EXEMPT


def active(ep: dict) -> bool:
    return ep.get("format") == "humor" and isinstance(ep.get("exp"), dict)


def real_length(ep: dict) -> str:
    """Banda de duración que tiene de verdad el guion (para medir los vídeos con `length: free`)."""
    n = sum(len(str(s.get("narration", "")).split()) for s in ep.get("scenes") or [])
    for k, o in bank()["length"]["options"].items():
        if k != "free" and o.get("words") and o["words"][0] <= n <= o["words"][1]:
            return k
    return "short" if n < 55 else "xlong"


def word_range(ep: dict) -> tuple[int, int] | None:
    if not active(ep):
        return None
    o = bank()["length"]["options"].get(ep["exp"].get("length"), {})
    return tuple(o["words"]) if "words" in o else None


def _look_errors(ep: dict, x: dict) -> list[str]:
    """Cámara, marco, rótulos y subtítulos (piezas del 15-12-2026)."""
    errs: list[str] = []
    beats = [b for s in ep.get("scenes") or [] for b in (s.get("visual") or {}).get("beats") or []]
    if "camera" in x:
        faces = [i for i, b in enumerate(beats) if b.get("cam") == "face"]
        nf = len(faces)
        if x["camera"] == "closeup" and (nf < 2 or nf * 3 > len(beats) or any(b - a < 3 for a, b in zip(faces, faces[1:]))):
            errs.append(f"exp.camera closeup: cam «face» en 2 o más beats y como mucho 1 de cada 3 (hay {nf} de {len(beats)})")
        # desde el 23-12-2026 todo vídeo puede llevar un primer plano en la reacción del remate; con dos o más ya es `closeup`
        if x["camera"] == "normal" and nf > (1 if str(ep.get("episode_id", ""))[:10] >= "2026-12-23" else 0):
            errs.append("exp.camera normal: como mucho un cam «face» (dos o más es camera closeup)")
    if "frame" in x and (ep.get("frame") == "rec") != (x["frame"] == "rec"):
        errs.append("exp.frame rec: \"frame\": \"rec\"" if x["frame"] == "rec" else "exp.frame none: sin \"frame\"")
    if "hud" in x:
        gs = [g for b in beats for g in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]) if isinstance(g, dict) and g.get("type") in ("mission", "scan", "boss")]
        if x["hud"] == "game" and len(gs) < 2:
            errs.append("exp.hud game: graphic mission/scan/boss en 2 o más beats")
        if x["hud"] == "none" and gs:
            errs.append("exp.hud none: sin graphic mission/scan/boss")
    if "captions" in x and ep.get("captions_style") != x["captions"]:
        errs.append(f"exp.captions {x['captions']}: captions_style «{x['captions']}»")
    return errs


ACTION_POSES = {"panic", "recoil", "cheer", "point", "run", "facepalm", "shrug", "plead", "jump", "fall", "slip", "trip", "knocked", "splat", "tumble", "slide"}


def _action_open_errors(sc: list) -> list[str]:
    """exp.opening action_open (18-12-2026): el fotograma 0 ya cuenta el chiste sin sonido."""
    b0 = (((sc[0] if sc else {}).get("visual") or {}).get("beats") or [{}])[0]
    gs = b0.get("graphic") if isinstance(b0.get("graphic"), list) else [b0.get("graphic")]
    hero = next((g for g in gs if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") != "secondary"), None)
    errs = []
    if not hero or hero.get("pose") not in ACTION_POSES:
        errs.append("exp.opening action_open: el primer beat lleva al protagonista (mascot) en pose de acción: " + ", ".join(sorted(ACTION_POSES)))
    elif not (hero.get("prop") or b0.get("insert")):
        errs.append("exp.opening action_open: el objeto del chiste a la vista en el fotograma 0 (prop del protagonista o insert)")
    if b0.get("cam"):
        errs.append("exp.opening action_open: sin cam en el primer beat (el barrido o el primer plano esconden la acción)")
    if len(_words(f"{b0.get('head', '')} {b0.get('hi', '')}")) > 4:
        errs.append("exp.opening action_open: titular del primer beat de 4 palabras como mucho (se lee en 1 s)")
    return errs


LOOP_LINKS = {"why", "how", "because", "when", "until", "so", "and", "that", "is", "was", "where", "then", "like", "of", "to", "the"}


def _loop_tail_ok(last: str) -> bool:
    """Final en bucle (18-12-2026): la última frase no se cierra; la primera del vídeo la completa al repetirse."""
    t = last.strip()
    if t.endswith(("—", "-", "…", "...", ",")):   # la coma también: «And the next morning,» lo termina la primera frase (28-12-2026)
        return True
    if t.endswith((".", "!", "?")):
        return False
    w = re.findall(r"[a-z']+", t.lower())
    return bool(w) and w[-1] in LOOP_LINKS


def check(ep: dict) -> list[str]:
    """Que la combinación exista y que el guion haga de verdad lo que dice cada opción."""
    errs: list[str] = []
    if ep.get("format") != "humor":
        return errs
    if not active(ep):
        if required(ep):
            errs.append("exp: falta la combinación del experimento ({pieza: opción}); pídela con `python -m cutaway.engine.experiments plan`")
        return errs
    B, x = bank(), ep["exp"]
    for d, spec in B.items():
        o = x.get(d)
        if o is None and str(ep.get("episode_id", ""))[:10] < spec.get("since", "0000"):
            continue   # pieza añadida después de este episodio
        if o not in spec["options"]:
            errs.append(f"exp.{d}: «{o}» no existe ({', '.join(spec['options'])})")
        elif spec["options"][o].get("test_only") and ep.get("lane") != "test" and not (d in TEST_PRIORITY and test_winner(d) == o):
            errs.append(f"exp.{d} {o}: solo en el carril de pruebas (lane: test)")
        elif spec["options"][o].get("ready") is False:
            errs.append(f"exp.{d}: «{o}» aún no está construido en el motor (ready: false)")
    for d in x:
        if d not in B:
            errs.append(f"exp.{d}: pieza desconocida ({', '.join(B)})")
    if errs:
        return errs
    if "cast" in x and x["cast"] == "recurring":
        errs += _recurring_errors(ep)
    elif "cast" in x:
        errs += _cast_errors(ep, x["cast"])
    sc = ep.get("scenes") or []
    if not sc:
        return errs
    first = (_sentences(sc[0].get("narration", "")) or [""])[0]
    last = (_sentences(sc[-1].get("narration", "")) or [""])[-1]
    f_low = first.lower()
    nar_all = " ".join(s.get("narration", "") for s in sc)
    n = len(_words(nar_all))
    errs += _look_errors(ep, x)
    # entrada
    op = x["opening"]
    if op == "climax_first" and (ep.get("hook") or {}).get("type") != "ending_first":
        errs.append("exp.opening climax_first: hook.type ending_first")
    if op == "pov" and not f_low.startswith("pov"):
        errs.append("exp.opening pov: la primera frase empieza por «POV: …»")
    if op == "absurd_question" and not first.endswith("?"):
        errs.append("exp.opening absurd_question: la primera frase es la pregunta (termina en ?)")
    if op != "absurd_question" and first.endswith("?"):
        errs.append(f"exp.opening {op}: la primera frase no es una pregunta (eso es absurd_question)")
    if op == "silent_title" and not (sc[0].get("pause_before") or 0) >= 0.5:
        errs.append("exp.opening silent_title: scenes[0].pause_before ≥ 0.5 (titular sin voz antes de hablar)")
    if op == "action_open":
        errs += _action_open_errors(sc)
    if op == "list_promise" and not re.search(r"\b(\d+|three|five|two|four)\b", f_low):
        errs.append("exp.opening list_promise: la primera frase anuncia cuántas cosas («3 ways…»)")
    # final
    en = x["ending"]
    if en == "question" and not last.endswith("?"):
        errs.append("exp.ending question: la última frase es la pregunta para comentarios")
    if en == "spot_it":
        eg = ep.get("easter_egg")
        from .validate import _kit_props
        if not eg or eg not in _kit_props():
            errs.append("exp.ending spot_it: \"easter_egg\": una pieza del kit (duck, nacho_cop, beer_soldier, snowman…) que el motor esconde en cada escena 3D")
        if not re.search(r"\b(spot|see|saw|find|found|notice|count)\b", last.lower()):
            errs.append("exp.ending spot_it: la última frase pregunta si lo han visto («Did you spot the duck?»)")
    if en != "question" and last.endswith("?") and en not in ("cliffhanger", "spot_it"):
        errs.append(f"exp.ending {en}: no acabes con pregunta (eso es ending question)")
    if en == "loop" and not ep.get("loop"):
        errs.append("exp.ending loop: loop: true (la última frase enlaza con la primera)")
    if en == "loop" and str(ep.get("episode_id", "9999"))[:10] >= "2026-12-18" and not _loop_tail_ok(last):   # vídeos anteriores: regla vieja
        errs.append("exp.ending loop: la última frase se queda a medias para que la primera la termine "
                    "(acaba en «…which is why», «…and that's how», «because» o «—», sin punto final)")
    # dato real
    fa = x["fact"]
    used = {c for s in sc for c in (s.get("claim_ids") or [])}
    if fa == "none":
        if used or "real fact" in nar_all.lower():
            errs.append("exp.fact none: sin dato real (ninguna escena con claim_ids ni «Real fact»; escenas con framing: true)")
    elif not used:
        errs.append(f"exp.fact {fa}: el dato real lleva su claim (claim_ids) y fuente")
    elif fa == "start" and not (sc[0].get("claim_ids") or sc[1].get("claim_ids") if len(sc) > 1 else False):
        errs.append("exp.fact start: el dato real va en las 2 primeras escenas")
    elif fa == "end" and not any(s.get("claim_ids") for s in sc[-2:]):
        errs.append("exp.fact end: el dato real va en las 2 últimas escenas")
    # duración
    lo, hi = B["length"]["options"][x["length"]]["words"]
    if not lo <= n <= hi:
        errs.append(f"exp.length {x['length']}: {n} palabras; entre {lo} y {hi}")
    # quién narra
    pv = x["pov"]
    # la situación puede ir antes que él («There's one slice left. Nobody takes it. You want it.»): vale si le habla en la primera frase o en la escena siguiente (28-12-2026)
    second = f_low + " " + " ".join(str(c.get("narration", "")).lower() for c in (ep.get("scenes") or [])[1:2])
    if pv == "second" and not re.search(r"\byou('re|'ve|'d|'ll)?\b|\byour\b", second):
        errs.append("exp.pov second: le habla al espectador (you/your) en la primera frase o en la segunda escena")
    if pv == "third" and "earl" not in f_low and "rocco" not in f_low:
        errs.append("exp.pov third: el personaje se nombra en la primera frase («Earl…»)")
    if pv == "first" and not re.search(r"\b(i|i'm|i've|my|me)\b", f_low):
        errs.append("exp.pov first: el personaje habla en primera persona en la primera frase (I/my)")
    # ritmo y música
    pa = x["pace"]
    if pa == "fast" and not all(s.get("pace") == "fast" for s in sc):
        errs.append("exp.pace fast: todas las escenas con pace fast")
    if pa == "build" and (sc[0].get("pace") == "fast" or sc[-2].get("pace") != "fast"):
        errs.append("exp.pace build: empieza sin pace fast y la segunda mitad con pace fast")
    if pa == "beat_pause" and not any(s.get("reveal") for s in sc[-2:]):
        errs.append("exp.pace beat_pause: reveal: true en una de las 2 últimas escenas (pausa antes del remate)")
    up = x.get("upgrade")
    if up and up != "none" and up not in (ep.get("upgrades") or []):
        errs.append(f"exp.upgrade {up}: el episodio la activa en \"upgrades\"")
    if ep.get("music") != x["music"]:
        errs.append(f"exp.music {x['music']}: music del episodio = {x['music']}")
    # formatos y sitios (18-12-2026, investigación de repos externos)
    fm = x.get("format")
    if fm == "in_this_town" and not re.match(r"in this (town|city|school|world|house|family|office|state)\b", f_low):
        errs.append("exp.format in_this_town: la primera frase es la regla absurda: «In this town, …»")
    if fm == "invention_ladder" and (not f_low.startswith("if you") or "congratulations" not in nar_all.lower()):
        errs.append("exp.format invention_ladder: empieza por «If you …» y acaba con «Congratulations, you have built …»")
    if x.get("places") == "few":
        bases = {"_".join(str(b.get("bg") or (s.get("visual") or {}).get("bg") or "").split("_")[:2])
                 for s in sc for b in (s.get("visual") or {}).get("beats") or []} - {""}
        toon = {b for b in bases if b.startswith("toon_")}
        if len(toon) > 2:
            errs.append(f"exp.places few: como mucho 2 escenarios en todo el vídeo (hay {len(toon)}: {', '.join(sorted(toon))})")
    return errs


def check_release(ep: dict, rel: dict) -> list[str]:
    errs: list[str] = []
    if not active(ep):
        return errs
    x = ep["exp"]
    t = str((rel.get("youtube") or {}).get("title", "")).strip()
    ts = x.get("title")
    if ts == "what_if" and not (t.lower().startswith("what if") and t.endswith("?")):
        errs.append("exp.title what_if: el título empieza por «What If…» y termina en ?")
    if ts == "pov" and not t.lower().startswith("pov"):
        errs.append("exp.title pov: el título empieza por «POV:»")
    if ts == "question" and (not t.endswith("?") or t.lower().startswith("what if")):
        errs.append("exp.title question: pregunta al espectador (termina en ?) sin «What if»")
    if ts == "number" and not re.search(r"\d", t):
        errs.append("exp.title number: el título lleva una cifra")
    if ts == "i_statement" and (t.endswith("?") or not re.search(r"\b(i|me|my|i'm)\b", t.lower())):
        errs.append("exp.title i_statement: frase en primera persona (I/Me/My), sin pregunta")
    if ts == "everyone" and (t.endswith("?") or not re.search(r"\b(every|everyone|your|you're)\b", t.lower())):
        errs.append("exp.title everyone: alguien que todo el mundo tiene (every, your), sin pregunta")
    return errs


# ------------------------------------------------------------------ cifras
def _episodes() -> list[dict]:
    out = []
    for f in sorted(EP_DIR.glob("20*.json")):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if active(e):
            out.append(e)
    return out


def _perf() -> dict[str, dict]:
    try:
        v = json.loads((EP_DIR / "_performance.json").read_text(encoding="utf-8")).get("videos", [])
    except (OSError, ValueError):
        return {}
    return {x["id"]: x for x in v}


def _sample(eps: list[dict] | None, lane: str) -> tuple[list[dict], dict[str, dict]]:
    """Los borradores y reintentos sin publicar no consumen turnos del experimento."""
    perf = _perf()
    try:
        log = json.loads((EP_DIR / "_produced.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        log = {}
    sent = {r["id"]: r for r in log.get("episodes", []) if r.get("status") in ("scheduled", "published")}
    selected, values = [], {}
    for ep in _episodes() if eps is None else eps:
        eid = ep["episode_id"]
        row = perf.get(eid, {})
        if not (row or eid in sent) or learn.lane_for(ep, row, sent.get(eid, {})) != lane:
            continue
        selected.append(ep)
        values[eid] = {}
        for net, field, _, _ in learn.METRICS:
            if lane == "test" and net == "youtube":
                continue
            v = learn.value(row, net, field, MIN_AGE_H / 24, strict=True)
            if v is not None:
                values[eid][f"{net}.{field}"] = v
    return selected, values


def _target_values(values: dict[str, dict], target: str) -> tuple[dict[str, float], str]:
    """Cifra con la que se puntúa cada vídeo y cuál se ha usado. `retention` = media de (% visto / mediana de esa red) en las redes
    con dato; si menos de la mitad de los vídeos medidos tiene % visto (canal solo con YouTube, datos viejos), se usan las visitas."""
    if target not in FALLBACK:
        return {eid: row[target] for eid, row in values.items() if target in row}, target
    def med(m: str) -> float | None:
        vals = [row[m] for row in values.values() if m in row]
        return statistics.median(vals) if len(vals) >= MIN_SAMPLE and statistics.median(vals) > 0 else None
    meds = {m: med(m) for m in (*RETENTION, *RETENTION_S.values())}
    comp = {}
    for eid, row in values.items():
        nets = []
        for m in RETENTION:
            if not meds[m] or m not in row:
                continue
            parts = [min(row[m] / meds[m], RATIO_CAP)]   # un 100 % suelto de Instagram no decide solo
            sec = RETENTION_S.get(m)
            if sec and meds.get(sec) and sec in row:
                parts.append(min(row[sec] / meds[sec], RATIO_CAP))
            nets.append(sum(parts) / len(parts))
        if nets:
            comp[eid] = sum(nets) / len(nets)
    fb = {eid: row[FALLBACK[target]] for eid, row in values.items() if FALLBACK[target] in row}
    if len(comp) >= MIN_SAMPLE and len(comp) >= len(fb) / 2:
        return comp, target
    return fb, FALLBACK[target]


def target_name(lane: str = "main", eps: list[dict] | None = None) -> str:
    used = _target_values(_sample(eps, lane)[1], TARGET[lane])[1]
    return TARGET_NAMES.get(used, used)


def _relative(values: dict[str, dict], target: str) -> dict[str, float]:
    """La misma red y la misma unidad en el numerador y en la mediana."""
    data = _target_values(values, target)[0]
    med = statistics.median(data.values()) if data else 0
    return {eid: v / med for eid, v in data.items()} if med else {}


def spread(lane: str = "main", eps: list[dict] | None = None) -> dict | None:
    """Cuánto varía de un vídeo a otro la cifra con la que se puntúa (20-12-2026: en YouTube casi todos los vídeos sacan las mismas
    ~1.000 visitas, así que un índice de 0,9 o de 1,1 no dice nada). Devuelve la mediana, los cuartiles y la franja de índice que es ruido."""
    data = sorted(_target_values(_sample(eps, lane)[1], TARGET[lane])[0].values())
    if len(data) < 4:
        return None
    med = statistics.median(data)
    q1, _, q3 = statistics.quantiles(data, n=4, method="inclusive")
    if not med:
        return None
    return {"n": len(data), "median": med, "q1": q1, "q3": q3, "lo": round(q1 / med, 2), "hi": round(q3 / med, 2),
            "flat": (q3 - q1) / med < FLAT_BAND}


def scores(eps: list[dict] | None = None, lane: str = "main") -> dict[str, float]:
    return _relative(_sample(eps, lane)[1], TARGET[lane])


def _stats(eps: list[dict], values: dict[str, dict], lane: str) -> dict:
    sc = _relative(values, TARGET[lane])
    st = {d: {o: {"n": 0, "scored": [], "ids": [], "metrics": {}} for o in spec["options"]} for d, spec in bank().items()}
    for e in eps:
        eid = e["episode_id"]
        for d, o in e["exp"].items():
            if d == "length" and o == "free":   # duración libre: se mide por la banda que salió de verdad
                o = real_length(e)
            if d not in st or o not in st[d]:
                continue
            item = st[d][o]
            item["n"] += 1
            item["ids"].append(eid)
            if eid in sc:
                item["scored"].append(sc[eid])
            for key, v in values[eid].items():
                item["metrics"].setdefault(key, []).append(v)
    for options in st.values():
        for item in options.values():
            item["score"] = statistics.median(item["scored"]) if item["scored"] else None
    return st


def option_stats(eps: list[dict] | None = None, lane: str = "main") -> dict:
    return _stats(*_sample(eps, lane), lane)


def _eligible(st: dict, lane: str) -> tuple[dict, dict]:
    """La retirada por rendimiento es reversible y nunca sobreescribe el foco."""
    fixed = focus(lane)
    ready, paused = {}, {}
    secondary = has_secondary()
    for d, spec in bank().items():
        opts = [o for o, v in spec["options"].items()
                if v.get("ready") is not False and not v.get("retired") and not v.get("measure_only") and (lane == "test" or not v.get("test_only"))
                and (secondary or (d, o) != ("cast", "secondary"))]
        mature = {o: st[d][o]["score"] for o in opts if len(st[d][o]["scored"]) >= MIN_SAMPLE}
        paused[d] = {o for o, score in mature.items() if score < 0.5 and max(mature.values()) >= 1
                     and fixed.get(d) != o and (d, o) != ("upgrade", "none")}
        ready[d] = [o for o in opts if o not in paused[d]]
    return ready, paused


TEST_PRIORITY = ("opening", "captions", "camera")


def plan(mode: str | None = None, seed: str | None = None, lane: str = "main") -> dict:
    eps, values = _sample(None, lane)
    B = bank()
    st = _stats(eps, values, lane)
    ready, _ = _eligible(st, lane)
    fixed = focus(lane)
    rnd = random.Random(seed or dt.datetime.now().strftime("%Y-%m-%d-%H"))
    last = eps[-1]["exp"] if eps else {}

    def least(d: str, avoid: str | None = None) -> str:
        cands = [o for o in ready[d] if o != avoid] or ready[d]
        m = min(st[d][o]["n"] for o in cands)
        low = [o for o in cands if st[d][o]["n"] == m]
        boost = [o for o in low if B[d]["options"][o].get("boost")]   # lo que Luis pide probar primero
        return rnd.choice(boost or low)

    winners = {}
    for d, opts in ready.items():
        ranked = [(st[d][o]["score"], o) for o in opts if len(st[d][o]["scored"]) >= MIN_SAMPLE]
        if ranked and max(ranked)[0] > 1:
            winners[d] = max(ranked)[1]

    # Un solo cambio por vídeo (Luis, 18-12-2026, punto 5 de la lista: «que el motor aprenda solo»). Antes cada vídeo cambiaba
    # muchas piezas a la vez y no se sabía cuál había funcionado. Ahora: todo igual que el vídeo anterior del mismo carril (o la
    # ganadora, si ya hay una con datos), y UNA pieza distinta. report() compara cada vídeo con el anterior pieza a pieza.
    # `mode` se conserva por compatibilidad: «exploit» prefiere las ganadoras como base; «explore», el vídeo anterior.
    mode = mode or ("exploit" if winners else "explore")
    pick, why = {}, {}
    for d in B:
        if fixed.get(d) in ready[d]:
            pick[d], why[d] = fixed[d], "fijada por el canal"
        elif mode == "exploit" and d in winners:
            pick[d], why[d] = winners[d], f"mejor mediana de {target_name(lane)}"
        elif lane == "main" and d in TEST_PRIORITY and (tw := test_winner(d)) and not B[d]["options"].get(tw, {"retired": True}).get("retired"):   # nunca una opción retirada, aunque ganase en pruebas (25-12-2026)
            # lo que gana claro en pruebas pasa a YouTube aunque fuese «solo pruebas» (gancho, subtítulos, cámara)
            pick[d], why[d] = tw, f"ganadora de las pruebas ({d}, TikTok)"
        elif last.get(d) in ready[d]:
            pick[d], why[d] = last[d], "igual que el vídeo anterior (control)"
        else:
            pick[d], why[d] = least(d), "sin vídeo anterior con esta pieza: la menos probada"
    free = [d for d in B if len(ready[d]) > 1 and fixed.get(d) not in ready[d]]
    if free:
        def need(d: str) -> int:   # 2: hay algo que Luis pidió probar y aún no se ha probado; 1: algo con pocos datos; 0: todo probado
            cands = [o for o in ready[d] if o != pick[d]]
            if any(B[d]["options"][o].get("boost") and st[d][o]["n"] == 0 for o in cands):
                return 2
            return 1 if any(len(st[d][o]["scored"]) < MIN_SAMPLE for o in cands) else 0
        top = max(need(d) for d in free)
        d = rnd.choice([d for d in free if need(d) == top])
        # Pruebas de gancho (19-12-2026, mejora 2 de 10): en el carril de pruebas el cambio va primero al gancho (opening) mientras
        # quede alguno con menos de MIN_SAMPLE vídeos medidos; se mide por el % visto de TikTok (el primer segundo es el problema).
        # 20-12-2026 (mejora 4 de 10): el gancho ya no acapara las pruebas: se reparte con los subtítulos de una palabra y el
        # primer plano (lo que hacen los virales analizados), cada uno hasta tener MIN_SAMPLE medidos de cada opción.
        if lane == "test":
            pending = [x for x in TEST_PRIORITY if x in free and any(len(st[x][o]["scored"]) < MIN_SAMPLE for o in ready[x] if o != pick[x])]
            if pending:
                d = rnd.choice(pending)
        pick[d], why[d] = least(d, pick[d]), "EL ÚNICO CAMBIO de este vídeo"
        changed = d
    else:
        changed = None
    return {"mode": mode, "exp": pick, "why": why, "changed": changed,
            "how": {d: B[d]["options"][o]["how"] for d, o in pick.items()}}


def test_winner(d: str, margin: float = 1.2) -> str | None:
    """La opción que gana claramente en el carril de pruebas (≥ MIN_SAMPLE vídeos medidos y mediana ≥ margin): pasa a YouTube."""
    try:
        st = option_stats(lane="test")
    except Exception:   # noqa: BLE001 — sin datos de pruebas
        return None
    ranked = [(v["score"], o) for o, v in st.get(d, {}).items() if v["score"] is not None and len(v["scored"]) >= MIN_SAMPLE]
    return max(ranked)[1] if ranked and max(ranked)[0] >= margin else None


def one_change_pairs(lane: str = "main") -> dict:
    """Pares de vídeos seguidos del mismo carril que solo se diferencian en UNA pieza: {pieza: {opción: [índice nuevo / índice anterior]}}.
    Es la comparación limpia del punto 5 (18-12-2026): todo lo demás igual, así que la diferencia es de esa pieza."""
    eps, values = _sample(None, lane)
    sc = _relative(values, TARGET[lane])
    out: dict = {}
    for prev, cur in zip(eps, eps[1:]):
        a, b = prev.get("exp") or {}, cur.get("exp") or {}
        diff = [d for d in set(a) | set(b) if a.get(d) != b.get(d)]
        if len(diff) != 1 or prev["episode_id"] not in sc or cur["episode_id"] not in sc:
            continue
        d = diff[0]
        out.setdefault(d, {}).setdefault(b.get(d), []).append(sc[cur["episode_id"]] / sc[prev["episode_id"]])
    return out


def report() -> str:
    lines = []
    for lane, label in learn.LANES.items():
        pairs = one_change_pairs(lane)
        if pairs:
            lines.append(f"\n{label} · UN SOLO CAMBIO (vídeo frente al anterior, todo lo demás igual): ×1 = igual, >1 = mejor")
            for d, opts in sorted(pairs.items()):
                for o, r in sorted(opts.items(), key=lambda kv: -statistics.median(kv[1])):
                    lines.append(f"  {d} → {o}: ×{statistics.median(r):.2f} (n={len(r)})")
    for lane, label in learn.LANES.items():
        st = option_stats(lane=lane)
        _, paused = _eligible(st, lane)
        lines.append(f"\n{label} · medianas a partir de {MIN_AGE_H} h · índice 1 = mediana de {target_name(lane)}")
        sp = spread(lane)
        if sp:
            lines.append(f"  {target_name(lane)}: mediana {sp['median']:g}; la mitad de los {sp['n']} vídeos está entre {sp['q1']:g} y {sp['q3']:g}"
                         f" → un índice entre {sp['lo']:.2f} y {sp['hi']:.2f} es ruido"
                         + (" · ⚠ CIFRA PLANA: casi todos sacan lo mismo; solo cuentan las diferencias grandes y repetidas" if sp["flat"] else ""))
        for d, spec in bank().items():
            lines.append(f"\n{spec['label']} ({d})")
            for o, item in st[d].items():
                if lane == "main" and spec["options"][o].get("test_only"):
                    continue
                score = item["score"]
                index = "—" if score is None else f"{score:.2f}"
                note = " · en pausa por rendimiento" if o in paused[d] else ""
                fields = []
                for net, field, name, unit in learn.METRICS:
                    vals = item["metrics"].get(f"{net}.{field}")
                    if vals:
                        fields.append(f"{name} {statistics.median(vals):g}{unit} (n={len(vals)})")
                lines.append(f"  {o:24s} vídeos {item['n']:2d}  índice {index}{note}  " + " · ".join(fields))
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    a = argv if argv is not None else sys.argv[1:]
    cmd = a[0] if a else "plan"
    if cmd == "plan":
        mode = a[1] if len(a) > 1 and a[1] in ("explore", "exploit") else None
        p = plan(mode)
        print(f"Modo: {p['mode']}  · un solo cambio por vídeo: {p.get('changed') or 'ninguno'} (lo demás igual que el anterior)")
        print('"exp": ' + json.dumps(p["exp"], ensure_ascii=False))
        for d, o in p["exp"].items():
            print(f"  {d:8s} {o:24s} {p['why'][d]} · {p['how'][d]}")
        return 0
    if cmd == "report":
        print(report())
        return 0
    print("uso: python -m cutaway.engine.experiments plan [explore|exploit] | report")
    return 2


if __name__ == "__main__":
    sys.exit(main())
