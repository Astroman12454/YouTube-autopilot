"""Compara el mismo plano con y sin una mejora visual. Todo en local y sin sintetizar voz.

python -m cutaway.engine.lookbook out/preview/episodio/props.json --frames 0,15,45 --out out/comparacion.html
"""
from __future__ import annotations

import argparse
import base64
import html
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from .run import RENDER
from .validate import SPEC


def frames_for(props: dict, requested: str | None) -> list[int]:
    """La portada más tres lugares distintos por defecto, o una selección exacta."""
    total = int(props["total_frames"])
    if requested is not None:
        picks = list(dict.fromkeys(int(f) for f in requested.split(",")))
    else:
        picks, places = [0], set()
        for scene in props["scenes"]:
            visual = scene["visual"]
            for beat in visual.get("beats", []):
                place = beat.get("bg", visual.get("bg", ""))
                if not place.startswith("toon_") or place in places:
                    continue
                places.add(place)
                frame = scene["start"] + round(props["fps"] * beat.get("at", 0))
                # Evitar el barrido inicial al comparar un decorado posterior.
                if frame > 0:
                    picks.append(min(frame + round(props["fps"] * .3), scene["start"] + scene["frames"] - 1))
                if len(places) == 4:
                    break
            if len(places) == 4:
                break
        if not places:
            raise ValueError("la comparación necesita un escenario toon_*")
    if not picks or len(picks) > 12 or min(picks) < 0 or max(picks) >= total:
        raise ValueError(f"elige entre 1 y 12 imágenes del intervalo 0–{total - 1}")
    return picks


def variants(props: dict, upgrade: str) -> tuple[dict, dict]:
    base = [u for u in props.get("upgrades") or [] if u != upgrade]
    return ({**props, "upgrades": base}, {**props, "upgrades": base + [upgrade]})


