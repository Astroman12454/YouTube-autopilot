"""LA MEZCLA DE LOS VÍDEOS DE HUMOR (25-12-2026, Luis: «mejorar la parte de audio, música, sonidos y todo eso»). La mayoría ve los Shorts en el altavoz del móvil, que no da graves:
  · voz: menos caja, más presencia donde están las consonantes y las eses sujetas. El narrador suena siempre cerca y seco; lo que DICEN los personajes lleva el eco del sitio (iglesia, baño,
    gimnasio, tienda) y, si habla alguien que está al teléfono o en la tele y no sale en el plano, suena por teléfono o por la tele;
  · efectos: medido el 25-12, su energía estaba en los 60 Hz, que en un móvil no suenan: se les añaden los armónicos que hacen que un golpe grave se oiga en un altavoz pequeño;
  · ambiente de cada sitio (ambience.py); música que baja con la voz y vuelve en las pausas; y todo a −14 LUFS con un tope de verdad, sin subir y bajar solo.
`"mix_v2": false` en el episodio = la mezcla de antes."""
from __future__ import annotations

import re
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 48000
VOICE, MASTER, TOP_DB = -16.0, -14.0, -1.6
DUCK_DB, SFX_UNDER, MUSIC_UNDER = 4.5, 6.5, 13.0      # cuánto baja la música con la voz · los efectos fuertes, a tantos dB de la voz · la música sin bajar, ídem en el altavoz del móvil
VOICE_AF = ("highpass=f=80,equalizer=f=210:t=q:w=1.0:g=-1.8,equalizer=f=430:t=q:w=1.1:g=-1.4,equalizer=f=2600:t=q:w=0.75:g=3.0,equalizer=f=4600:t=q:w=1.1:g=0.8,"
            "acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2,loudnorm=I=-16:TP=-2:LRA=6,aresample=48000")
ECHO = {   # sitio: (segundos que tarda en apagarse, cuánto, hueco antes, brillo)
    "small": (0.25, -22, 0.004, 5000), "tile": (0.55, -15, 0.006, 7500), "hall": (1.0, -18, 0.018, 4200), "hard": (1.0, -16.5, 0.014, 5200), "church": (2.2, -15, 0.028, 3600), "cave": (1.6, -14, 0.02, 3000), "slap": (0.9, -16.5, 0.115, 3200)}


def read(path, af: str = "", ch: int = 2) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), *(["-af", af] if af else []), "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], check=True, capture_output=True, timeout=600).stdout
    x = np.frombuffer(raw, np.float32).astype(float).reshape(-1, ch); return x


def lufs(x: np.ndarray) -> float:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ac", str(x.shape[1]), "-ar", str(SR), "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, timeout=600).stderr.decode(errors="ignore")
    m = re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", r); return float(m[-1]) if m and m[-1] != "-inf" else -70.0


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    n = len(x) + SR // 8; X = np.fft.rfft(x, n, axis=0); f = np.fft.rfftfreq(n, 1 / SR); g = 1 / (1 + (lo / np.maximum(f, 1.0)) ** 6) ** 0.5 / (1 + (f / hi) ** 6) ** 0.5
    return np.fft.irfft(X * (g[:, None] if x.ndim == 2 else g), n, axis=0)[: len(x)]


