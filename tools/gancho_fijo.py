#!/usr/bin/env python3
"""Gancho fijo arriba para ORYNAX (prueba A/B decidida por Claude, 5-12-2026).

Añade a un subtitulos.ass un titular arriba, visible desde el fotograma 0 hasta el final: línea blanca + línea roja opcional.
Es idempotente (sustituye el gancho anterior si ya existe). Uso:
    python3 tools/gancho_fijo.py produccion/<slug>/subtitulos.ass "BOTH LIFTS OPEN" --hi "BY THEMSELVES" --end 0:00:47.50
Para la prueba A/B: alternar episodios con y sin gancho y registrar "hookHeader": true/false en publicacion.json.
"""
import argparse
import re
from pathlib import Path

STYLE = ("Style: Gancho,DejaVu Sans,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,6,2,8,70,70,236,1")
MAX_CHARS = 24


def add_hook(ass: str, text: str, hi: str | None, end: str) -> str:
    for t in (text, hi or ""):
        if len(t) > MAX_CHARS:
            raise ValueError(f"«{t}» pasa de {MAX_CHARS} caracteres")
        if t.rstrip().endswith("?"):
            raise ValueError("el gancho no puede ser una pregunta")
    if not re.fullmatch(r"\d:\d\d:\d\d\.\d\d", end):
        raise ValueError("--end con formato H:MM:SS.cc")
    lines = [l for l in ass.splitlines() if not l.startswith("Style: Gancho") and ",Gancho," not in l]
    out, styled = [], False
    for l in lines:
        out.append(l)
        if l.startswith("Format:") and not styled and any(x.startswith("[V4+ Styles]") for x in out):
            out.append(STYLE)
            styled = True
    if not styled:
        raise ValueError("el .ass no tiene sección [V4+ Styles]")
    body = text.upper() + (r"\N{\c&H3B3BFF&}" + hi.upper() if hi else "")
    out.append(f"Dialogue: 2,0:00:00.00,{end},Gancho,,0,0,0,,{body}")
    return "\n".join(out) + "\n"


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("ass")
    a.add_argument("text")
    a.add_argument("--hi")
    a.add_argument("--end", required=True)
    args = a.parse_args()
    p = Path(args.ass)
    p.write_text(add_hook(p.read_text(), args.text, args.hi, args.end))
    print(f"Gancho fijo añadido a {p}")


if __name__ == "__main__":
    main()
