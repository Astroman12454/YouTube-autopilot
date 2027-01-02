"""Del audio narrado a la línea de tiempo: cada escena dura lo que tarda su narración; subtítulos por palabra."""
from __future__ import annotations

import copy
import math

from .validate import NARRATORS, _norm, beat_word_indices, words

LEAD_S = 0.25        # silencio antes de la primera palabra
TAIL_S = 0.9         # respiro tras la última palabra
MIN_SCENE_S = 1.4


def scene_word_counts(ep: dict) -> list[int]:
    return [len(words(s["narration"])) for s in ep["scenes"]]


def build(ep: dict, timed: list[tuple[float, float, str]], fps: int = 30) -> dict:
    """timed: (inicio, fin, palabra) en segundos del audio, una entrada por palabra del guion (en orden)."""
    lead = LEAD_S
    if ep.get("format") == "humor":
        # El margen debe ser idéntico en la mezcla, la animación facial y los subtítulos.
        lead = max(0.067, float(ep["scenes"][0].get("pause_before") or 0))
        if teaser_on(ep):   # avance del clímax antes de la primera palabra (19-12-2026)
            lead = max(lead, TEASER_S + 0.1)
    counts = scene_word_counts(ep)
    if sum(counts) != len(timed):
        raise ValueError(f"palabras del guion ({sum(counts)}) y tiempos ({len(timed)}) no coinciden")
    starts, idx = [], 0
    for c in counts:
        starts.append(timed[idx][0] + lead)
        idx += c
    end_audio = timed[-1][1] + lead + TAIL_S + (0.0 if ep.get("loop") else float(ep.get("end_hold") or 0))   # `end_hold`: la imagen final, un rato más después de la última palabra (26-12-2026: la llamada a mandárselo a alguien no daba tiempo a leerla)
    bounds = [0.0] + starts[1:] + [end_audio]
    # escenas demasiado cortas: se empuja el corte (la voz sigue sincronizada con sus palabras)
    for i in range(1, len(bounds) - 1):
        bounds[i] = max(bounds[i], bounds[i - 1] + MIN_SCENE_S)
    bounds[-1] = max(bounds[-1], bounds[-2] + MIN_SCENE_S)
    frame = lambda t: math.floor(t * fps + 0.51)   # los tiempos van de centésima en centésima y muchos caen justo a medio fotograma: siempre hacia el mismo lado, para que al cambiar una frase las demás no bailen
    frames = [frame(b) for b in bounds]
    extra_whips = whip_budget(ep)
    scenes, idx = [], 0
    for i, (s, c) in enumerate(zip(ep["scenes"], counts)):
        ws = []
        for (a, b, _w), raw in zip(timed[idx:idx + c], words(s["narration"])):
            ws.append({"w": raw, "s": frame(a + lead), "e": max(frame(b + lead), frame(a + lead) + 2)})
        idx += c
        vis = resolve_beats(s, ws, frames[i], fps, lead_on(ep), frames[i + 1])
        if ep.get("format") == "humor":
            for k, b in enumerate(vis.get("beats") or []):
                if (i, k) in extra_whips:
                    b["cam"], b["cam_was"] = "track", "whip"
        nf = max(1, frames[i + 1] - frames[i])
        if ep.get("format") == "humor" and s.get("reveal") and i > 0:
            vis["reveal"] = True
        if vis.get("kind") == "info" and str(vis.get("bg")).startswith("toon_"):
            from .shots import toon_plan
            pov = (ep.get("exp") or {}).get("format") == "pov_paranoia"
            vis["shots"] = toon_plan(vis, ws, frames[i], nf, fps, pov)
            if ep.get("format") == "humor":   # sincronía de cifras con la voz: norma con clay_depth (18-12-2026)
                from .reading import sync_amounts, title_adds
                sync_amounts(vis, ws, frames[i], nf, fps)
                said = " ".join(str(q.get("narration") or "") for q in ep["scenes"][max(0, i - 1):i + 1])   # pantalla limpia (26-12-2026): el titular que solo repite la voz no sale; el que añade algo, sí
                for b in vis.get("beats") or []:
                    b.pop("_adds", None)
                    if title_adds(b, said):
                        b["_adds"] = True
        if vis.get("kind") == "inv":   # director de planos del 3D: corte en cada beat y como mucho cada 2 s (ver shots.py)
            from . import shots as _shots
            if vis.get("plan"):   # plano a plano escrito a mano (norma de Luis, 2-12-2026): cada plano con su sitio según la frase
                vis = {**vis, "shots": _shots.planned(resolve_plan(s, ws, frames[i], fps), nf / fps, i)}
            else:
                vis = {**vis, "shots": _shots.plan([b.get("at", 0.0) for b in vis.get("beats") or []], nf / fps, i)}
        turns = []
        if s.get("says") and ws:   # turnos de voz dentro de la escena (21-12-2026): quién habla desde qué fotograma
            from .validate import says_spans
            turns = [{"from": ws[min(a0, len(ws) - 1)]["s"], "who": w} for w, a0, b0 in says_spans(s) if b0 > a0]
        scenes.append({"id": s["id"], "start": frames[i], "frames": nf, "visual": vis, "words": ws, **({"speaker": s["speaker"]} if s.get("speaker") not in (None, "main") else {}), **({"turns": turns} if turns else {})})
    dress(ep, scenes)
    from . import phone
    phone.apply(scenes)   # `"phone"`: su mano con el móvil, viva (25-12-2026)
    phone.in_hand(scenes, fps)   # y el que lleva en la mano enseña lo que dice la frase (26-12-2026)
    from . import roles
    roles.apply(ep, scenes, fps)   # el cartero, con su gorra (26-12-2026)
    from . import dances, spills
    spills.apply(ep, scenes, fps)   # se resbala, tropieza, se desmaya, sale despedido…: la caída que cuenta la frase (28-12-2026)
    dances.apply(ep, scenes, fps)   # si la frase nombra un baile, se ve ese (29-12-2026)
    from . import gags
    gags.apply(ep, scenes, fps)   # gags de dibujos que pide la propia frase (19-12-2026)
    from . import moves
    moves.apply(ep, scenes, fps)   # sentarse, escaleras y coger de la mesa: se ve hacer (27-12-2026)
    from . import buzz
    buzz.apply(ep, scenes, fps)   # fumado, borracho o de resaca: lo dice la historia y dura (28-12-2026)
    from . import daylight
    daylight.apply(ep, scenes, fps)   # la hora que dice la historia: de noche, de noche (25-12-2026)
    from . import gestures
    gestures.apply(ep, scenes, fps)   # gestos que entienden la frase (20-12-2026)
    from .transitions import choose
    choose(ep, scenes)   # transiciones del humor (19-12-2026)
    if ep.get("format") == "humor":
        nudges(scenes, fps)   # sobresalto cada 2–3 s (19-12-2026)
        egg(ep, scenes)       # detalle escondido para comentar (19-12-2026)
    out = {"lead_s": lead, "scenes": scenes, "total_frames": frames[-1], "duration_s": frames[-1] / fps, "cuts_s": [f / fps for f in frames[1:-1]]}
    if ep.get("format") == "humor" and teaser_on(ep):
        out["teaser"] = teaser(scenes, fps)
        scenes[0]["visual"]["teaser_s"] = TEASER_S   # para el sonido (golpe + rebobinado)
    return out


