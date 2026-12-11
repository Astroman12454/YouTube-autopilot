"""Hoja de planos (norma de Luis, 2-12-2026): «crea una preview de gráficos, mira si cada plano cuadra con los 2 segundos
que tiene que poner en el vídeo, y entonces lo mandas a hacer entero».

Un fotograma por PLANO (no por titular), con debajo las palabras exactas que suenan durante ese plano y el sitio.
Hay que mirarla entera y aprobarla; la aprobación queda ligada a esta versión del episodio Y de los gráficos (escenarios,
piezas y personaje): si cambia cualquiera de los dos, hay que volver a revisar. `launch_render.sh` no lanza sin ella.

Uso:
  python -m cutaway.engine.shotsheet episodes/<id>.json            → out/shots/<id>/shots_sheet.jpg (para revisar)
  python -m cutaway.engine.shotsheet episodes/<id>.json --approve  → tras revisarla plano a plano
  python -m cutaway.engine.shotsheet episodes/<id>.json --check    → código 0 solo si hay aprobación vigente
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

from .run import RENDER, ROOT

REVIEWS = ROOT / "episodes" / "reviews"
GRAPHICS = [RENDER / "src", RENDER / "public"]   # escenarios, piezas, personaje y renderizador


def fingerprint(ep_path: Path) -> str:
    h = hashlib.sha256(ep_path.read_bytes())
    for d in GRAPHICS:
        for f in sorted(d.rglob("*")):
            if f.is_file() and f.suffix.lower() in (".ts", ".tsx", ".json", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ttf", ".woff2"):
                h.update(f.relative_to(ROOT).as_posix().encode()); h.update(f.read_bytes())
    for f in ("cutaway/engine/shots.py", "cutaway/engine/timeline.py", "cutaway/engine/locations.py"):
        h.update((ROOT / f).read_bytes())
    return h.hexdigest()[:16]


def build(ep_path: Path, out: Path) -> Path:
    from . import preview
    if preview.main([str(ep_path), "--out", str(out)]) != 0:
        raise SystemExit("la vista previa tiene errores")
    props = json.loads((out / "props.json").read_text(encoding="utf-8"))
    rows = []
    humor = json.loads(ep_path.read_text(encoding="utf-8")).get("format") == "humor"
    for s in props["scenes"]:
        shots = (s["visual"] or {}).get("shots")
        if humor:
            visual = s["visual"]
            shots = [{"at": b["at"], "loc": {"base": b.get("bg", visual.get("bg", ""))}}
                     for b in visual.get("beats", [])] or [{"at": 0, "loc": {"base": visual.get("bg", "")}}]
        if not shots:   # 2D (corte, mapa, tarjeta): el director de cámara cambia de composición cada ~2 s → un fotograma por tramo de ≤2 s
            dur = s["frames"] / 30; n = max(1, -(-int(dur * 10) // 20))
            shots = [{"at": round(i * dur / n, 2), "loc": {"base": (s["visual"] or {}).get("kind", "")}} for i in range(n)]
        ends = [x["at"] for x in shots[1:]] + [s["frames"] / 30]
        for sh, end in zip(shots, ends):
            a, b = s["start"] + round(sh["at"] * 30), s["start"] + round(end * 30)
            said = " ".join(w["w"] for w in s["words"] if a <= w["s"] < b)
            rows.append({"frame": (a + b) // 2, "scene": s["id"], "loc": (sh.get("loc") or {}).get("base", ""), "view": sh.get("view", ""), "said": said, "dur": round((b - a) / 30, 2)})
    env = {**os.environ}
    browser = Path("/usr/bin/google-chrome")
    if browser.is_file():
        env.setdefault("REMOTION_BROWSER_EXECUTABLE", str(browser))
    subprocess.run(["node", "tools/stills.mjs", str(out / "props.json"), str(out / "shots"), ",".join(str(r["frame"]) for r in rows)], cwd=RENDER, env=env, check=True, stdout=subprocess.DEVNULL)
    from PIL import Image, ImageDraw, ImageFont
    tw, th, cap, cols = 216, 384, 64, 8
    n = len(rows); S = Image.new("RGB", (cols * tw, -(-n // cols) * (th + cap)), (14, 14, 16)); d = ImageDraw.Draw(S)
    try:
        f1 = ImageFont.truetype("DejaVuSans-Bold.ttf", 13); f2 = ImageFont.truetype("DejaVuSans.ttf", 12)
    except OSError:
        f1 = f2 = ImageFont.load_default()
    for i, r in enumerate(rows):
        x, y = (i % cols) * tw, (i // cols) * (th + cap)
        S.paste(Image.open(out / "shots" / f"f{r['frame']:05d}.jpg").convert("RGB").resize((tw, th)), (x, y))
        d.text((x + 4, y + th + 2), f"{i + 1}. {r['scene']} · {r['loc']} · {r['dur']}s", fill=(255, 210, 80), font=f1)
        said, line, ln = r["said"].split(), "", 0
        for w in said:
            if len(line) + len(w) > 30:
                d.text((x + 4, y + th + 18 + ln * 14), line, fill=(235, 235, 235), font=f2); line, ln = "", ln + 1
            line = (line + " " + w).strip()
        d.text((x + 4, y + th + 18 + ln * 14), line, fill=(235, 235, 235), font=f2)
    S.save(out / "shots_sheet.jpg", quality=88)
    (out / "shots.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    return out / "shots_sheet.jpg"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode"); ap.add_argument("--approve", action="store_true"); ap.add_argument("--check", action="store_true")
    ap.add_argument("--note", default="")
    a = ap.parse_args(argv)
    ep = Path(a.episode).resolve(); rid = ep.stem; rev = REVIEWS / f"{rid}.json"
    if a.check:
        ok = rev.exists() and json.loads(rev.read_text())["fingerprint"] == fingerprint(ep)
        print("hoja de planos aprobada para esta versión" if ok else "SIN aprobación vigente de la hoja de planos (episodio o gráficos cambiados): revísala y apruébala")
        return 0 if ok else 1
    sheet_dir = ROOT / "out" / "shots" / rid
    stamp = sheet_dir / "fingerprint.txt"
    if a.approve:
        if not (sheet_dir / "shots_sheet.jpg").is_file() or not stamp.is_file() or stamp.read_text() != fingerprint(ep):
            print("Genera y revisa primero la hoja de planos de esta versión."); return 1
        REVIEWS.mkdir(parents=True, exist_ok=True)
        rev.write_text(json.dumps({"episode": rid, "fingerprint": fingerprint(ep), "note": a.note}, ensure_ascii=False, indent=1) + "\n")
        print("aprobada:", rev); return 0
    original = fingerprint(ep)
    stamp.unlink(missing_ok=True)
    print(build(ep, sheet_dir))
    if fingerprint(ep) != original:
        print("El episodio o los gráficos cambiaron al generar la hoja."); return 1
    stamp.write_text(original)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
