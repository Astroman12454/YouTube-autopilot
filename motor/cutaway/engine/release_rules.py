"""Normas de la ficha de publicación (episodes/releases/<id>.json) para buscar el viral — análisis de 19 vídeos, 3-12-2026.

Obligatorias para los episodios desde VIRAL_RULES_FROM (3-12-2026). Las aplica mayday_publish antes de publicar y un test sobre
todas las fichas, así que una ficha que no las cumple no sale.

1. Título de YouTube = suceso físico enorme + personas. Los 6 vídeos que pasaron de 1.000 vistas lo nombraban
   («Plane Lost Its Roof», «33 Men Were Dead»); los que se quedaron en 100–300 hablaban de la causa técnica pequeña o eran vagos
   («One Half-Inch Plate», «Tiny Crack»). La ficha lleva `yt_hook: {event, people}` y las dos cosas tienen que estar en el título.
   Máximo 70 caracteres (se lee entero en el móvil) y sin palabras de causa diminuta.
2. Pregunta para comentarios: `question` es la misma pregunta que se dice al final del vídeo (la última frase de la narración).
3. Hashtags en A/B: todos los vídeos llevaban los mismos (#Shorts #TrueStory), así que no se podían medir. Cada ficha lleva
   `hashtag_set` "A" o "B" (conjuntos fijos en channel.json → hashtag_sets), alternando con la ficha anterior; las dos partes de
   un mismo caso llevan el mismo. Los textos de las tres redes incluyen los hashtags fijos de su conjunto y ninguno del otro.
"""
from __future__ import annotations

import datetime as dt
import json
import re
from pathlib import Path

from . import experiments as _exp
from .validate import VIRAL_RULES_FROM, _plain, _sentences

ROOT = Path(__file__).resolve().parents[2]
REL_DIR = ROOT / "episodes" / "releases"
EP_DIR = ROOT / "episodes"
TINY_WORDS = ("tiny", "half-inch", "half inch", "one idea", "small switch", "little")
NETS = ("instagram", "tiktok", "youtube")


def hashtag_sets() -> dict[str, list[str]]:
    return json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))["hashtag_sets"]


def sets_for(rid: str, rel: dict) -> dict[str, list[str]]:
    """Conjuntos con los que se comprueba una ficha. Las fichas ya publicadas con los conjuntos antiguos del canal
    (channel.json → hashtag_sets_legacy: {"until": "AAAA-MM-DD", "sets": {...}}) se siguen comprobando con ellos: la ficha refleja
    lo que salió. Las nuevas, con los actuales."""
    ch = json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))
    old = ch.get("hashtag_sets_legacy") or {}
    if old and str(rid)[:10] <= str(old.get("until", "")):
        txt = " ".join(str((rel.get(n) or {}).get("text", "")) for n in NETS).lower()
        if any(t.lower() in txt for v in old["sets"].values() for t in v):
            return old["sets"]
    return ch["hashtag_sets"]


def _case(rid: str) -> str:
    return re.sub(r"-\d\d-en$", "", rid[11:])


BATCH_FROM = "2026-12-26"   # desde este día los vídeos se hacen a la vez y se apuntan según acaban


def _order() -> list[str]:
    """Orden en que SALEN: `episodes/_produced.json` por la hora de cada uno, más los del lote del día que aún se están haciendo. El alfabético falla con dos casos del
    mismo día, y el de la lista también desde que los vídeos de un día se hacen a la vez (26-12-2026: el de las 18:00 acabó después del de las 23:00, los dos con el
    conjunto B y el A de las 20:30 aún a medias, y la prueba no dejaba pasar el motor a Rocco). Los antiguos se quedan como estaban."""
    def read(name: str) -> dict:
        try:
            d = json.loads((REL_DIR.parent / name).read_text(encoding="utf-8")); return d if isinstance(d, dict) else {}
        except (OSError, ValueError):
            return {}
    out, last = [], ""
    for e in read("_produced.json").get("episodes") or []:
        at = str(e.get("scheduled_at") or "")[:16]; key = at if at and e["id"][:10] >= BATCH_FROM else last
        out.append((key, len(out), e["id"])); last = max(last, key)
    lote, seen = read("_lote.json"), {q[2] for q in out}; day = str(lote.get("date") or "")
    for q in (lote.get("items") or []) if day >= BATCH_FROM else []:
        rid, slot = Path(str(q.get("episode"))).stem, str(q.get("slot") or "")
        if rid not in seen and slot:   # las 00:00 ya son del día siguiente
            out.append((f"{day if slot != '00:00' else dt.date.fromisoformat(day) + dt.timedelta(days=1)}T{slot}", len(out), rid))
    return [rid for _, _, rid in sorted(out)]


def _lane(rid: str) -> str:
    try:
        return json.loads((EP_DIR / f"{rid}.json").read_text(encoding="utf-8")).get("lane") or "main"
    except (OSError, ValueError):
        return "main"