def direction_frames(props: dict, reviewed: list[int]) -> dict[int, str]:
    """Portada, medio segundo, fin del arranque y un plano ya revisado por cada lugar.

    La hoja de control recorre todos los cortes. La comparación se limita a doce pares.
    """
    fps, total = props["fps"], props["total_frames"]
    def place(f):
        for scene in props["scenes"]:
            pos = f - scene["start"]
            if not 0 <= pos < scene["frames"]:
                continue
            v = scene["visual"]
            bg = v.get("bg")
            for beat in v.get("beats", []):
                if beat.get("at", 0) * fps > pos + .001:
                    break
                bg = beat.get("bg") or bg
            return bg or ""
        return ""
    frames = {f: place(f) for f in (0, fps // 2, fps - 1) if f < total}
    if not frames[0].startswith("toon_"):
        raise ValueError("la dirección visual necesita una apertura de humor en un escenario toon_*")
    for f in reviewed:
        if len(frames) >= 12:
            break
        name = place(f)
        if name.startswith("toon_") and name not in frames.values():
            frames[f] = name
    return dict(sorted(frames.items()))


def direction(props: dict, reviewed: list[int], folder: Path) -> Path:
    """Usa solo los fotogramas de la revisión que acaba de superar la variante local."""
    plan = direction_frames(props, reviewed)
    saved = {f: (folder / f"f{f:05}.jpg").read_bytes() for f in plan if f in reviewed}
    report = comparison(props, "clay_depth", list(plan), reviewed_images=saved, labels=plan)
    dest = folder / "direccion.html"
    dest.write_text(report, encoding="utf-8")
    (folder / "direccion.json").write_text(json.dumps({
        "perfil": "clay_depth", "fps": props["fps"], "solo_local": True,
        "planos": [{"fotograma": f, "escenario": bg} for f, bg in plan.items()]
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    return dest


def comparison(props: dict, upgrade: str, frames: list[int], *,
               reviewed_images: dict[int, bytes] | None = None, labels: dict[int, str] | None = None) -> str:
    """Incluye solo los JPEG de comparación. No incorpora el guion ni las rutas del equipo."""
    pairs = []
    saved = reviewed_images or {}
    if saved and upgrade not in (props.get("upgrades") or []):
        raise ValueError("las capturas existentes no corresponden a la mejora")
    with TemporaryDirectory() as tmp:
        for i, data in enumerate(variants(props, upgrade)):
            folder = Path(tmp) / str(i)
            folder.mkdir()
            spec = folder / "props.json"
            spec.write_text(json.dumps(data), encoding="utf-8")
            missing = frames if i == 0 else [f for f in frames if f not in saved]
            if not missing:
                continue
            subprocess.run(["node", "tools/stills.mjs", str(spec), str(folder), ",".join(map(str, missing))],
                           cwd=RENDER, check=True, timeout=900)
        for f in frames:
            place = " · " + labels[f] if labels else ""
            pairs.append((f'Fotograma {f} · {f / props["fps"]:.2f} s{place}',
                          (Path(tmp) / "0" / f"f{f:05}.jpg").read_bytes(),
                          saved[f] if f in saved else (Path(tmp) / "1" / f"f{f:05}.jpg").read_bytes()))
    return inspect_pairs(pairs, ("Base", upgrade))


def inspect_pairs(pairs: list[tuple[str, bytes, bytes]], names: tuple[str, str], *,
                  transitions: bool = False) -> str:
    """Lupa sincronizada sobre las imágenes ya calculadas. Funciona sin conexión."""
    heading = "El corte, fotograma a fotograma" if transitions else "El mismo plano, dos acabados"
    hint = ("Izquierda, la última imagen antes del cambio. Derecha, la primera del nuevo plano o la cifra. "
            "Comprueba dónde mirabas, si se ve al protagonista y si el texto se puede leer al instante."
            if transitions else "Comprueba primero el gesto y el titular. Luego compara la luz, el fondo y el apoyo "
            "de los pies. Las dos columnas corresponden al mismo instante del guion.")
    cards = []
    for title, left, right in pairs:
        images = []
        for image, name in zip((left, right), names):
            caption = html.escape(name)
            data = base64.b64encode(image).decode("ascii")
            images.append(f'<figure><figcaption>{caption}</figcaption>'
                          f'<button type="button" aria-label="Ampliar ambas imágenes desde {caption}" '
                          f'aria-pressed="false"><img alt="{caption}" src="data:image/jpeg;base64,{data}">'
                          '</button></figure>')
        cards.append(f'<article><h2>{html.escape(title)}</h2><div>{"".join(images)}</div></article>')
    return """<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>""" + heading + """</title>
<style>body{margin:0 auto;padding:18px;max-width:1020px;background:#11182a;color:#fff;font:16px system-ui}
h1{font-size:clamp(23px,4vw,36px)}p{color:#c1cde3;line-height:1.55}h2{font-size:17px}
article{margin:2em 0;padding-top:.7em;border-top:1px solid #495269}
div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
figure{margin:0}figcaption{font-weight:bold;font-size:14px;color:#c5f78e;margin-bottom:8px}
button{display:block;width:100%;padding:0;border:0;border-radius:6px;overflow:hidden;cursor:zoom-in}
button:focus-visible{outline:3px solid #c5f78e;outline-offset:3px}
img{display:block;width:100%;height:auto;transform-origin:var(--x,50%) var(--y,50%)}
.zoom button{cursor:zoom-out}.zoom img{transform:scale(2.6)}</style>
<h1>""" + heading + """</h1>
<p>""" + hint + """
Estas capturas permiten revisar la imagen. La fluidez se compara en movimiento.</p><p><strong>Detalle a la vez en las dos imágenes.</strong> Toca los ojos, los pies o el objeto del chiste.
Toca otra vez para volver al encuadre. Con teclado, usa Intro para ampliar el centro y Escape para salir.</p>
""" + "".join(cards) + """
<script>
const cards = document.querySelectorAll('article');
function zoom(card, on, x = 50, y = 50) {
  card.style.setProperty('--x', x + '%');
  card.style.setProperty('--y', y + '%');
  card.classList.toggle('zoom', on);
  for (const button of card.querySelectorAll('button')) button.setAttribute('aria-pressed', String(on));
}
for (const card of cards) {
  for (const button of card.querySelectorAll('button')) button.addEventListener('click', event => {
    if (card.classList.contains('zoom')) return zoom(card, false);
    if (!event.detail) return zoom(card, true);
    const rect = button.getBoundingClientRect();
    zoom(card, true, (event.clientX - rect.left) * 100 / rect.width, (event.clientY - rect.top) * 100 / rect.height);
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') for (const card of cards) zoom(card, false);
});
</script></html>"""


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("props", type=Path)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--frames")
    ap.add_argument("--upgrade", choices=[u for u in SPEC["upgrades"] if u != "cam_sfx"], default="clay_depth")
    args = ap.parse_args(argv)
    if args.out.suffix.lower() != ".html" or args.out.resolve() == args.props.resolve():
        ap.error("elige un archivo de salida .html independiente")
    props = json.loads(args.props.read_text(encoding="utf-8"))
    try:
        frames = frames_for(props, args.frames)
    except ValueError as exc:
        ap.error(str(exc))
    report = comparison(props, args.upgrade, frames)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(report, encoding="utf-8")
    print(f"{len(frames)} pares de imágenes en {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
