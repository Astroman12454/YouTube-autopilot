"""Puerta visual BLOQUEANTE (auditoría ORYNAX del 19/11/2026).

La auditoría independiente rechazó 9 de 10 vídeos con `ready_for_publish=true`: ffprobe solo comprobaba resolución,
duración, códec y audio. Los defectos reales eran otros: tarjetas negras "CASE FILE" en lugar de ilustraciones,
textos cortados ("The FBI joi", "securi"), fotos vacías, estilos ajenos a la marca y escenas sin los objetos clave.

Este módulo añade dos controles que deben pasar para que el motor marque un vídeo como apto:

1. `lint_storyboard(sb)` — antes de gastar cupo: estructura narrativa y visual del guion.
2. `frame_qa(video, ...)` — después del montaje: analiza fotogramas reales (4 por segundo) y detecta planos vacíos.

Aunque ambos pasen, el vídeo NO queda aprobado: sigue necesitando la revisión independiente con SHA fijado
(publisher/approvals/). Esta puerta solo impide que lleguen a revisión vídeos con defectos detectables por máquina.
"""
from __future__ import annotations

import re
import subprocess
from pathlib import Path

BOARD_SHOTS = {"evidence_board", "title_card", "document", "calendar", "map", "timeline"}
# palabras de rótulo que pueden aparecer en un board sin estar en la narración
BOARD_WORDS = {"case", "file", "files", "source", "sources", "date", "evidence", "illustrative", "summary", "status", "result",
               "sample", "item", "items", "total", "official", "record", "records", "the", "a", "an", "of", "and", "to", "in",
               "on", "at", "by", "for", "from", "with", "no", "not", "yes", "unsolved", "solved", "closed", "convicted",
               "sentenced", "open", "missing", "found", "verdict", "charges", "charge", "years", "year", "days", "minutes",
               "it", "is", "was", "he", "she", "we", "they", "him", "her", "his", "its", "us", "me", "so", "up", "out", "all",
               "one", "two", "three", "who", "what", "why", "how", "where", "away", "down", "off", "over", "home", "back"}
GENERIC_OPENERS = ("this is the story", "once upon", "in the year", "let me tell", "have you ever heard", "welcome")
CLICHES = ("changed everything", "you won't believe", "shocking truth")


def _words(text: str) -> list[str]:
    return re.findall(r"[A-Za-zÀ-ÿ']+", text or "")


def episode_vocabulary(sb: dict) -> set[str]:
    parts = [(sb.get("narration") or {}).get("full_text", ""), (sb.get("case") or {}).get("title", ""),
             (sb.get("style") or {}).get("hook_text") or ""]
    parts += [s.get("text", "") for s in (sb.get("narration") or {}).get("segments", [])]
    parts += [c.get("text", "") for c in sb.get("claims", [])]
    vocab = {w.lower() for p in parts for w in _words(p)}
    return vocab | BOARD_WORDS


def board_strings(scene: dict) -> list[str]:
    b = scene.get("board") or {}
    out = [b.get("title"), b.get("text"), b.get("stamp")]
    out += list(b.get("lines") or [])
    out += [i.get("text") for i in b.get("items") or [] if isinstance(i, dict)]
    out += [e.get("text") for e in b.get("events") or [] if isinstance(e, dict)]
    out += [p.get("label") for p in b.get("points") or [] if isinstance(p, dict)]
    out.append(scene.get("lower_third"))
    return [s for s in out if isinstance(s, str) and s.strip()]


def truncated_token(text: str, vocab: set[str]) -> str | None:
    """Detecta palabras cortadas a mitad ("securi", "joi", "Octob"): el último token no existe en el vocabulario del
    episodio pero es el prefijo de una palabra que sí existe. Un texto que acaba en puntuación se considera completo."""
    t = text.strip()
    if not t or t[-1] in ".!?)\"”’":
        return None
    if any(ch.isdigit() for ch in t.split()[-1]):
        return None          # termina en una cifra o fecha ("NOV. 27, 1934")
    toks = _words(t)
    if not toks:
        return None
    last = toks[-1].lower()
    if last in vocab or len(last) > 14:
        return None
    # una forma flexionada en el vocabulario ("frame" → "frames", "arrest" → "arrested") no es un recorte
    longer = [v for v in vocab if v.startswith(last) and v != last]
    ok = ("s", "es", "ed", "ing", "'s") + (("d", "r", "rs") if last.endswith("e") else ())
    if longer and not any(v[len(last):] in ok for v in longer):
        return toks[-1]
    return None