# ------------------------------------------------- viralidad (Luis, 19-12-2026: «haz las 10»)
TEASER_S = 0.8
NUDGE_GAP_S = 2.6    # tramo máximo sin nada nuevo en pantalla


def teaser_on(ep: dict) -> bool:
    """Avance del clímax en el fotograma 0 (pieza opening: teaser): 0,8 s del momento más loco, congelado, con «REWIND»."""
    return (ep.get("exp") or {}).get("opening") == "teaser" and len(ep.get("scenes") or []) > 1


def _punch(b: dict) -> int:
    g = b.get("graphic")
    hs = [x for x in (g if isinstance(g, list) else [g] if isinstance(g, dict) else []) if isinstance(x, dict) and x.get("type") == "mascot"]
    h = hs[0] if hs else {}
    return (4 if b.get("drop") else 0) + (4 if b.get("stage") else 0) + (3 if h.get("pose") in ("fall", "jump", "dance") else 0) \
        + (2 if h.get("mood") in ("shock", "scared", "angry", "evil", "love") else 0) + (1 if b.get("lights") == "party" or b.get("weather") else 0) \
        + _gag_punch(b, h)


# Los gags de dibujos (19-12-2026) también cuentan para la portada y el avance: son lo más llamativo del vídeo
GAG_TAKE = {"eyes_pop": 5, "jaw_drop": 5, "heart_eyes": 4, "money_eyes": 4, "bighead": 5, "frozen": 5, "soul": 5, "float": 4, "flat": 4,
            "steam": 3, "fire_ears": 5, "angel": 3, "devil": 3, "burnt": 3, "tiny": 3}
