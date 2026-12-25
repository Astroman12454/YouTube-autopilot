"""Energía de la voz limpia por fotograma. Nunca animar la boca con el bombo o los efectos."""
import functools
import gzip
import re
from pathlib import Path

import numpy as np

from .pauses import read


def envelope(path: Path, fps: int, frames: int, lead_s: float) -> list[float]:
    """RMS con una ventana centrada en cada fotograma y normalización robusta a los picos."""
    samples, sr = read(path)
    centers = np.rint((np.arange(frames) / fps - lead_s) * sr).astype(int)
    radius = round(sr * 0.024)
    a = np.clip(centers - radius, 0, len(samples))
    b = np.clip(centers + radius, 0, len(samples))
    energy = np.concatenate(([0.0], np.cumsum(samples ** 2, dtype=np.float64)))
    rms = np.sqrt((energy[b] - energy[a]) / (2 * radius))
    ref = max(0.001, np.percentile(rms, 95))
    level = np.clip((rms / ref - 0.025) / 0.975, 0, 1)
    # Un poco de anticipación y relajación de la mandíbula. El silencio sigue en cero.
    smoothed = np.convolve(np.pad(level, 1), [0.2, 0.65, 0.15], mode="valid")
    return np.round(np.sqrt(smoothed), 3).tolist()


# ------------------------------------------------------------------ LA BOCA SIGUE EL SONIDO (26-12-2026, Luis: «dale con las… haz todos los arreglos que puedas»; C-79)
# Hasta hoy la forma salía de las LETRAS repartidas en lo que dura la palabra, con cuatro formas («enough» acababa en H, «phone» empezaba en P). Ahora: cómo se pronuncia (CMUdict), dónde cae cada
# sonido de verdad (se busca en la voz: las eses tienen agudos, las vocales volumen y las emes y pes un hueco) y once formas dibujadas (ClaySpeech.ts). De paso sale qué palabras van con fuerza y
# en qué momento justo, para que la cabeza y las manos golpeen ahí (`accents`, Natural.ts).
#   . reposo · m labios juntos · f dientes en el labio · t lengua entre los dientes · l lengua arriba · s dientes juntos · h dientes con morro (sh) · r · u morro · o redonda · e estirada · a media · A abierta
SHAPE = {**dict.fromkeys(("P", "B", "M"), "m"), **dict.fromkeys(("F", "V"), "f"), **dict.fromkeys(("TH", "DH"), "t"), "L": "l", **dict.fromkeys(("S", "Z", "T", "D", "N"), "s"), **dict.fromkeys(("SH", "ZH", "CH", "JH"), "h"),
         "R": "r", "ER": "r", **dict.fromkeys(("W", "UW", "UH"), "u"), **dict.fromkeys(("AO", "OW", "OY"), "o"), **dict.fromkeys(("IY", "IH", "EY", "Y"), "e"), **dict.fromkeys(("EH", "AE", "AH"), "a"), **dict.fromkeys(("AA", "AY", "AW"), "A"), **dict.fromkeys(("K", "G", "NG", "HH"), "k")}
GLIDE = {"AY": "e", "EY": "e", "OY": "e", "AW": "u", "OW": "u"}      # el final de los diptongos
OPEN = {".": 0.0, "m": 0.0, "f": 0.3, "t": 0.42, "l": 0.55, "s": 0.34, "h": 0.5, "r": 0.5, "u": 0.45, "o": 0.85, "e": 0.55, "a": 0.8, "A": 1.0, "k": 0.4}
LONG = {**dict.fromkeys(("P", "B", "T", "D", "K", "G"), 55), **dict.fromkeys(("M", "N", "NG", "L", "R", "W", "Y", "HH", "DH"), 60), **dict.fromkeys(("F", "V", "TH"), 80), **dict.fromkeys(("S", "Z", "SH", "ZH", "CH", "JH"), 105)}   # ms
LITTLE = set("a an the to of and or but in on at for with by from as is are was were be been am i you he she it we they me him her us them my your his its our their this that there so if then than do does did have has had will would can could just not no yes up out off".split())
AHEAD = 0.033      # la boca va un fotograma por delante del sonido, como en los dibujos


@functools.lru_cache(maxsize=1)
def _dict() -> dict[str, list[str]]:
    with gzip.open(Path(__file__).with_name("data") / "cmudict.gz", "rt", encoding="utf-8") as f:
        return {w: p.split() for w, _, p in (line.rstrip("\n").partition(" ") for line in f)}