def _f(code: str, severity: str, detail: str, scene_id: str | None = None) -> dict:
    return {"code": code, "severity": severity, "scene_id": scene_id, "detail": detail}


def lint_storyboard(sb: dict) -> list[dict]:
    """Devuelve hallazgos {code, severity: blocking|warning, scene_id, detail}."""
    out: list[dict] = []
    scenes = sb.get("scenes") or []
    if not scenes:
        return [_f("V00", "blocking", "storyboard sin escenas")]
    vocab = episode_vocabulary(sb)
    style = sb.get("style") or {}
    shots = [s.get("shot_type", "reconstruction_3d") for s in scenes]

    # V01: la calidad narrativa manda sobre una estética única de canal.
    # No bloquear ilustraciones IA ni subestilos 2D: el QA debe juzgar el resultado visual.
    # Un render 3D explícito se señala para revisión, sin confundir estética con validez técnica.
    supported_2d = {"illustrated_2d", "ai_illustrated", "painted_2d", "noir_2d",
                    "graphic_novel_2d", "stylized_retro_2d", "pixelart_2d", "stickman_2d"}
    render_style = str(style.get("render_style") or "illustrated_2d").lower().strip()
    if render_style == "stylized_3d":
        out.append(_f("V01", "warning", "estilo 3D: revisar dirección visual; ORYNAX prioriza animación 2D"))
    elif render_style not in supported_2d:
        out.append(_f("V01", "blocking", f"render_style no implementado: {render_style}"))

    # gancho: titular específico + primera frase corta y concreta
    hook = (style.get("hook_text") or "").replace("*", "").strip()
    if not hook:
        out.append(_f("V02", "blocking", "falta style.hook_text: titular de 0–3 s específico del caso (no el título genérico)"))
    elif len(hook.split()) > 9:
        out.append(_f("V02", "blocking", f"hook_text demasiado largo ({len(hook.split())} palabras; máx. 9)"))
    segs = (sb.get("narration") or {}).get("segments") or []
    if segs:
        first = segs[0].get("text", "")
        if len(first.split()) > 16:
            out.append(_f("V03", "blocking", f"primera frase de {len(first.split())} palabras: el gancho debe caber en ~3 s (máx. 16)"))
        if first.lower().startswith(GENERIC_OPENERS):
            out.append(_f("V03", "blocking", "la primera frase empieza con una introducción genérica"))
    if shots[0] == "title_card":
        out.append(_f("V04", "blocking", "el primer plano es una tarjeta de texto: debe ser una imagen del caso", scenes[0].get("scene_id")))
    full = ((sb.get("narration") or {}).get("full_text") or "").lower()
    for c in CLICHES:
        if c in full:
            out.append(_f("V05", "warning", f"muletilla '{c}' en la narración"))

    # mezcla de planos: la mayoría deben ser escenas ilustradas, no tarjetas
    recon = sum(1 for s in shots if s == "reconstruction_3d")
    if recon / len(shots) < 0.5:
        out.append(_f("V06", "blocking", f"solo {recon}/{len(shots)} escenas ilustradas; mínimo 50 % (el resto, tarjetas)"))
    run = 0
    for s, sc in zip(shots, scenes):
        run = run + 1 if s in BOARD_SHOTS else 0
        if run > 2:
            out.append(_f("V07", "blocking", "más de 2 tarjetas seguidas sin escena ilustrada", sc.get("scene_id")))
            break
    if shots.count("title_card") > 1 or ("title_card" in shots and shots.index("title_card") != len(shots) - 1):
        out.append(_f("V08", "blocking", "title_card solo se admite como cierre (una vez, al final)"))

    for sc in scenes:
        sid = sc.get("scene_id")
        shot = sc.get("shot_type", "reconstruction_3d")
        b = sc.get("board") or {}
        if shot in BOARD_SHOTS:
            empty = ((shot == "map" and not b.get("points")) or (shot == "timeline" and not b.get("events"))
                     or (shot == "document" and not b.get("lines")) or (shot == "evidence_board" and not b.get("items"))
                     or (shot == "calendar" and not b.get("date")) or (shot == "title_card" and not (b.get("text") or b.get("title"))))
            # v2 carries sourced proof nodes rather than legacy board.items.
            # Its complete claim/source structure is independently verified
            # by compile_render_payload at the start of generator.run.
            if empty and not sc.get("narrative_evidence"):
                out.append(_f("V09", "blocking", f"plano '{shot}' sin datos (antes acababa en tarjeta negra)", sid))
            for it in b.get("items") or []:
                if isinstance(it, dict) and it.get("type") == "photo_placeholder":
                    from_text = it.get("text", "")
                    if not re.search(r"bottle|capsule|cash|money|ransom|frame|art|ladder|raft|radio|camera|film|record|car|badge|"
                                     r"court|verdict|sentence|jail|prison|cell|computer|code|box|document|ledger|file|theater|head|suit",
                                     from_text, re.I):
                        out.append(_f("V10", "warning", f"foto ilustrativa sin objeto reconocible: '{from_text}'", sid))
        for text in board_strings(sc):
            cut = truncated_token(text, vocab)
            if cut:
                out.append(_f("V11", "blocking", f"texto cortado en pantalla: «{text}» (termina en '{cut}')", sid))
            if shot == "document" and text in (b.get("lines") or []) and len(text) > 26:
                out.append(_f("V12", "warning", f"línea de documento de {len(text)} caracteres: la letra bajará de tamaño («{text}»)", sid))
            if len(text) > 90:
                out.append(_f("V12", "warning", f"texto en pantalla largo ({len(text)} caracteres): «{text[:40]}…»", sid))
        st = sc.get("staging") or {}
        spec_items = [i for i in (st.get("spec") or {}).get("items", []) if isinstance(i, dict)]
        if spec_items:
            from .scene_director import FLOOR_TYPES, TOP_TYPES, WALL_TYPES
            for i in spec_items:
                t, layer = i.get("type"), i.get("layer")
                if t not in set(FLOOR_TYPES) | set(TOP_TYPES) | set(WALL_TYPES):
                    out.append(_f("V14", "blocking", f"pieza '{t}' no existe en el compositor (no se dibujaría)", sid))
                elif (t in WALL_TYPES) != (layer == "wall"):
                    out.append(_f("V14", "blocking", f"pieza '{t}' en capa '{layer}': no se dibujaría", sid))
        req = st.get("required_props") or []
        if req:
            have = {i.get("type") for i in (st.get("spec") or {}).get("items", []) if isinstance(i, dict)} | set(st.get("props") or [])
            miss = [p for p in req if p not in have]
            if miss:
                out.append(_f("V13", "blocking", f"faltan objetos clave del caso: {', '.join(miss)}", sid))
    return out


