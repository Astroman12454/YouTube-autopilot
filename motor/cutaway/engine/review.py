"""Revisión visual automática (26-11-2026), antes de gastar un render.

Hace una hoja con UN fotograma por titular (infografía) o cada ~2,5 s (resto), con la frase que suena debajo, para comparar de
un vistazo imagen y voz; y comprueba sola lo que se puede medir:
- cifras del titular que no salen ni en la narración de la escena ni en sus claims (posible dato inventado o mal copiado);
- texto pegado al borde de la pantalla (cortado);
- fotogramas casi vacíos (gráfico que no ha entrado o capa que tapa todo);
- el mismo titular dos veces seguidas.
Salida: sheet.jpg (anotada) y review.json {"errors": [...], "warnings": [...]}. Los errores hacen fallar la vista previa.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from .validate import beat_word_indices, opening_staging, words

UNITS = {"zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
         "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19}
TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}
SCALES = {"hundred": 100, "thousand": 1000, "million": 1_000_000, "billion": 1_000_000_000}


def spoken_numbers(text: str) -> set[int]:
    """Números que se oyen: cifras escritas, «two hundred ninety-six», años «nineteen eighty-nine», «thirty-seven thousand»."""
    out: set[int] = {int(x.replace(",", "")) for x in re.findall(r"\d[\d,]*", text)}
    for chunk in re.split(r"[.,;:!?()]+", text.lower()):   # una cifra hablada no cruza signos de puntuación
        out |= _chunk_numbers(chunk)
    return out


def _chunk_numbers(text: str) -> set[int]:
    out: set[int] = set()
    toks = [t for t in re.split(r"[\s\-]+", re.sub(r"[^a-zA-Z\s\-]", " ", text)) if t]
    i = 0
    while i < len(toks):
        if toks[i] not in UNITS and toks[i] not in TENS:
            i += 1
            continue
        run = []
        while i < len(toks) and (toks[i] in UNITS or toks[i] in TENS or toks[i] in SCALES or toks[i] == "and"):
            run.append(toks[i]); i += 1
        total, cur, parts = 0, 0, []
        for t in run:
            if t in UNITS:
                if cur % 10 == 0 and cur >= 20 or cur == 0:
                    cur += UNITS[t]
                else:
                    parts.append(cur); cur = UNITS[t]
            elif t in TENS:
                if 0 < cur < 100:   # «nineteen eighty» → año 1980; «two thirty-two» → 232
                    parts.append(cur); cur = TENS[t]
                else:
                    cur += TENS[t]
            elif t == "hundred":
                cur = max(1, cur) * 100
            elif t in SCALES:
                total += max(1, cur) * SCALES[t]; cur = 0
        total += cur
        out.add(total)
        if parts:   # años y pares: «nineteen eighty-nine» = 1989, «two thirty-two» = 232
            seq = parts + [cur]
            out.add(int("".join(f"{p:02d}" if k else str(p) for k, p in enumerate(seq))))
            out.update(seq)
    return out


def shown_numbers(b: dict) -> set[int]:
    txt = " ".join(str(b.get(k) or "") for k in ("pre", "head", "hi", "sub", "note"))
    return {int(x.replace(",", "")) for x in re.findall(r"(?<![\w-])\d[\d,]*", txt)}   # sin modelos tipo DC-10, B-52


def check_numbers(ep: dict) -> list[str]:
    claims = {c["id"]: c["text"] for c in ep.get("claims", [])}
    warns = []
    for s in ep["scenes"]:
        v = s.get("visual") or {}
        if v.get("kind") != "info":
            continue
        heard = spoken_numbers(s["narration"]) | {n for cid in s.get("claim_ids") or [] for n in spoken_numbers(claims.get(cid, ""))}
        for k, b in enumerate(v.get("beats") or []):
            for n in shown_numbers(b) - heard - {0, 1}:
                warns.append(f"{s['id']} beat {k}: el titular muestra {n} pero no se oye ni está en sus claims")
    return warns


def frames_for(tl: dict, fps: int = 30) -> list[tuple[int, str, str]]:
    """(fotograma, escena, texto que suena) — uno por titular en infografía, cada ~2,5 s en el resto."""
    out = []
    for s in tl["scenes"]:
        v = s["visual"]; dur = s["frames"] / fps
        if v.get("kind") in ("info", "inv"):
            if not out and str((v.get("beats") or [{}])[0].get("bg", v.get("bg"))).startswith("toon_"):
                out.append((0, s["id"], "Portada · sin sonido"))
            marks = v.get("shots") if v.get("kind") == "info" and v.get("shots") else v.get("beats")
            ats = [float(b.get("at", 0)) for b in marks or []] + [dur]
            spans = list(zip(ats, ats[1:]))
        else:
            n = max(1, round(dur / 2.5)); spans = [(dur * i / n, dur * (i + 1) / n) for i in range(n)]
        for a, b in spans:
            f = s["start"] + int((a + (b - a) * 0.8) * fps)
            said = " ".join(w["w"] for w in s["words"] if a * fps <= w["s"] - s["start"] < b * fps) if s.get("words") else ""
            out.append((f, s["id"], said))
    return out[:60]


def pixel_checks(img: Image.Image, light: bool) -> list[str]:
    g = np.asarray(img.convert("L"), dtype=np.float32)
    w = []
    if g[300:1500].std() < 6:
        w.append("fotograma casi vacío")
    if not light:
        for x0, x1, side in ((0, 6, "izquierdo"), (g.shape[1] - 6, g.shape[1], "derecho")):
            band = g[250:1550, x0:x1]
            if (band > 235).mean() > 0.04:
                w.append(f"posible texto cortado en el borde {side}")
    return w


def dark_3d(img: Image.Image) -> bool:
    """Escenario 3D en negro (12-12-2026, móvil al 1 %: el zoom de choque ponía la cámara dentro del objeto y la vista previa no lo
    vio): entre el titular y los subtítulos casi todo es negro."""
    g = np.asarray(img.convert("L"), dtype=np.float32)[330:1250]
    return float(g.mean()) < 46 and float((g > 70).mean()) < 0.1


def empty_area(img: Image.Image, blk: int = 40, thr: float = 3.0) -> float:
    """Mayor zona lisa y continua (pared o suelo sin nada) entre el titular y los subtítulos, en fracción de esa franja.
    18-12-2026, análisis del 14-12: en el avión de los reposabrazos media pantalla era una pared gris lisa (0,70; un plano
    normal con suelo grande no pasa de 0,43). Bloques de 40 px casi sin variación unidos por los lados."""
    g = np.asarray(img.convert("L"), dtype=np.float32)[380:1500]
    h, w = g.shape[0] - g.shape[0] % blk, g.shape[1] - g.shape[1] % blk
    flat = g[:h, :w].reshape(h // blk, blk, w // blk, blk).std(axis=(1, 3)) < thr
    seen = np.zeros_like(flat)
    best = 0
    for i0, j0 in zip(*np.nonzero(flat)):
        if seen[i0, j0]:
            continue
        stack, n = [(i0, j0)], 0
        seen[i0, j0] = True
        while stack:
            i, j = stack.pop(); n += 1
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < flat.shape[0] and 0 <= b < flat.shape[1] and flat[a, b] and not seen[a, b]:
                    seen[a, b] = True; stack.append((a, b))
        best = max(best, n)
    return best / flat.size


EMPTY_BLOCK, EMPTY_WARN = 0.5, 0.4


def _toon(v: dict) -> bool:
    return any(str(x).startswith("toon_") for x in [v.get("bg")] + [bb.get("bg") for bb in v.get("beats") or []])


def empty_frames(video: Path, tl: dict, fps: int = 30) -> list[str]:
    """Control del vídeo YA renderizado (lo hace GitHub en cada render, también en las pruebas): un fotograma por titular de los
    escenarios 3D; bloquea si media pantalla es pared o suelo liso (EMPTY_BLOCK)."""
    import tempfile
    out = []
    with tempfile.TemporaryDirectory() as tmp:
        for f, sid, _ in frames_for(tl, fps)[:30]:
            sc = next((x for x in tl["scenes"] if x["id"] == sid), None)
            if not sc or not _toon(sc["visual"]):
                continue
            on = [b for b in sc["visual"].get("beats") or [] if float(b.get("at") or 0) <= (f - sc["start"]) / fps + 1e-6]
            if on and on[-1].get("insert") not in (None, False, "actor"):   # de cerca, lo liso es la propia cosa: una hoja, un cartel, una pantalla (el sermón de «La barbacoa», 27-12-2026)
                continue
            jpg = Path(tmp) / f"{f}.jpg"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{f / fps:.3f}", "-i", str(video), "-frames:v", "1", str(jpg)], check=False)
            if jpg.exists() and (e := empty_area(Image.open(jpg))) >= EMPTY_BLOCK:
                out.append(f"plano vacío en {sid} ({f / fps:.1f} s): {e:.0%} de la pantalla es pared o suelo liso")
    return out


def run(ep: dict, tl: dict, props_path: Path, out: Path, render_dir: Path) -> dict:
    picks = frames_for(tl)
    for f in out.glob("f*.jpg"):
        f.unlink()
    subprocess.run(["node", "tools/stills.mjs", str(props_path), str(out), ",".join(str(p[0]) for p in picks)], cwd=render_dir, check=True, timeout=1800)
    errors: list[str] = []
    from .shots import check_props   # norma de ritmo: composición nueva cada ≤2,2 s (bloquea)
    errors += check_props({"scenes": tl["scenes"]})
    from .locations import check_props as check_locs   # ≥8 escenarios distintos por vídeo (bloquea)
    errors += check_locs({"scenes": tl["scenes"]})
    warnings = check_numbers(ep)
    from .validate import advice   # avisos de guion que no bloquean (cámara quieta en la mitad de los beats…)
    warnings += advice(ep)
    if mismatch := opening_staging(ep):
        warnings.append(mismatch)  # conservar la revisión de guiones anteriores al control
    prev_head = None
    for s in ep["scenes"]:
        for k, b in enumerate((s.get("visual") or {}).get("beats") or []):
            h = (b.get("pre"), b.get("head"), b.get("hi"))
            if h == prev_head:
                warnings.append(f"{s['id']} beat {k}: mismo titular que el anterior")
            prev_head = h
    W, H, cols = 270, 480, 5
    tiles = []
    try:   # con tildes (Sólheimasandur); en Actions y en la nube suele estar DejaVu
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
    except OSError:
        font = ImageFont.load_default()
    light_bgs = {"paper", "ice"}
    for f, sid, said in picks:
        p = out / f"f{f:05d}.jpg"
        if not p.exists():
            errors.append(f"{sid}: no se pudo renderizar el fotograma {f}")
            continue
        im = Image.open(p)
        sc = next(x for x in tl["scenes"] if x["id"] == sid)
        for w in pixel_checks(im, (sc["visual"].get("bg") in light_bgs)):
            warnings.append(f"{sid} (fotograma {f}): {w}")
        v = sc["visual"]
        if any(str(x).startswith("toon_") for x in [v.get("bg")] + [bb.get("bg") for bb in v.get("beats") or []]) and dark_3d(im):
            errors.append(f"{sid} (fotograma {f}): escenario 3D en negro (¿cámara dentro o detrás de un objeto?)")
        if any(str(x).startswith("toon_") for x in [v.get("bg")] + [bb.get("bg") for bb in v.get("beats") or []]):
            e = empty_area(im)
            if e >= EMPTY_BLOCK:
                errors.append(f"{sid} (fotograma {f}): {e:.0%} de la pantalla es una pared o suelo liso sin nada; reencuadra (otro plano, insert o el personaje más cerca)")
            elif e >= EMPTY_WARN:
                warnings.append(f"{sid} (fotograma {f}): {e:.0%} de la pantalla lisa; mira si el plano queda vacío")
        tile = Image.new("RGB", (W, H + 70), "#111")
        tile.paste(im.resize((W, H)), (0, 0))
        d = ImageDraw.Draw(tile)
        line, lines = "", []
        for wd in (f"[{sid}] " + said).split():
            if len(line + " " + wd) > 38:
                lines.append(line); line = wd
            else:
                line = (line + " " + wd).strip()
        lines.append(line)
        for j, ln in enumerate(lines[:5]):
            d.text((6, H + 3 + j * 14), ln, fill="#ffe14d" if j == 0 else "#ddd", font=font)
        tiles.append(tile)
    rows = (len(tiles) + cols - 1) // cols or 1
    sheet = Image.new("RGB", (cols * W, rows * (H + 70)), "#000")
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * W, (i // cols) * (H + 70)))
    sheet.save(out / "sheet.jpg", quality=85)
    rep = {"frames": len(tiles), "errors": errors, "warnings": warnings}
    (out / "review.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")
    return rep
