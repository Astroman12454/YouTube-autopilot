#!/usr/bin/env python3
"""Mezcla a tres bandas de los archivos de estado JSON (`episodes/_testlane.json`, `_produced.json`, `_performance.json`).

19-12-2026: la prueba de las 14:00 perdió su ronda porque dos flujos tocaron `_testlane.json` a la vez: git lo mezcla por líneas,
dio conflicto y los 5 reintentos fallaron. Aquí se mezcla por ESTRUCTURA: cada clave, y cada registro con `id`, por separado.

Uso como «merge driver» de git (lo configura `scripts/dev/git_save.sh`):  json_merge.py %O %A %B   → deja el resultado en %A.
  %O = antepasado común · %A = lo que ya hay en main · %B = el cambio que se está poniendo encima (gana en un empate real).
Sale con 1 (git lo trata como conflicto) si algún archivo no es JSON válido: nunca se guarda un estado roto.
"""
import json
import sys

MISSING = object()


def _by_id(lst):
    return isinstance(lst, list) and bool(lst) and all(isinstance(x, dict) and isinstance(x.get("id"), str) for x in lst)


def merge(o, a, b):
    if a == b or b == o:
        return a
    if a == o:
        return b
    if isinstance(a, dict) and isinstance(b, dict):
        o = o if isinstance(o, dict) else {}
        out = {}
        for k in list(a) + [k for k in b if k not in a]:
            v = merge(o.get(k, MISSING), a.get(k, MISSING), b.get(k, MISSING))
            if v is not MISSING:
                out[k] = v
        return out
    if isinstance(a, list) and isinstance(b, list):
        o = o if isinstance(o, list) else []
        if (_by_id(a) or not a) and (_by_id(b) or not b) and (_by_id(o) or not o):   # registros con id: cada uno por separado
            oi, ai, bi = ({x["id"]: x for x in lst} for lst in (o, a, b))
            out = []
            for i in list(ai) + [i for i in bi if i not in ai]:
                v = merge(oi.get(i, MISSING), ai.get(i, MISSING), bi.get(i, MISSING))
                if v is not MISSING:
                    out.append(v)
            return out
        gone = [x for x in o if x not in a or x not in b]   # diarios y listas sueltas: lo que añade cada lado, sin duplicar
        return [x for x in a if x not in gone] + [x for x in b if x not in a and x not in gone]
    return b   # empate real (los dos cambiaron el mismo valor): gana el cambio que se está guardando


def _indent(text: str):
    for line in text.splitlines()[1:2]:
        return (len(line) - len(line.lstrip(" "))) or None
    return None


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__)
        return 2
    try:
        texts = [open(p, encoding="utf-8").read() for p in argv]
        o, a, b = (json.loads(t) if t.strip() else MISSING for t in texts)
    except (OSError, ValueError) as e:
        print(f"json_merge: {e}", file=sys.stderr)
        return 1
    out = merge(o, a, b)
    if out is MISSING:
        return 1
    with open(argv[1], "w", encoding="utf-8") as f:
        f.write(json.dumps(out, indent=_indent(texts[1]) or _indent(texts[2]), ensure_ascii=False) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