def blocking(findings: list[dict]) -> list[dict]:
    return [f for f in findings if f["severity"] == "blocking"]


# ------------------------------------------------------------------ fotogramas reales
SAMPLE_FPS = 4
W, H = 108, 192


def _frames(video: Path):
    import numpy as np
    proc = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"fps={SAMPLE_FPS},scale={W}:{H},format=gray",
                           "-f", "rawvideo", "-"], capture_output=True, timeout=900)
    buf = np.frombuffer(proc.stdout, dtype=np.uint8)
    n = buf.size // (W * H)
    return buf[: n * W * H].reshape(n, H, W).astype("int16")


def frame_stats(fr) -> dict:
    import numpy as np
    dark = float((fr < 28).mean())
    edges = float(((np.abs(np.diff(fr, axis=1)) > 18).mean() + (np.abs(np.diff(fr, axis=0)) > 18).mean()) / 2)
    return {"dark": round(dark, 3), "std": round(float(fr.std()), 1), "edges": round(edges, 4), "mean": round(float(fr.mean()), 1)}


def is_empty(st: dict) -> bool:
    """Plano vacío: casi todo negro y casi sin dibujo, o sin estructura (fondo liso con poco o ningún dibujo)."""
    # un panel oscuro con mucho texto (bordes ≥3 %) se lee; uno oscuro con 2–3 palabras ("CASE FILE 04") no
    return (st["dark"] > 0.80 and st["edges"] < 0.03) or st["std"] < 10 or st["edges"] < 0.010