GAG_FX = {"boom": 6, "clones": 6, "zap": 5, "fireworks": 3, "cash": 2, "hearts": 2}


def _gag_punch(b: dict, h: dict) -> int:
    return GAG_TAKE.get(str(h.get("take")), 0) + GAG_FX.get(str(b.get("fx")), 0) + (4 if b.get("smash") else 0) + (3 if h.get("ride") else 0) \
        + (2 if b.get("slowmo") else 0) + (2 if b.get("panels") else 0) + (2 if b.get("spotlight") else 0) + (2 if h.get("pov") else 0)


def teaser(scenes: list[dict], fps: int) -> dict:
    """El plano más fuerte después de la primera escena: escena, fotograma global (0,45 s dentro del beat) y su titular."""
    best = (-1, 0, 0, {})
    for i, s in enumerate(scenes[1:], 1):
        for b in (s["visual"].get("beats") or []):
            sc = _punch(b) + (1 if i == len(scenes) - 1 else 0)
            if sc > best[0]:
                best = (sc, i, s["start"] + round((float(b.get("at", 0)) + 0.45) * fps), b)
    _, i, f, b = best
    if not i:
        i = len(scenes) - 1; f = scenes[i]["start"] + scenes[i]["frames"] // 2
    f = min(f, scenes[i]["start"] + scenes[i]["frames"] - 2)
    return {"scene": i, "frame": f, "frames": round(TEASER_S * fps), "hi": b.get("hi") or b.get("head") or ""}


