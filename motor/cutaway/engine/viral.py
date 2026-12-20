"""Analizador de vídeos virales (Luis, 20-12-2026: «busca vídeos virales de nuestro tipo y copia la idea, el tiempo, los cambios de plano…
vamos a intentar recrear vídeos virales para que aprendas a hacerlos»).

Gemini VE el vídeo por su enlace (YouTube Shorts, gratis con GEMINI_API_KEY) y devuelve una ficha plano a plano: duración, cada plano con su
segundo de inicio y fin, tipo de plano y movimiento de cámara, quién sale, dónde, qué pasa, texto en pantalla, sonido, cómo se pasa al
siguiente; el gancho, la escalada, el giro y el final; el ritmo (palabras por segundo, cortes, duración media de plano); y lo que haría
falta para recrearlo en nuestro motor (sitios, personajes secundarios, objetos, gags). La ficha se guarda en ideas/virales/ y la usa la
producción para RECREAR la estructura y los tiempos con una historia, unos chistes y unos personajes NUESTROS.

Derechos: la ficha NO guarda la narración literal (el repo es público): solo un resumen de lo que dice cada frase y cuántas palabras tiene.
Se copia la construcción (tiempos, planos, ritmo, escalada), nunca el texto, los personajes ni el dibujo de otro.

Uso:  python -m cutaway.engine.viral <url> [<url> …] [--slot earl-19:00 --slot rocco-18:00 …] [--date AAAA-MM-DD]
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
from pathlib import Path

from cutaway.engine import free_ai

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "ideas" / "virales"

PROMPT = """You are a senior animation editor reverse-engineering a viral short-form video so a studio can recreate its STRUCTURE and TIMING
with a brand-new story, new jokes and its own characters. Watch the whole video carefully, second by second.