def level(x: np.ndarray, hop: float = 0.01, win: float = 0.03) -> np.ndarray:
    """Volumen (RMS) cada `hop` segundos."""
    e = np.concatenate([[0.0], np.cumsum((x ** 2).mean(1) if x.ndim == 2 else x ** 2)]); h, w = int(hop * SR), int(win * SR); i = np.arange(0, len(x), h); a, b = np.maximum(0, i - w // 2), np.minimum(len(x), i + w // 2); return np.sqrt((e[b] - e[a]) / np.maximum(1, b - a))


def follow(g: np.ndarray, down: float, up: float, hop: float = 0.01) -> np.ndarray:
    """Suaviza una ganancia: baja en `down` s y sube en `up` s."""
    a, b = np.exp(-hop / down), np.exp(-hop / up); y = np.empty_like(g); q = g[0]
    for i, v in enumerate(g):
        k = a if v < q else b; q = k * q + (1 - k) * v; y[i] = q
    return y


def stretch(g: np.ndarray, n: int, hop: float = 0.01) -> np.ndarray:
    return np.interp(np.arange(n), np.arange(len(g)) * hop * SR, g)[:, None]


def deess(x: np.ndarray) -> np.ndarray:
    s = band(x, 5600, 11500); e = level(s); v = level(x); on = v > 0.25 * np.percentile(v, 90)
    if not on.any(): return x
    top = np.percentile(e[on], 80); g = np.minimum(1.0, (top / np.maximum(e, 1e-9)) ** 0.7); return x - s * (1 - stretch(follow(g, 0.002, 0.04), len(x)))


def tail(kind: str, x: np.ndarray, seed: int = 5) -> np.ndarray:
    rt, db, gap, hi = ECHO[kind]; n = int(rt * SR); r = np.random.default_rng(seed); ir = r.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; ir = band(ir, 260, hi); k = int(gap * SR); ir = np.vstack([np.zeros((k, 2)), ir])
    for d, a in ((0.6, 0.9), (1.0, 0.7), (1.7, 0.5)): i = int(k * d) + 60; ir[i] += a * np.sqrt((ir ** 2).sum(0)) * np.array([1, 0.7 if d < 1 else 1.1])   # primeros rebotes
    ir /= np.sqrt((ir ** 2).sum(0)); m = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(ir, m, axis=0), m, axis=0)[: len(x)] * 10 ** (db / 20)


def _mask(n: int, spans: list[tuple[float, float]], f: float = 0.02) -> np.ndarray:
    t = np.arange(n) / SR; g = np.zeros(n)
    for a, z in spans: g = np.maximum(g, np.clip(np.minimum((t - a) / f + 1, (z - t) / f + 1), 0, 1))
    return g[:, None]


def spoken(scenes: list[dict], fps: int) -> list[tuple[float, float]]:
    """Lo que dicen los personajes: lo que va entre comillas y los turnos que no son del narrador."""
    out = []
    for s in scenes:
        turns = s.get("turns") or []; inside = False; a = z = None
        for w in s.get("words") or []:
            t = str(w.get("w", "")).replace("“", '"').replace("”", '"'); who = [q for q in turns if q["from"] <= w["s"]][-1:]; other = bool(who) and str(who[0].get("who", "main")) != "main"; opens = t.lstrip("^(").startswith('"') and not inside; inside = inside or opens
            if inside or other: a = w["s"] / fps if a is None else a; z = w["e"] / fps
            ends = '"' in (t.lstrip("^(")[1:] if opens else t)
            if a is not None and (ends or not (inside or other)): out.append((a, z)); a = None
            if ends: inside = False
        if a is not None: out.append((a, z))
    return out


def places(scenes: list[dict], fps: int) -> dict[str, list[tuple[float, float]]]:
    """Qué eco lleva la voz y cuándo."""
    from . import ambience as A
    out: dict[str, list[tuple[float, float]]] = {}
    for q in A._runs(scenes, fps, 1e9):
        if A.R[q["key"][0]][2] in ECHO: out.setdefault(A.R[q["key"][0]][2], []).append((q["t0"], q["t1"]))
    return out


