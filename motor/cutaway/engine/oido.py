"""OÍDO DEL MOTOR (25-12-2026): Claude monta los sonidos sin poder oírlos, así que los escucha Gemini (plan gratuito) y dice qué ha oído.

    python -m cutaway.engine.oido --bank [--only crash,burp]     # los sonidos sueltos de piece_sounds, a ciegas y con su nombre
    python -m cutaway.engine.oido --episode episodes/<id>.json   # la pista de efectos de un episodio, sin voz ni música
    python -m cutaway.engine.oido --music                        # las músicas del humor, a ciegas
    python -m cutaway.engine.oido --file final.mp4               # la mezcla final
    python -m cutaway.engine.oido --places                       # el ambiente de cada tipo de sitio, a ciegas
    python -m cutaway.engine.oido --stings                       # los golpes de orquesta
    python -m cutaway.engine.oido --ab-fx a.mp3 b.mp3 …          # lo mismo con solo la pista de efectos (y a.txt con lo que se dice)
    python -m cutaway.engine.oido --ab a.mp3 b.mp3 …             # parejas antes/ahora, sin decirle cuál es cuál y en los dos órdenes

A ciegas = se le mandan numerados y sin decirle qué son: si no reconoce una casa cayéndose, el público tampoco."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

from . import piece_sounds as P
from . import sfx as S

WHAT = {   # lo que tiene que oírse (en inglés, para comparar con lo que contesta)
    "clink": "small metal screw or glass clink", "clatter": "pile of metal parts clattering", "hammer": "hammer hitting a nail", "creak": "wood or hinge creaking", "thud": "heavy thud",
    "collapse": "wooden house collapsing", "quake": "huge deep impact", "glass": "glass breaking", "crash": "a TV or appliance smashing on the floor", "wood_crash": "wooden furniture crashing",
    "car_crash": "car crash", "pop": "cartoon pop", "clunk": "heavy metal plug or switch clunk", "lid": "metal trash can lid", "clang": "jail cell door clang", "slam": "door slam",
    "strike": "striking a match", "flame": "burst of flame", "rip": "ripping wrapping paper", "tape": "duct tape being pulled off a roll", "crumple": "crumpling paper", "zipper": "zipper",
    "burp": "big cartoon burp", "tv_on": "old TV switching on", "tv_off": "old TV switching off", "power_down": "power going out, winding down", "power_up": "power coming back up", "zap": "electric zap",
    "ding": "small bell ding", "shop_bell": "shop door bell", "beep2": "two electronic beeps", "wrong": "wrong answer buzzer", "cash": "cash register", "horn": "car horn", "speaker": "drive-thru intercom crackle",
    "slide_open": "window sliding open", "shutter": "camera shutters", "bells": "wedding bells", "fall_whistle": "cartoon falling whistle", "flop": "fish flopping", "salt": "salt shaker shake", "bark": "dog bark",
    "boing": "cartoon spring boing", "gasp": "crowd gasp", "sparkle": "magic sparkle", "splash": "water splash", "whoosh": "whoosh", "gavel": "judge gavel knock", "jingle": "TV news jingle", "feedback": "microphone feedback squeal",
    "stretch": "rubber stretching", "rattle": "door rattling", "scrape": "heavy object scraping along the ground", "diesel": "bulldozer engine", "rotor": "helicopter", "fire": "fire burning", "sizzle": "sizzling pan",
    "slurp": "slurping through a straw", "water": "water hose", "birds": "birds chirping", "waves": "ocean waves", "belt": "conveyor belt", "jet": "jet engine", "alarm": "alarm", "static": "TV static", "vacuum": "vacuum cleaner",
    "purr": "cat purring", "siren": "siren", "paper": "paper crackling", "printer": "office printer", "gulls": "seagulls", "club_bass": "club music bass through a wall", "crickets": "crickets at night", "tick": "clock ticking",
    "snore": "snoring", "cheer": "crowd cheering", "crowd_laugh": "crowd laughing", "screams": "crowd screaming", "sobs": "people sobbing", "meow": "cat meow", "crunch": "crunchy bite of a taco", "hic": "cartoon drunk hiccup"}


def mp3(x: np.ndarray) -> bytes:
    with tempfile.TemporaryDirectory() as d:
        w = Path(d) / "x.wav"; m = Path(d) / "x.mp3"; ch = 1 if x.ndim == 1 else x.shape[1]
        with wave.open(str(w), "wb") as f:
            f.setnchannels(ch); f.setsampwidth(2); f.setframerate(S.SR); f.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(w), "-b:a", "128k", str(m)], check=True); return m.read_bytes()


def clip(name: str, seed: int) -> bytes:
    """Un sonido suelto, con medio segundo de silencio delante y detrás."""
    x = P.LOOP[name](seed, 2.4) if name in P.LOOP else P.HIT[name](seed); x = 0.7 * x / max(1e-9, float(np.max(np.abs(x)))); q = np.zeros(int(0.5 * S.SR)); return mp3(np.concatenate([q, x, q]))


def _json(txt: str):
    m = re.search(r"\[.*\]", txt, re.S)
    return json.loads(m.group(0)) if m else []


def bank(names: list[str], ask=None, size: int = 2, blind_only: bool = False) -> list[dict]:
    """Cada sonido va en su propio audio con su número. De ocho en ocho, la IA aún se equivocaba de turno y juzgaba el de al lado: de dos en dos (25-12-2026)."""
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0]); rows = []
    for i in range(0, len(names), size):
        part = names[i:i + size]; A = [(f"AUDIO #{k + 1}:", clip(n, 8300 + i + k)) for k, n in enumerate(part)]; n = len(part)
        blind = {int(r["n"]): r for r in _json(ask(f"You heard {n} separate short sound effects from a cartoon, AUDIO #1 to #{n}. For EACH one say honestly what a viewer would think it is, without guessing kindly. "
                 'Answer ONLY a JSON array: [{"n": 1, "hears": "max 10 words"}]', A))}
        named = {} if blind_only else {int(r["n"]): r for r in _json(ask(f"You heard {n} separate sound effects, AUDIO #1 to #{n}. What each one is SUPPOSED to be:\n" + "\n".join(f"#{k + 1} = {WHAT.get(w, w)}" for k, w in enumerate(part))
                 + "\nYou are a strict sound designer of a funny animated series. For EACH number: score 1-10 how convincing and pleasant it is under a narrator's voice (10 = broadcast quality, 5 = clearly synthetic but readable, "
                 '3 = wrong or annoying) and, in max 14 words, what to fix. Answer ONLY a JSON array: [{"n": 1, "score": 7, "fix": "..."}]', A))}
        for k, w in enumerate(part, 1):
            rows.append({"sound": w, "should": WHAT.get(w, w), "hears": (blind.get(k) or {}).get("hears"), "score": (named.get(k) or {}).get("score"), "fix": (named.get(k) or {}).get("fix")})
            print(f"{rows[-1]['score']!s:>4}  {w:12s} debe: {rows[-1]['should']:42s} oye: {rows[-1]['hears']}  → {rows[-1]['fix']}", flush=True)
    return rows


def episode(path: str, ask=None) -> str:
    from . import timeline as T
    from .free_ai import preguntar
    ep = json.loads(Path(path).read_text(encoding="utf-8")); ws = [w for s in ep["scenes"] for w in T.words(s["narration"])]; tl = T.build(ep, T.proportional(ws, len(ws) / 3.0), 30)
    ups = ep.get("upgrades") or []; x = S.build(tl["scenes"], 30, tl["duration_s"] + 0.5, cam_sfx=S.quiet_titles(ep), punch="punch_sfx" in ups, loop=bool(ep.get("loop")))
    lines = "\n".join(f"{s['start'] / 30:.1f}s: {q['narration']}" for s, q in zip(tl["scenes"], ep["scenes"]))
    return (ask or (lambda q, a: preguntar(q, audios=[a], solo=["gemini"])[0]))("This is ONLY the sound-effects track (no voice, no music) of a funny animated short. The narration that goes on top, with its times:\n" + lines
        + "\nAs a strict sound designer, list the moments (time in seconds) where an effect is annoying, much louder than the rest, unrecognizable or does not match what is being told, worst first, max 12 lines. Then one line with the overall score 1-10.",
        mp3(x * (0.8 / max(0.8, float(np.max(np.abs(x)))))))


def music(seconds: float = 32.0, ask=None) -> str:
    """Las músicas del humor a ciegas: las de dibujos y las de siempre, revueltas y sin nombre."""
    from video_engine import music as M
    from . import comedy_music as C
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0]); out = []
    items = [("dibujos/" + n, lambda n=n: C.build(seconds, n)) for n in C.tunes()] + [("antes/" + n, lambda n=n: _old(M, n, seconds)) for n in ("mystery", "pursuit", "club")]
    items = sorted(items, key=lambda q: hash_(q[0])); half = 6
    for i in range(0, len(items), half):
        part = items[i:i + half]; A = [(f"TRACK {chr(65 + i + k)}:", mp3(0.8 * x / max(1e-9, float(np.max(np.abs(x)))))) for k, (_, f) in enumerate(part) for x in [f()]]
        r = ask("These are background-music candidates for a FAST, FUNNY, animated cartoon short (absurd everyday comedy, second-person narrator talking all the time on top). For EACH track: "
                "score 1-10 how well it fits that use, score 1-10 the musical quality (composition, wrong notes, instrument realism, mix), and the worst problem in max 16 words. "
                'Answer ONLY a JSON array: [{"track": "A", "fit": 7, "quality": 6, "problem": "..."}]', A)
        for q in _json(r):
            k = ord(str(q.get("track", "?"))[-1]) - 65; name = items[k][0] if 0 <= k < len(items) else "?"
            out.append(f"{name:22s} encaja {q.get('fit')}  calidad {q.get('quality')}  → {q.get('problem')}"); print(out[-1], flush=True)
    return "\n".join(out)


PLACES = {"home": "quiet living room", "kitchen": "kitchen with a fridge", "office": "office", "eatery": "restaurant or diner", "store": "supermarket", "waiting": "bank or DMV waiting room", "city": "city street", "suburb": "suburban yard by day", "suburb*": "suburban yard at night",
          "beach": "beach", "farm": "farm", "fair": "crowded fair", "stadium": "stadium crowd", "club": "party crowd", "school": "classroom", "hospital": "hospital room", "gym": "gym", "church": "church", "airport": "airport hall", "airfield": "airport runway", "subway": "subway train", "highway": "highway",
          "car": "inside a moving car", "plane": "airplane cabin", "casino": "casino", "arcade": "arcade", "laundry": "laundromat", "swamp": "swamp", "snow": "snowy windy place", "kids": "kids playground", "court": "courtroom", "jail": "jail", "site": "construction site", "ship": "cruise ship deck"}


def places(only: list[str] | None = None, ask=None, size: int = 1) -> list[dict]:
    """El ambiente de cada sitio, 8 segundos: ¿dónde cree que está?"""
    from . import ambience as A
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0]); rows = []; names = only or list(PLACES)
    def take(k):
        kind = k.rstrip("*"); real = A.kind_of
        try:
            A.kind_of = lambda bg: (kind, False); x = A.build([{"start": 0, "frames": 240, "visual": {"bg": "toon_x_day", "beats": [{"bg": "toon_x_day", "time_of_day": "night" if k.endswith("*") else "day"}]}}], 30, 8.0)
        finally: A.kind_of = real
        return mp3(0.6 * x / max(1e-9, float(np.max(np.abs(x)))))
    for i in range(0, len(names), size):
        part = names[i:i + size]; aud = [(f"AUDIO #{k + 1}:", take(n)) for k, n in enumerate(part)]; n = len(part)
        blind = {int(r["n"]): r for r in _json(ask(f"You hear {n} separate background ambiences of a cartoon series, AUDIO #1 to #{n}. For EACH: what place are we in? Be honest, do not guess kindly. "
                 'Answer ONLY a JSON array: [{"n": 1, "place": "max 8 words", "annoying": "what is annoying or fake, max 10 words, or no"}]', aud))}
        named = {int(r["n"]): r for r in _json(ask(f"{n} background ambiences, AUDIO #1 to #{n}. Supposed places:\n" + "\n".join(f"#{k + 1} = {PLACES.get(w, w)}" for k, w in enumerate(part)) + "\nThey play 22 dB under a narrator in a funny animated short. "
                 'For EACH: score 1-10 how convincing it is as that place, and what to fix in max 14 words. Answer ONLY a JSON array: [{"n": 1, "score": 7, "fix": "..."}]', aud))}
        for k, w in enumerate(part, 1):
            b, q = blind.get(k) or {}, named.get(k) or {}; rows.append({"place": w, **b, **q}); print(f"{q.get('score')!s:>4}  {w:9s} debe: {PLACES.get(w, w):26s} oye: {b.get('place')} · molesta: {b.get('annoying')} → {q.get('fix')}", flush=True)
    return rows


def loose(names: list[str], ask=None, size: int = 2) -> None:
    """Archivos sueltos de `sfx_lib/amb`, a ciegas: qué cree que es y si suena bien."""
    from . import ambience as A
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0])
    for i in range(0, len(names), size):
        part = names[i:i + size]; aud = [(f"AUDIO #{k + 1}:", mp3(0.7 * A._file(n)[: 5 * A.SR] / max(1e-9, float(np.abs(A._file(n)).max())))) for k, n in enumerate(part)]
        r = {int(q["n"]): q for q in _json(ask(f"You hear {len(part)} separate short recordings, AUDIO #1 to #{len(part)}. For EACH: what is it exactly (max 8 words, be honest), and recording quality 1-10 (10 = clean professional sound effect). "
                                           'Answer ONLY a JSON array: [{"n": 1, "is": "...", "quality": 7}]', aud))}
        for k, w in enumerate(part, 1): q = r.get(k) or {}; print(f"{q.get('quality')!s:>4}  {w:10s} oye: {q.get('is')}", flush=True)


def stings(ask=None) -> None:
    from . import score
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0]); mean = {"tada": "triumph, approval", "fail": "sad trombone failure", "dun": "dramatic bad reveal", "sube": "climbing up", "baja": "falling down", "arpa": "time passes / dream harp", "amor": "falling in love", "redoble": "drum roll before a result",
            "ups": "small oops", "idea": "bright idea", "boton": "final comedy button", "intriga": "sneaky doubt"}; names = [n for n in score.NAMES if score.sting(n) is not None]
    for i in range(0, len(names), 6):
        part = names[i:i + 6]; aud = [(f"AUDIO #{k + 1}:", mp3(0.7 * score.sting(n) / max(1e-9, float(np.abs(score.sting(n)).max())))) for k, n in enumerate(part)]
        blind = {int(r["n"]): r for r in _json(ask(f"{len(part)} orchestral cartoon stings, AUDIO #1 to #{len(part)}. For EACH: what emotion or moment does it express (max 6 words), and musical/sound quality 1-10 with the worst problem in max 12 words. "
                 'Answer ONLY a JSON array: [{"n": 1, "means": "...", "quality": 7, "problem": "..."}]', aud))}
        for k, w in enumerate(part, 1): q = blind.get(k) or {}; print(f"{q.get('quality')!s:>4}  {w:9s} debe: {mean[w]:26s} oye: {q.get('means')} → {q.get('problem')}", flush=True)


def ab(files: list[str], ask=None) -> None:
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0])
    for a, b in zip(files[::2], files[1::2]):
        for x, y, tag in ((a, b, "X=antes Y=ahora"), (b, a, "X=ahora Y=antes")):
            r = ask("Two soundtracks, X and Y, of the SAME funny animated short, heard on a phone speaker. As a strict sound designer of animated series compare them: 1) which has the clearer voice, 2) which music fits a comedy better, 3) which gives a better sense of place, 4) which effects are better, "
                    "5) overall winner and by how much (score each 1-10). Then list the worst problems of EACH one with their time in seconds (max 5 lines each): anything annoying, too loud, covering the voice, unnatural voice processing, clicks, music changes that sound like a mistake.", [("SOUNDTRACK X:", Path(x).read_bytes()), ("SOUNDTRACK Y:", Path(y).read_bytes())])
            print(f"== {Path(a).stem} / {Path(b).stem} · {tag}\n{r}\n", flush=True)


def hash_(s: str) -> int:
    import zlib
    return zlib.crc32(s.encode())


def _old(M, name: str, seconds: float) -> np.ndarray:
    with tempfile.TemporaryDirectory() as d:
        f = M.write_track(seconds, Path(d) / "m.wav", name, [2.0, 5.5, 9.0, 13.0, 18.0, 24.0])
        with wave.open(str(f)) as w:
            return np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").reshape(-1, w.getnchannels()).astype(np.float64) / 32768


def ab_fx(files: list[str], ask=None) -> None:
    """Como `ab`, pero solo la pista de efectos, sin voz ni música: así se juzga el efecto y no la mezcla. Si al lado hay un `.txt` con lo que se dice y cuándo, se le enseña (26-12-2026)."""
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0]); tally = {"antes": [], "ahora": []}
    for a, b in zip(files[::2], files[1::2]):
        t = Path(a).with_suffix(".txt"); says = f" What the narrator says over it (seconds and words): {t.read_text(encoding='utf-8')[:2500]}" if t.exists() else ""
        for x, y, tx, ty in ((a, b, "antes", "ahora"), (b, a, "ahora", "antes")):
            r = ask("X and Y are two versions of ONLY the sound effects track (no voice, no music, silences are normal) of the SAME funny cartoon short, like an animated TV series for adults." + says +
                    " As the supervising sound editor of the series: which one would you put on air? Judge: can you tell what each sound is, does it fit what is happening, does it feel like a cartoon series and not like stock whooshes, is anything annoying or repeated too much. "
                    'Answer ONLY one line of JSON: {"x": score 1-10, "y": score 1-10, "x_worst": "time + what", "y_worst": "time + what", "x_best": "time + what", "y_best": "time + what", "why": "max 25 words"}', [("X:", Path(x).read_bytes()), ("Y:", Path(y).read_bytes())])
            print(f"== {Path(a).stem} · X={tx} Y={ty}\n{r}\n", flush=True); m = re.search(r'"x"\s*:\s*([\d.]+).*?"y"\s*:\s*([\d.]+)', r, re.S)
            if m:
                tally[tx].append(float(m[1])); tally[ty].append(float(m[2]))
    print("NOTAS", {k: (round(sum(v) / len(v), 2), v) for k, v in tally.items() if v}, flush=True)


def seams(files: list[str], ask=None) -> None:
    """¿Se nota dónde se ha metido una frase grabada aparte (patch_voice.py)? A ciegas, y con una narración sin tocar como control (29-12-2026)."""
    from .free_ai import preguntar
    ask = ask or (lambda q, a: preguntar(q, audios=a, solo=["gemini"])[0])
    for f in files:
        r = ask("A voice-over for a funny animated short. It may be one single recording, or some sentences may have been re-recorded at another moment and edited in: you are not told which. As a strict dialogue editor, listen for sudden changes of voice, "
                "distance to the microphone, pitch, energy, pace, loudness, or pauses that sound like an edit. The narrator also does voices of characters: that is acting, not an edit. "
                'Answer ONLY one line of JSON: {"edited": true|false, "sure": 1-10, "where": [seconds of each edited sentence], "why": "max 20 words", "natural": score 1-10 of how natural the whole thing flows}', [Path(f).read_bytes()])
        print(f"== {Path(f).stem}\n{r}\n", flush=True)


def main() -> None:
    ap = argparse.ArgumentParser(); ap.add_argument("--seams", nargs="*", default=[], help="mp3 de voces: ¿se nota lo que se grabó aparte?"); ap.add_argument("--bank", action="store_true"); ap.add_argument("--only", default=""); ap.add_argument("--episode", nargs="*", default=[]); ap.add_argument("--file"); ap.add_argument("--places", nargs="*", default=None); ap.add_argument("--stings", action="store_true"); ap.add_argument("--loose", default=""); ap.add_argument("--blind", action="store_true", help="--bank solo a ciegas, sin nota: la mitad de preguntas"); ap.add_argument("--ab", nargs="*", default=[]); ap.add_argument("--ab-fx", nargs="*", default=[]); ap.add_argument("--music", action="store_true"); a = ap.parse_args()
    if a.music:
        music()
    if a.places is not None:
        places(a.places or None)
    if a.stings:
        stings()
    if a.loose:
        loose(a.loose.split(","))
    if a.ab:
        ab(a.ab)
    if a.ab_fx:
        ab_fx(a.ab_fx)
    if a.seams:
        seams(a.seams)
    if a.bank or a.only:
        bank([n for n in a.only.split(",") if n] or [*P.HIT, *P.LOOP], blind_only=a.blind)
    for e in a.episode:
        print("==", e); print(episode(e))
    if a.file:
        from .free_ai import preguntar
        with tempfile.TemporaryDirectory() as d:
            m = Path(d) / "x.mp3"; subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", a.file, "-vn", "-b:a", "128k", str(m)], check=True)
            print(preguntar("Final mix of a funny animated short. As a strict sound designer: is every word of the voice clear? Which effects or music moments cover it, are annoying or too loud (time in seconds)? Max 10 lines, worst first. "
                            "Then the overall score 1-10.", audios=[m.read_bytes()], solo=["gemini"])[0])


if __name__ == "__main__":
    main()
