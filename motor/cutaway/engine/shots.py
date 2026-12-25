"""Plan de planos del estilo investigación (2-12-2026).

Norma de Luis (estudio de 19 Shorts virales): composición nueva cada ≤2,2 s. En el 3D cada escena era un único plano de
6–13 s y los vídeos parecían lentos (Hudson: plano medio 4,4 s, máximo 7,9 s). Este módulo es la ÚNICA fuente de verdad
de cuándo corta la cámara: timeline.build() mete `visual.shots` en props y Inv3D.tsx solo los obedece.

- Corte en cada beat (cambio de titular o de pantalla) y relleno para que ningún plano pase de MAX_SHOT_S.
- Cada plano lleva `k`, un contador que el renderizador convierte en encuadre (k % nº de encuadres del decorado);
  dos planos seguidos nunca usan el mismo encuadre.
"""
from __future__ import annotations

MAX_SHOT_S = 2.0      # objetivo interno (la norma pública es ≤2,2 s; dejamos margen)
MIN_SHOT_S = 0.6      # un beat a menos de esto del corte anterior no genera corte propio
RULE_MAX_S = 2.2      # límite que hace fallar la validación


def plan(beat_ats: list[float], dur: float, scene_index: int) -> list[dict]:
    """Devuelve [{"at": s, "k": n}] con at=0 en el primer plano. Garantiza huecos ≤ MAX_SHOT_S."""
    marks = sorted({round(a, 3) for a in beat_ats if 0 < a < dur})
    cuts = [0.0]
    for a in marks:
        if a - cuts[-1] >= MIN_SHOT_S:
            cuts.append(a)
    cuts.append(dur)
    out = [0.0]
    for a, b in zip(cuts, cuts[1:]):
        n = max(1, int(-(-(b - a) // MAX_SHOT_S)))          # trozos iguales ≤ MAX_SHOT_S
        out += [round(a + (b - a) * i / n, 3) for i in range(1, n + 1)]
    out = [x for x in out[:-1]]
    base = scene_index * 3
    return [{"at": at, "k": base + i} for i, at in enumerate(out)]


VIEWS = ["wide", "d0", "close", "low", "d1", "left", "high", "d2", "right"]   # mismo orden que makeViews() en Inv3D.tsx
CURATED = ["wide", "d0", "d1", "d2"]   # encuadres escritos a mano en cada sitio


def planned(plan: list[dict], dur: float, scene_index: int) -> list[dict]:
    """Planos escritos a mano: corte donde dice el plan; si un plano pasa de MAX_SHOT_S se parte en trozos del mismo sitio
    con otro encuadre (nunca dos encuadres iguales seguidos)."""
    out: list[dict] = []
    ends = [p["at"] for p in plan[1:]] + [dur]
    for n, (p, end) in enumerate(zip(plan, ends)):
        a = p["at"]; m = max(1, int(-(-(end - a) // MAX_SHOT_S)))
        # al partir un plano largo solo se usan los encuadres DISEÑADOS del sitio (general + 3 detalles), nunca los genéricos
        first = p.get("view") or CURATED[n % len(CURATED)]
        seq = [first] + [v for v in CURATED if v != first]
        for i in range(m):
            v = seq[i % len(seq)]
            out.append({"at": round(a + (end - a) * i / m, 3), "k": scene_index * 100 + n * 10 + VIEWS.index(v), "base": p["set"], "view": v})
    for x, y in zip(out, out[1:]):   # mismo sitio y mismo encuadre seguidos → el segundo cambia
        if x["base"] == y["base"] and x["view"] == y["view"]:
            j = (CURATED.index(y["view"]) + 1) % len(CURATED) if y["view"] in CURATED else 0; y["view"] = CURATED[j]; y["k"] = y["k"] // 10 * 10 + VIEWS.index(CURATED[j])
    return out


def longest(shots: list[dict], dur: float) -> float:
    ats = [s["at"] for s in shots] + [dur]
    return max(b - a for a, b in zip(ats, ats[1:])) if shots else dur


def toon_plan(visual: dict, words: list[dict], start: int, frames: int, fps: int, pov: bool) -> list[dict]:
    """Subdivide un beat largo sin reiniciar rótulos ni repetir su efecto, cámara o gesto.

    Elegir la palabra más próxima al reparto uniforme dentro del margen disponible.
    Si hay una pausa larga sin palabras, usar el fotograma previsto.
    """
    import math
    limit = round((1.65 if pov else RULE_MAX_S) * fps)
    target = (1.3 if pov else MAX_SHOT_S) * fps
    minimum = round(MIN_SHOT_S * fps)
    marks = [w["s"] - start for w in words]
    beats = visual["beats"]
    ats = [round(b["at"] * fps) for b in beats] + [frames]
    result = []
    bg = visual["bg"]
    for k, beat in enumerate(beats):
        bg = beat.get("bg", bg)
        left, right = ats[k:k + 2]
        if right <= left or right > frames:
            raise ValueError(f"beat {k} fuera de escena: mueve su palabra de entrada")
        count = max(math.ceil((right - left) / limit), round((right - left) / target))
        head = 0
        if isinstance(beat.get("phone"), dict) and count > 1:   # el móvil de cerca se queda lo que da la norma, para que se lea; luego, su reacción (25-12-2026)
            result.append({"at": left / fps, "k": len(result), "beat": k, "extra": False, "loc": {"base": bg}, "view": beat.get("cam", "general")})
            left, head = min(left + limit, right - minimum), 1
            count = 1 + max(1, math.ceil((right - left) / limit), round((right - left) / target))
        for n in range(head, count):
            if n > head:
                remaining = count - n
                ideal = left + (right - left) / (remaining + 1)
                lo = max(left + minimum, right - remaining * limit)
                hi = min(left + limit, right - remaining * minimum)
                nearby = [f for f in marks if lo <= f <= hi and abs(f - ideal) <= fps * 0.25]
                left = min(nearby, key=lambda x: abs(x - ideal), default=max(lo, min(hi, round(ideal))))
            result.append({"at": left / fps, "k": len(result), "beat": k, "extra": n > 0,
                           "loc": {"base": bg}, "view": "general" if n else beat.get("cam", "general")})
    return result


def check_props(props: dict, fps: int = 30) -> list[str]:
    """Errores de ritmo en props ya construidos (vista previa y antes de renderizar)."""
    errs = []
    for s in props.get("scenes", []):
        v = s.get("visual") or {}
        if v.get("kind") != "inv" and not (v.get("kind") == "info" and str(v.get("bg")).startswith("toon_")):
            continue
        dur = s["frames"] / fps
        shots = v.get("shots") or []
        if not shots:
            errs.append(f"{s['id']}: escena 3D sin plan de planos (shots)")
            continue
        m = longest(shots, dur)
        if m > RULE_MAX_S + 1e-6:
            errs.append(f"{s['id']}: plano de {m:.1f} s (norma: composición nueva cada ≤{RULE_MAX_S} s)")
        ks = [x["k"] for x in shots]
        if any(a == b for a, b in zip(ks, ks[1:])):
            errs.append(f"{s['id']}: dos planos seguidos con el mismo encuadre")
    return errs
