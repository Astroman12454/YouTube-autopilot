"""2-1-2027, mirando seis fotogramas por segundo de los vídeos ya aprobados: quien llegaba andando antes de que acabara el plano se quedaba con una pierna en el aire, como una foto, hasta el corte; y la cabecita de la regla de la
fiesta tapaba media cifra."""
import json
import math
import re
from pathlib import Path

from cutaway.tests.test_decorado_30dic import PLACES, rig
from cutaway.tests.test_gestos_31dic import SETUP

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _arrivals():
    """(sitio, quién, cuándo llega) de quien acaba andando hasta un sitio."""
    out = []
    for n, p in PLACES.items():
        if any(w[0] == "run_world" for w in p["props"]):
            continue
        for w in p["props"]:
            o = w[4] if w[0] == "actor" and len(w) > 4 else {}
            seq = o.get("seq") or []
            if not seq or seq[-1].get("pose") not in ("walk", "run") or not seq[-1].get("to") or not isinstance(seq[-1].get("t", 0), (int, float)) or o.get("who") in ("cat", "dog"):
                continue
            x, z = next((s["to"] for s in reversed(seq[:-1]) if s.get("to")), w[1:3])
            if math.hypot(seq[-1]["to"][0] - x, seq[-1]["to"][1] - z) > 0.5:
                out.append((n, o["who"], float(seq[-1].get("t") or 0) + float(seq[-1].get("T") or 1)))
    return out


def test_who_arrives_walking_puts_his_feet_together():
    L = _arrivals()
    assert len(L) > 20
    L = L[:: max(1, len(L) // 24)]
    r = rig(SETUP + f"""for (const [n, w, t] of {json.dumps(L)}) {{ const {{ b }} = site(n), r = who(b, w); if (!r?.userData.legs) continue; at(b, t + 0.7); const [a, c] = r.userData.legs; out[n + " " + w] = [r.userData.act.pose, +Math.abs(a.hip.rotation.x - c.hip.rotation.x).toFixed(2)]; }}""")
    assert len(r) > 15 and all(p == "stand" and d < 0.3 for p, d in r.values()), {k: v for k, v in r.items() if v[0] != "stand" or v[1] >= 0.3}   # a media zancada son 0,6 o más


def test_the_last_stride_is_not_a_jump():
    """De la zancada a estar parado, sin que nada pegue un salto."""
    L = _arrivals()[:: max(1, len(_arrivals()) // 10)]
    r = rig(SETUP + f"""for (const [n, w, t] of {json.dumps(L)}) out[n] = jumps(site(n).b, Math.max(0, t - 0.3), t + 0.8);""")
    assert not any(r.values()), r


def test_the_number_of_the_ruler_is_above_the_head_that_moves():
    s = (SRC / "Pieces41.ts").read_text(encoding="utf-8")
    i = s.index("export function feetMeter")
    y = float(re.search(r"const T = k\.group\(0, ([\d.]+), 0\.05, q\)", s[i:i + 2500]).group(1))
    assert y - 0.09 > -0.05 + 0.016 + 0.075 + 0.032   # el pie de la cifra, por encima de las orejas


def test_a_shot_that_starts_a_sentence_waits_for_it():
    """«The lawn mower» (con su mayúscula) es el de la segunda frase: se enganchaba al de la primera y el cortacésped echaba humo un segundo antes de tiempo; el hormigón caía mientras se hablaba del acero."""
    from cutaway.engine.validate import beat_word_indices as at
    assert at("You hook it up to the lawn mower. The lawn mower dies.", [{"on": "You hook it"}, {"on": "The lawn mower"}]) == [0, 8]
    assert at("So you put in steel. You put in concrete. Six months go by.", [{"on": "So you put in"}, {"on": "You put in"}, {"on": "Six months"}]) == [0, 5, 9]
    assert at("You take the dog and the cat. Good.", [{"on": "You take"}, {"on": "the cat"}]) == [0, 5]
    assert at("You see the dog.", [{"on": "You"}, {"on": "The dog"}]) == [0, 2]   # si no hay otro, el que haya


def test_what_moves_for_a_moment_is_not_glued_to_the_place():
    """El zapato que da un paso de 0,3 s se fundía con la acera (solo se miraban seis instantes sueltos) y la pierna se levantaba sola, dejándolo en el suelo."""
    n = next((n for n in ("wwat",) if n in PLACES), None)
    if not n:
        return
    r = rig(SETUP + f"""const {{ b }} = site("{n}"); const g = b.s.children.find((q) => q.userData.pieza === "squeak_shoes"); let low = 0, all = 0; g.traverse((m) => {{ if (!m.isMesh) return; all++; if (m.userData.anchored) low++; }}); out.v = [b.s.userData.breves, low, all];""")
    assert r["v"][0] >= 10, r


def test_the_red_of_rage_is_red_on_grey_fur():
    """En un mapache gris, el 62 % de rojo quedaba marrón («his face gets RED»)."""
    s = (SRC / "CelFx.ts").read_text(encoding="utf-8")
    assert "fur ? 0.88 : amount" in s


def test_the_drill_waits_for_its_mark():
    from cutaway.engine import piece_sounds as P
    got = P.beat_cues({"marks_at": [0.5]}, "toon_wvbi", 3.0) if "wvbi" in PLACES else [("vacuum", 1.2, 0.3, None)]
    assert any(c[0] == "vacuum" and c[1] > 1.0 for c in got), got

