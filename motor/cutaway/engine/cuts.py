"""Lupa de montaje local. Examina dos fotogramas contiguos sin pedir voz ni un vídeo completo."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from . import lookbook


def points(props: dict) -> dict[int, str]:
    """Plano inicial, barridos, cambios de lugar y cifras. Un máximo de doce fotos."""
    fps, total = props["fps"], props["total_frames"]
    picks: dict[int, str] = {}
    seen = set()
    more = {}
    previous = None
    for scene in props["scenes"]:
        v = scene["visual"]
        bg = v.get("bg")
        if v.get("kind") != "info" or not str(bg).startswith("toon_"):
            previous = None
            continue
        beats = v["beats"]
        places = []
        for beat in beats:
            bg = beat.get("bg") or bg
            places.append(bg)
        shots = v.get("shots") or [{"at": b.get("at", 0), "beat": i} for i, b in enumerate(beats)]
        for shot in shots:
            k = shot["beat"]
            b, place = beats[k], places[k]
            pos = scene["start"] + round(shot["at"] * fps)
            if previous is not None and 0 < pos < total:
                if shot.get("extra"):
                    kind = "Cambio de ángulo"
                elif b.get("insert"):
                    kind = "Detalle"
                elif b.get("cam") == "whip":
                    kind = "Barrido"
                elif previous != place:
                    kind = "Cambio de lugar"
                else:
                    kind = "Corte"
                # Dar prioridad a un ejemplo de cada tipo. Completar en orden cronológico.
                (more if kind in seen else picks)[pos] = kind
                seen.add(kind)
            previous = place
            if not shot.get("extra") and "hiFrame" in b and "clay_depth" in props.get("upgrades", []):
                cue = scene["start"] + b["hiFrame"]
                if pos < cue < min(total, scene["start"] + scene["frames"]):
                    (more if "Cifra" in seen else picks)[cue] = "Cifra"
                    seen.add("Cifra")
    result = list(picks.items()) + list(more.items())
    if not result:
        raise ValueError("hacen falta al menos dos planos 3D o una cifra sincronizada")
    return dict(sorted(result[:6]))


def report(props: dict, out: Path) -> Path:
    plan = points(props)
    frames = sorted({n for f in plan for n in (f-1, f)})
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        spec = folder / "props.json"
        spec.write_text(json.dumps(props), encoding="utf-8")
        subprocess.run(["node", "tools/stills.mjs", str(spec), tmp, ",".join(map(str, frames))],
                       cwd=lookbook.RENDER, check=True, timeout=900)
        def image(n):
            return (folder / f"f{n:05}.jpg").read_bytes()
        pairs = [(f"{kind} · {pos-1} → {pos} · {pos / props['fps']:.2f} s",
                  image(pos-1), image(pos)) for pos, kind in plan.items()]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(lookbook.inspect_pairs(pairs, ("Fotograma anterior", "Fotograma de entrada"),
                                          transitions=True), encoding="utf-8")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("props", type=Path, help="props.json de una vista previa o una toma existente")
    ap.add_argument("--out", type=Path, help="archivo HTML de salida")
    a = ap.parse_args(argv)
    out = a.out or a.props.with_name("cortes.html")
    if out.suffix.lower() != ".html" or out.resolve() == a.props.resolve():
        ap.error("elige otro archivo con extensión .html")
    try:
        print(report(json.loads(a.props.read_text(encoding="utf-8")), out))
    except (ValueError, KeyError, IndexError) as exc:
        ap.error(f"revisa las propiedades del montaje. {exc}")


if __name__ == "__main__":
    main()
