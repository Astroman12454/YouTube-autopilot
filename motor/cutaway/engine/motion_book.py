"""Compara dos aperturas cortas con el mismo audio local, sin generar una voz nueva.

python -m cutaway.engine.motion_book --take out/montaje --out apertura.html
python -m cutaway.engine.motion_book props.json mezcla.wav --last 68 --out apertura.html
"""
from __future__ import annotations

import argparse
import base64
import html
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from . import clip, lookbook, qa
from .validate import SPEC


def source_take(folder: Path) -> tuple[Path, Path, int]:
    """Localiza una toma de run.produce y devuelve el último fotograma incluido en la muestra."""
    spec, audio = folder / "props.json", folder / "final.mp4"
    if not spec.is_file() or not audio.is_file():
        raise ValueError("elige una carpeta de montaje con props.json y final.mp4 de la misma toma")
    try:
        props = json.loads(spec.read_text(encoding="utf-8"))
        total, levels = props["total_frames"], props.get("voiceLevel")
        # timeline.build guarda tiempos absolutos, incluso al cambiar de escena.
        words = [w for scene in props["scenes"] for w in scene["words"]]
        if props["fps"] != 30 or type(total) is not int or total <= 30:
            raise ValueError("el montaje debe durar más de un segundo a 30 FPS")
        if (not isinstance(levels, list) or len(levels) != total or not any(levels[:120])
                or not all(isinstance(v, (float, int)) and 0 <= v <= 1 for v in levels[:121])):
            raise ValueError("usa un montaje con voz del motor actualizado que incluya voiceLevel en props.json")
        if (not words or any(type(w["s"]) is not int or type(w["e"]) is not int
                             or not 0 <= w["s"] < w["e"] <= total for w in words)
                or any(a["s"] > b["s"] for a, b in zip(words, words[1:]))):
            raise ValueError("faltan tiempos válidos de las palabras del montaje")
    except (KeyError, TypeError, json.JSONDecodeError) as exc:
        raise ValueError("props.json no contiene los datos de una toma del motor") from exc

    # La mezcla incluye música. Buscamos el centro de un silencio en la voz limpia,
    # rodeado por un fotograma tranquilo a cada lado y fuera de TODAS las palabras.
    end = 0
    fallback = None
    for word, following in zip(words, words[1:]):
        end = max(end, word["e"])
        if end >= 119:
            break
        candidates = range(max(29, end + 1), min(120, following["s"] - 1))
        if not candidates or not any(levels[:end]):
            continue
        middle = (candidates.start + candidates.stop - 1) / 2
        last = min(candidates, key=lambda f: (max(levels[f-1:f+2]), abs(f - middle)))
        if max(levels[last-1:last+2]) > 0.16:
            continue
        if str(word.get("w", "")).rstrip("\"'”’)]").endswith((".", "!", "?", "…")):
            return spec, audio, last
        if fallback is None:
            fallback = last
    if fallback is None:
        raise ValueError("sin pausa segura entre palabras en los primeros cuatro segundos, elige otra toma")
    return spec, audio, fallback


def check_inputs(props: dict, audio: Path, last: int, upgrade: str) -> None:
    fps = props["fps"]
    if fps != 30 or not 29 <= last < min(4 * fps, props["total_frames"] - 1):
        raise ValueError("elige entre uno y cuatro segundos de una toma de 30 FPS, sin incluir el episodio entero")
    lookbook.frames_for(props, None)
    if not clip.words_in(props, 0, last):
        raise ValueError("se necesitan tiempos de voz en la apertura")
    if len(props.get("voiceLevel") or []) <= last or not any(props["voiceLevel"][:last+1]):
        raise ValueError("falta la energía de la voz limpia para sincronizar la boca")
    if not audio.is_file() or qa.duration(audio) + .001 < (last + 1) / fps:
        raise ValueError("la pista local debe cubrir toda la apertura desde el instante cero")
    flags = set(props.get("upgrades") or []) - {upgrade}
    if upgrade in {"hook_freeze", "hook_30", "smooth_30"} and flags & {"hook_freeze", "hook_30", "smooth_30"}:
        raise ValueError("elige una sola opción de movimiento en cada comparación")


def opening_profiles(props: dict) -> list[dict]:
    """La iluminación solo cambia de A a B. C y D son alternativas independientes a B."""
    controlled = {"smooth_30", "hook_30", "hook_freeze", "clay_depth"}
    shared = [u for u in props.get("upgrades") or [] if u not in controlled]
    return [{**props, "upgrades": shared + changes} for changes in (
        [], ["clay_depth"], ["clay_depth", "hook_30"], ["clay_depth", "hook_freeze"]
    )]


