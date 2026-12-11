"""Prueba barata de la alineación forzada con una voz ya generada (sin render).

python -m cutaway.engine.align_check episodes/<id>.json voice_tight.wav
"""
import json
import sys

from .force_align import align
from .run import narration_text
from .validate import words


def main() -> None:
    ep = json.load(open(sys.argv[1]))
    ws = words(narration_text(ep))
    out, match = align(ws, sys.argv[2])
    print(f"palabras {len(ws)}  encontradas {match:.1%}")
    for s, e, w in out[:12] + out[-6:]:
        print(f"{s:7.2f} {e:7.2f}  {w}")


if __name__ == "__main__":
    main()
