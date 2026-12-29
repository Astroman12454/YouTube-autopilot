#!/usr/bin/env python3
"""VISTA PREVIA ANIMADA (26-12-2026): el vídeo entero a mitad de tamaño, con música, efectos y una voz PROVISIONAL hecha aquí mismo (Kokoro, sin clave ni gasto).
Las hojas de planos no enseñan el ritmo: si un remate dura lo bastante, si la pausa cae donde debe, si la música cambia a tiempo. Esto sí, y no gasta voz buena ni minutos de GitHub.
La voz no es la del canal: es solo para medir y para que Luis vea el vídeo antes de aprobarlo. Nunca se publica.
    python3 scripts/dev/animatica.py episodes/<id>.json [--out out/animatica/<id>] [--no-video] [--scale 0.5]
Necesita: pip install kokoro-onnx · ffmpeg · un Chrome (REMOTION_BROWSER_EXECUTABLE)."""
import argparse, hashlib, json, os, re, subprocess, sys, wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
SR = 24000
# quién habla → (voz de Kokoro, velocidad). Quien no esté usa la del narrador.
VOICES = {"main": ("am_puck", 1.12), "secondary": ("am_eric", 1.08), "loretta": ("af_bella", 0.88), "mei": ("bf_isabella", 0.92), "margaret": ("bf_emma", 0.92), "roo": ("bm_fable", 1.06), "grandma": ("af_bella", 0.9), "mom": ("af_sarah", 1.0), "sister": ("af_nova", 1.05), "girlfriend": ("af_heart", 1.0),
          "cashier": ("af_kore", 1.0), "doctor": ("af_sarah", 1.0), "dad": ("am_michael", 0.95), "brother": ("am_liam", 1.1), "boss": ("am_onyx", 0.95), "cop": ("am_fenrir", 1.0), "santa": ("am_santa", 0.95), "mocker": ("am_echo", 1.1)}
SENTENCE = re.compile(r"[^.!?…]+(?:[.!?…]+[\"”’']*|$)")


def trim(x: np.ndarray, thr: float = 0.012) -> np.ndarray:
    i = np.where(np.abs(x) > thr)[0]
    return x[max(0, i[0] - int(0.02 * SR)):min(len(x), i[-1] + int(0.05 * SR))] if len(i) else x


def speak(ep: dict, say, words, runs) -> tuple[np.ndarray, list]:
    """(audio, [(inicio, fin, palabra)]): una toma por frase, así el tiempo de cada frase es exacto; dentro de ella, por lo que mide cada palabra."""
    parts, timed, t = [], [], 0.0
    for who, pieces in runs(ep):
        for p in pieces:
            for s in SENTENCE.findall(p["narration"]) or [p["narration"]]:
                s = s.strip(); ws = words(s)
                if not ws:
                    continue
                a = trim(say(who, s.replace("...", "…"))); d = len(a) / SR; w = [max(2, len(x)) + 1.6 for x in ws]; k = (d - 0.05) / sum(w); u = t
                for x, g in zip(ws, w):
                    timed.append((u, u + g * k * 0.96, x)); u += g * k
                gap = 0.36 if s[-1] in ".!?…\"”" else 0.12; parts += [a, np.zeros(int(gap * SR), np.float32)]; t += d + gap
    x = np.concatenate(parts); return x / max(1e-6, float(np.abs(x).max())) * 0.85, timed


def paced(x, timed, out):
    """La voz de verdad con el ritmo del render (`run.tighten`): las pausas acortadas y el mismo acelerón, y cada palabra en su sitio nuevo. Sin esto, 62 s de vista previa para un vídeo de 49 (27-12-2026)."""
    from cutaway.engine import dialogue, pauses, run
    raw, dest = out / "voz_toma.wav", out / "voz_ritmo.wav"; dialogue.write(raw, x); cut = pauses.shifts(raw)
    run.tighten(raw, len(timed), dest, run.RunLogger(out / "voz_ritmo.log"), run.HUMOR_WPS, run.HUMOR_KEEP_PAUSE, run.HUMOR_MAX_TEMPO, run.HUMOR_MIN_TEMPO, True)
    left = len(x) / SR - sum(c for _, c in cut); k = left / (len(dialogue.read(dest)) / SR)   # k: cuánto acelera
    at = lambda t: (t - sum(c for b, c in cut if b <= t + 0.06)) / k
    return dialogue.read(dest), [(at(s), at(e), w) for s, e, w in timed]