_RULES = [(re.compile(a), b.split()) for a, b in (
    (r"tion|sion", "SH AH0 N"), (r"tch|ch", "CH"), (r"sh", "SH"), (r"th", "TH"), (r"ph|f+", "F"), (r"igh", "AY1"), (r"ck|k+|q", "K"), (r"wh|w", "W"), (r"ng", "NG"), (r"oo|ew|ue", "UW1"), (r"ee|ea|ie", "IY1"), (r"ou|ow", "AW1"), (r"oa", "OW1"), (r"ai|ay|ei|ey", "EY1"),
    (r"au|aw", "AO1"), (r"oi|oy", "OY1"), (r"ar", "AA1 R"), (r"er|ir|ur", "ER1"), (r"or", "AO1 R"), (r"a", "AE1"), (r"e", "EH1"), (r"i", "IH1"), (r"o", "AA1"), (r"u", "AH1"), (r"y$", "IY0"), (r"y", "Y"), (r"b+", "B"), (r"c(?=[eiy])", "S"), (r"c+", "K"), (r"d+", "D"), (r"g+", "G"),
    (r"h", "HH"), (r"j", "JH"), (r"l+", "L"), (r"m+", "M"), (r"n+", "N"), (r"p+", "P"), (r"r+", "R"), (r"s+", "S"), (r"t+", "T"), (r"v+", "V"), (r"x", "K S"), (r"z+", "Z"))]


