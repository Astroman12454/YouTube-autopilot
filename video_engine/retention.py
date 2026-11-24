"""Retención: revisión del guion (gancho, ritmo, estructura, repeticiones, muletillas) y selección de historias.

- `script_report(sb)`: estima la duración por frase (sin voz) y revisa la estructura recomendada para Shorts:
  0–3 s sorpresa · 3–8 s contexto · 8–15 s primera revelación · 15–22 s complicación · 22–30 s revelación principal ·
  cierre con resolución o pregunta. Objetivo 25–35 s. Devuelve hallazgos (avisos, no bloqueos) y una nota 0–100.
- `story_score(text, cast_size)`: puntúa si una historia encaja con lo que el motor sabe contar bien (pocas personas,
  objetos reconocibles, misterio técnico/desaparición/fuga) y penaliza lo que hoy sale mal (peleas, persecuciones
  complejas, multitudes, robos de arte repetidos).

Es heurístico y lo dice: la nota orienta la edición; no promete retención ni sustituye a un editor.
Uso: python -m video_engine.retention storyboards/<sb>.json [...]   ·   python -m video_engine.retention --stories
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

from .editorial_pacing import TARGET_WORDS_PER_S

WPS = TARGET_WORDS_PER_S         # objetivo de producción para la voz en inglés
TARGET = (25.0, 35.0)
BEATS = [("sorpresa", 0, 3), ("contexto", 3, 8), ("primera revelación", 8, 15), ("complicación", 15, 22), ("revelación principal", 22, 30)]
AI_CLICHES = ("changed everything", "you won't believe", "shocking truth", "little did", "in a world where", "sent shockwaves",
              "the rest is history", "spine-chilling", "baffled", "unravel", "delve", "tapestry", "plot twist", "buckle up",
              "what happened next", "stay tuned", "nobody could have predicted", "forever changed", "a story that", "dark secret",
              "chilling discovery", "one thing is certain", "only time will tell", "shrouded in mystery")
SLOW_OPENERS = re.compile(r"^(in|on|during|back in|it was|this is|meet|there was|once)\b", re.I)
STOP = set("the a an and or but of to in on at by for with from was were is are be been had has have it its this that these those "
           "he she they his her their them who what when where which while then than into over after before about".split())


def _segments(sb: dict) -> list[dict]:
    return (sb.get("narration") or {}).get("segments") or []


def _content(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z']+", text.lower()) if w not in STOP and len(w) > 3]


def script_report(sb: dict) -> dict:
    segs = _segments(sb)
    out: list[dict] = []
    t, timeline = 0.0, []
    for g in segs:
        n = len(g.get("text", "").split())
        d = n / WPS + 0.25                          # pausa breve entre frases
        timeline.append({"scene_id": g.get("scene_id"), "start": round(t, 1), "end": round(t + d, 1), "words": n, "text": g.get("text", "")})
        t += d
    est = round(t, 1)
    arm = (sb.get("experiment") or {}).get("arm")
    # A/B experiments retain their explicit bands. For audio-led episodes a
    # valid long story is not filler merely because it exceeds 35 seconds.
    flexible = sb.get("timing") == "audio_led" and arm not in ("A","B")
    target_band = (40.0,50.0) if arm=="B" else TARGET
    if flexible:
        from .config import load_config
        output = load_config()["output"]
        target_band = (float(output["min_duration_s"]), float(output["max_duration_s"]))
    f = lambda code, sev, detail, sid=None: out.append({"code": code, "severity": sev, "detail": detail, **({"scene_id": sid} if sid else {})})
    if not segs:
        return {"est_s": 0, "findings": [{"code": "R00", "severity": "blocking", "detail": "sin narración"}], "score": 0, "timeline": []}
    # duración objetivo
    if est > target_band[1] + 10:
        f("R01", "warning", f"duración estimada {est}s: supera el objetivo {target_band[0]:.0f}–{target_band[1]:.0f}s; requiere edición")
    elif est > target_band[1]:
        f("R01", "warning", f"duración estimada {est}s: algo larga (objetivo {target_band[0]:.0f}–{target_band[1]:.0f}s)")
    elif est < target_band[0] - 3:
        f("R01", "warning", f"duración estimada {est}s: corta para contar contexto y revelación")
    # Hook comprehension is not identical to a full sentence's length.
    # A documented murder in the first ~5 words is an immediate hook even
    # when the speaker spends another two seconds locating the case.
    first = timeline[0]
    first_words = " ".join(re.findall(r"[\w'-]+", first["text"].lower())[:5])
    early_hook = bool(re.search(
        r"\b(murder\w*|kill\w*|disappear\w*|vanish\w*|missing|"
        r"unknown|unsolved|nobody|never|six|seven|eight|nine|ten)\b",
        first_words))
    if first["end"] > 3.6 and not early_hook:
        f("R02", "warning",
          f"la primera idea se demora ~{first['end']}s ({first['words']} palabras);"
          " colocar el hecho verificable en los primeros 2 s", first["scene_id"])
    if SLOW_OPENERS.search(first["text"].strip()):
        f("R03", "warning", "el gancho empieza con contexto lento (fecha/lugar/«this is»): abrir con el hecho sorprendente", first["scene_id"])
    if not re.search(r"\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|seventy|never|nobody|no one|only|again|murder\w*|kill\w*|vanish\w*|disappear\w*|unknown|secret)\b", first["text"].lower()):
        f("R04", "warning", "el gancho no tiene un dato concreto ni una contradicción (cifra, «nunca», «nadie»…)", first["scene_id"])
    # A six-second shot is NOT a compulsory cut. Long sourced information
    # scenes should persist while their dates, testimony or documents are read.
    # Only prolonged low-information narration is a pacing-review concern.
    scene_by_id = {sc.get("scene_id"): sc for sc in sb.get("scenes") or []}
    for beat in timeline:
        if beat["end"] - beat["start"] <= 5.6:
            continue
        sc = scene_by_id.get(beat["scene_id"]) or {}
        info = (sc.get("narrative_evidence") or {}).get("nodes") or any(
            (sc.get("board") or {}).get(k) for k in ("events", "lines", "items", "points"))
        if info:
            continue  # a deliberate readable fact card is not dead screen time
        f("R05", "warning",
          f"Uninterrupted scene ~{beat['end']-beat['start']:.1f}s: "
          "check for a grounded visual beat (not a mandatory cut)",
          beat["scene_id"])
    # estructura: en cada tramo debe empezar al menos una frase nueva (avance de la historia)
    for name, a, b in ([] if flexible else BEATS[1:]):
        if b <= est and not any(a <= s["start"] < b for s in timeline):
            f("R06", "warning", f"ningún giro entre {a}–{b}s ({name})")
    last = timeline[-1]["text"].strip()
    if not (last.endswith("?") or re.search(r"\b(still|never|remains?|unsolved|unknown|today|finally|was|became)\b", last.lower())):
        f("R07", "warning", "el cierre no resuelve ni deja una pregunta clara", timeline[-1]["scene_id"])
    # repeticiones y muletillas
    words = Counter(w for s in timeline for w in set(_content(s["text"])))
    names = {w.lower() for c in sb.get("cast", []) for w in re.findall(r"[A-Za-z']+", str(c.get("name", "")))}
    rep = [w for w, n in words.items() if n >= 3 and w not in names]
    if rep:
        f("R08", "warning", f"palabras repetidas en 3+ frases: {', '.join(sorted(rep)[:6])}")
    full = " ".join(s["text"] for s in timeline).lower()
    for c in AI_CLICHES:
        if c in full:
            f("R09", "warning", f"muletilla/cliché: «{c}»")
    score = max(0, 100 - 12 * sum(1 for x in out if x["code"] in ("R01", "R02", "R03")) - 6 * sum(1 for x in out if x["code"] not in ("R01", "R02", "R03")))
    return {"est_s": est, "target_s": list(target_band), "findings": out, "score": score, "timeline": timeline,
            "note": "estimación sin voz (3 palabras/s); la duración real la fija el WAV ajustado"}




# P0 factual narrative director: no artificial edits or visual stimulation.
# Hard blocks are reserved for objectively broken or contradictory screenplays.
OPENING_BRAND = re.compile(r"^(?:welcome to|subscribe to|this is)\s+(?:orynax|our channel)\b",re.I)
UNSOLVED_CLAIMS = re.compile(r"\b(?:this case remains unsolved|the murder remains unsolved|no one was ever convicted)\b",re.I)
HOMICIDE = re.compile(r"\b(?:murder\w*|kill\w*|death|disappear\w*|mystery|investigation|evidence|crime)\b",re.I)


def story_director(sb: dict) -> dict:
    """Source-respecting preflight for suspense, novelty and pacing.

    Never generates claims, invents turns, or forces camera motion. Strong
    source-independent violations block; subjective editorial judgments
    request review without silently rewriting the case.
    """
    scenes = sorted(sb.get("scenes") or [],key=lambda x:x.get("order",0))
    segs = _segments(sb)
    by_scene = {s.get("scene_id"):s for s in scenes}
    issues = []
    def add(code,severity,detail,sid=None):
        issues.append({"code":code,"severity":severity,
                       "scene_id":sid,"detail":detail})
    seen_text=set()
    seen_claims=set()
    previous_text=None
    opening = segs[0].get("text","") if segs else ""
    if not segs:
        add("N00","blocking","No narration was supplied")
    elif OPENING_BRAND.search(opening.strip()):
        add("N01","blocking","Brand introduction precedes the historical hook",segs[0].get("scene_id"))
    elif SLOW_OPENERS.search(opening.strip()):
        if not HOMICIDE.search(opening) and not "?" in opening:
            add("N02","review","First sentence is neutral date/place context; reveal documented conflict sooner",segs[0].get("scene_id"))
    hook_type=("question" if "?" in opening else
               "factual_conflict" if HOMICIDE.search(opening) else
               "specific_fact" if re.search(r"\d",opening) else "descriptive")
    for segment in segs:
        sid=segment.get("scene_id")
        text=segment.get("text","").strip()
        norm=" ".join(_content(text))
        if norm and norm==previous_text:
            add("N03","blocking","Identical consecutive narrated fact",sid)
        previous_text=norm
        if norm and norm in seen_text:
            add("N04","review","Previously explained fact repeated without new learning",sid)
        if norm:seen_text.add(norm)
        claims=set(segment.get("claim_ids") or [])
        if claims and claims.issubset(seen_claims):
            add("N05","review","Scene reuses only earlier claim IDs; check narrative progression",sid)
        seen_claims.update(claims)
        scene=by_scene.get(sid)
        if not scene:continue
        dur=float(scene.get("timeline_duration_s",
                 scene.get("generation_duration_s",scene.get("duration_s",4))))
        words=len(text.split())
        # For audio_led the authored duration is only a placeholder; actual
        # segment length is measured from the verified WAV BEFORE rendering.
        # A 17-word information segment with duration_s=4 may legitimately
        # occupy 7–9 seconds. Do not reject it as 4.25 words/s.
        if dur>0 and sb.get("timing") != "audio_led":
            wps=words/dur
            if wps>4.0:
                add("N06","blocking",f"Narration impossible at {wps:.1f} words/s for allotted shot",sid)
            elif wps>3.3:
                add("N06","review",f"Dense narration {wps:.1f} words/s",sid)
            elif dur-(words/WPS)>3.0:
                add("N07","review","Extended pause needs a deliberate, verified visual function",sid)
        basis=set((scene.get("evidence_basis") or {}).get("claim_ids") or [])
        if claims and basis and claims.isdisjoint(basis):
            add("N08","review","Visual scene claim basis does not match its narration",sid)
        if (scene.get("shot_type")=="evidence_board"
                and not scene.get("narrative_evidence")
                and len((scene.get("board") or {}).get("items") or [])==2
                and (scene.get("board") or {}).get("links")):
            add("N09","review","Legacy two-note connection has no independently sourced relationship",sid)
    if scenes and segs and scenes[0].get("shot_type")=="title_card":
        add("N10","blocking","First scene is a static title card rather than case action")
    if len(segs)>2:
        last=segs[-1].get("text","")
        judicial=str((sb.get("case") or {}).get("judicial_status") or "").lower()
        if judicial in ("solved","convicted_final","acquitted") and UNSOLVED_CLAIMS.search(last):
            add("N11","blocking","Unsolved ending contradicts known judicial status",segs[-1].get("scene_id"))
    scene_types=[str(s.get("shot_type","reconstruction_3d")) for s in scenes]
    distinct=len(set(scene_types))
    if len(scenes)>=5 and distinct==1:
        add("N12","review","One shot family dominates all scenes; vary only when facts justify it")
    target=float(sb.get("target_duration_s") or 0)
    arm=(sb.get("experiment") or {}).get("arm")
    if arm in ("A","B"):
        lo,hi=((25,35) if arm=="A" else (40,50))
        if not lo<=target<=hi:
            add("N13","blocking",f"Experiment {arm} outside its duration band")
    return {
        "version":"narrative-director-1.0","hook_type":hook_type,
        "scene_count":len(scenes),"distinct_shot_families":distinct,
        "new_claim_count":len(seen_claims),"experiment_arm":arm,
        "findings":issues,"blocking":[i for i in issues if i["severity"]=="blocking"],
        "review":[i for i in issues if i["severity"]=="review"],
        "ready_for_render":not any(i["severity"]=="blocking" for i in issues),
        "note":"Heuristic editorial preflight; no claim inference or causal retention prediction",
    }

# ------------------------------------------------------------------ selección de historias
GOOD = [(r"\b(disappear\w*|vanish\w*|missing|never (?:found|seen|heard))\b", 3, "desaparición"),
        (r"\b(signal|transmission|broadcast|radio|intrusion|hack\w*|worm|virus|computer|code|cipher)\b", 3, "misterio técnico/señal"),
        (r"\b(escap\w*|jailbreak|fled|breakout)\b", 3, "fuga"),
        (r"\b(strange|unexplained|unsolved|mystery|anomal\w*|unknown)\b", 2, "suceso extraño"),
        (r"\b(printout|tape|letter|note|parachute|ticket|phone|telephone|recording|map|photo\w*|key|suitcase|briefcase|clock|radio|camera|car|plane)\b", 1, "objeto reconocible")]
BAD = [(r"\b(paintings?|art theft|museum heist|masterpiece|gallery)\b", -3, "robo de arte (ya muy usado en el canal)"),
       (r"\b(fight\w*|brawl|shootout|gunfight|massacre|riot|stabb\w*|beat(?:en|ing))\b", -4, "pelea/violencia física (el motor no la anima bien y roza el gore)"),
       (r"\b(chase|pursuit|car chase|manhunt)\b", -2, "persecución compleja"),
       (r"\b(crowd|mob|protest\w*|stadium|concert|army|soldiers)\b", -3, "multitudes"),
       (r"\b(gang|cartel|mafia|family of|siblings|brothers)\b", -1, "muchos personajes")]


def story_score(text: str, cast_size: int = 1) -> dict:
    low = text.lower()
    reasons, score = [], 5
    for pat, w, why in GOOD + BAD:
        if re.search(pat, low):
            score += w
            reasons.append(f"{'+' if w > 0 else ''}{w} {why}")
    if cast_size > 3:
        score -= 2
        reasons.append(f"-2 reparto de {cast_size} personas (máx. 2 por plano)")
    elif cast_size <= 2:
        score += 1
        reasons.append("+1 reparto pequeño (1–2 personas)")
    return {"score": score, "reasons": reasons, "fit": "alto" if score >= 10 else "medio" if score >= 6 else "bajo"}


def story_score_sb(sb: dict) -> dict:
    text = " ".join([str((sb.get("case") or {}).get("title", "")), str(sb.get("title", "")),
                     " ".join(g.get("text", "") for g in _segments(sb))])
    return story_score(text, len(sb.get("cast") or []))


def main(argv: list[str]) -> int:
    root = Path(__file__).resolve().parents[1] / "storyboards"
    if argv and argv[0] == "--stories":
        rows = []
        for p in sorted(root.glob("*.json")):
            try:
                sb = json.loads(p.read_text(encoding="utf-8"))
            except ValueError:
                continue
            r = story_score_sb(sb)
            rows.append((r["score"], p.stem, r["fit"], "; ".join(r["reasons"])))
        for s, name, fit, why in sorted(rows, reverse=True):
            print(f"{s:>3}  {fit:<5} {name}  ({why})")
        return 0
    for f in argv:
        sb = json.loads(Path(f).read_text(encoding="utf-8"))
        r = script_report(sb)
        print(f"{Path(f).stem}: ~{r['est_s']}s · nota guion {r['score']}/100")
        for x in r["findings"]:
            print(f"  {x['code']} {x.get('scene_id') or ''} {x['detail']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