def viewer(label: str, a: bytes, b: bytes, *options: bytes) -> str:
    """Un único reproductor impide que se solapen las voces. El HTML viaja sin el guion."""
    labels = ["Base", label]
    help_text = "Compara el primer gesto, el fondo y la lectura del titular."
    if options:
        if len(options) != 2:
            raise ValueError("el visor admite dos o cuatro aperturas")
        labels = ["Base", "Luz y materiales", "Luz y 30 FPS iniciales", "Luz y pausa de 0,4 s"]
        help_text = "Compara A con B para valorar la luz. Después compara B con C y D para valorar el gesto y el movimiento."
    buttons = "\n".join(
        f'<button data-index="{i}" aria-pressed="{str(i == 0).lower()}">{letter} · {html.escape(name)}</button>'
        for i, (letter, name) in enumerate(zip("ABCD", labels))
    )
    return """<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aperturas con la misma voz</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;width:min(94%,820px);color:#fff;background:#11182a;font:16px/1.5 system-ui}
main{min-height:100vh;display:flex;align-items:center;gap:4vw}video{width:min(44vw,42vh);border-radius:16px;aspect-ratio:9/16;background:#050812}
h1{font-size:clamp(23px,3vw,40px);line-height:1.08;margin:10px 0}p{color:#c1cde3}
button{font:inherit;padding:10px 12px;color:inherit;background:#253050;border:1px solid #495269;border-radius:10px;cursor:pointer;margin:4px 0}
button[aria-pressed=true]{color:#11182a;background:#c5f78e}
@media(max-width:640px){main{flex-direction:column;padding:14px 0;gap:8px}video{width:min(88vw,30vh)}}
</style><main><video controls playsinline preload="auto" aria-label="Fragmento con voz"></video>
<section><strong>COMPARACIÓN LOCAL</strong><h1>Un cambio, la misma voz</h1>
<p>""" + help_text + """ Pausa y activa «Mismo instante» para alternar sin perder el encuadre.</p>
""" + buttons + """
<br><button id="lock" aria-pressed="false">Mismo instante</button>
<button id="slow" aria-pressed="false">Velocidad ½</button>
<p role="status"></p></section></main>
<script>
const files=""" + json.dumps(["data:video/mp4;base64," + base64.b64encode(x).decode("ascii") for x in (a,b,*options)]) + """;
const player=document.querySelector('video'), modes=document.querySelectorAll('[data-index]'), speed=document.querySelector('#slow');
const lock=document.querySelector('#lock');
let rate=1, locked=false;
lock.onclick=()=>{locked=!locked;lock.setAttribute('aria-pressed',String(locked))};
function select(i,play){
  const when=locked ? player.currentTime : 0, paused=player.paused;
  player.pause();
  player.onloadedmetadata=()=>{if(when>0)player.currentTime=when};
  player.src=files[i];
  player.playbackRate=rate;
  modes.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  if(play && (!locked || !paused))player.play().catch(()=>{document.querySelector('[role=status]').textContent='Pulsa el botón de reproducción del vídeo.'});
}
modes.forEach((b,i)=>b.onclick=()=>select(i,true));
speed.onclick=()=>{rate=(rate===1 ? .5 : 1);player.playbackRate=rate;speed.setAttribute('aria-pressed',String(rate===.5))};
select(0,false);
</script></html>"""


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("props", type=Path, nargs="?")
    ap.add_argument("audio", type=Path, nargs="?")
    ap.add_argument("--last", type=int, help="último fotograma incluido, de 29 a 119")
    ap.add_argument("--take", type=Path, help="carpeta de montaje con props.json y final.mp4 para corte automático")
    ap.add_argument("--out", type=Path, required=True)
    modes = ap.add_mutually_exclusive_group()
    modes.add_argument("--perfiles", action="store_true", help="cuatro fragmentos locales para comparar luz, fluidez y pausa")
    modes.add_argument("--upgrade", choices=[u for u in SPEC["upgrades"] if u != "cam_sfx"], default="clay_depth")
    args = ap.parse_args(argv)
    if args.take is not None:
        if args.props or args.audio or args.last is not None:
            ap.error("--take selecciona los archivos y el corte automáticamente, omite props, audio y --last")
        try:
            args.props, args.audio, args.last = source_take(args.take)
        except (ValueError, OSError) as exc:
            ap.error(str(exc))
    elif not args.props or not args.audio or args.last is None:
        ap.error("indica --take CARPETA o bien los dos archivos y --last")
    if args.out.suffix.lower() != ".html" or args.out.resolve() in (args.props.resolve(), args.audio.resolve()):
        ap.error("elige un archivo de salida .html independiente")
    props = json.loads(args.props.read_text(encoding="utf-8"))
    try:
        check_inputs(props, args.audio, args.last, args.upgrade)
    except ValueError as exc:
        ap.error(str(exc))
    clips = []
    with TemporaryDirectory() as tmp:
        spec = Path(tmp) / "props.json"
        variants = opening_profiles(props) if args.perfiles else lookbook.variants(props, args.upgrade)
        for i, variant in enumerate(variants):
            spec.write_text(json.dumps(variant), encoding="utf-8")
            output = Path(tmp) / f"{i}.mp4"
            code = clip.main([str(spec), str(args.audio.resolve()), str(output), "--frames", f"0-{args.last}"])
            if code:
                return code
            streams = qa._probe(output)["streams"]
            if not any(s["codec_type"] == "audio" for s in streams) or not any(
                s["codec_type"] == "video" and int(s.get("nb_frames", 0)) == args.last + 1 for s in streams
            ) or qa._black(output) or (qa._loudness(output) or -100) <= -70:
                raise ValueError("el fragmento está incompleto, en silencio o contiene imágenes negras")
            clips.append(output.read_bytes())
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(viewer(args.upgrade, *clips), encoding="utf-8")
    print(f"{len(clips)} aperturas de {args.last + 1} fotogramas en {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