def draw(a) -> int:
    """El vídeo, con lo que ha dejado preparado la parte del sonido (props.json y mix.wav)."""
    from cutaway.engine import run
    out = Path(a.out) if a.out else ROOT / "out" / "animatica" / Path(a.episode).stem; props = json.loads((out / "props.json").read_text(encoding="utf-8")); total = sum(s["frames"] for s in props["scenes"])
    # el 3D, a la medida de la vista previa (`draft_3d`): los fotogramas sueltos siguen con props.json, a tamaño real
    draft = {**props, "upgrades": [*(props.get("upgrades") or []), "draft_3d"]}; (out / "props_video.json").write_text(json.dumps(draft), encoding="utf-8")
    # en trozos, para que cada navegador empiece con la memoria limpia
    N = max(1, a.procs); cut = [round(total * i / N) for i in range(N + 1)]; parts = [out / f"trozo_{i}.mp4" for i in range(N)]; jobs = []
    for i in range(N):
        cmd = ["npx", "remotion", "render", "src/index.ts", "Episode", str(parts[i].resolve()), f"--props={(out / 'props_video.json').resolve()}", f"--frames={cut[i]}-{cut[i + 1] - 1}", f"--scale={a.scale}", "--crf=19", "--muted", "--log=error", "--concurrency=1", "--gl=swangle", "--timeout=240000"]
        if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
            cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
        jobs.append(cmd)
    # cuatro trozos, de dos en dos (28-12-2026): con treinta sitios, dos trozos largos a la vez se quedaban sin memoria a mitad del vídeo
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=2) as pool:
        ko = [c for c, r in zip(jobs, pool.map(lambda c: subprocess.run(c, cwd=run.RENDER).returncode, jobs)) if r]
    if any(subprocess.run(c, cwd=run.RENDER).returncode for c in ko):   # el que se cae se repite una vez, ya solo
        raise SystemExit("un trozo del vídeo no se ha podido dibujar")
    (out / "trozos.txt").write_text("".join(f"file '{p.resolve()}'\n" for p in parts), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / "trozos.txt"), "-c", "copy", str(out / "mudo.mp4")], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(out / "mudo.mp4"), "-i", str(out / "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", str(out / "animatica.mp4")], check=True)
    print(out / "animatica.mp4"); return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("episode"); ap.add_argument("--out"); ap.add_argument("--no-video", action="store_true"); ap.add_argument("--scale", default="0.5"); ap.add_argument("--procs", type=int, default=4); a = ap.parse_args()
    if not a.no_video:   # el sonido, en otro proceso: así suelta su memoria (0,7 GB) antes de dibujar; con dos navegadores abiertos el sistema mataba uno a mitad del vídeo (27-12-2026)
        subprocess.run([sys.executable, str(Path(__file__).resolve()), a.episode, "--no-video", *(["--out", a.out] if a.out else [])], check=True); return draw(a)
    from kokoro_onnx import Kokoro

    from cutaway.engine import mixdown, run
    from cutaway.engine.validate import load_and_validate, words
    from video_engine import voice
    src = Path(a.episode); out = Path(a.out) if a.out else ROOT / "out" / "animatica" / src.stem; out.mkdir(parents=True, exist_ok=True)
    ep = load_and_validate(src)
    # la voz se guarda: si el texto no cambia (solo planos, pausas o sitios), la siguiente vista previa no la vuelve a hacer
    real, times = src.resolve().parent / "voz" / f"{ep['episode_id']}.wav", src.resolve().parent / "voz" / f"{ep['episode_id']}.words.json"   # la voz de verdad, si ya se grabó (voz.yml, 27-12-2026)
    good = json.loads(times.read_text(encoding="utf-8")) if real.exists() and times.exists() else {}; good = good if good.get("key") == run.voice_key(ep) else {}
    key = hashlib.sha1(json.dumps([[w, [p["narration"] for p in ps]] for w, ps in run.speaker_runs(ep)] + [sorted(VOICES.items())]).encode()).hexdigest()[:12]; keep = out / f"voz_{key}.npz"
    if good:
        from cutaway.engine import dialogue
        x = dialogue.read(real); timed = [(float(a), float(b), str(c)) for a, b, c in good["words"]]
        x, timed = paced(x, timed, out); print(f"voz: la de verdad, {timed[-1][1]:.1f} s")
    elif keep.exists():
        d = np.load(keep, allow_pickle=False); x = d["x"]; timed = [(float(a), float(b), str(c)) for a, b, c in zip(d["a"], d["b"], d["w"])]
    else:
        k = Kokoro(*map(str, voice._kokoro_files()))
        x, timed = speak(ep, lambda who, s: np.asarray(k.create(s, voice=VOICES.get(who, VOICES["main"])[0], speed=VOICES.get(who, VOICES["main"])[1], lang="en-us")[0], np.float32), words, run.speaker_runs)
        np.savez(keep, x=x, a=[t[0] for t in timed], b=[t[1] for t in timed], w=[t[2] for t in timed])
    ws = words(run.narration_text(ep)); assert len(ws) == len(timed), f"{len(ws)} palabras en el guion y {len(timed)} en la voz"; timed = [(s, e, w) for (s, e, _), w in zip(timed, ws)]

    def synth(_ep, dest, _mode, _log):
        with wave.open(str(dest), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        return dest, "kokoro"
    # el motor de verdad, con esta voz: mismas pausas, planos, boca, música, efectos y mezcla que el render
    run.saved_voice = lambda *_a, **_k: None; run.synthesize = synth; run.tighten = lambda v, *_a, **_k: v; run.calm_down = lambda _e, v, *_a, **_k: v; run.word_times = lambda *_a, **_k: (timed, "frases")
    man = run.produce(src, out, "kokoro", do_render=False); props = json.loads((out / "props.json").read_text(encoding="utf-8")); sc = props["scenes"]; total = sum(s["frames"] for s in sc); dur = total / 30
    v = out / "voice_acted.wav"; v = v if v.exists() else out / "voice_raw.wav"; lead = max(0.067, float(ep["scenes"][0].get("pause_before") or 0))
    mixdown.build(v, out / "music.wav", out / "sfx.wav" if (out / "sfx.wav").exists() else None, dur, lead, sc, 30, run.music_level(ep), out / "mix.wav", ambient=ep.get("ambience") is not False)
    for s in sc:
        print(f"{s['id']:>4} {s['start'] / 30:6.2f} s · dura {s['frames'] / 30:4.2f}  " + " | ".join(f"{b['at']:.2f} {b.get('hi') or b.get('head')}" for b in s["visual"].get("beats") or []))
    print(f"{man['duration_s']} s de vídeo · {out}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
