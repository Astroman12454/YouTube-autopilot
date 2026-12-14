"""Carril de prueba (Luis, 14-12-2026): vídeos de PRUEBA solo en Instagram y TikTok, sin Claude, para probar ideas, formatos y estilos
nuevos («somos muy repetitivos así nunca vamos a dar con la tecla»). Las ideas que mejor funcionen las rehace Claude bien para YouTube.

- Horario: cada 2 h mientras sea de día en alguna parte de EE. UU. continental (del primer amanecer en Maine al último anochecer en
  la costa oeste), sin pisar las salidas de los vídeos de verdad (±75 min). De noche en todo EE. UU., descanso.
- Guion: una IA gratuita (cadena free_ai: Gemini, Groq…) escribe el episodio con los escenarios YA construidos y un experimento en
  modo exploración (lo menos probado + una novedad propia). El validador del motor lo filtra; hasta 4 intentos con los errores.
- Calidad: el MISMO render y QA técnico de siempre; además una revisión visual de la hoja de contacto con Gemini. Si algo falla,
  no se publica (mejor perder una prueba que subir algo roto).

Uso:
  python -m cutaway.engine.testlane slots [AAAA-MM-DD]     horario de pruebas de ese día (hora de Madrid)
  python -m cutaway.engine.testlane due                    ¿toca producir ahora? (slot en los próximos 25–85 min sin producir)
  python -m cutaway.engine.testlane write <ISO del slot>   escribe el episodio y su ficha (episodes/, lane "test")
  python -m cutaway.engine.testlane review <id> <contact.jpg>  revisión visual (sale 1 si hay algo roto)
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
EP_DIR = ROOT / "episodes"
MADRID = ZoneInfo("Europe/Madrid")
EAST = [(44.815, -66.95)]                                    # West Quoddy Head (Maine): primer amanecer
WEST = [(48.16, -124.73), (38.95, -123.74), (32.72, -117.17)]  # Cape Alava (WA), Point Arena y San Diego (CA): último anochecer
GAP_MAIN = timedelta(minutes=75)                             # sin pisar las salidas de los vídeos de verdad
EVERY = timedelta(hours=2)
MAX_TRIES = 7   # 14-12-2026: la primera prueba bajó de 15 a 3 errores en 4 intentos; con más margen llega


# ------------------------------------------------------------------ sol (ecuación de NOAA, precisión de ~1 min)
def _sun_utc(d: date, lat: float, lon: float, rise: bool) -> datetime:
    n = d.timetuple().tm_yday
    g = 2 * math.pi / 365 * (n - 1 + 0.5)
    eqt = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g) - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    decl = 0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g) \
        - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g)
    la = math.radians(lat)
    ha = math.degrees(math.acos(math.cos(math.radians(90.833)) / (math.cos(la) * math.cos(decl)) - math.tan(la) * math.tan(decl)))
    mins = 720 - 4 * (lon + (ha if rise else -ha)) - eqt
    return datetime.combine(d, time(0), tzinfo=timezone.utc) + timedelta(minutes=mins)


def window(d: date) -> tuple[datetime, datetime]:
    """(primer amanecer, último anochecer) de EE. UU. continental para el día d de la costa este, en hora de Madrid."""
    start = min(_sun_utc(d, la, lo, True) for la, lo in EAST)
    end = max(_sun_utc(d, la, lo, False) for la, lo in WEST)
    if end < start:   # el anochecer del oeste cae en el día UTC siguiente
        end += timedelta(days=1)
    return start.astimezone(MADRID), end.astimezone(MADRID)


def channel() -> dict:
    return json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))


def main_slots(d: date, ch: dict | None = None) -> list[datetime]:
    """Salidas de los vídeos de verdad del canal (channel.json → humor.slots, «HH:MM» de Madrid; 00:00 = medianoche siguiente)."""
    out = []
    for s in ((ch or channel()).get("humor") or {}).get("slots") or []:
        h, m = (int(x) for x in s.split(":"))
        t = datetime.combine(d, time(h, m), tzinfo=MADRID)
        out.append(t + timedelta(days=1) if h < 6 else t)
    return out


def slots(d: date, ch: dict | None = None) -> list[datetime]:
    """Huecos de prueba del día d: cada 2 h dentro de la ventana de luz, a la hora en punto o y media, sin pisar las salidas de verdad."""
    a, b = window(d)
    t = a.replace(minute=0, second=0, microsecond=0)
    t = t if t >= a else t + timedelta(minutes=30 if a.minute <= 30 else 60)
    mains, out = main_slots(d, ch), []
    while t <= b:
        clash = [m for m in mains if abs(m - t) < GAP_MAIN]
        if clash:   # se aparta media hora en vez de perder el hueco, si cabe
            alt = [t + timedelta(minutes=k) for k in (-30, 30, -60, 60)]
            alt = [x for x in alt if a <= x <= b and all(abs(m - x) >= GAP_MAIN for m in mains) and all(abs(o - x) >= EVERY * 0.75 for o in out)]
            if alt:
                out.append(alt[0])
        else:
            out.append(t)
        t += EVERY
    return out


def produced_slots() -> set[str]:
    done = set()
    for f in EP_DIR.glob("20*.json"):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if e.get("lane") == "test" and e.get("test_slot"):
            done.add(e["test_slot"])
    return done


def due(now: datetime | None = None) -> datetime | None:
    """El hueco de prueba que hay que producir ahora: empieza dentro de 25–85 min y aún no tiene episodio (render ~15–20 min)."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    done = produced_slots()
    for d in (now.date() - timedelta(days=1), now.date()):
        for s in slots(d):
            if timedelta(minutes=25) <= s - now <= timedelta(minutes=85) and s.isoformat() not in done:
                return s
    return None