def nudges(scenes: list[dict], fps: int) -> None:
    """Sobresalto cada 2–3 s: en un beat que dura más de NUDGE_GAP_S sin cambio, el render mete un golpe de zoom (y su sonido)
    a mitad de camino. `nudges` = segundos dentro de la escena."""
    for s in scenes:
        v = s["visual"]; beats = v.get("beats") or []
        if v.get("kind") != "info" or not beats:
            continue
        ats = [float(b.get("at", 0)) for b in beats] + [s["frames"] / fps]
        out = []
        for b, a, z in zip(beats, ats, ats[1:]):
            n = 0 if b.get("nudge") is False else int((z - a) // NUDGE_GAP_S)   # `"nudge": false`: el plano no se cierra (lo que hay que ver está a los lados)
            out += [round(a + (z - a) * (k + 1) / (n + 1), 2) for k in range(n)]
        if out:
            v["nudges"] = out


def egg(ep: dict, scenes: list[dict]) -> None:
    """Detalle escondido (pieza ending: spot_it): el mismo objeto absurdo en un rincón de cada escena 3D."""
    e = ep.get("easter_egg")
    if not e:
        return
    for i, s in enumerate(scenes):
        if str(s["visual"].get("bg", "")).startswith("toon_"):
            s["visual"]["egg"] = {"kind": e, "seed": i * 7 + len(str(ep.get("episode_id")))}


WHIP_MAX = 1   # latigazos por vídeo (estudio de 20 Shorts de dibujos virales, 18-12-2026: 0,45 por minuto; el resto, movimientos suaves)


def whip_budget(ep: dict) -> set[tuple[int, int]]:
    """(escena, beat) de los latigazos que sobran: se cuentan en orden y se deja el primero que no esté en el fotograma 0 del vídeo
    (ese ya lo anula el render). Los demás pasan a travelling suave (`track`)."""
    out, kept = set(), 0
    for i, s in enumerate(ep.get("scenes") or []):
        for k, b in enumerate(((s.get("visual") or {}).get("beats")) or []):
            if b.get("cam") != "whip" or (i == 0 and k == 0):
                continue
            if kept < WHIP_MAX:
                kept += 1
            else:
                out.add((i, k))
    return out


def proportional(text_words: list[str], duration: float) -> list[tuple[float, float, str]]:
    """Reparto por longitud de palabra (respaldo sin Whisper)."""
    weights = [max(2, len(w)) + (6 if w.endswith((".", "!", "?")) else 2 if w.endswith((",", ";", ":")) else 0) for w in text_words]
    total = sum(weights)
    out, t = [], 0.0
    for w, k in zip(text_words, weights):
        d = duration * k / total
        out.append((t, t + d * 0.92, w))
        t += d
    return out


def spoken(ep: dict, text_words: list[str], wps: float = 2.85) -> list[tuple[float, float, str]]:
    """Tiempos de la vista previa del humor como los dirá la voz (26-12-2026): respiración tras cada frase, comas cortas y las pausas que pide el guion (`pause_before`, `pause`).
    `proportional` estiraba la última palabra de cada frase en vez de dejar el silencio, y las pausas del remate no se veían hasta el render."""
    from .acting import plan
    end = [w.rstrip("\"'”’)»") for w in text_words]
    gap = [0.38 if w.endswith((".", "!", "?", "…")) else 0.14 if w.endswith((",", ";", ":", "—", "-")) else 0.0 for w in end]
    weights = [max(2, len(w)) + 1.6 for w in text_words]
    speech = max(len(text_words) / 4.4, len(text_words) / wps - sum(gap[:-1])); k = speech / sum(weights)
    extra = {i: p for i, p, _ in plan(ep) if i}
    out, t = [], 0.0
    for i, (w, g) in enumerate(zip(text_words, weights)):
        t += extra.get(i, 0.0); d = g * k
        out.append((t, t + d * 0.96, w)); t += d + gap[i]
    return out


def lead_on(ep: dict) -> bool:
    """El plano entra al EMPEZAR su frase (25-12-2026). En los 12 vídeos del día, 40 planos salían entre 0,5 y 1,7 s tarde: la voz decía «you drink
    the fire truck» con la pecera todavía en pantalla, y el camión, que es el gag, duraba 0,8 s. `"beat_lead": false` lo apaga."""
    return ep.get("format") == "humor" and bool(ep.get("beat_lead", str(ep.get("episode_id") or "")[:10] >= "2026-12-25"))


def _sentence_start(ws: list[dict], j: int) -> int:
    k = j
    while k > 0 and not str(ws[k - 1]["w"]).rstrip("\"'”’)").endswith((".", "!", "?", ":", "…")):
        k -= 1
    return k


def resolve_beats(scene: dict, ws: list[dict], start: int, fps: int, lead: bool = False, end: int | None = None) -> dict:
    """Escenas info: cada beat recibe `at` (s desde el inicio de la escena) = cuando la voz dice su palabra `on`. Con `lead`, el primer plano
    de cada frase entra con la primera palabra de la frase; `"hit": true` en el beat lo deja en su palabra exacta (el remate que tiene que caer ahí).
    Los planos mudos (`mute`, 2-1-2027) se cuentan hacia atrás desde el siguiente plano con palabra, o desde el corte a la otra escena (`end`): ese hueco lo ha abierto acting.plan."""
    v = scene["visual"]
    if v.get("kind") not in ("info", "inv"):
        return v
    v = copy.deepcopy(v)
    idx = beat_word_indices(scene["narration"], v["beats"])
    last, prev = 0.0, 0
    for k, (b, j) in enumerate(zip(v["beats"], idx)):
        b.pop("hiFrame", None)  # Dato calculado a partir de esta voz, nunca heredado del guion.
        graphics = b.get("graphic")
        if str(b.get("bg", v.get("bg"))).startswith("toon_"):
            for g in graphics if isinstance(graphics, list) else [graphics]:
                if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") in NARRATORS:
                    g.setdefault("look", "3d")
        if k == 0:
            b["at"] = 0.0; _marks(b, ws, 0, start, fps)
            continue
        if b.get("mute") and j is not None:
            after = (ws[j]["s"] - start) / fps - 0.1 if j < len(ws) else ((end if end is not None else ws[-1]["e"]) - start) / fps
            rest = 0.0
            for x in v["beats"][k:]:
                if not x.get("mute"):
                    break
                rest += float(x["mute"])
            b["at"] = last = round(max(last + 0.4, after - rest), 3); b.pop("marks_at", None)
            continue
        if j is None or j >= len(ws):
            raise ValueError(f"escena {scene['id']}: beat {k} sin palabra '{b.get('on')}'")
        if lead and not b.get("hit"):
            q = _sentence_start(ws, j)
            if q > prev:   # la frase no tiene otro plano antes
                j = q
        b["at"] = round(max(last + 0.6, (ws[j]["s"] - start) / fps - 0.1), 3)
        last, prev = b["at"], j; _marks(b, ws, j, start, fps)
    return v


def _marks(b: dict, ws: list[dict], j: int, start: int, fps: int) -> None:
    """`marks` del beat (26-12-2026): palabras de un plano largo en las que pasa algo («hits the WALL. Then the FLOOR.»). Deja en `marks_at` cuándo las dice la voz, en segundos desde que entra el plano; el sitio las usa como «m0», «m1+0.2»… (Beat.when)."""
    b.pop("marks_at", None)
    if not b.get("marks"):
        return
    txt = [_norm(w["w"]) for w in ws]; out = []; pos = j
    for m in b["marks"]:
        want = [_norm(x) for x in words(str(m))]; q = next((i for i in range(pos, len(txt) - len(want) + 1) if txt[i:i + len(want)] == want), None)
        if q is None:
            raise ValueError(f"marks: «{m}» no se dice después de «{b.get('on')}»")
        out.append(round(max(0.0, (ws[q]["s"] - start) / fps - b["at"] - 0.04), 3)); pos = q + len(want)
    b["marks_at"] = out


def resolve_plan(scene: dict, ws: list[dict], start: int, fps: int) -> list[dict]:
    """visual.plan: [{"set": sitio, "on": palabras donde entra el plano (el primero sin on), "view": encuadre opcional}] → con `at`."""
    plan = copy.deepcopy(scene["visual"]["plan"])
    idx = beat_word_indices(scene["narration"], plan)
    for k, (p, j) in enumerate(zip(plan, idx)):
        if k == 0:
            p["at"] = 0.0
            continue
        if j is None or j >= len(ws):
            raise ValueError(f"escena {scene['id']}: plano {k} sin palabra '{p.get('on')}'")
        p["at"] = round(max(0.0, (ws[j]["s"] - start) / fps - 0.1), 3)
    return plan


def dress(ep: dict, scenes: list[dict]) -> None:
    """Escenarios por plano del estilo 3D (2-12-2026, ver locations.py): el fondo cambia también en los cambios de plano
    y cada episodio usa su propia variante de cada escenario."""
    from . import locations as L
    inv = [s for s in scenes if (s["visual"] or {}).get("kind") == "inv" and s["visual"].get("shots")]
    if not inv:
        return
    fam = ep.get("world") or L.world([s["visual"].get("set") for s in inv])
    for wide in (False, True):   # primero solo escenarios relacionados con la historia; el resto de la familia si faltan fondos
        counter = [0]
        for s in inv:
            v = s["visual"]
            if v.get("plan"):   # plano a plano escrito: ya trae su sitio
                continue
            L.plan_locs(v["shots"], v["set"], L.pool(v["set"], fam, v.get("inserts"), wide), [0] if v.get("inserts") is not None else counter)   # con inserts fijos, en su orden
        if len({sh["base"] for s in inv for sh in s["visual"]["shots"]}) >= L.MIN_BACKGROUNDS:
            break
    # escena que empieza en un sitio distinto de donde acabó la anterior: fundido, no corte seco (QA, Ralston 2-12-2026)
    for prev, cur in zip(scenes, scenes[1:]):
        pv, cv = prev["visual"] or {}, cur["visual"] or {}
        if cv.get("kind") == "inv" and pv.get("kind") == "inv" and cv.get("transition", "cut") == "cut" and pv.get("shots") and cv.get("shots") \
                and pv["shots"][-1]["base"] != cv["shots"][0]["base"]:
            cv["transition"] = "fade"
    used = sorted({sh["base"] for s in inv for sh in s["visual"]["shots"]})
    var = L.assign(ep.get("episode_id") or ep.get("_id", ""), used)
    for s in inv:
        for sh in s["visual"]["shots"]:
            b = sh.pop("base")
            sh["loc"] = var.get(b) or L.variant(b, 0) if b in L.BASES else L.variant(s["visual"]["set"], 0) if s["visual"]["set"] in L.BASES else {"id": b, "base": b, "sky": "night", "hue": 0, "lit": 0, "mood": "neutral", "weather": "none", "ang": 0, "hgt": 0, "lay": 0, "seed": 0}
