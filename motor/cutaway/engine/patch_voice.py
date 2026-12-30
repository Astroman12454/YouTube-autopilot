"""CAMBIAR UNA FRASE SIN GRABAR TODA LA VOZ (29-12-2026, Luis: «no tener que volver a renderizar un vídeo entero solo por 5 segundos, y todo eso»).

Con una palabra distinta se pedía otra vez la narración entera: una petición del cupo, otra entonación en todo el vídeo y todos los planos corridos, así que había que dibujarlo todo. Ahora cada render
guarda su voz ya terminada (`voz.wav`, con su ritmo, sus pausas y sus pitidos) y lo que se dice en cada escena (`voz.json`). Si cambian unas escenas, se graban solo esas, pasan por los mismos
arreglos que pasó la primera (mismo ritmo), se ponen al volumen de lo que tienen al lado y se encajan. Lo demás es la misma grabación, muestra a muestra, y se corre un número ENTERO de fotogramas:
sus planos no cambian y se aprovechan (takes.py). Si cambia más de la mitad, o algo no cuadra, se graba entera, como siempre.
"""
from __future__ import annotations

import difflib
import json
import os
import shutil
from pathlib import Path

import numpy as np

FPS = 30
MOST = 0.5          # más de la mitad del texto nuevo: mejor una toma entera
EDGE = 0.04         # se corta como mucho 40 ms antes de la palabra, y siempre en el silencio


def same_voice(engine: str, mode: str, good: str) -> bool:
    """¿Es la voz que se usaría ahora? Una de reserva no se guarda para siempre: en cuanto hay cupo de la buena, se graba entera."""
    return "kokoro" in engine if mode == "kokoro" else engine == good


def key(s: dict) -> str:
    return json.dumps([s.get("narration"), s.get("speaker"), s.get("says")], ensure_ascii=False)


def keep(ep: dict, voice_wav: Path, timed: list, lead: float, engine: str, tempo: float | None, out: Path, method: str = "forced", match: float | None = None) -> None:
    """Al acabar de preparar la voz: queda guardada como va en el vídeo, para la próxima vez."""
    from .timeline import scene_word_counts
    shutil.copyfile(voice_wav, out / "voz.wav")
    (out / "voz.json").write_text(json.dumps({"engine": engine, "lead": lead, "tempo": tempo, "method": method, "match": match, "scenes": [{"id": s["id"], "key": key(s), "words": n} for s, n in zip(ep["scenes"], scene_word_counts(ep))],
                                             "timed": [[round(float(a), 7), round(float(b), 7), w] for a, b, w in timed]}, ensure_ascii=False), encoding="utf-8")


def matched(old: list[str], new: list[str]) -> dict[int, int]:
    """{escena nueva: escena de antes} de las que dicen lo mismo, en el mismo orden."""
    return {b + k: a + k for a, b, n in difflib.SequenceMatcher(None, old, new, autojunk=False).get_matching_blocks() for k in range(n)}


def _spans(counts: list[int]) -> list[tuple[int, int]]:
    out, i = [], 0
    for n in counts:
        out.append((i, i + n)); i += n
    return out


def _loud(y: np.ndarray, sr: int) -> float:
    """Volumen de lo que suena (sin contar los silencios)."""
    f = max(1, int(0.02 * sr)); n = len(y) // f
    if n < 3:
        return 0.0
    r = np.sqrt((y[:n * f].reshape(n, f) ** 2).mean(1) + 1e-12); r = r[r > 0.1 * r.max()]
    return float(np.median(r)) if len(r) else 0.0