def main_voice_ok(today: date | None = None) -> bool:
    """Las pruebas no pueden quitar cuota de voz a los vídeos de verdad: si hoy algún vídeo de verdad salió con la voz de
    reserva (Kokoro), el carril de prueba se para hasta mañana. (Las pruebas renderizan solo con Gemini: sin voz de reserva.)"""
    today = today or datetime.now(MADRID).date()
    try:
        prod = json.loads((EP_DIR / "_produced.json").read_text(encoding="utf-8"))["episodes"]
    except (OSError, ValueError, KeyError):
        return True
    for e in prod:
        if e.get("id", "")[:10] == today.isoformat() and e.get("lane") != "test" and "kokoro" in json.dumps(e).lower():
            return False
    return True


# ------------------------------------------------------------------ guion con IA gratuita
def _recent(n: int, lane: str | None = None) -> list[dict]:
    out = []
    for f in sorted(EP_DIR.glob("20*.json"), reverse=True):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if e.get("format") == "humor" and (lane is None or (e.get("lane") or "main") == lane):
            out.append(e)
        if len(out) == n:
            break
    return out


def _toon_backgrounds() -> list[str]:
    spec = json.loads((ROOT / "cutaway" / "spec.json").read_text(encoding="utf-8"))
    return [b for b in spec["info_backgrounds"] if b.startswith("toon_")]


def _humor_doc() -> str:
    """Secciones del humor de EPISODE_FORMAT.md (las mismas que lee Claude)."""
    txt = (ROOT / "cutaway" / "EPISODE_FORMAT.md").read_text(encoding="utf-8")
    keep, out = False, []
    for line in txt.splitlines():
        if line.startswith("### "):
            keep = any(k in line for k in ("Estilo del humor", "Experimentos del humor", "Personaje secundario", "Cámara dinámica en el humor 3D", "Humor con"))
        if keep:
            out.append(line)
    return "\n".join(out)[:20000]