def far_voices(scenes: list[dict], fps: int) -> list[tuple[float, float, str]]:
    """Quien habla sin salir en el plano: por teléfono si hay un móvil de por medio, o por la tele."""
    from .piece_sounds import _places
    out = []
    for s in scenes:
        v = s.get("visual") or {}; beats = v.get("beats") or []; turns = s.get("turns") or []; a = s["start"] / fps
        for i, q in enumerate(turns):
            who = str(q.get("who", "main")); f0, f1 = q["from"], turns[i + 1]["from"] if i + 1 < len(turns) else s["start"] + s["frames"]
            if who == "main" or not beats: continue
            mid = (f0 + min(f1, f0 + fps)) / 2 / fps - a; b = [x for x in beats if float(x.get("at", 0.0)) <= mid + 0.05][-1:] or beats[:1]; b = b[0]; gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]; ms = [g for g in gs if isinstance(g, dict) and g.get("type") == "mascot"]
            bg = str(b.get("bg") or v.get("bg") or ""); props = _places().get(bg.split("_")[1] if "_" in bg else bg) or []
            here = any(str(m.get("who")) == who for m in ms) or any(isinstance(p, list) and isinstance(p[-1], dict) and str(p[-1].get("who")) == who for p in props) or any(isinstance(p, list) and p and p[0] == "split_room" for p in props)
            if here: continue
            phone = any(x.get("call") or x.get("phone") or x.get("typing") for x in beats) or any(str(m.get("pose")) in ("phone", "phone_loud", "phone_whisper", "call") or str(m.get("prop", "")).startswith(("smartphone", "phone")) for m in ms)
            tv = bool(b.get("tv") or b.get("news")) or any(isinstance(p, list) and p and p[0] in ("tv", "tv_wall", "big_screen") for p in props)
            if phone or tv: out.append((f0 / fps, f1 / fps, "phone" if phone else "tv"))
    return out


def voice(path: Path, lead: float, n: int, scenes: list[dict], fps: int) -> np.ndarray:
    x = deess(read(path, VOICE_AF, 1)); x = np.vstack([np.zeros((int(lead * SR), 1)), x])[:n]; x = np.vstack([x, np.zeros((n - len(x), 1))]); x = np.repeat(x, 2, axis=1)
    for a, z, kind in far_voices(scenes, fps):
        m = _mask(n, [(a, z)]); q = x * m; lo, hi = (420, 3000) if kind == "phone" else (240, 4200); y = band(q, lo, hi); r = max(1e-6, float(np.sqrt(np.mean(y[m[:, 0] > 0.5] ** 2)))) if (m > 0.5).any() else 1.0
        y = np.tanh(y / r * 0.9) * r / 0.9; y = band(y, lo, hi) * (float(np.sqrt(np.mean(q ** 2))) / max(1e-9, float(np.sqrt(np.mean(y ** 2))))) * 0.86; x = x * (1 - m) + y * m
    x *= 10 ** (min(24.0, VOICE - lufs(x)) / 20); wet = np.zeros_like(x)
    said = _mask(n, spoken(scenes, fps), 0.03)
    for e, spans in places(scenes, fps).items(): wet += tail(e, x * said * _mask(n, spans))
    return x + wet


def small_speaker(x: np.ndarray) -> np.ndarray:
    """Un golpe grave que se oye en el móvil: el oído pone la nota que falta si oye sus armónicos. Lo que retumba seguido (un motor) lleva menos, que zumbaría; y fuera lo que solo gasta volumen."""
    low = band(x, 40, 150); q = level(low, win=0.05); r = q / np.maximum(level(low, win=0.8), 1e-6); e = stretch(np.maximum(q, 1e-6), len(x)); w = stretch(np.clip(1.3 * r - 0.95, 0.3, 1.0), len(x)); u = low / (1.2 * e)
    return band(x, 30, 19000) - 0.3 * low + band((np.tanh(5 * u) + 0.4 * np.abs(u)) * e * w, 240, 1500) * 1.4


CLEAR = 7.0      # dB que cada palabra saca al resto, medidos en el altavoz del móvil


def protect(V: np.ndarray, rest: np.ndarray, scenes: list[dict], fps: int) -> tuple[np.ndarray, dict]:
    """Cada palabra se entiende: si un golpe o la música la tapan en el altavoz del móvil, lo de debajo baja justo en esa palabra. Devuelve la ganancia y el resumen (C-74)."""
    v, r = level(band(V, 250, 9000), 0.01, 0.04), level(band(rest, 250, 9000), 0.01, 0.04); g = np.ones(len(v)); had = []; fixed = 0; talk = 0.25 * np.percentile(v, 85)
    for w in [w for s in scenes for w in s.get("words") or []]:
        a, z = max(0, int(w["s"] / fps * 100) - 2), int(w["e"] / fps * 100) + 3; q = v[a:z]; loud = q > talk   # solo donde de verdad hay voz: la alineación deja palabras un pelo fuera
        if loud.sum() < 4: continue
        d = 20 * np.log10(np.sqrt(np.mean(q[loud] ** 2)) / max(1e-6, float(np.sqrt(np.mean(r[a:z][loud] ** 2))))); had.append(d)
        if d < CLEAR: g[max(0, a - 3):z + 2] = np.minimum(g[max(0, a - 3):z + 2], 10 ** (max(-9.0, d - CLEAR) / 20)); fixed += 1
    return follow(g, 0.02, 0.12), {"words": len(had), "covered": fixed, "worst_db": round(float(min(had)), 1) if had else None}