def frame_qa(video: Path, scene_starts: dict | None = None, hook_s: float = 2.0) -> dict:
    """Analiza 4 fotogramas/s. Bloquea si: hay ≥1 s seguido de planos vacíos, alguno en el gancho (0–2 s),
    o más del 5 % del vídeo está vacío. Devuelve {passed, blocking, stats}."""
    frames = _frames(Path(video))
    stats = [frame_stats(f) for f in frames]
    empty = [is_empty(s) for s in stats]
    blocking_: list[dict] = []
    t_of = lambda i: round(i / SAMPLE_FPS, 2)  # noqa: E731
    run, start = 0, 0
    runs = []
    for i, e in enumerate(empty + [False]):
        if e:
            if run == 0:
                start = i
            run += 1
        elif run:
            runs.append((start, run))
            run = 0
    for s, n in runs:
        if n / SAMPLE_FPS >= 1.0:
            blocking_.append({"code": "F01", "detail": f"{n / SAMPLE_FPS:.2f}s seguidos de plano vacío desde {t_of(s)}s",
                              "scene_id": _scene_at(t_of(s), scene_starts)})
    hook_bad = [i for i, e in enumerate(empty) if e and t_of(i) < hook_s]
    if hook_bad:
        blocking_.append({"code": "F02", "detail": f"plano vacío en el gancho ({t_of(hook_bad[0])}s)", "scene_id": _scene_at(0, scene_starts)})
    share = sum(empty) / max(1, len(empty))
    if share > 0.05:
        blocking_.append({"code": "F03", "detail": f"{share:.0%} de fotogramas vacíos (máx. 5 %)", "scene_id": None})
    per_scene = {}
    if scene_starts:
        for sid, t0 in scene_starts.items():
            idx = [i for i in range(len(stats)) if _scene_at(t_of(i), scene_starts) == sid]
            if idx:
                per_scene[sid] = {"empty_frames": sum(empty[i] for i in idx), "frames": len(idx),
                                  "min_edges": min(stats[i]["edges"] for i in idx)}
    return {"passed": not blocking_, "blocking": blocking_, "frames_analyzed": len(stats),
            "empty_share": round(share, 4), "per_scene": per_scene,
            "method": f"{SAMPLE_FPS} fps, {W}x{H} gris; vacío = >80 % negro con bordes <3 %, desviación <10 o bordes <1 %"}


def _scene_at(t: float, starts: dict | None) -> str | None:
    if not starts:
        return None
    cur = None
    for sid, t0 in sorted(starts.items(), key=lambda kv: kv[1]):
        if t >= t0 - 1e-6:
            cur = sid
    return cur


def contact_sheet(video: Path, out: Path, n: int = 12) -> Path | None:
    """Hoja de contactos (n fotogramas equiespaciados, 4 columnas) para la revisión humana/independiente."""
    try:
        from .quality_check import probe
        dur = float(probe(Path(video))["format"]["duration"])
        step = max(dur / n, 0.5)
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vf",
                        f"fps=1/{step:.3f},scale=270:480,tile=4x{(n + 3) // 4}:padding=6:color=black", "-frames:v", "1",
                        "-q:v", "3", str(out)], check=True, timeout=600)
        return out
    except Exception:  # noqa: BLE001 — la hoja es una ayuda, no debe tumbar el render
        return None