def previous_set(rid: str, lane: str | None = None) -> str | None:
    """Conjunto de la ficha anterior que tenga hashtag_set; None si no hay. Anterior = antes en _produced.json
    (si el episodio está ahí) o, si no, por orden de id. Partes del mismo caso: se saltan."""
    order = _order()
    have = {f.stem: f for f in REL_DIR.glob("*.json")}
    if rid in order and rid[:10] >= BATCH_FROM:
        return None   # ya programado: su texto está en las redes. Al apuntarse de otro en otro, la alternancia de los que ya habían salido cambiaba y tumbaba tres vídeos ya hechos (29-12-2026)
    if rid in order:
        earlier = [o for o in order[:order.index(rid)] if o in have]
    else:
        earlier = sorted(o for o in have if o < rid)
    lane = lane or _lane(rid)   # los vídeos de prueba alternan entre ellos; no cambian la alternancia de los de verdad
    for oid in reversed(earlier):
        if _case(oid) == _case(rid) or _lane(oid) != lane:
            continue
        s = json.loads(have[oid].read_text(encoding="utf-8")).get("hashtag_set")
        if s:
            return s
    return None


def check(rid: str, rel: dict, ep: dict | None = None) -> list[str]:
    if rid[:10] < VIRAL_RULES_FROM:
        return []
    errs: list[str] = []
    yt = rel.get("youtube") or {}
    title = str(yt.get("title", ""))
    bare = re.sub(r"\s*#shorts\s*$", "", title, flags=re.I)
    hook = rel.get("yt_hook") or {}
    exp = ep is not None and _exp.active(ep)   # humor con experimento (14-12-2026): título y final son piezas del experimento
    if exp:
        errs.extend(_exp.check_release(ep, rel))
    if exp and not hook:
        pass
    elif not hook.get("event") or not hook.get("people"):
        errs.append("yt_hook {event, people}: qué pasa (físico y enorme) y a quién; los dos en el título de YouTube")
    else:
        for k in ("event", "people"):
            if _plain(hook[k]) not in _plain(bare):
                errs.append(f"título de YouTube: falta yt_hook.{k} «{hook[k]}»")
    if len(title) > 70:
        errs.append(f"título de YouTube: {len(title)} caracteres; máximo 70")
    if exp and rid[:10] >= "2026-12-20":   # título puntuado (19-12-2026, mejora 9): lo que se lee en 1 s en el feed
        from .packaging import TITLE_MIN, score_title, title_tips
        if (sc := score_title(bare)) < TITLE_MIN:
            errs.append(f"título de YouTube: {sc}/100 (mínimo {TITLE_MIN}): " + "; ".join(title_tips(bare)))
    low = bare.lower()
    for w in TINY_WORDS:
        if w in low:
            errs.append(f"título de YouTube: «{w}» cuenta la causa diminuta; el título nombra el suceso enorme y a las personas")
    q = str(rel.get("question") or "").strip()
    if exp and ep["exp"].get("ending") != "question":
        pass   # final sin pregunta: question es opcional y solo va en el texto de las redes
    elif not q.endswith("?"):
        errs.append("question: falta la pregunta para comentarios (termina en ?)")
    elif ep is not None:
        last = (_sentences((ep.get("scenes") or [{}])[-1].get("narration", "")) or [""])[-1]
        if _plain(q) != _plain(last):
            errs.append("question: debe ser la misma pregunta que se dice al final del vídeo (última frase de la narración)")
    sets = sets_for(rid, rel)
    s = rel.get("hashtag_set")
    if s not in sets:
        errs.append(f"hashtag_set: {' o '.join(sets)} (alternando con la ficha anterior)")
    else:
        prev = previous_set(rid, (ep or {}).get("lane") or None)
        # "set_repeat": motivo (≥ 20 letras) = ficha ya publicada con el mismo conjunto que la anterior (21-12-2026: la discoteca
        # se programó con B tras el de las 21:30 con B); la ficha refleja lo que salió, no se reescribe un vídeo programado
        if prev == s and (ep or {}).get("lane") != "test" and len(str(rel.get("set_repeat") or "")) < 20:   # pruebas: arreglos y reintentos del mismo día desordenan la alternancia; da igual
            errs.append(f"hashtag_set: la ficha anterior ya usó el conjunto {s}; toca el otro")
        other = [t for k, v in sets.items() if k != s for t in v if t not in sets[s]]
        for n in NETS:
            txt = str((rel.get(n) or {}).get("text", "")) + " " + (title if n == "youtube" else "")
            tags = {t.lower() for t in re.findall(r"#\w+", txt)}
            miss = [t for t in sets[s] if t.lower() not in tags]
            if miss:
                errs.append(f"{n}: faltan los hashtags del conjunto {s}: {' '.join(miss)}")
            bad = [t for t in other if t.lower() in tags]
            if bad:
                errs.append(f"{n}: lleva hashtags del otro conjunto: {' '.join(bad)}")
    return errs


def check_file(path: str | Path) -> list[str]:
    p = Path(path)
    rid = p.stem
    rel = json.loads(p.read_text(encoding="utf-8"))
    ef = EP_DIR / f"{rid}.json"
    ep = json.loads(ef.read_text(encoding="utf-8")) if ef.exists() else None
    return check(rid, rel, ep)


if __name__ == "__main__":
    import sys
    bad = 0
    for a in sys.argv[1:] or sorted(str(f) for f in REL_DIR.glob("*.json")):
        e = check_file(a)
        bad += bool(e)
        print(Path(a).stem, "OK" if not e else "\n  - " + "\n  - ".join(e))
    sys.exit(1 if bad else 0)
