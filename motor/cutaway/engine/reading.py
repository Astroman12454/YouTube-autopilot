"""Sincronía de cifras en 3D y revisión orientativa del texto por plano."""
from __future__ import annotations

from html import escape
from pathlib import Path
import re

from . import review

# No comparar fragmentos de horarios, decimales, modelos o números compuestos.
FIGURE = re.compile(r"(?<![\w:.,$#/-])(?:[$#]\d+(?:,\d{3})*|\d+(?:,\d{3})*%?)(?![\w:%/-]|[.,]\d)")
NUMBER_WORDS = set(review.UNITS) | set(review.TENS) | set(review.SCALES)


def _amounts(words: list[dict]) -> list[tuple[int, int, str]]:
    """Primera palabra de cada cifra, incluso cuando 'four hundred' cruza un corte."""
    result = []
    tokens = [w["w"].lower().strip('.,!?;:"()') for w in words]
    i = 0
    while i < len(tokens):
        first = i
        token = tokens[i]
        i += 1
        if FIGURE.fullmatch(token):
            value = int(token.strip("#$%").replace(",", ""))
        elif all(piece in NUMBER_WORDS for piece in token.split("-")):
            while i < len(tokens) and (tokens[i] in NUMBER_WORDS or tokens[i] == "and"):
                if words[i-1]["w"].endswith((".", ",", "!", "?")):
                    break
                i += 1
            figures = review.spoken_numbers(" ".join(tokens[first:i]))
            if len(figures) != 1:  # fecha o lectura ambigua
                continue
            value = figures.pop()
        else:
            continue
        if (first and tokens[first - 1] in ("point", "minus", "negative")) or (i < len(tokens) and tokens[i] == "point"):
            continue
        unit = tokens[i] if i < len(tokens) else ""
        kind = "$" if token.startswith("$") or unit in ("dollar", "dollars", "bucks") else (
            "%" if token.endswith("%") or unit == "percent" else "")
        result.append((words[first]["s"], value, kind))
    return result


def sync_amounts(visual: dict, words: list[dict], start: int, frames: int, fps: int) -> None:
    """Marca solo la segunda línea de la copia de render. El contexto y los cortes no se mueven."""
    shots = visual["shots"]
    cuts = [round(shot["at"] * fps) for shot in shots] + [frames]
    for i, shot in enumerate(shots):
        k = shot["beat"]
        beat = visual["beats"][k]
        if (start == 0 and k == 0) or shot.get("extra") or beat.get("cam") == "face":
            continue
        head = str(beat.get("head") or "").strip()
        hi = str(beat.get("hi") or "")
        labels = FIGURE.findall(hi)
        if not head or len(labels) != 1:
            continue
        if re.search(r"\d", str(beat.get("pre") or "") + head + hi.replace(labels[0], "", 1)):
            continue
        label = labels[0]
        unit = "$" if label.startswith("$") else "%" if label.endswith("%") else ""
        if not unit and not label.startswith("#"):
            continue
        value = int(label.strip("#$%").replace(",", ""))
        left, right = cuts[i:i + 2]
        # La coincidencia debe ser única en todo el beat, aunque cambie la cámara.
        end = next((cuts[j] for j in range(i + 1, len(shots)) if shots[j]["beat"] != k), frames)
        spoken = [w for w in words if left <= w["s"] - start < end]
        hits = [f for f, n, u in _amounts(spoken) if value == n and unit == u]
        if len(hits) != 1:
            continue
        at = hits[0] - start
        if not (.17 <= (at - left) / fps <= .70 and (right - at) / fps >= .50):
            continue
        if any(re.search(r"""[.!?;]["')]*$""", w["w"]) for w in spoken if w["s"] < hits[0]):
            continue
        beat["hiFrame"] = at


SMALL = set("a an the to of in on at by for from with and or but so if as is are was were be been it its it's this that these those i you he she we they my your his her our their me him them us "
            "not no do does did done don't doesn't didn't have has had will would can could should just now then there here up down out off over again all one ones still very too than".split())


def _stem(w: str) -> str:
    w = re.sub(r"['’](?:s|re|ve|ll|d|m)$|['’]$", "", w.lower())
    for end in ("ing", "ies", "ed", "es", "s", "e"):
        if w.endswith(end) and len(w) - len(end) >= 3:
            return w[: -len(end)]
    return w


def _content(text: str) -> list[str]:
    """Palabras con peso de un texto, sin cifras (un «$9.99» del titular se oye como «nine ninety-nine»: no añade nada)."""
    return [_stem(w) for w in re.findall(r"[A-Za-z][A-Za-z'’]*", text) if w.lower() not in SMALL and w.lower() not in NUMBER_WORDS and len(w) > 1]


def title_adds(beat: dict, said: str) -> bool:
    """PANTALLA LIMPIA (26-12-2026): ¿dice el titular algo que la voz no dice? Medido en nuestros 1.472 titulares, el 94 % repetía palabra por palabra lo que se oye y se lee en el subtítulo. El que
    aporta (dos palabras con peso que no se oyen, o la mitad de las suyas si son pocas) se queda en pantalla; los demás dejan ver el dibujo (InfoScene.titled)."""
    lines = " ".join(str(beat.get(k) or "") for k in ("pre", "head", "hi", "sub", "note")).replace("\n", " ")
    words, heard = list(dict.fromkeys(_content(lines))), set(_content(said))
    new = [w for w in words if w not in heard and not any(len(w) > 3 and len(h) > 3 and (h.startswith(w) or w.startswith(h)) for h in heard)]
    return len(new) >= 2


