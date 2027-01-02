#!/usr/bin/env python3
"""HOJA DE FOTOS DE UN EPISODIO (28-12-2026): un fotograma de cada plano, a su tiempo, en una sola imagen; con la voz grabada si ya está. Es lo que se mira mientras se monta un vídeo: la vista previa entera
(`animatica.py`) viene después. Uso: python3 scripts/dev/fotos.py episodes/<id>.json [--planos all|"1.1,2.3:.2/.8,5"] [--out hoja.jpg] [--cols 9] [--ancho 256]
`5` = todos los planos de la escena 5; `2.3:.2/.8` = el tercero de la 2, al 20 y al 80 % de lo que dura (sin decirlo, al 55 %). Deja props.json al lado, para `python3 -m cutaway.engine.ensayo`."""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT), str(ROOT / "scripts" / "dev")]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("episode"); ap.add_argument("--planos", default="all"); ap.add_argument("--out", default=None); ap.add_argument("--cols", type=int, default=9); ap.add_argument("--ancho", type=int, default=256)
    a = ap.parse_args(); src = Path(a.episode).resolve(); out = Path(a.out).resolve() if a.out else ROOT / "out" / "fotos" / src.stem / "hoja.jpg"; d = out.parent; (d / "s").mkdir(parents=True, exist_ok=True)
    from cutaway.engine import acting, dialogue, preview, review, run, timeline
    from cutaway.engine.validate import words
    ep = json.loads(src.read_text(encoding="utf-8")); wav, tm = src.parent / "voz" / f"{src.stem}.wav", src.parent / "voz" / f"{src.stem}.words.json"
    if wav.exists() and tm.exists() and json.loads(tm.read_text(encoding="utf-8")).get("key") == run.voice_key(ep):
        import animatica
        _, tw = animatica.paced(dialogue.read(wav), [(float(x), float(y), str(w)) for x, y, w in json.loads(tm.read_text(encoding="utf-8"))["words"]], d)
        if acting.needed(ep):   # los huecos de los planos mudos y de las pausas los abre acting, como en el render: sin esto el vídeo del bosque no dejaba ni hacer las fotos («fuera de escena», 2-1-2027)
            tw = acting.perform(ep, d / "voz_ritmo.wav", tw, d / "voz_actuada.wav")[1]
        tw = [(s, e, w) for (s, e, _), w in zip(tw, words(run.narration_text(ep)))]
        timeline.spoken = lambda *_a, **_k: tw; print(f"voz grabada: {tw[-1][1]:.1f} s")
    review.run = lambda *_a, **_k: {"errors": [], "warnings": [], "frames": 0}; preview.main([str(src), "--out", str(d)])
    sc = json.loads((d / "props.json").read_text(encoding="utf-8"))["scenes"]; pick, frames, names = [], [], []
    for w in ([str(i) for i in range(1, len(sc) + 1)] if a.planos == "all" else a.planos.split(",")):
        who, _, fr = w.partition(":"); s, _, b = who.partition("."); s = int(s)
        pick += [(s, q, [float(x) for x in fr.split("/")] if fr else [0.55]) for q in ([int(b)] if b else range(1, len(sc[s - 1]["visual"]["beats"]) + 1))]
    for s, b, qs in pick:
        x = sc[s - 1]; B = x["visual"]["beats"]; t0 = B[b - 1]["at"]; t1 = B[b]["at"] if b < len(B) else x["frames"] / 30
        for q in qs:
            frames.append(x["start"] + round((t0 + (t1 - t0) * q) * 30)); names.append(f"{s}.{b} {str(B[b - 1].get('bg', ''))[5:]} {t1 - t0:.1f}s")
    env = {**os.environ, "STILLS_CACHE": os.environ.get("STILLS_CACHE", "/tmp/bundles")}
    r = subprocess.run(["node", "tools/stills.mjs", str(d / "props.json"), str(d / "s"), ",".join(map(str, sorted(set(frames))))], cwd=run.RENDER, capture_output=True, text=True, env=env)
    if r.returncode:
        print("\n".join(x for x in (r.stdout + r.stderr).splitlines() if "rror" in x)[:1500])
    from PIL import Image, ImageDraw, ImageFont
    H = round(a.ancho * 16 / 9); c = min(a.cols, len(frames)); sh = Image.new("RGB", (a.ancho * c, H * ((len(frames) + c - 1) // c)), (20, 20, 20)); fo = ImageFont.truetype("DejaVuSans-Bold.ttf", max(11, a.ancho // 22)); n = 0
    for i, (f, t) in enumerate(zip(frames, names)):
        p = d / "s" / f"f{f:05d}.jpg"
        if p.exists():
            im = Image.open(p).convert("RGB").resize((a.ancho, H), Image.LANCZOS); g = ImageDraw.Draw(im); g.rectangle((0, 0, g.textlength(t, font=fo) + 6, a.ancho // 18 + 4), fill=(0, 0, 0)); g.text((3, 2), t, font=fo, fill=(255, 230, 0)); sh.paste(im, ((i % c) * a.ancho, (i // c) * H)); n += 1
    sh.save(out, quality=86); print(out, sh.size, f"{n} de {len(frames)} fotogramas"); return 0 if n == len(frames) else 1


if __name__ == "__main__":
    raise SystemExit(main())