def splice(old: tuple[np.ndarray, list, list[int]], new: tuple[np.ndarray, list, list[int]] | None, where: list[tuple[str, int]], sr: int) -> tuple[np.ndarray, list]:
    """Monta la voz. `where`: para cada escena, ("old" | "new", cuál). Cada bloque de escenas seguidas en su grabación va entero, sin tocar. Entre bloque y bloque, la pausa que había ahí, alargada menos de
    un fotograma para que lo de antes caiga en el mismo punto de su fotograma."""
    src = {"old": old, "new": new}; B: list[list] = []
    for k, i in where:
        if B and B[-1][0] == k and B[-1][2] == i - 1:
            B[-1][2] = i
        else:
            B.append([k, i, i])
    def ends(b):   # (primera palabra, última, segundos de silencio de su grabación antes y después)
        y, T, C = src[b[0]]; S = _spans(C); w0, w1 = S[b[1]][0], S[b[2]][1]
        return w0, w1, T[w0][0] - (T[w0 - 1][1] if w0 else 0.0), (T[w1][0] if w1 < len(T) else len(y) / sr) - T[w1 - 1][1]
    E = [ends(b) for b in B]
    def pause(n):   # la que había justo antes del bloque de siempre; si no, la que había después
        w0, before, after = E[n + 1][0], E[n + 1][2], E[n][3]
        return min(0.6, before if B[n + 1][0] == "old" and w0 else after if B[n][0] == "old" else 0.36)
    level, out, words, at, total = _loud(old[0], sr), [], [], 0.0, 0
    for n, (k, _, _) in enumerate(B):
        y, T, _ = src[k]; w0, w1, before, after = E[n]; first, last = T[w0][0], T[w1 - 1][1]; head = first if n == 0 and w0 == 0 else min(EDGE, max(0.0, before / 2))
        at = head if n == 0 else words[-1][1] + pause(n - 1)
        if k == "old":   # un número entero de fotogramas
            at = first + np.ceil((at - first) * FPS - 1e-6) / FPS
        tail = after if n == len(B) - 1 else max(0.0, min(after - (EDGE if w1 < len(T) else 0), pause(n) - EDGE))
        x = y[int(round((first - head) * sr)):int(round((last + tail) * sr))].astype(np.float32).copy()
        if k == "new" and level > 0 and (q := _loud(x, sr)) > 0:
            x *= float(np.clip(level / q, 0.5, 2.0))
        r = min(int(0.006 * sr), len(x) // 4)   # sin chasquidos en la unión
        if r and n:
            x[:r] *= np.linspace(0, 1, r)
        if r and n < len(B) - 1:
            x[-r:] *= np.linspace(1, 0, r)
        i0 = int(round((at - head) * sr)); out.append((i0, x)); total = max(total, i0 + len(x))
        words += [(t0 - first + at, t1 - first + at, w) for t0, t1, w in T[w0:w1]]
    v = np.zeros(total, np.float32)
    for i0, x in out:
        v[i0:i0 + len(x)] += x
    return v, words


def previous(ep_id: str, dest: Path) -> dict | None:
    """La voz terminada del último render de este vídeo (rama `renders`)."""
    from .takes import _raw
    repo, token = os.environ.get("GITHUB_REPOSITORY", ""), os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
    if not repo:
        return None
    meta, wav = (_raw(repo, f"contents/cutaway_out/{ep_id}/{f}?ref=renders", token) for f in ("voz.json", "voz.wav"))
    if not meta or not wav:
        return None
    dest.write_bytes(wav)
    try:
        return json.loads(meta)
    except ValueError:
        return None


def mend(ep: dict, was: dict, old_wav: Path, out: Path, record, log=None) -> dict | None:
    """{"wav", "timed", "kept"} con la voz de antes y solo las escenas nuevas grabadas, o `None` si hay que grabarla entera. `record(sub, tempo)` graba y arregla esas escenas: (wav, tiempos, motor)."""
    from .pauses import read, write
    from .timeline import scene_word_counts
    counts = scene_word_counts(ep); same = matched([s["key"] for s in was["scenes"]], [key(s) for s in ep["scenes"]]); todo = [i for i in range(len(ep["scenes"])) if i not in same]
    if not same or sum(counts[i] for i in todo) > MOST * max(1, sum(counts)):
        return None
    y, sr = read(old_wav); old = (y, [tuple(w) for w in was["timed"]], [s["words"] for s in was["scenes"]]); new = None
    if sum(old[2]) != len(old[1]):
        return None
    if todo:
        wav, timed, engine = record({**ep, "scenes": [ep["scenes"][i] for i in todo]}, was.get("tempo"))
        if engine != was["engine"] or sum(counts[i] for i in todo) != len(timed):
            raise RuntimeError(f"la frase nueva no cuadra con la voz que había ({engine} / {was['engine']}, {len(timed)} palabras)")
        z, sr2 = read(wav)
        if sr2 != sr:
            z = np.interp(np.arange(int(len(z) * sr / sr2)) * sr2 / sr, np.arange(len(z)), z).astype(np.float32)
        new = (z, timed, [counts[i] for i in todo])
    where = [("old", same[i]) if i in same else ("new", todo.index(i)) for i in range(len(ep["scenes"]))]
    if where == [("old", i) for i in range(len(was["scenes"]))]:
        dest, timed = old_wav, old[1]
    else:
        v, timed = splice(old, new, where, sr); dest = out / "voice_mended.wav"; write(dest, v, sr)
    if log:
        log.log("voice_mended", new=[ep["scenes"][i]["id"] for i in todo], kept=len(same), words=sum(counts[i] for i in todo))
    return {"wav": Path(dest), "timed": timed, "kept": same}


def restore(props: dict, old: dict, kept: dict[int, int]) -> int:
    """La boca, el volumen y los golpes de voz de las escenas que no se han grabado, los que ya tenían (se miden sobre el vídeo entero y una frase nueva los movía una pizca a todos). Devuelve cuántas."""
    n = 0; fps = int(props.get("fps") or FPS); mouth, level = list(props.get("mouth") or ""), list(props.get("voiceLevel") or []); acc = list(props.get("accents") or [])
    for i, j in kept.items():
        s, o = props["scenes"][i], old["scenes"][j]; a, b, m = s["start"], o["start"], s["frames"]
        if m != o["frames"] or not mouth or not old.get("mouth"):
            continue
        mouth[a:a + m] = list(old["mouth"][b:b + m]); level[a:a + m] = old["voiceLevel"][b:b + m]
        inside = lambda q, x: x - 0.35 <= q[0] * fps < x + m - 0.35   # el mismo margen que `takes.scene_key`: uno justo en el corte no salta a la escena de antes
        acc = [q for q in acc if not inside(q, a)] + [[round(q[0] + (a - b) / fps, 6), *q[1:]] for q in old.get("accents") or [] if inside(q, b)]; n += 1
    if n:
        props["mouth"], props["voiceLevel"] = "".join(mouth), level
        if props.get("accents"):
            props["accents"] = sorted(acc, key=lambda q: q[0])
    return n
