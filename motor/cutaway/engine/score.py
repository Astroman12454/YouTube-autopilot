"""LA MÚSICA SIGUE LA HISTORIA (25-12-2026, Luis: «mejorar la parte de audio, música, sonidos y todo eso»). Hasta hoy, una pieza de principio a fin, dijera lo que dijera el vídeo. Aquí:
  · la pieza del vídeo (`tune`) manda, y si una escena es otra cosa —fiesta, amor, duelo, susto, playa, espacio, medalla, dormir, persecución— la música cambia con el corte y luego vuelve;
  · los gags llevan su golpe de orquesta («¡tachán!», el trombón del fracaso, «chan chan chaaan», el arpa del salto de tiempo…): la música se para, suena y sigue;
  · «SILENCE.», «NOTHING.» = la música se calla y se oye el sitio.
`"score": false` en el episodio = una sola pieza, como antes. En un beat, `"sting": "tada"` pide uno a mano y `"sting": false` lo quita; en una escena, `"tune": "disco"` elige su música."""
from __future__ import annotations

import functools
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

from . import comedy_music as C

SR = C.SR
STINGS = C.DIR / "golpes"
NAMES = ("tada", "fail", "dun", "sube", "baja", "arpa", "amor", "redoble", "ups", "idea", "boton", "intriga")
MIN_S, SAID_S, MAX_SIDE, GAP_S = 4.2, 2.6, 4, 5.5      # escena más corta que cambia de música · cambios por vídeo · segundos entre golpes
# (pieza, palabras de la escena, sitios, poses/gestos)
MOODS = (
    ("entierro", r"\b(bur(?:y|ies|ied)|funerals?|eulog(?:y|ies)|coffins?|tombstones?|rest in peace|r\.i\.p)\b", (), ()),
    ("barbacoa", r"\b(cookouts?|barbecues?|bbq|block party|family reunion|potato salad)\b", (), ()),
    ("disco", r"\b(danc(e|es|ing)|party(ing)?|disco|night ?club|\bdj\b|twerk\w*)\b", ("club", "concert"), ("dance",)),
    ("bolero", r"\b(kiss(es|ed)?|in love|falls? in love|marr(y|ies|ied)|romantic|first date|soulmates?|i love you)\b", (), ("kiss",)),
    ("espacio", r"\b(on the moon|outer space|astronauts?|aliens?|rocket|spaceship|robots?)\b", ("space",), ()),
    ("duelo", r"\b(duel|stand-?off|showdown|face to face|high noon|cowboys?|stares? (?:back|you down|him down)|staring contest)\b", ("desert",), ()),
    ("susto", r"\b(ghosts?|haunted|monsters?|creepy|scary|something (?:moves|is in)|noise downstairs|demon|possessed|vampires?)\b", ("cave",), ()),
    ("playa", r"\b(beach|vacation|hawaii|cruise|tan lines|surf(ing)?|sunbath\w*)\b", ("beach",), ()),
    ("heroe", r"\b(hero|medal|champion|you win|he wins|she wins|gold|president|statue|parade|national anthem|salute)\b", (), ("salute",)),
    ("carrera", r"\b(chas(e|es|ing)|run for your life|getaway|sprints?|escap(e|es|ing)|they(?:'re| are) after)\b", (), ("run",)),
    ("puntillas", r"\b(sneaks?|sneaking|tiptoes?|quietly|shh+|without (?:a sound|making noise))\b", (), ("sneak",)),
    ("nana", r"\b(falls? asleep|fast asleep|lullaby|goes? (?:back )?to (?:bed|sleep)|tucks?|finally asleep|sweet dreams)\b", (), ("sleep",)),
)
QUIET = re.compile(r"^\W*(silence|nothing|total silence|dead silence|crickets|nobody (?:moves|laughs|claps|says a word)|awkward silence)\W*$", re.I)
GOOD = re.compile(r"\b(approved|passed|hired|promoted|sold|winner|accepted|perfect|certified|paid|free)\b", re.I)


