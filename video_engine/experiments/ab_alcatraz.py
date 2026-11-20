"""Prueba comparativa A/B (motor actual vs motor AV3) sobre la secuencia de la fuga de Alcatraz (s07–s09).

Reproduce los planos tal como los planificó el piloto de escenas vivas (`renders/experiments/<ep>-on`):
mismas duraciones (timing del manifest), mismas marcas de palabra (derivadas de su subs.srt), mismo storyboard.
Solo cambia el motor:
  A = motor actual (escenas vivas v2, `ORYNAX_AV3=off`).
  B = motor AV3 (`ORYNAX_AV3=on`: capa atmosférica Three.js, figuras articuladas, acciones nuevas, sonido por evento).

El audio base (narración + música del piloto) es idéntico en A y B: se extrae del MP4 del piloto. B añade encima
el bus de efectos AV3 (sincronizado con sus eventos visuales). No toca renders aprobados ni `renders_out/`.

Uso:
  python -m video_engine.experiments.ab_alcatraz --ref <dir con on_final.mp4, on_manifest.json, on_subs.srt> --out <dir>
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import threading
import time
from pathlib import Path

import numpy as np

from .. import animation_director as ad
from ..config import ENGINE_DIR
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

EP = "2026-11-19-alcatraz-escape-1962-03-en"
SCENES = ["s07", "s08", "s09"]
LEAD = 0.12
REPO = ENGINE_DIR.parent
REUSE = False


def _srt_words(srt: Path) -> list[tuple[float, str]]:
    """Palabras con instante aproximado: cada cue reparte su tramo entre sus palabras por número de letras."""
    out = []
    blocks = re.split(r"\n\s*\n", srt.read_text(encoding="utf-8").strip())
    for b in blocks:
        lines = b.strip().splitlines()
        if len(lines) < 3:
            continue
        m = re.match(r"(\d+):(\d+):(\d+),(\d+) --> (\d+):(\d+):(\d+),(\d+)", lines[1])
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        t0 = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        t1 = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        words = " ".join(lines[2:]).split()
        total = sum(len(w) for w in words) or 1
        acc = 0
        for w in words:
            out.append((t0 + (t1 - t0) * acc / total, w))
            acc += len(w)
    return out


def plan(ref: Path, av3: bool) -> tuple[dict, dict, dict]:
    sb = json.loads((REPO / "storyboards" / f"{EP}.json").read_text(encoding="utf-8"))
    man = json.loads((ref / "on_manifest.json").read_text(encoding="utf-8"))
    durs = man["timing"]["scenes"]
    starts, acc = {}, 0.0
    for sc in sb["scenes"]:
        starts[sc["scene_id"]] = acc
        acc += durs[sc["scene_id"]]
    words = _srt_words(ref / "on_subs.srt")
    wbs: dict[str, list] = {}
    for sc in sb["scenes"]:
        sid = sc["scene_id"]
        s0, s1 = starts[sid], starts[sid] + durs[sid]
        wbs[sid] = [[round(t - s0 - LEAD, 3), w] for t, w in words if s0 <= t < s1]
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sid)
    from ..generator import _mood
    mood = _mood(sb)
    os.environ["ORYNAX_AV3"] = "on" if av3 else "off"
    sb, rep = ad.direct(sb, durs, wbs, mood, lead=LEAD)
    return sb, {"durations": durs, "starts": starts, "mood": mood}, rep


def _tree_rss(pid: int) -> int:
    import psutil
    try:
        p = psutil.Process(pid)
        procs = [p] + p.children(recursive=True)
    except psutil.Error:
        return 0
    tot = 0
    for q in procs:
        try:
            tot += q.memory_info().rss
        except psutil.Error:
            pass
    return tot


def render_scene(comp: str, props: dict, out: Path) -> dict:
    pp = out.with_suffix(".json")
    pp.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
    cmd = ["npx", "remotion", "render", "src/index.ts", comp, str(out), f"--props={pp}", "--log=error", "--concurrency=2"]
    if comp == "Scene3D" or (props.get("animation") or {}).get("atmos"):
        cmd.append("--gl=swangle")    # WebGL por CPU: igual que en GitHub Actions (sin GPU)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    if browser:
        cmd.append(f"--browser-executable={browser}")
    t0 = time.time()
    proc = subprocess.Popen(cmd, cwd=RENDER_DIR, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    peak = [0]

    def watch():
        while proc.poll() is None:
            peak[0] = max(peak[0], _tree_rss(proc.pid))
            time.sleep(0.25)
    th = threading.Thread(target=watch, daemon=True)
    th.start()
    _, err = proc.communicate()
    th.join()
    if proc.returncode != 0:
        raise RuntimeError(err[-1500:])
    return {"seconds": round(time.time() - t0, 1), "peak_rss_mb": round(peak[0] / 2**20)}


def sfx_bus(sb: dict, info: dict, dest: Path) -> Path | None:
    """Bus de efectos AV3 (solo B): eventos por plano con su desfase en la secuencia."""
    from .. import sound_design as sd
    total = sum(info["durations"][s] for s in SCENES)
    n = int(total * sd.SR)
    L, R = np.zeros(n), np.zeros(n)
    off = 0.0
    for sc in sb["scenes"]:
        if sc["scene_id"] not in SCENES:
            continue
        d = info["durations"][sc["scene_id"]]
        anim = dict(sc.get("animation") or {})
        anim["bed"] = None            # el fondo ya está en el audio base del piloto
        anim["sfx"] = [e for e in anim.get("sfx", []) if e.get("av3")]
        l, r = sd.render_scene(anim, d)
        i = int(off * sd.SR)
        m = min(len(l), n - i)
        L[i:i + m] += l[:m]
        R[i:i + m] += r[:m]
        off += d
    if not np.any(L) and not np.any(R):
        return None
    import wave
    st = np.clip(np.stack([L, R], 1), -1, 1)
    with wave.open(str(dest), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sd.SR)
        w.writeframes((st * 32767).astype("<i2").tobytes())
    return dest


def run(ref: Path, out: Path, variant: str) -> dict:
    av3 = variant == "B"
    vdir = out / variant
    vdir.mkdir(parents=True, exist_ok=True)
    sb, info, rep = plan(ref, av3)
    sb_by = {s["scene_id"]: s for s in sb["scenes"]}
    cast = sb.get("cast", [])
    metrics = {"variant": variant, "scenes": {}, "plan": {s: rep["scenes"].get(s) for s in SCENES}}
    clips = []
    for sid in SCENES:
        sc = sb_by[sid]
        job = VideoJob(scene_id=sid, prompt="", duration_s=info["durations"][sid],
                       extra={"scene": sc, "cast": cast, "mood": info["mood"], "render_style": "illustrated_2d"})
        comp, props = build_props(job)
        clip = vdir / f"{sid}.mp4"
        prev = out / f"metrics_{variant}.json"
        if REUSE and clip.exists() and prev.exists():     # solo remezclar (no vuelve a renderizar)
            metrics["scenes"][sid] = json.loads(prev.read_text(encoding="utf-8"))["scenes"][sid]
        else:
            metrics["scenes"][sid] = {"composition": comp, **render_scene(comp, props, clip)}
        (vdir / f"{sid}.anim.json").write_text(json.dumps(sc.get("animation"), indent=1), encoding="utf-8")
        clips.append(clip)
    # montaje: corte seco (igual que el motor) + audio base del piloto (+ efectos AV3 en B)
    lst = vdir / "concat.txt"
    lst.write_text("".join(f"file '{c.name}'\n" for c in clips), encoding="utf-8")
    silent = vdir / "video.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-an", str(silent)], check=True)
    t0 = info["starts"][SCENES[0]]
    total = sum(info["durations"][s] for s in SCENES)
    base = vdir / "base_audio.wav"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{t0:.3f}", "-t", f"{total:.3f}", "-i", str(ref / "on_final.mp4"),
                    "-vn", "-ac", "2", "-ar", "48000", str(base)], check=True)
    fx = sfx_bus(sb, info, vdir / "sfx_av3.wav") if av3 else None
    # misma sonoridad que A (el audio del piloto tal cual): que B no "suene mejor" solo por estar más alto
    from ..motion_qa import audio_report
    lufs = audio_report(base).get("integrated_lufs") or -14.0
    final = out / f"alcatraz_{variant}.mp4"
    if fx:
        # efectos bajo la voz: compresión lateral suave contra el audio base (que contiene la narración)
        flt = (f"[1:a]asplit=2[b1][b2];[2:a]volume=0.9[fx0];[fx0][b1]sidechaincompress=threshold=0.05:ratio=2.5:attack=15:release=250[fx];"
               f"[b2][fx]amix=inputs=2:duration=first:normalize=0,loudnorm=I={lufs}:TP=-1.5:LRA=11[a]")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(silent), "-i", str(base), "-i", str(fx), "-filter_complex", flt,
                        "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(final)], check=True)
    else:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(silent), "-i", str(base), "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(final)], check=True)
    metrics["total_render_s"] = round(sum(m["seconds"] for m in metrics["scenes"].values()), 1)
    metrics["peak_rss_mb"] = max(m["peak_rss_mb"] for m in metrics["scenes"].values())
    metrics["duration_s"] = round(total, 2)
    metrics["spans"] = [[s, round(sum(info["durations"][x] for x in SCENES[:i]), 3), info["durations"][s]] for i, s in enumerate(SCENES)]
    (out / f"metrics_{variant}.json").write_text(json.dumps(metrics, indent=1, ensure_ascii=False), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--variant", choices=["A", "B", "both"], default="both")
    ap.add_argument("--reuse", action="store_true", help="reutiliza los planos ya renderizados (solo remezcla)")
    a = ap.parse_args()
    REUSE = a.reuse
    for v in (["A", "B"] if a.variant == "both" else [a.variant]):
        print(json.dumps(run(a.ref, a.out, v), indent=1, ensure_ascii=False))
