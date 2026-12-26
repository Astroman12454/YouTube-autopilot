"""Vista previa barata de un episodio, sin voz ni render completo: hoja anotada (un fotograma por titular) y revisión automática.

Uso: python -m cutaway.engine.preview episodes/<id>.json [--out out/preview/<id>]
Sirve para revisar composición (personajes en el suelo, cámara, rótulos) antes de gastar minutos de Actions.
"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

from . import timeline
from .run import RENDER, ROOT, narration_text, narrator, secondary, town
from .validate import SPEC, action_open, hook_header, opening_ready, auto_face, hook_upgrades, load_and_validate, words


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--out", default=None)
    ap.add_argument("--motion", action="store_true", help="además, render de baja resolución y control de movimiento")
    style = ap.add_mutually_exclusive_group()
    style.add_argument("--direccion", action="store_true",
                       help="revisa la lectura por plano y compara el acabado 3D de la apertura y los lugares con la base")
    style.add_argument("--upgrade", choices=SPEC["upgrades"], action="append",
                    help="solo vista local de humor, sustituye las mejoras sin modificar el episodio. Se puede repetir")
    a = ap.parse_args(argv)
    ep = load_and_validate(Path(a.episode))
    if a.direccion:
        if ep.get("format") != "humor":
            ap.error("--direccion solo está disponible en humor 3D")
        ep["upgrades"] = list(dict.fromkeys([*(ep.get("upgrades") or []), "clay_depth"]))
    if a.upgrade:
        if ep.get("format") != "humor":
            ap.error("--upgrade solo está disponible en humor")
        ep["upgrades"] = a.upgrade
    out = (Path(a.out) if a.out else ROOT / "out" / "preview" / Path(a.episode).stem).resolve()
    if a.direccion:
        out = out / "direccion"
    out.mkdir(parents=True, exist_ok=True)
    ws = words(narration_text(ep))
    from . import photos
    photos.fetch(ep)   # en local normalmente no hay red: marco de muestra
    ep.setdefault("_id", Path(a.episode).stem)
    tl = timeline.build(ep, timeline.spoken(ep, ws) if ep.get("format") == "humor" else timeline.proportional(ws, len(ws) / 3.0), 30)
    props = {"fps": 30, "width": 1080, "height": 1920, "total_frames": tl["total_frames"], "captions": ep.get("captions", True) and ep.get("captions_style") != "none", "captionsStyle": ep.get("captions_style", "chunk"), "captionsPosition": ep.get("captions_position", "bottom"), "loop": bool(ep.get("loop")), "frame": ep.get("frame"),
             "title": {"text": ep["title"], "part": ep.get("part") if (ep.get("parts") or 1) > 1 else None} if ep.get("title_card", ep.get("style") not in ("infographic", "investigation")) else None, "characters": {c["id"]: c for c in ep["characters"]}, "motionBlur": ep.get("motion_blur", True), "scenes": tl["scenes"], "header": ep.get("header"), "hookHeader": hook_header(ep), "countdown": ep.get("format") == "humor", "narrator": narrator(), "town": town(ep), "secondary": secondary().get("character"), "upgrades": hook_upgrades(ep), "hookAction": action_open(ep), "hookReady": opening_ready(ep), "autoFace": auto_face(ep), "teaser": tl.get("teaser")}
    (out / "props.json").write_text(json.dumps(props), encoding="utf-8")
    from . import review   # hoja anotada (un fotograma por titular con la frase que suena) + comprobaciones automáticas
    rep = review.run(ep, tl, out / "props.json", out, RENDER)
    print(out / "sheet.jpg")
    for e in rep["errors"]:
        print("ERROR  ", e)
    for w in rep["warnings"]:
        print("AVISO  ", w)
    print(f"Revisión: {rep['frames']} fotogramas · {len(rep['errors'])} errores · {len(rep['warnings'])} avisos (revisa sheet.jpg: imagen y frase deben cuadrar)")
    if rep["errors"]:
        return 1
    if a.direccion:
        from . import lookbook, reading
        reviewed = [f for f, _, _ in review.frames_for(tl)]
        try:
            print(lookbook.direction(props, reviewed, out))
            print(reading.report(props, out))
        except ValueError as exc:
            ap.error(str(exc))
    if a.motion:   # vídeo de 270x480 (rápido) y control de movimiento con los umbrales de los Shorts virales
        cmd = ["npx", "remotion", "render", "src/index.ts", "Episode", str(out / "proxy.mp4"), f"--props={out / 'props.json'}", "--scale=0.25", "--log=error"]
        import os
        from .run import needs_webgl
        if needs_webgl(out / "props.json"):
            cmd.append("--gl=swangle")
        if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
            cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
        subprocess.run(cmd, cwd=RENDER, check=True, timeout=3600)
        from . import motion_qa
        return motion_qa.main([str(out / "proxy.mp4"), ep.get("style", "cutaway")])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