def _tips(lines: tuple[str, ...], start: int, end: int, fps: int, amounts: list,
          signal: int | None = None) -> list[str]:
    tips = []
    normal = [re.sub(r"\s+", " ", line.casefold()).strip(" .!?:") for line in lines]
    if len(set(normal)) < len(normal):
        tips.append("Hay dos líneas iguales. Conserva una y reserva la otra para el giro.")
    title = " ".join(lines)
    duration = (end - start) / fps
    if len(title.split()) > duration * 4 or len(title) > duration * 20:
        tips.append(f"El titular tiene {len(title)} caracteres y {len(title.split())} palabras en {duration:.2f} s. Acorta el titular o mantenlo durante el siguiente plano.")
    for label in dict.fromkeys(FIGURE.findall(title)):
        value = int(label.strip("#$%").replace(",", ""))
        if value < 2:
            continue
        unit = "$" if label.startswith("$") else "%" if label.endswith("%") else ""
        heard = next((f for f, n, u in amounts if value == n and (not unit or unit == u)), None)
        if heard is not None and heard != signal and (heard - start) / fps >= .6:
            tips.append(f"«{label}» aparece {(heard-start)/fps:.2f} s antes de la voz. Si es el remate, muéstralo al decirlo.")
    return tips


def analyse(props: dict) -> list[dict]:
    fps = props["fps"]
    scenes = props["scenes"]
    words = [word for scene in scenes for word in scene.get("words", [])]
    rows = []
    for scene in scenes:
        v = scene["visual"]
        beats = v.get("beats") or []
        shots = v.get("shots") or [{"at": b.get("at", 0), "beat": i} for i, b in enumerate(beats)]
        if v.get("kind") != "info" or not beats:
            continue
        cuts = [scene["start"] + round(shot["at"] * fps) for shot in shots] + [scene["start"] + scene["frames"]]
        amounts = _amounts(scene.get("words", []))
        titles = [tuple(line.strip() for k in ("pre", "head", "hi")
                        for line in str(beats[shot["beat"]].get(k) or "").splitlines() if line.strip())
                  for shot in shots]
        for i, lines in enumerate(titles):
            start, end = cuts[i:i+2]
            beat = beats[shots[i]["beat"]]
            signal = scene["start"] + beat["hiFrame"] if "hiFrame" in beat else None
            if signal is not None and not start <= signal < end:
                signal = None
            # Si cambia la cámara pero se mantiene el titular, no se vuelve a leer de cero.
            held = i > 0 and lines == titles[i-1]
            through = i + 1
            while through < len(shots) and titles[through] == lines:
                through += 1
            voice = " ".join(w["w"] for w in words if start <= w["s"] < end)
            rows.append({"start": start, "end": end, "lines": lines, "held": held, "voice": voice,
                         "signal": signal, "tips": [] if held else _tips(lines, start, cuts[through], fps, amounts, signal)})
    return rows


def report(props: dict, folder: Path) -> Path:
    fps = props["fps"]
    rows = analyse(props)
    flagged = sum(bool(r["tips"]) for r in rows)
    cards = []
    for i, row in enumerate(rows, 1):
        a, b = row["start"], row["end"]
        title = "<br>".join(escape(s) for s in row["lines"]) or "Sin titular"
        if (signal := row["signal"]) is not None:
            title += f"<small>La cifra entra con la voz a los {signal/fps:.2f} s · Fotograma {signal}</small>"
        voice = escape(row["voice"]) or "No empieza ninguna palabra en este plano."
        tips = "".join(f"<li>{escape(t)}</li>" for t in row["tips"])
        state = " · Continúa el titular" if row["held"] else ""
        cards.append(f"""<article><h2>Plano {i:02} · {a/fps:.2f}–{b/fps:.2f} s · Fotograma {a}{state}</h2>
<div><section><small>Titular</small><strong>{title}</strong></section>
<section><small>Voz prevista</small><p>{voice}</p></section></div>
{f'<ul>{tips}</ul>' if tips else ''}</article>""")
    path = folder / "lectura.html"
    path.write_text("""<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lectura plano a plano</title>
<style>
body{max-width:920px;margin:auto;padding:20px;background:#11182a;color:#fff;font:17px/1.45 system-ui}
h1{line-height:1.15;font-size:clamp(28px,5vw,42px)}h2,small{font-size:15px;color:#c5f78e}
article{background:#1b2640;border-radius:12px;padding:18px;margin:14px 0;overflow-wrap:anywhere}
div{display:grid;grid-template-columns:1fr 1.25fr;gap:14px}
h2,p{margin:0 0 10px}p,aside{color:#ced9f3}strong{font-size:21px;line-height:1.16}
small{display:block;color:#aabfef;margin-bottom:6px}ul{color:#ffdc81;padding-left:22px;margin-bottom:0}
@media(max-width:600px){div{grid-template-columns:1fr}body{padding:12px}}
</style><main><h1>Lectura plano a plano</h1>
""" + f"<p>{len(rows)} planos · {flagged} con sugerencias · {escape(str(fps))} FPS</p>" + """
<aside>Los tiempos de la vista muda son estimaciones. Cada palabra figura donde empieza.
Revisa los titulares de más de cuatro palabras o veinte caracteres por segundo y las cifras que
adelantan la voz 0,60 s o más en la misma escena. Son pistas para editar, sin efecto en la aprobación.</aside>
""" + "".join(cards) + "</main></html>", encoding="utf-8")
    return path