@functools.lru_cache(maxsize=24)
def sting(name: str) -> np.ndarray | None:
    try:
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(STINGS / f"{name}.ogg"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    x = np.frombuffer(raw, np.float32).astype(float).reshape(-1, 2)
    return x if len(x) > SR // 10 else None


def _heroes(b: dict) -> list[dict]:
    g = b.get("graphic")
    return [q for q in (g if isinstance(g, list) else [g] if g else []) if isinstance(q, dict) and q.get("type") == "mascot"]


def _said(s: dict) -> str:
    return " ".join(str(w.get("w", "")) for w in s.get("words") or [])


def mood_of(s: dict) -> str:
    """La música que pide una escena por lo que cuenta, dónde pasa y lo que se hace; vacío = la del vídeo."""
    from .ambience import kind_of
    v = s.get("visual") or {}
    if v.get("tune") or s.get("tune"):
        return str(v.get("tune") or s.get("tune"))
    beats = v.get("beats") or []; text = f'{_said(s)} {" ".join(str(b.get("head", "")) + " " + str(b.get("hi", "")) for b in beats)}'.lower()
    kinds = ({kind_of(str(b.get("bg") or v.get("bg") or ""))[0] for b in beats} or {kind_of(str(v.get("bg") or ""))[0]}) - {"?in", "?out"}; poses = [str(h.get("pose", "")) for b in beats for h in _heroes(b)[:1]]
    if any(b.get("lights") == "party" for b in beats):
        return "disco"
    for name, rx, places, acts in MOODS:
        if re.search(rx, text) or kinds & set(places) and len(kinds) == 1 or acts and sum(p in acts for p in poses) * 2 > max(1, len(poses)):
            return name
    return ""


def plan(scenes: list[dict], fps: int, dur: float, main: str) -> list[tuple[float, float, str]]:
    """Tramos (desde, hasta, pieza). Una escena suelta que cambia dura ≥ MIN_S; como mucho MAX_SIDE cambios, los más largos."""
    have = set(C.tunes()); q = []
    for i, s in enumerate(scenes):
        a = s["start"] / fps; z = scenes[i + 1]["start"] / fps if i + 1 < len(scenes) else dur; t = mood_of(s) if i else ""   # la primera escena presenta la música del vídeo
        said = bool(i and (s.get("tune") or (s.get("visual") or {}).get("tune")))   # pedida a mano: le basta una escena más corta (26-12-2026: el entierro de la ensaladilla dura 3,8 s y se quedaba sin su marcha)
        q.append([a if i else 0.0, z, t if t in have and t != main else main, said])
    out = [q[0]] if q else [[0.0, dur, main, False]]
    for a, z, t, said in q[1:]:
        if t == out[-1][2]: out[-1][1] = z; out[-1][3] = out[-1][3] or said
        else: out.append([a, z, t, said])
    side = sorted((r for r in out if r[2] != main), key=lambda r: (not r[3], r[0] - r[1])); keep = [r for r in side if r[1] - r[0] >= (SAID_S if r[3] else MIN_S)][:MAX_SIDE]
    fin: list[list] = []
    for r in out:
        t = r[2] if r[2] == main or r in keep else main
        if fin and fin[-1][2] == t: fin[-1][1] = r[1]
        else: fin.append([r[0], r[1], t])
    k = 1
    while k < len(fin) - 1:   # la vuelta a la pieza del vídeo por menos de 2,5 s suena a error: se queda la que estaba
        if fin[k][2] == main and fin[k][1] - fin[k][0] < 2.5: fin[k - 1][1] = fin[k][1]; fin.pop(k)
        else: k += 1
    return [(a, z, t) for a, z, t in fin]


def _wants(b: dict, words: str, seen: set) -> tuple[str, float] | None:
    hs = _heroes(b); h = hs[0] if hs else {}; pose, mood, take = (str(h.get(k) or "") for k in ("pose", "mood", "take")); text = f'{b.get("head", "")} {b.get("hi", "")} {words}'.lower()
    if b.get("sting") is False: return None
    if b.get("sting") in NAMES: return str(b["sting"]), 0.05
    if b.get("stamp"): return ("tada" if GOOD.search(str(b["stamp"])) else "dun"), 0.28
    if b.get("achievement"): return "tada", 0.1
    if b.get("rating") is not None and int((b["rating"] or {}).get("stars") or 0) <= 1 or b.get("chart") in ("down", "crash"): return "fail", 0.6
    if b.get("chart") == "up": return "tada", 0.9
    if b.get("timecard") or b.get("calendar") or b.get("dream"): return "arpa", 0.0
    if take in ("heart_eyes",) or pose == "kiss" or mood == "love" and "amor" not in seen: return "amor", 0.05
    if re.search(r"\b(and the winner|the results|drum ?roll|three, two|moment of truth|you scratch|you open it)\b", text): return "redoble", 0.0
    if re.search(r"\b(you have an idea|he has an idea|new idea|you realize|genius)\b", text): return "idea", 0.1
    if re.search(r"\b(you win|he wins|you did it|it works|it worked|a million dollars|jackpot|standing ovation|you got the job|first place)\b", text) and mood not in ("sad", "cry", "scared"): return "tada", 0.15
    if take == "jaw_drop" or b.get("reveal") or mood == "shock" and re.search(r"\b(it's (?:your|you|him|her|the)|behind you|he knows|she knows|they know|wrong (?:house|car|baby|guy)|it was you|not (?:your|his|her))\b", text): return "dun", 0.12
    if pose in ("facepalm", "fall") and "fail" not in seen or mood == "cry" and pose in ("cover", "lie", "kneel", "facepalm"): return ("baja" if pose == "fall" else "fail"), 0.1
    if take in ("flat", "burnt", "frozen", "tiny"): return "ups", 0.2
    if mood == "confused" and pose in ("think", "inspect", "look"): return "intriga", 0.05
    if pose in ("hang", "climb"): return "sube", 0.05
    return None


def stings(scenes: list[dict], fps: int, dur: float, *, loop: bool = False) -> list[tuple[float, str]]:
    """(segundo, golpe): como mucho uno cada GAP_S, nunca el mismo dos veces seguidas ni en el primer segundo y medio."""
    out: list[tuple[float, str]] = []; seen: set = set()
    for s in scenes:
        v = s.get("visual") or {}; beats = v.get("beats") or []; a = s["start"] / fps
        for k, b in enumerate(beats):
            t0 = a + float(b.get("at", 0.0)); t1 = a + (float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else s["frames"] / fps); words = " ".join(str(w.get("w", "")) for w in s.get("words") or [] if t0 <= w["s"] / fps < t1); w = _wants(b, words, seen)
            if not w: continue
            t = t0 + w[1]
            if t < 1.5 or t > dur - 0.8 or out and (t - out[-1][0] < GAP_S or w[0] == out[-1][1]) or [n for _, n in out].count(w[0]) >= 2: continue
            out.append((round(t, 3), w[0])); seen.add(w[0])
    if not loop and (not out or dur - out[-1][0] > 3): out.append((max(0.0, dur - 1.25), "boton"))
    return out


STOP_AT, STOP_S = 0.16, 0.5   # con `"music_at": s`, a los `s` segundos del plano (2-1-2027: entra tan contento y la música se para cuando abre los ojos). `"music": "stop"` en el beat (26-12-2026, «the music stops»): el disco se frena a los 0,16 s (= Pieces12.recordStop) y tarda medio segundo en morir


def stop_at(b: dict) -> float:
    return float(b["music_at"]) if isinstance(b.get("music_at"), (int, float)) else STOP_AT


def stops(scenes: list[dict], fps: int, dur: float) -> list[float]:
    """Segundos en los que la música se para como un disco: baja de tono y de velocidad hasta quedarse quieta."""
    return [round(t, 3) for s in scenes for b in (s.get("visual") or {}).get("beats") or [] if b.get("music") == "stop" for t in [s["start"] / fps + float(b.get("at", 0.0)) + stop_at(b)] if t + STOP_S < dur]


def brake(x: np.ndarray, at: float) -> None:
    """Frena `x` en su sitio desde el segundo `at`: la aguja recorre cada vez menos surco."""
    i, n = int(at * SR), int(STOP_S * SR); src = x[i:i + n].copy(); t = np.arange(len(src)) / SR; q = np.clip((t - t * t / (2 * STOP_S)) * SR, 0, len(src) - 2); k = q.astype(int); u = (q - k)[:, None]
    x[i:i + len(src)] = (src[k] * (1 - u) + src[k + 1] * u) * (np.clip(1 - t / STOP_S, 0, 1) ** 0.45)[:, None]


def quiet(scenes: list[dict], fps: int, dur: float) -> list[tuple[float, float]]:
    out = []
    for s in scenes:
        beats = (s.get("visual") or {}).get("beats") or []; a = s["start"] / fps
        for k, b in enumerate(beats):
            if QUIET.match(f'{b.get("head", "")} {b.get("hi", "")}'.strip()) or b.get("music") is False or b.get("music") == "stop":
                out.append((a + float(b.get("at", 0.0)) + (stop_at(b) + STOP_S if b.get("music") == "stop" else 0.0), min(dur, a + (float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else s["frames"] / fps))))
    return out


def _piece(tune: str, sec: float, skip: float, full: bool) -> np.ndarray | None:
    """`sec` segundos de una pieza. `skip` = cuánto llevaba ya sonando (la del vídeo sigue por donde iba); `full` = entra ya con todos los instrumentos (la de una escena suelta)."""
    t = C.tunes()[tune]
    if not full:
        x = C.build(skip + sec + 0.05, tune); return None if x is None else x[int(skip * SR):int((skip + sec) * SR)]
    y = C._load(tune)
    if y is None: return None
    bar = t["beats"] * 60 / t["bpm"]; a = int(max(0, t["sections"][-1 if sec < 6 or len(t["sections"]) < 3 else 1][0] * bar - 0.004) * SR); return np.take(y, np.arange(a, a + int(sec * SR)), axis=0, mode="clip").copy()


def build(scenes: list[dict], fps: int, dur: float, main: str, *, loop: bool = False) -> tuple[np.ndarray, dict] | None:
    T = C.tunes()
    if main not in T: return None
    N = int(dur * SR); out = np.zeros((N, 2)); segs = plan(scenes, fps, dur, main); used = 0.0; f = int(0.012 * SR); tail = int(0.16 * SR)
    for i, (a, z, name) in enumerate(segs):
        side = name != main; sec = z - a + 0.16; x = _piece(name, sec, used, side)
        if x is None: return None
        if not side: used += z - a
        x = x * 10 ** ((-16.9 - float(T[name].get("lufs", -16.9))) / 20); m = min(len(x), N - int(a * SR)); x = x[:m]
        if i: x[:f] *= np.linspace(0, 1, f)[:, None]
        if i + 1 < len(segs) and m > tail: x[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 1.6
        out[int(a * SR):int(a * SR) + m] += x
    out = C.pocket(out)
    for at in stops(scenes, fps, dur): brake(out, at)
    g = np.ones(N); S = stings(scenes, fps, dur, loop=loop); t = np.arange(N) / SR
    def hole(a, z, floor, r0, r1): nonlocal g; g = np.minimum(g, np.clip(np.maximum((a - t) / r0 + floor * 0, (t - z) / r1), 0, 1) * (1 - floor) + floor)
    for a, z in quiet(scenes, fps, dur): hole(a, z, 0.0, 0.05, 0.12)
    for at, name in S:
        x = sting(name)
        if x is not None: hole(at, at + min(2.2, len(x) / SR - 0.35), 0.10, 0.05, 0.3)
    out *= g[:, None]
    for at, name in S:
        x = sting(name)
        if x is None: continue
        i = int(at * SR); m = min(len(x), N - i); y = x[:m].copy(); e = min(m, int(0.05 * SR)); y[-e:] *= np.linspace(1, 0, e)[:, None]; r = float(np.sqrt(np.mean(y[: SR] ** 2))); ref = float(np.sqrt(np.mean(C._load(main) ** 2))); out[i:i + m] += y * min(3.0, 1.45 * ref / max(1e-9, r))
    f = int(0.03 * SR); out[-f:] *= np.linspace(1, 0, f)[:, None]
    return out, {"tunes": [(round(a, 2), n) for a, _, n in segs], "stings": S}


def write(ep: dict, scenes: list[dict], fps: int, dur: float, dest: Path) -> tuple[Path, dict] | None:
    main = str(ep.get("tune") or "") or C.pick(str(ep.get("episode_id", "")))
    if ep.get("score") is False: p = C.write(dur, dest, main, str(ep.get("episode_id", ""))); return (p, {"tunes": [(0.0, main)], "stings": []}) if p else None
    r = build(scenes, fps, dur, main, loop=bool(ep.get("loop")))
    if r is None: return None
    x, info = r; x = x * min(1.0, 0.95 / max(1e-9, float(np.max(np.abs(x))))); dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    return dest, info