def build_prompt(slot: datetime, plan: dict, errors: list[str] | None = None, prev: str | None = None) -> str:
    from . import experiments
    ch = channel()
    hum = ch.get("humor") or {}
    B = experiments.bank()
    how = {d: B[d]["options"][o].get("how", "") for d, o in plan["exp"].items() if d in B and o in B[d]["options"]}
    examples = _recent(2, "main")
    recent = _recent(25)
    eid = f"{slot.date().isoformat()}-<slug>-01-en"
    from . import release_rules
    prev_set = release_rules.previous_set(eid.replace("<slug>", "zzz"), "test")
    hs = "B" if prev_set == "A" else "A"
    tags = release_rules.hashtag_sets().get(hs, [])
    base = f"""You write ONE test episode (JSON) for the comedy YouTube Shorts / TikTok / Instagram channel «{ch.get('brand')}».
Narrator/main character: {hum.get('narrator')} (in the JSON his slot is always who "earl"; the renderer swaps in the channel's character).
This is a TEST video, only for TikTok and Instagram: its purpose is to TRY SOMETHING NEW (a new idea, format, structure, rhythm,
kind of joke or visual style inside what the engine can do). The channel feels repetitive: be bold and different from the recent videos below.

EXPERIMENT YOU MUST APPLY (the validator checks it): {json.dumps(plan['exp'])}
How each option is done: {json.dumps(how, ensure_ascii=False)}
On top of that, add ONE novelty of your own (describe it in the field "experiment").

HARD RULES: only the 3D sets that already exist (any "toon_*" bg from this list): {', '.join(_toon_backgrounds())}.
Punchline in every sentence, fast cuts, dynamic camera, English for a US audience. Never jokes about slavery, real victims or real tragedies.
Keep {hum.get('narrator')} as the channel's character. The episode_id is "{eid}" (choose a short slug). Add "lane": "test" and "test_slot": "{slot.isoformat()}".

ENGINE DOCS (humor sections):
{_humor_doc()}

TWO RECENT VALID EPISODES (copy the structure exactly, not the ideas):
{json.dumps(examples, ensure_ascii=False)[:30000]}

RELEASE FILE EXAMPLE (instagram/tiktok/youtube texts):
{(EP_DIR / 'releases' / (examples[0]['episode_id'] + '.json')).read_text(encoding='utf-8') if examples and (EP_DIR / 'releases' / (examples[0]['episode_id'] + '.json')).exists() else '{}'}

HASHTAGS: the release must use "hashtag_set": "{hs}" and these hashtags: {tags}

CHECKLIST (the validator rejects these most often):
- On-screen headline (beats): change the headline at least every 11 spoken words (add beats).
- "experiment": one sentence, 8–140 characters, saying what this video tests.
- Respect the exact word range of the "length" option, and every option of the experiment literally (music, title style, ending…).
- Comedy scenes that state no real fact: "framing": true (no claim_ids).
- In 3D sets, never 2D objects: every object must be in the 3D set. No sitting pose without a 3D seat.
- Release: yt_hook {{event, people}} and BOTH words must appear in the YouTube title.

RECENT VIDEOS (do NOT repeat these ideas): {json.dumps([e.get('case') or e.get('title') for e in recent], ensure_ascii=False)}

Answer with ONLY a JSON object: {{"episode": {{...}}, "release": {{...}}}}"""
    base = base.replace("{hs}", hs).replace("{tags}", " ".join(tags))
    if errors:
        base += ("\n\nYOUR PREVIOUS ANSWER FAILED THE VALIDATOR. Change ONLY what these errors mention and keep everything else exactly as it was "
                 "(do not rewrite the jokes or the structure). Answer again with the full JSON:\n- " + "\n- ".join(errors[:40]))
        base += f"\n\nPrevious answer:\n{(prev or '')[:40000]}"
    return base


def _parse(txt: str) -> dict:
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise ValueError("la respuesta no trae JSON")
    return json.loads(m.group(0))


def autofix(ep: dict, rel: dict) -> None:
    """Arreglos mecánicos que no tocan el guion: el conjunto de hashtags que toca y la frase del experimento."""
    from . import release_rules
    sets = release_rules.hashtag_sets()
    prev = release_rules.previous_set(ep.get("episode_id", "x"), "test")
    hs = "B" if prev == "A" else "A"
    other = {t.lower() for k, v in sets.items() if k != hs for t in v}
    rel["hashtag_set"] = hs
    for net in ("instagram", "tiktok", "youtube"):
        t = (rel.get(net) or {}).get("text")
        if not isinstance(t, str):
            continue
        t = re.sub(r"#\w+", lambda m: "" if m.group(0).lower() in other else m.group(0), t)
        miss = [h for h in sets.get(hs, []) if h.lower() not in t.lower()]
        rel[net]["text"] = re.sub(r"[ \t]{2,}", " ", t).rstrip() + ((" " + " ".join(miss)) if miss else "")
    x = str(ep.get("experiment") or "").strip()
    if len(x) > 140:
        ep["experiment"] = x[:137].rstrip() + "…"


def check(ep: dict, rel: dict) -> list[str]:
    """Los mismos filtros que pasa un episodio de Claude: validador, experimento y ficha de publicación."""
    from . import release_rules, validate
    errs = list(validate.validate(ep))   # incluye experiments.check (el experimento se cumple)
    if ep.get("lane") != "test":
        errs.append('falta "lane": "test"')
    if ep.get("format") != "humor":
        errs.append('format debe ser "humor"')
    try:
        errs += release_rules.check(ep.get("episode_id", "x"), rel, ep)   # incluye experiments.check_release
    except Exception as e:   # noqa: BLE001
        errs.append(f"ficha: {e}")
    return errs