_NUM = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TEN = "twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n: int) -> str:
    """Un número en letras, como lo lee la voz: 911 → «nine hundred eleven»."""
    for v, w in ((1_000_000_000, "billion"), (1_000_000, "million"), (1000, "thousand"), (100, "hundred")):
        if n >= v: return f"{spell(n // v)} {w}" + (f" {spell(n % v)}" if n % v else "")
    return _NUM[n] if n < 20 else _TEN[n // 10 - 2] + (f" {_NUM[n % 10]}" if n % 10 else "")


def pron(word: str) -> list[str]:
    """Los sonidos de una palabra (ARPAbet, con el acento en las vocales). Las que no están en el diccionario, por reglas; las cifras, en letras («$20» → «twenty dollars»)."""
    if re.search(r"\d", word):
        q = re.sub(r"(?<=\d)(st|nd|rd|th)\b", "", word.lower().replace(",", "")); t = " ".join(re.findall(r"[a-z]+", re.sub(r"\d+", lambda m: f" {spell(int(m[0][:12]))} ", q.replace("%", " percent ")))) + (" dollars" if "$" in word else "")
        return [p for w in t.split() for p in pron(w)]
    w = re.sub(r"[^a-z']", "", word.lower().replace("’", "'")).strip("'"); D = _dict()
    for q in (w, w.replace("'", ""), w[:-2] if w.endswith("'s") else w):
        if q in D: return D[q] + (["Z"] if q != w and w.endswith("'s") and not w.replace("'", "") in D else [])
    for a, b, z in (("s", "", ["Z"]), ("ing", "", ["IH0", "NG"]), ("ed", "", ["D"]), ("er", "", ["ER0"]), ("ing", "e", ["IH0", "NG"]), ("ed", "e", ["D"]), ("in'", "ing", [])):   # derivadas de una que sí está
        if w.endswith(a) and w[: -len(a)] + b in D: return D[w[: -len(a)] + b] + z
    out: list[str] = []; i = 0; q = re.sub(r"(?<=[bcdfgklmnprstvz])e$", "", w.replace("'", ""))
    while i < len(q):
        for rx, ph in _RULES:
            m = rx.match(q, i)
            if m and m.end() > i: out += ph; i = m.end(); break
        else: i += 1
    return out or ["AH0"]


def _hear(path: Path, hop: float = 0.01) -> tuple[np.ndarray, np.ndarray]:
    """Volumen (0–1) y silbido (0–1: cuánto hay por encima de 3,8 kHz) de la voz, cada 10 ms."""
    x, sr = read(path); n = int(sr * 0.025); h = int(sr * hop); m = max(1, (len(x) - n) // h + 1); w = np.hanning(n); fr = np.fft.rfftfreq(n, 1 / sr); hi = fr > 3800; E = np.empty(m); S = np.empty(m)
    for i in range(0, m, 2000):
        k = np.arange(i, min(m, i + 2000)); P = np.abs(np.fft.rfft(np.stack([x[j * h:j * h + n] for j in k]) * w, axis=1)) ** 2; t = P.sum(1) + 1e-12; E[k] = t; S[k] = P[:, hi].sum(1) / t
    db = 10 * np.log10(E); top = np.percentile(db, 95); return np.clip((db - top + 34) / 34, 0, 1.1), np.clip(S * 1.7, 0, 1)


def _want(p: str) -> int:
    return 0 if p[:2] in ("AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW") and p != "HH" else 1 if p in ("P", "B", "T", "D", "K", "G") else 2 if p in ("S", "Z", "SH", "ZH", "CH", "JH") else 3 if p in ("F", "V", "TH", "DH", "HH") else 4


def place(ph: list[str], n: int, e: np.ndarray | None = None, s: np.ndarray | None = None) -> list[tuple[int, int]]:
    """Reparte `n` tramos de 10 ms entre los sonidos de una palabra: por lo que suelen durar y, si hay voz, por cómo suena cada tramo (programación dinámica)."""
    base = np.array([(175 if p[:-1] in GLIDE else 135) * (1.15 if p.endswith("1") else 0.72 if p.endswith("0") else 1.0) if _want(p) == 0 else LONG.get(p, 60) for p in ph], float); want = base / base.sum() * n; K = len(ph)
    if n < 2 * K or e is None or s is None:
        c = np.round(np.concatenate([[0], np.cumsum(want)])).astype(int); return [(int(a), int(b)) for a, b in zip(c, c[1:])]
    e = e / max(0.3, float(e.max())); cost = np.stack([(1 - e) + 0.8 * s, 0.9 * e + 0.2 * s, 1.3 * (1 - s) + 0.2 * (1 - e), 0.5 * np.abs(e - 0.45) + 0.5 * np.abs(s - 0.4), 0.6 * np.abs(e - 0.62) + 0.7 * s])
    cum = np.concatenate([np.zeros((5, 1)), np.cumsum(cost, 1)], 1); best = np.full(n + 1, np.inf); best[0] = 0; back = []
    for k, p in enumerate(ph):
        c = cum[_want(p)]; new = np.full(n + 1, np.inf); arg = np.zeros(n + 1, int); lo = 2 * (k + 1)
        for t in range(lo, n - 2 * (K - k - 1) + 1):
            a = np.arange(2 * k, t - 1); d = t - a; v = best[a] + c[t] - c[a] + 2.2 * (d - want[k]) ** 2 / (want[k] + 3) / 3; j = int(np.argmin(v)); new[t] = v[j]; arg[t] = a[j]
        best = new; back.append(arg)
    t = n; out = []
    for k in range(K - 1, -1, -1): a = int(back[k][t]); out.append((a, t)); t = a
    return out[::-1]


def headline_words(scenes: list[dict]) -> set[str]:
    """Las palabras en amarillo de los titulares: se dicen con fuerza."""
    return {re.sub(r"[^a-z']", "", w) for s in scenes for b in (s.get("visual") or {}).get("beats") or [] for w in str(b.get("hi") or "").lower().split()} - LITTLE - {""}


def track(words: list[dict], frames: int, fps: int, lead_s: float = 0.0, path: Path | None = None, level: list[float] | None = None, loud: set[str] = frozenset()) -> dict:
    """La boca de cada fotograma (`mouth`, una letra), su apertura (`level`) y los golpes de voz (`accents`: [segundo, fuerza 0–1])."""
    E = S = None
    if path is not None: E, S = _hear(path)
    seq = [(" ", 0.0, 0.0)]; cand: list[tuple[float, float]] = []; closed: list[tuple[float, float, str]] = []; W = [w for w in words if re.search(r"[A-Za-z0-9^]", str(w.get("w", "")))]
    for i, w in enumerate(W):
        t0, t1 = w["s"] / fps, (w["e"] + 1) / fps; raw = str(w["w"]); n = max(2, int(round((t1 - t0) * 100))); a = int(round((t0 - lead_s) * 100)); e = s = None
        if E is not None and 0 <= a and a + n <= len(E): e, s = E[a:a + n], S[a:a + n]
        if "^" in raw or "*" in raw:   # lo que va con pitido no se lee en los labios: boca abierta, dientes apretados y otra vez
            for k in range(0, n, 14): seq.append(("a" if k // 14 % 2 == 0 else "s", t0 + k / 100, t0 + min(n, k + 14) / 100))
            cand.append((t0 + 0.06, 1.25)); continue
        ph = [p for part in re.split(r"[-–—/]", raw) if re.search(r"[A-Za-z]", part) for p in pron(part)] or ["AH1"]; spans = place(ph, n, e, s); hit = None
        for p, (x, y) in zip(ph, spans):
            q = p.rstrip("012"); c = SHAPE.get(q, "k"); u, v = t0 + x / 100, t0 + y / 100
            if q in GLIDE and v - u > 0.09: m = u + 0.6 * (v - u); seq += [(c, u, m), (GLIDE[q], m, v)]
            else: seq.append((c, u, v))
            if c in "mf": closed.append((u, v, c))
            if p.endswith("1") and hit is None: hit = u + 0.35 * (v - u)
        bare = re.sub(r"[^a-z']", "", raw.lower()); vol = float(np.percentile(e, 85)) if e is not None else 0.8; near = [q for q in W[max(0, i - 4):i + 5]]
        if E is not None:
            ref = [float(np.percentile(E[b:b + c], 85)) for q in near for b, c in [(int((q["s"] / fps - lead_s) * 100), max(2, int((q["e"] + 1 - q["s"]) / fps * 100)))] if 0 <= b and b + c <= len(E)]; vol = 0.5 + 2.2 * (vol - float(np.mean(ref or [vol])))
        last = i + 1 == len(W) or W[i + 1]["s"] - w["e"] >= 5 or raw.rstrip("\"'”").endswith((".", "!", "?", ","))
        cand.append((hit if hit is not None else t0 + 0.3 * (t1 - t0), (0.12 if bare in LITTLE else 0.55) + 0.45 * vol + 0.3 * min(1.0, n / 100 / 0.45) + (0.18 if last else 0) + (0.3 if bare in loud else 0) + (0.2 if raw.rstrip("\"'”").endswith("!") else 0)))
    # de letras con su tiempo a fotogramas
    st = np.array([a for _, a, _ in seq]); T = (np.arange(frames) + 0.5) / fps + AHEAD; k = np.searchsorted(st, T, "right") - 1; M = [seq[j][0] if T[f] < seq[j][2] and seq[j][0] != " " else "." for f, j in enumerate(k)]
    for a, b, c in closed:   # una eme, una pe o una efe siempre se llegan a ver
        f = int(round(((a + b) / 2 - AHEAD) * fps - 0.5)); f = max(0, min(frames - 1, f)); M[f] = c
    keep = {f for f in range(frames) if M[f] in "mf"}
    for f in range(1, frames - 1):   # una forma de un solo fotograma es un temblor, no un sonido: se la queda la de al lado (menos labios juntos y dientes en el labio, que son los que se leen)
        if f not in keep and M[f] != "." and M[f - 1] != M[f] != M[f + 1]:
            p, q = M[f - 1], M[f + 1]; M[f] = q if p in ".mf" and q not in ".mf" else p if p not in ".mf" else M[f]
    for w in W:   # toda palabra abre la boca aunque dure tres fotogramas
        a, z = max(0, w["s"] - 1), min(frames, w["e"] + 1); vow = next((SHAPE[p.rstrip("012")] for p in pron(str(w["w"])) if p[-1] in "12"), "a")
        if z - a >= 2 and not any(M[f] in "aAoeur" for f in range(a, z)): M[(a + z) // 2] = vow
    for f in range(2, frames - 2):   # y la vocal de una palabra corta («it», «the») dura dos fotogramas: el de al lado se lo cede
        if M[f] not in ".mf" and M[f - 1] != M[f] != M[f + 1] and M[f] in "aAoeu":
            q = next((q for q in (f + 1, f - 1) if M[q] not in ".mf" and (M[2 * q - f] == M[q] or M[q] not in "aAoeu")), None)
            if q is not None: M[q] = M[f]
    f = 0
    while f < frames:   # entre dos palabras seguidas no se cierra la boca
        if M[f] == ".":
            z = f
            while z < frames and M[z] == ".": z += 1
            if 0 < f and z < frames and z - f <= 3:
                M[f:z] = [M[f - 1] if M[f - 1] not in "mf" else M[z]] * (z - f)   # aguanta la forma que llevaba (una «k» de un fotograma entre medias era otro temblor)
            f = z
        else: f += 1
    L = level or [0.75] * frames; lv = [0.001 if c == "m" else 0.0 if OPEN[c] == 0 else round(max(0.16, OPEN[c] * (0.42 + 0.58 * min(1.0, 1.15 * float(L[i])))), 3) for i, c in enumerate(M)]
    # golpes: los más fuertes, uno por cada medio segundo largo
    A: list[tuple[float, float]] = []; mean = float(np.mean([c for _, c in cand])) if cand else 0.0
    for at, v in sorted(cand, key=lambda q: -q[1]):
        if v >= 0.92 * mean and all(abs(at - b) >= 0.52 for b, _ in A): A.append((at, v))
    top = max((v for _, v in A), default=1.0); return {"mouth": "".join(M), "level": lv, "accents": [[round(at, 3), round(min(1.0, 0.35 + 0.65 * (v / top) ** 2), 2)] for at, v in sorted(A)]}