THIRDS = [250 * 2 ** (i / 3) for i in range(17)]   # de 250 Hz a 10 kHz: lo que suena en un móvil
HEARD, LIFT = 3.0, 6.0   # dB que cada efecto saca a lo demás en su mejor banda, y lo más que se le sube para llegar


def effects(S: np.ndarray) -> list[tuple[float, float]]:
    """Dónde empieza y acaba cada golpe de la pista de efectos (s): donde sube de golpe."""
    q = level(band(S, 250, 10000), 0.01, 0.03); top = float(q.max()) if len(q) else 0.0; out: list[tuple[float, float]] = []
    if top <= 1e-6: return out
    i = 0
    while i < len(q):
        was = float(q[max(0, i - 8):i].min()) if i else 0.0
        if q[i] < 0.06 * top or q[i] < 2.2 * was: i += 1; continue
        k = i + int(np.argmax(q[i:i + 12])); z = k + 1
        while z < len(q) and z - i < 60 and q[z] > 0.3 * q[k]: z += 1
        out.append((i * 0.01, z * 0.01)); i = z + 2
    return out


def over(x: np.ndarray, bed: np.ndarray) -> float:
    """Cuánto se le oye por encima de lo demás (dB), en su mejor tercio de octava y en su mejor décima. Medida de Emp021/cabron-shorts (`plan/sound_check.py`, MIT)."""
    w, h = int(0.06 * SR), int(0.02 * SR); f = np.fft.rfftfreq(w, 1 / SR); win = np.hanning(w); x, bed = x.mean(axis=1), bed.mean(axis=1); m = max(1, 1 + (len(x) - w) // h)
    def E(y):
        y = np.pad(y, (0, max(0, w - len(y)))); P = np.abs(np.fft.rfft(np.stack([y[i * h:i * h + w] for i in range(m)]) * win, axis=1)) ** 2
        return np.stack([P[:, (f >= a) & (f < b)].sum(axis=1) for a, b in zip(THIRDS, THIRDS[1:])], axis=1) + 1e-9
    a, b = E(x), E(bed); r = np.where(a > a.max() * 0.01, 10 * np.log10(a / b), -99).max(axis=1)
    return float(np.convolve(r, [0.5, 0.5], "valid").max() if len(r) > 1 else r[0])


def audible(S: np.ndarray, bed: np.ndarray, spots: list[tuple[float, float]]) -> tuple[np.ndarray, list[float]]:
    """CADA EFECTO SE OYE EN EL MÓVIL (29-12-2026): el que queda tapado por la voz y la música sube lo justo. Devuelve la ganancia y cuánto saca cada uno antes de tocarlo."""
    g = np.ones(max(1, int(np.ceil(len(S) / SR / 0.01)))); had = []
    for a, z in spots:
        i, j = int(a * SR), max(int(z * SR), int((a + 0.06) * SR)); d = over(S[i:j], bed[i:j]); had.append(d)
        if d < HEARD: q = g[max(0, int(a * 100) - 2):int(z * 100) + 3]; np.maximum(q, 10 ** (min(LIFT, HEARD - d) / 20), out=q)
    return follow(g, 0.04, 0.02), had


def build(voice_wav: Path, music_wav: Path, sfx_wav: Path | None, dur: float, lead: float, scenes: list[dict], fps: int, music_lufs: float, dest: Path, *, ambient: bool = True, stems: dict | None = None) -> dict:
    n = int(dur * SR); fit = lambda x: np.vstack([x[:n], np.zeros((max(0, n - len(x)), 2))]); V = voice(voice_wav, lead, n, scenes, fps); env = level(V); talk = env > max(2e-4, 0.18 * np.percentile(env, 90)); said = talk.any()   # sin voz (vista previa con `--voice silence`), cada cosa a su volumen y ya
    M = fit(read(music_wav)); M *= 10 ** ((music_lufs - lufs(M)) / 20); q = level(M, 0.05, 1.2); on = q > max(1e-6, 0.15 * np.percentile(q, 90))
    if on.any(): M = M * stretch(np.clip((np.median(q[on]) / np.maximum(q, 1e-6)) ** 0.45, 0.62, 1.25), n)   # las partes llenas de la pieza no se comen la voz ni las flojas se pierden
    if on.any() and said: q = level(band(M, 420, 9000), 0.05, 0.2)[on]; M *= 10 ** (np.clip(-MUSIC_UNDER - 20 * np.log10(np.median(q) / np.median(level(band(V, 420, 9000), 0.05, 0.2)[talk[::5]])), -4, 3) / 20)
    duck = follow(np.where(talk, 10 ** (-DUCK_DB / 20), 1.0), 0.05, 0.32); M = M * stretch(duck, n)
    S = np.zeros((n, 2))
    if sfx_wav is not None:
        S = small_speaker(fit(read(sfx_wav))); q = level(S, 0.05, 0.2); on = q > 0.05 * max(1e-9, q.max())
        if on.any(): S *= (float(np.percentile(env[talk], 50)) if said else 0.12) * 10 ** (-SFX_UNDER / 20) / max(1e-9, float(np.percentile(q[on], 88)))
        S = S * stretch(follow(np.where(talk, 10 ** (-1.5 / 20), 1.0), 0.03, 0.2), n); top = 0.55; a = np.abs(S); o = a > top; S[o] = np.sign(S[o]) * (top + 0.25 * np.tanh((a[o] - top) / 0.25))
    A = np.zeros((n, 2))
    if ambient:
        from . import ambience
        from .score import quiet
        g = np.where(talk, 1.0, 10 ** (3 / 20)); t = np.arange(len(g)) * 0.01
        for a, z in quiet(scenes, fps, dur): g[(t >= a) & (t < z)] = 10 ** (9 / 20)   # «SILENCE.»: se oye el sitio
        A = fit(ambience.build(scenes, fps, dur)) * stretch(follow(g, 0.12, 0.3), n)   # en las pausas el sitio se asoma
    spots = effects(S); up, had = audible(S, V + M + A, spots); S = S * stretch(up, n)
    safe, clear = protect(V, M + S + A, scenes, fps); M, S, A = (q * stretch(safe, n) for q in (M, S, A))
    X = V + M + S + A; k = 10 ** ((MASTER - lufs(X)) / 20); dest.parent.mkdir(parents=True, exist_ok=True)
    for _ in range(3):   # el tope baja un pelo el conjunto: se mide y se repone
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-af", f"aresample=192000,alimiter=limit={10 ** (TOP_DB / 20):.4f}:attack=2:release=60:level=disabled,aresample=48000", "-c:a", "pcm_s16le", str(dest)], input=(X * k).astype(np.float32).tobytes(), check=True, timeout=900)
        got = lufs(read(dest))
        if abs(MASTER - got) < 0.2: break
        k *= 10 ** (min(1.0, MASTER - got) / 20)
    lost = [round(a, 2) for a, z in spots if over(S[int(a * SR):int(max(z, a + 0.06) * SR)], (V + M + A)[int(a * SR):int(max(z, a + 0.06) * SR)]) < 0]   # los que ni así
    if stems is not None: stems.update(voice=V, music=M, sfx=S, amb=A)
    return {"master_lufs": round(got, 1), "clear": {**clear, "now_db": protect(V, M + S + A, scenes, fps)[1]["worst_db"]}, "far": [(round(a, 1), round(z, 1), k) for a, z, k in far_voices(scenes, fps)], "echo": sorted(places(scenes, fps)), "effects": {"n": len(spots), "buried": sum(d < 0 for d in had), "lost": lost}}