def write(slot: datetime) -> Path:
    from . import experiments, free_ai
    plan = experiments.plan("explore", seed=slot.isoformat())
    B = experiments.bank()
    if "fact" in plan["exp"] and "none" in B.get("fact", {}).get("options", {}):
        plan["exp"]["fact"] = "none"   # sin Claude nadie comprueba la fuente: las pruebas no afirman datos reales
    errors, prev, log = None, None, []
    for i in range(MAX_TRIES):
        txt, model, _ = free_ai.preguntar(build_prompt(slot, plan, errors, prev), timeout=400)
        prev = txt
        try:
            out = _parse(txt)
            ep, rel = out["episode"], out["release"]
            ep["lane"], ep["test_slot"], ep["exp"] = "test", slot.isoformat(), {**(ep.get("exp") or {}), **plan["exp"]}   # manda el plan
            ep["written_by"] = model
            autofix(ep, rel)
            errors = check(ep, rel)
        except (ValueError, KeyError, TypeError) as e:
            errors = [f"JSON no válido: {e}"]
        log.append(f"intento {i + 1} ({model}): {len(errors)} errores")
        print(log[-1], *errors[:8], sep="\n  ")
        if not errors:
            eid = ep["episode_id"]
            if not re.fullmatch(r"20\d\d-\d\d-\d\d-[a-z0-9-]+-01-en", eid) or (EP_DIR / f"{eid}.json").exists():
                eid = f"{slot.date().isoformat()}-test-{slot.strftime('%H%M')}-01-en"
                ep["episode_id"] = eid
            p = EP_DIR / f"{eid}.json"
            p.write_text(json.dumps(ep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            (EP_DIR / "releases" / f"{eid}.json").write_text(json.dumps(rel, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            return p
    raise SystemExit("La IA no consiguió un episodio válido en %d intentos: %s" % (MAX_TRIES, "; ".join(log)))


# ------------------------------------------------------------------ revisión visual
REVIEW = """You are the strict visual QA of a comedy Short before it is published. The image is the contact sheet (frames over time).
Script, scene by scene: {script}
Answer ONLY JSON {{"ok": true|false, "problems": ["..."]}}. ok=false if ANY frame shows: broken or missing 3D (black/empty areas,
holes in walls or floor, objects floating or cutting through each other), the main character missing when the script needs him,
unreadable or overlapping on-screen text, text cut at the frame edge, or frames that clearly do not match what the script says.
Minor style taste is NOT a problem."""


def review(ep_id: str, contact: Path) -> tuple[bool, list[str]]:
    from . import free_ai
    ep = json.loads((EP_DIR / f"{ep_id}.json").read_text(encoding="utf-8"))
    script = [(s.get("id"), s.get("narration")) for s in ep.get("scenes") or []]
    txt, model, _ = free_ai.preguntar(REVIEW.format(script=json.dumps(script, ensure_ascii=False)), imagenes=[contact.read_bytes()], timeout=200)
    r = _parse(txt)
    return bool(r.get("ok")), [str(x) for x in r.get("problems") or []] + [f"(revisado por {model})"]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("slots"); s.add_argument("day", nargs="?")
    sub.add_parser("due")
    w = sub.add_parser("write"); w.add_argument("slot")
    r = sub.add_parser("review"); r.add_argument("episode"); r.add_argument("contact")
    a = ap.parse_args(argv)
    out = os.environ.get("GITHUB_OUTPUT")

    def put(**kv):
        line = "".join(f"{k}={v}\n" for k, v in kv.items())
        print(line, end="")
        if out:
            with open(out, "a") as f:
                f.write(line)

    if a.cmd == "slots":
        d = date.fromisoformat(a.day) if a.day else datetime.now(MADRID).date()
        w0, w1 = window(d)
        print(f"luz en EE. UU.: {w0:%H:%M} → {w1:%H:%M} (Madrid)")
        print("pruebas:", ", ".join(f"{x:%H:%M}" for x in slots(d)), "| de verdad:", ", ".join(f"{x:%H:%M}" for x in main_slots(d)))
    elif a.cmd == "due":
        s_ = due() if main_voice_ok() else None
        put(slot=s_.isoformat() if s_ else "", hhmm=f"{s_:%H:%M}" if s_ else "")
    elif a.cmd == "write":
        p = write(datetime.fromisoformat(a.slot))
        put(episode=p.relative_to(ROOT).as_posix())
    elif a.cmd == "review":
        ok, probs = review(a.episode, Path(a.contact))
        print("revisión visual:", "OK" if ok else "NO", *probs, sep="\n  ")
        put(ok=str(ok).lower(), msg=" · ".join(probs)[:400].replace("\n", " "))
        return 0 if ok else 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