Return ONLY a JSON object (no markdown fences) with exactly these keys:
{
 "title": "the video's title as shown or best guess",
 "duration_s": number,
 "why_viral": "3-5 sentences: what makes people watch to the end and rewatch",
 "hook": {"first_seconds": "what is seen and heard in the first 3 s (describe, do NOT quote more than 8 words)", "on_screen_text": "...", "technique": "..."},
 "structure": [ {"part": "hook|setup|escalation 1|escalation 2|escalation 3|explanation|payoff|loop", "t0": s, "t1": s, "what": "..."} ],
 "shots": [ {"t0": s, "t1": s, "shot": "wide|medium|close|extreme close|insert|pov|over-the-shoulder|aerial|two-shot",
             "camera": "static|glide left|glide right|push in|pull out|orbit|tilt|whip|shake|zoom punch|...",
             "who": "characters on screen and what they look like (generic description)", "where": "location",
             "action": "what happens / acting / gag", "text": "caption or on-screen text style (words per caption, color, position)",
             "narration": "SUMMARY of what the voice says in this shot (paraphrase, max 15 words, never verbatim)", "words": integer,
             "sound": "sfx/music hits", "transition_out": "hard cut|match cut|whip|zoom|fade|none"} ],
 "pacing": {"words_per_second": number, "cuts": integer, "avg_shot_s": number, "longest_shot_s": number, "camera_never_still": true|false,
            "captions": "how captions work", "voice": "narrator style, energy, speed", "music": "..."},
 "characters": [ {"role": "hero|mocker|victim|crowd|...", "look": "generic description", "acting": "how they move/react"} ],
 "locations": ["generic location 1", "..."],
 "props_and_gags": ["..."],
 "recreate_needs": {"sets": ["generic sets we must build"], "secondary_characters": ["..."], "props": ["..."], "effects": ["..."]},
 "recipe": ["8-12 short rules that capture the formula so it can be reused with another story"]
}
Times in seconds with one decimal. Cover the WHOLE video in "shots", every cut, in order, with no gaps.
"""


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:50] or "viral"


def _json(txt: str) -> dict:
    txt = txt.strip()
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise ValueError("Gemini no devolvió JSON")
    return json.loads(m.group(0))


def ficha_md(d: dict, url: str, slot: str | None, modelo: str) -> str:
    L = [f"# Ficha viral: {d.get('title', '')}", "",
         f"- Enlace: {url}", f"- Para: **{slot}**" if slot else "- Para: libre", f"- Duración: {d.get('duration_s')} s · analizado con {modelo}", "",
         "## Por qué funciona", d.get("why_viral", ""), "",
         "## Gancho", f"- {d.get('hook', {}).get('first_seconds', '')}", f"- Texto: {d.get('hook', {}).get('on_screen_text', '')}",
         f"- Técnica: {d.get('hook', {}).get('technique', '')}", "", "## Estructura"]
    for p in d.get("structure", []):
        L.append(f"- {p.get('t0')}–{p.get('t1')} s · **{p.get('part')}**: {p.get('what')}")
    pc = d.get("pacing", {})
    L += ["", "## Ritmo", f"- {pc.get('words_per_second')} palabras/s · {pc.get('cuts')} cortes · plano medio {pc.get('avg_shot_s')} s (el más largo {pc.get('longest_shot_s')} s)",
          f"- Cámara siempre en movimiento: {pc.get('camera_never_still')}", f"- Subtítulos: {pc.get('captions')}", f"- Voz: {pc.get('voice')}",
          f"- Música: {pc.get('music')}", "", "## Planos (copiar estos tiempos)", "",
          "| t0 | t1 | plano | cámara | quién / dónde | acción | texto | voz (resumen, palabras) | sonido | salida |", "|---|---|---|---|---|---|---|---|---|---|"]
    for s in d.get("shots", []):
        cell = lambda k: str(s.get(k, "")).replace("|", "/").replace("\n", " ")
        L.append(f"| {cell('t0')} | {cell('t1')} | {cell('shot')} | {cell('camera')} | {cell('who')} · {cell('where')} | {cell('action')} | {cell('text')} | "
                 f"{cell('narration')} ({cell('words')}) | {cell('sound')} | {cell('transition_out')} |")
    rn = d.get("recreate_needs", {})
    L += ["", "## Personajes", *[f"- {c.get('role')}: {c.get('look')} — {c.get('acting')}" for c in d.get("characters", [])],
          "", "## Para recrearlo hace falta", f"- Sitios: {', '.join(rn.get('sets', []))}", f"- Personajes secundarios: {', '.join(rn.get('secondary_characters', []))}",
          f"- Objetos: {', '.join(rn.get('props', []))}", f"- Efectos: {', '.join(rn.get('effects', []))}",
          "", "## Receta", *[f"{i + 1}. {r}" for i, r in enumerate(d.get("recipe", []))],
          "", "## Cómo se recrea (norma de Luis, 20-12-2026)",
          "Copiar la CONSTRUCCIÓN: duración total, número de planos y sus tiempos, tipo de plano y movimiento de cámara de cada uno, el gancho, "
          "las escaladas, el giro y el final, el ritmo de palabras y de subtítulos. La historia, los chistes, las frases y los personajes son "
          "NUESTROS (Earl o Rocco, sátira de EE. UU.): nunca la narración literal ni el dibujo de otro canal. Construir los sitios y secundarios "
          "que falten en el motor. Apuntar en el episodio `\"viral_ref\": \"<esta ficha>\"`."]
    return "\n".join(L) + "\n"


def analizar(url: str, slot: str | None, fecha: str, intentos: int = 4) -> Path:
    import time
    err: Exception | None = None
    for i in range(intentos):   # Gemini a veces da 503 (saturado) o un JSON con una coma de menos: se repite (20-12-2026)
        try:
            txt, modelo, _ = free_ai.preguntar(PROMPT + ("\nReturn STRICTLY valid JSON." if i else ""), video_url=url, solo=["gemini"],
                                               gemini_modelos=["gemini-3.5-flash", "gemini-3-flash-preview", "gemini-2.5-flash"], timeout=600)
            d = _json(txt)
            break
        except Exception as e:
            err = e
            time.sleep(25 * (i + 1))
    else:
        raise RuntimeError(f"sin ficha tras {intentos} intentos: {err}")
    name = f"{fecha}-{slug(slot or '')}-{slug(d.get('title', 'viral'))}".replace("--", "-")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.json").write_text(json.dumps({"url": url, "slot": slot, "model": modelo, **d}, ensure_ascii=False, indent=2) + "\n")
    p = OUT / f"{name}.md"
    p.write_text(ficha_md(d, url, slot, modelo))
    return p


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("urls", nargs="+")
    ap.add_argument("--slot", action="append", default=[])
    ap.add_argument("--date", default=dt.date.today().isoformat())
    a = ap.parse_args(argv)
    urls = [u.strip() for x in a.urls for u in x.split(",") if u.strip()]
    slots = [s.strip() for x in a.slot for s in x.split(",") if s.strip()]
    fallos = 0
    for i, u in enumerate(urls):
        try:
            print("ficha:", analizar(u, slots[i] if i < len(slots) else None, a.date))
        except Exception as e:   # un vídeo que falla no tumba a los demás
            fallos += 1
            print("FALLO", u, str(e)[:300])
    return 1 if fallos == len(urls) else 0


if __name__ == "__main__":
    raise SystemExit(main())
