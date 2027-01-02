"""Validación estricta de un episodio (episodes/<id>.json) antes de gastar voz o render.

Devuelve una lista de errores legibles; un episodio solo se produce si la lista está vacía.
Formato completo: cutaway/EPISODE_FORMAT.md.
"""
from __future__ import annotations

import functools
import json
from . import experiments as _exp
from . import phone as _phone
import re
from pathlib import Path

def _caricatures_ok() -> bool:
    """Personajes nuevos = los aprueba Luis (CLAUDE.md). Hasta entonces el validador no deja usar `extras`."""
    try:
        ch = json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return bool((ch.get("humor") or {}).get("caricatures_approved"))


SPEC = json.loads((Path(__file__).resolve().parents[1] / "spec.json").read_text(encoding="utf-8"))
LIM = SPEC["limits"]
ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}-[a-z0-9-]{3,80}-en$")
WORD_RE = re.compile(r"[A-Za-z0-9’'$%.,-]+")


def words(text: str) -> list[str]:
    """Mismo troceo que la alineación de subtítulos (text.split())."""
    return text.split()


def says_pieces(s: dict) -> list[tuple[str, str]]:
    """Trozos de la narración de una escena con quién los dice (Luis, 21-12-2026: «cuando hay una conversación entre personajes, que
    la voz no sea la misma: si el policía le dice algo, que responda el policía con su voz»). `"says": [{"who": "cop", "text": "…"}]`:
    cada `text` es un trozo EXACTO de `narration` (palabras enteras) que dice ese personaje con su voz; el resto lo dice el hablante de
    la escena (`speaker`, o el narrador). Las palabras de los trozos, en orden, son las mismas que las de la narración."""
    text = s.get("narration") or ""
    base = s.get("speaker") if s.get("speaker") not in (None, "main") else "main"
    marks = []
    for q in s.get("says") or []:
        t = str((q or {}).get("text") or "").strip()
        i = text.find(t) if t else -1
        if i >= 0:
            marks.append((i, i + len(t), str(q.get("who") or "main")))
    out, pos = [], 0
    for a, b, w in sorted(marks):
        if a < pos:
            continue
        if text[pos:a].strip():
            out.append((base, text[pos:a].strip()))
        out.append((w, text[a:b].strip())); pos = b
    if text[pos:].strip():
        out.append((base, text[pos:].strip()))
    return out or [(base, text.strip())]


def says_spans(s: dict) -> list[tuple[str, int, int]]:
    """Lo mismo en índices de palabra: [(quién, primera, última+1)]."""
    out, i = [], 0
    for w, t in says_pieces(s):
        n = len(words(t)); out.append((w, i, i + n)); i += n
    return out


def _pt(p, where: str, errs: list[str]) -> None:
    if not (isinstance(p, (list, tuple)) and len(p) == 2 and all(isinstance(x, (int, float)) for x in p)):
        errs.append(f"{where}: punto inválido {p!r} (se espera [x, y] normalizado)")
    elif not (-0.3 <= p[0] <= 1.3 and -0.3 <= p[1] <= 1.3):
        errs.append(f"{where}: punto {p} fuera del mundo (usa valores entre 0 y 1)")


def _num_or_pair(v, where: str, errs: list[str]) -> None:
    if v is None:
        return
    if isinstance(v, (int, float)):
        return
    if isinstance(v, list) and len(v) == 2 and all(isinstance(x, (int, float)) for x in v):
        return
    errs.append(f"{where}: se espera número o [desde, hasta], no {v!r}")


def _world(v: dict, where: str, chars: set[str], errs: list[str]) -> None:
    if v.get("sky", "day") not in SPEC["skies"]:
        errs.append(f"{where}.sky: '{v.get('sky')}' no existe ({', '.join(SPEC['skies'])})")
    mats = set(SPEC["materials"])
    if "ground" in v:
        g = v["ground"]
        if not isinstance(g.get("y"), (int, float)):
            errs.append(f"{where}.ground.y es obligatorio")
        if g.get("material") not in mats and not str(g.get("material", "")).startswith("#"):
            errs.append(f"{where}.ground.material '{g.get('material')}' no existe")
        for i, p in enumerate(g.get("profile") or []):
            _pt(p, f"{where}.ground.profile[{i}]", errs)
    if "water" in v:
        _num_or_pair(v["water"].get("y"), f"{where}.water.y", errs)
    for i, s in enumerate(v.get("shapes") or []):
        if s.get("material") not in mats and not str(s.get("material", "")).startswith("#"):
            errs.append(f"{where}.shapes[{i}].material '{s.get('material')}' no existe")
        if len(s.get("points") or []) < 3:
            errs.append(f"{where}.shapes[{i}] necesita al menos 3 puntos")
        for j, p in enumerate(s.get("points") or []):
            _pt(p, f"{where}.shapes[{i}].points[{j}]", errs)
    for i, tn in enumerate(v.get("tunnels") or []):
        if len(tn.get("points") or []) < 2:
            errs.append(f"{where}.tunnels[{i}] necesita al menos 2 puntos")
        for j, p in enumerate(tn.get("points") or []):
            _pt(p, f"{where}.tunnels[{i}].points[{j}]", errs)
        if tn.get("material") and tn["material"] not in mats:
            errs.append(f"{where}.tunnels[{i}].material '{tn['material']}' no existe")
    if "mountain" in v:
        if len(v["mountain"].get("points") or []) < 3:
            errs.append(f"{where}.mountain necesita al menos 3 puntos")
    if "building" in v:
        b = v["building"]
        if not (isinstance(b.get("floors"), int) and 1 <= b["floors"] <= 14):
            errs.append(f"{where}.building.floors debe ser 1–14")
    n_tun = len(v.get("tunnels") or [])
    for i, a in enumerate(v.get("actors") or []):
        w = f"{where}.actors[{i}]"
        if a.get("mood") not in (None, "neutral", "fear", "shock", "pain", "relief", "determined"):
            errs.append(f"{w}.mood: neutral|fear|shock|pain|relief|determined")
        for j, q in enumerate(a.get("emote") or []):
            if q.get("type") not in SPEC["emotes"] or not isinstance(q.get("at"), (int, float)):
                errs.append(f"{w}.emote[{j}]: {{type ({', '.join(SPEC['emotes'])}), at (s), dur?}}")
        for j, q in enumerate(a.get("say") or []):   # bocadillos: frases con fuente o exclamaciones genéricas; nunca citas inventadas
            if not str(q.get("text", "")).strip() or len(str(q.get("text"))) > 40 or not isinstance(q.get("at"), (int, float)):
                errs.append(f"{w}.say[{j}]: {{text ≤40 caracteres, at (s), dur?}}")
        if a.get("character") not in chars:
            errs.append(f"{w}.character '{a.get('character')}' no está en characters")
        if a.get("pose") not in SPEC["poses"]:
            errs.append(f"{w}.pose '{a.get('pose')}' no existe ({', '.join(SPEC['poses'])})")
        if a.get("in") is not None:
            vs = v.get("vehicles") or []
            if not (isinstance(a["in"], int) and 0 <= a["in"] < len(vs)):
                errs.append(f"{w}.in={a.get('in')} no existe (hay {len(vs)} vehículos)")
        elif not (a.get("at") or a.get("path") or a.get("on_tunnel") is not None):
            errs.append(f"{w}: indica at, path, on_tunnel o in")
        if a.get("on_tunnel") is not None and not (isinstance(a["on_tunnel"], int) and 0 <= a["on_tunnel"] < n_tun):
            errs.append(f"{w}.on_tunnel={a.get('on_tunnel')} no existe (hay {n_tun} túneles)")
        if a.get("at"):
            _pt(a["at"], f"{w}.at", errs)
        for j, p in enumerate(a.get("path") or []):
            _pt(p, f"{w}.path[{j}]", errs)
        pr = a.get("progress")
        if pr is not None and not (isinstance(pr, list) and len(pr) == 2 and all(0 <= x <= 1 for x in pr)):
            errs.append(f"{w}.progress debe ser [a, b] entre 0 y 1")
    for i, vh in enumerate(v.get("vehicles") or []):
        w = f"{where}.vehicles[{i}]"
        if vh.get("type") not in SPEC["vehicles"]:
            errs.append(f"{w}.type '{vh.get('type')}' no existe ({', '.join(SPEC['vehicles'])})")
        if vh.get("path"):
            if not isinstance(vh["path"], list) or len(vh["path"]) < 2:
                errs.append(f"{w}.path necesita al menos 2 puntos")
            else:
                for j, q in enumerate(vh["path"]):
                    _pt(q, f"{w}.path[{j}]", errs)
        for k in ("x", "y"):
            if k not in vh and not vh.get("path"):
                errs.append(f"{w}.{k} es obligatorio (o usa path)")
            if k in vh:
                _num_or_pair(vh.get(k), f"{w}.{k}", errs)
        _num_or_pair(vh.get("tilt"), f"{w}.tilt", errs)
    for i, p in enumerate(v.get("props") or []):
        if p.get("type") not in SPEC["props"]:
            errs.append(f"{where}.props[{i}].type '{p.get('type')}' no existe ({', '.join(SPEC['props'])})")
        if p.get("at"):
            _pt(p["at"], f"{where}.props[{i}].at", errs)
        if p.get("type") == "lottie":
            src = str(p.get("src") or "")
            if not src.endswith(".json") or "/" in src or not (Path(__file__).resolve().parents[1] / "render" / "public" / "lottie" / src).is_file():
                errs.append(f"{where}.props[{i}].src '{src}' no existe en cutaway/render/public/lottie/")
    for i, f in enumerate(v.get("fx") or []):
        if f.get("type") not in SPEC["fx"]:
            errs.append(f"{where}.fx[{i}].type '{f.get('type')}' no existe ({', '.join(SPEC['fx'])})")
    for i, c in enumerate(v.get("callouts") or []):
        if len(str(c.get("text", ""))) > LIM["callout_chars"] or not c.get("text"):
            errs.append(f"{where}.callouts[{i}].text vacío o de más de {LIM['callout_chars']} caracteres")
        tg = c.get("target")
        if tg is not None:
            import re as _re
            mm = _re.fullmatch(r"(vehicle|actor|prop|fx):(\d+)", str(tg))
            lst = {"vehicle": "vehicles", "actor": "actors", "prop": "props", "fx": "fx"}
            if not mm or int(mm.group(2)) >= len(v.get(lst[mm.group(1)]) or []):
                errs.append(f"{where}.callouts[{i}].target '{tg}' no existe (vehicle:N, actor:N, prop:N o fx:N)")
        if c.get("at") is not None or tg is None:
            _pt(c.get("at"), f"{where}.callouts[{i}].at", errs)
    cam = v.get("camera") or {}
    for k in ("from", "to"):
        if k in cam:
            c = cam[k]
            if not all(isinstance(c.get(x), (int, float)) for x in ("x", "y", "zoom")) or not (0.5 <= c.get("zoom", 1) <= 4):
                errs.append(f"{where}.camera.{k} necesita x, y y zoom (0.5–4)")
    fol = cam.get("follow")
    if fol:
        import re as _re
        m = _re.fullmatch(r"vehicle:(\d+)", str(fol))
        if m:
            if int(m.group(1)) >= len(v.get("vehicles") or []):
                errs.append(f"{where}.camera.follow '{fol}' no existe (hay {len(v.get('vehicles') or [])} vehículos)")
        elif fol not in chars:
            errs.append(f"{where}.camera.follow '{fol}' no es un personaje ni vehicle:N")
    for i, h in enumerate(v.get("hud") or []):
        if not h.get("label") or not isinstance(h.get("from"), (int, float)) or not isinstance(h.get("to"), (int, float)):
            errs.append(f"{where}.hud[{i}] necesita label, from y to numéricos")


def _map(v: dict, where: str, errs: list[str]) -> None:
    bb = v.get("bbox")
    if bb is not None and not (isinstance(bb, list) and len(bb) == 4 and bb[0] < bb[2] and bb[1] < bb[3]):
        errs.append(f"{where}.bbox debe ser [lon0, lat0, lon1, lat1] con lon0<lon1 y lat0<lat1")
    for i, p in enumerate(v.get("points") or []):
        if not (-180 <= p.get("lon", 999) <= 180 and -90 <= p.get("lat", 999) <= 90):
            errs.append(f"{where}.points[{i}] lon/lat fuera de rango")
    r = v.get("route")
    if r and (len(r.get("coords") or []) < 2):
        errs.append(f"{where}.route necesita al menos 2 coordenadas")
    if r and r.get("vehicle") and r["vehicle"] not in SPEC["vehicles"]:
        errs.append(f"{where}.route.vehicle '{r['vehicle']}' no existe")


def _card(v: dict, where: str, errs: list[str]) -> None:
    if v.get("style") not in SPEC["card_styles"]:
        errs.append(f"{where}.style '{v.get('style')}' no existe ({', '.join(SPEC['card_styles'])})")
    if v.get("style") in ("timeline", "list", "compare") and not v.get("items"):
        errs.append(f"{where}: el estilo {v.get('style')} necesita items")
    if v.get("style") == "stat" and v.get("value") in (None, ""):
        errs.append(f"{where}: el estilo stat necesita value")
    for i, it in enumerate(v.get("items") or []):
        if len(str(it.get("label", ""))) > LIM["card_label_chars"]:
            errs.append(f"{where}.items[{i}].label supera {LIM['card_label_chars']} caracteres")
    if len(v.get("items") or []) > 5:
        errs.append(f"{where}: máximo 5 items")


NUM_WORDS = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
             "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty", "sixty",
             "seventy", "eighty", "ninety", "hundred", "thousand", "million", "billion", "half", "first", "last", "only"}
HOOK_TYPES = ("ending_first", "question", "number", "contradiction", "stakes")


def _hook(ep: dict, errs: list[str]) -> None:
    """Gancho de los 3 primeros segundos (26-11-2026): obligatorio desde los episodios del 27-11-2026.
    ending_first = el desenlace primero («7 of 7 survived») · question = pregunta imposible · number = cifra que impacta ·
    contradiction = dos hechos que chocan («…but she told no one») · stakes = lo que está en juego y el reloj."""
    h = ep.get("hook")
    date = str(ep.get("episode_id", ""))[:10]
    exp = _exp.active(ep)   # humor con experimento (14-12-2026): la entrada es una pieza más del experimento
    if h is None:
        if date >= "2026-11-27" and not exp:
            errs.append(f"hook obligatorio: {{type: {'|'.join(HOOK_TYPES)}}} (ver «Ganchos» en EPISODE_FORMAT.md)")
        return
    t = h.get("type") if isinstance(h, dict) else None
    if t not in HOOK_TYPES:
        errs.append(f"hook.type '{t}' no existe ({', '.join(HOOK_TYPES)})")
        return
    s1 = ep["scenes"][0] if ep.get("scenes") else {}
    nar = str(s1.get("narration", ""))
    first = re.split(r"(?<=[.?!])\s+", nar.strip())[0] if nar.strip() else ""
    ws = [_norm(w) for w in words(nar)]
    n_first = len(words(first))
    if n_first > 14:
        errs.append(f"hook: la primera frase tiene {n_first} palabras (máximo 14: el gancho tiene que oírse en ~3 s)")
    if len(ws) > 22:
        errs.append(f"hook: la escena 1 tiene {len(ws)} palabras (máximo 22)")
    has_num = any(w in NUM_WORDS or any(ch.isdigit() for ch in w) for w in [_norm(x) for x in words(first)])
    if t == "question" and not first.endswith("?"):
        errs.append("hook question: la primera frase debe ser una pregunta (terminar en ?)")
    if t in ("number", "stakes") and not has_num:
        errs.append(f"hook {t}: la primera frase necesita una cifra")
    if t == "contradiction" and not ({"but", "yet", "except", "still", "never", "nobody", "no"} & set(ws)):
        errs.append("hook contradiction: la escena 1 necesita el choque (but / yet / never / nobody…)")
    if t == "ending_first" and not exp:
        last = set((ep["scenes"][-1] or {}).get("claim_ids") or [])
        if not set(s1.get("claim_ids") or []) & (last | {c for s in ep["scenes"][-3:] for c in (s.get("claim_ids") or [])}):
            errs.append("hook ending_first: la escena 1 debe adelantar un hecho del desenlace (comparte un claim con las últimas escenas)")
    v = s1.get("visual") or {}
    if v.get("kind") == "info":
        b0 = (v.get("beats") or [{}])[0]
        if b0.get("graphic") is None and not b0.get("pop") and not b0.get("flash"):
            errs.append("hook: el primer beat necesita algo que se mueva ya en el fotograma 0 (graphic, pop o flash)")


PLAN_RULES_FROM = "2026-12-03"
STORY_RULES_FROM = "2026-12-02"


VIRAL_RULES_FROM = "2026-12-03"
MAX_WORDS = 175   # ≈ 58–60 s con la voz actual (Ralston: 165 palabras = 56 s)


def _sentences(text: str) -> list[str]:
    return [x.strip() for x in re.split(r"(?<=[.!?])\s+", str(text).strip()) if x.strip()]


VARIETY_FROM = "2026-12-06"
VARIETY_MAX_RUN = 2   # Luis, 5-12-2026: nunca 3 vídeos seguidos del mismo pilar ni del mismo estilo


def _case_key(ep_id: str) -> str:
    return re.sub(r"-\d{2}-[a-z]{2}$", "", ep_id[11:])


def previous_videos(ep_id: str, n: int = VARIETY_MAX_RUN) -> list[dict]:
    """Los n vídeos anteriores (por fecha e id; las partes de un mismo caso cuentan como un vídeo), leídos de episodes/*.json."""
    root = Path(__file__).resolve().parents[2] / "episodes"
    out, seen = [], {_case_key(ep_id)}
    for f in sorted(root.glob("20*.json"), reverse=True):
        if f.stem >= ep_id:
            continue
        key = _case_key(f.stem)
        if key in seen:
            continue
        seen.add(key)
        try:
            e = json.loads(f.read_text())
        except ValueError:
            continue
        if e.get("lane") == "test":   # los vídeos de prueba (solo IG/TikTok) no cuentan para la variedad de los de verdad
            continue
        out.append({"id": f.stem, "style": e.get("style", "cutaway"), "pillar": e.get("pillar")})
        if len(out) == n:
            break
    return out


def _variety_rules(ep: dict, errs: list[str]) -> None:
    """Luis (5-12-2026): el estilo depende del vídeo y cada vídeo prueba cosas distintas; nunca 3 seguidos del mismo tema (pilar)
    ni del mismo estilo. Además cada episodio dice qué prueba (`experiment`) para poder medirlo en `learn`."""
    eid = str(ep.get("episode_id", ""))
    if eid[:10] < VARIETY_FROM:
        return
    prev = [] if ep.get("lane") == "test" else previous_videos(eid)   # pruebas: su variedad la pone el experimento en exploración
    # excepción solo con permiso expreso de Luis para ESTE vídeo (p. ej. 11-12-2026: tercer humor seguido, el de las propinas)
    luis_ok = isinstance(ep.get("variety_exception"), str) and "Luis" in ep["variety_exception"] and len(ep["variety_exception"]) >= 20
    if len(prev) == VARIETY_MAX_RUN and not luis_ok:
        style = ep.get("style", "cutaway")
        if all(p["style"] == style for p in prev):
            errs.append(f"variedad: serían 3 vídeos seguidos en estilo '{style}' ({', '.join(p['id'] for p in prev)}); elige otro estilo")
        if ep.get("pillar") and all(p["pillar"] == ep.get("pillar") for p in prev):
            errs.append(f"variedad: serían 3 vídeos seguidos del pilar '{ep.get('pillar')}'; elige otro tema")
    if not (isinstance(ep.get("experiment"), str) and 8 <= len(ep["experiment"]) <= 140):
        errs.append("experiment: qué prueba este vídeo frente a los anteriores (8–140 caracteres), p. ej. «gancho ending_first + titular fijo en corte»")


HUMOR_SETS_FROM = "2026-12-12"
HUMOR_SETS_WINDOW = 3
TOON_SITE_ALIAS = {"driveway": "suburb", "locked": "suburb", "cornroad": "corn", "liftoff": "launch"}


def toon_sites(ep: dict) -> set[str]:
    """Sitios 3D de dibujos que usa un episodio (toon_<sitio>[_<variante>] → <sitio>; variantes del mismo constructor cuentan igual)."""
    out = set()
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        for bg in [v.get("bg")] + [b.get("bg") for b in v.get("beats") or []]:
            if isinstance(bg, str) and bg.startswith("toon_"):
                site = bg[5:].split("_")[0]
                out.add(TOON_SITE_ALIAS.get(site, site))
    return out


def _published_ids(root: Path) -> set[str]:
    try:
        return {e.get("id") for e in json.loads((root / "_produced.json").read_text()).get("episodes", []) if e.get("status") == "published"}
    except (OSError, ValueError):
        return set()


CAM_MOVES = ("orbit", "vertigo", "crane", "dutch", "whip", "crash", "push", "spin", "track", "face", "prop")   # = Toon3D.CAM_MOVES (test)


# Primer plano de reacción también en YouTube (Luis, 22-12-2026 19:13, al aprobar las 6 mejoras de imagen: «más variedad de plano:
# primeros planos de reacción en el remate y planos del objeto»). Antes `cam: face` era solo de pruebas (15-12). Como mucho FACE_MAX por
# vídeo y nunca dos seguidos: es el acento del remate, no el plano normal (el encuadre normal sigue siendo personaje ≈ 1/3 del alto).
FACE_FROM = "2026-12-23"
SPREAD_FROM = "2026-12-26"   # NORMAS §18 (Luis, 25-12-2026): duración, comentarios y títulos; solo avisa
SPREAD_WORDS = 85
FACE_MAX = 3


def _face_rules(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < FACE_FROM or (ep.get("exp") or {}).get("camera") == "closeup":
        return
    seq = [b.get("cam") == "face" for sc in ep.get("scenes") or [] for b in (sc.get("visual") or {}).get("beats") or [] if isinstance(b, dict)]
    if sum(seq) > FACE_MAX:
        errs.append(f"cámara: {sum(seq)} primeros planos `cam: face`; como mucho {FACE_MAX} por vídeo (son para la reacción del remate)")
    if any(a and b for a, b in zip(seq, seq[1:])):
        errs.append("cámara: dos `cam: face` seguidos; el primer plano de la cara va suelto, entre planos normales")


def _cam_rules(ep: dict, errs: list[str]) -> None:
    """Movimientos de cámara dentro del plano (Luis, 12-12-2026: «mucho dinamismo»): solo en escenarios 3D de dibujos y con nombre válido."""
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        bg = v.get("bg")
        for i, b in enumerate(v.get("beats") or []):
            bg = b.get("bg", bg)
            if "cam" in b:
                if b["cam"] not in CAM_MOVES:
                    errs.append(f"{sc.get('id')} beat {i}: cam '{b['cam']}' no existe ({', '.join(CAM_MOVES)})")
                elif not (isinstance(bg, str) and bg.startswith("toon_")):
                    errs.append(f"{sc.get('id')} beat {i}: cam solo funciona sobre escenarios toon_*")
                elif b["cam"] == "face" and b.get("insert"):
                    errs.append(f"{sc.get('id')} beat {i}: face (primer plano de la cara) no va con insert")
                elif (b["cam"] == "face" and str(ep.get("episode_id", ""))[:10] < FACE_FROM
                      and ((ep.get("exp") or {}).get("camera") != "closeup" or (ep.get("lane") != "test" and _exp.test_winner("camera") != "closeup"))):
                    errs.append(f"{sc.get('id')} beat {i}: face solo con exp.camera closeup (en YouTube, si ganó en pruebas) y sin insert")
                elif b["cam"] in ("crash", "push") and not b.get("insert"):   # acercarse a Earl lo haría más grande que 1/3
                    errs.append(f"{sc.get('id')} beat {i}: cam '{b['cam']}' acerca la cámara a un objeto: necesita insert")


def _humor_set_rules(ep: dict, errs: list[str]) -> None:
    """Luis (12-12-2026): «siempre utilizas la Casa Blanca, la misma casa… no quiero eso». Un vídeo de humor no repite ningún sitio
    de los 3 vídeos de humor anteriores: cada uno lleva escenarios hechos para su historia."""
    eid = str(ep.get("episode_id", ""))
    sites = toon_sites(ep)
    root = Path(__file__).resolve().parents[2] / "episodes"
    if eid[:10] < HUMOR_SETS_FROM or not sites or eid in _published_ids(root):   # lo ya publicado es historia
        return
    if ep.get("lane") == "test":   # carril de prueba (Luis, 14-12-2026): solo IG/TikTok, lo escribe una IA gratuita con los escenarios ya hechos
        return
    seen = 0
    for f in sorted(root.glob("20*.json"), reverse=True):
        if f.stem >= eid or _case_key(f.stem) == _case_key(eid):
            continue
        try:
            pj = json.loads(f.read_text())
        except ValueError:
            continue
        if pj.get("lane") == "test":   # los vídeos de prueba no cuentan para los escenarios de los vídeos de verdad
            continue
        prev = toon_sites(pj)
        if not prev:
            continue
        reuse = ep.get("set_reuse") or {}   # Luis, 14-12-2026: si la historia coincide de verdad (dos historias en una casa por dentro), se reutiliza
        for site in sorted(sites & prev):
            if len(str(reuse.get(site, "")).strip()) >= 20:
                continue
            errs.append(f"escenarios: '{site}' ya salió en {f.stem}; cada vídeo de humor lleva escenarios nuevos de su historia (Luis, 12-12-2026); solo si la historia lo pide por sí misma, justifícalo en set_reuse {{sitio: por qué}}")
        seen += 1
        if seen == HUMOR_SETS_WINDOW:
            break


HOOK_HEADER_FROM = "2026-12-06"
HOOK_HEADER_MAX = 24


def action_open(ep: dict) -> bool:
    """Entrada «action_open» (18-12-2026): el render pone el gesto entero y líneas de impacto en el fotograma 0."""
    return ep.get("format") == "humor" and (ep.get("exp") or {}).get("opening") == "action_open"


def clay_on(ep: dict) -> bool:
    """Acabado de Codex (clay_depth: luz, materiales, suelos, nubes, ojos, labios, titulares en relieve, estanterías, sincronía de cifras)
    como NORMA en todo el humor 3D (Luis, 18-12-2026: «integrarlas en todos los escenarios que ya tenemos y aplicarlas como norma para
    los que se vayan haciendo»). Medido en GitHub: el vídeo más largo pasa de ~499 s a ~437 s de render (cabe en 10 min)."""
    return ep.get("format") == "humor"


def hook_upgrades(ep: dict) -> list:
    """Mejoras del episodio + clay_depth (norma del humor desde el 18-12-2026) + hook_30 (primer segundo a 30 imágenes) para
    action_open, solo en pruebas: Codex lo dejó fuera de producción hasta medir su coste en Actions."""
    ups = list(ep.get("upgrades") or [])
    if clay_on(ep) and "clay_depth" not in ups:
        ups.append("clay_depth")
    if clay_on(ep) and "cartoon_ink" not in ups:   # acabado de dibujos animados: norma desde el 20-12-2026 (aprobado por Luis)
        ups.append("cartoon_ink")
    if action_open(ep) and ep.get("lane") == "test" and "hook_30" not in ups:
        ups.append("hook_30")
    if smooth_on(ep) and "smooth_30" not in ups:
        ups.append("smooth_30")
    if clay_on(ep) and "tight_frame" not in ups:   # plano un 19 % más cerrado: norma desde el 20-12-2026 (aprobado por Luis, 09:57)
        ups.append("tight_frame")
    if clay_on(ep) and "cast_v2" not in ups:   # aspecto del reparto (ojos, pelo, ropa redondeada): norma desde el 21-12-2026 (aprobado por Luis, 14:32)
        ups.append("cast_v2")
    if clay_on(ep) and "body_v2" not in ups:   # cuerpos con forma (torso, hombros, piernas, manos, zapatos): norma desde el 21-12-2026 (aprobado por Luis, 15:09)
        ups.append("body_v2")
    if clay_on(ep) and "hero_body" not in ups:   # el mismo cuerpo en Earl, Rocco y Gary: norma desde el 21-12-2026 (aprobado por Luis, 15:39)
        ups.append("hero_body")
    if clay_on(ep) and "hd_3d" not in ups:   # 3D dibujado a 1080×1920 (antes al 75 % y ampliado): norma desde el 21-12-2026 (aprobado por Luis, 15:57)
        ups.append("hd_3d")
    if clay_on(ep) and "cel_look" not in ups:   # acabado de serie de dibujos (color plano, una sola línea, manos con dedos): norma desde el 24-12-2026 (Luis, 20:08)
        ups.append("cel_look")
    if clay_on(ep) and "clean_frame" not in ups:   # pantalla limpia y fondo de serie: norma desde el 26-12-2026 (Luis, 17:59: «que se vean tan limpias… que parezca que está hecho por un estudio»)
        ups.append("clean_frame")
    if clay_on(ep) and "grip_fit" not in ups:   # la mano se cierra sobre lo que lleva (Clasp.ts): norma desde el 29-12-2026 (Luis: «mete todas»)
        ups.append("grip_fit")
    return ups


HUMOR_WORDS = (25, 500)   # duración libre (Luis, 19-12-2026): ≈ 8 s mínimo, ≈ 170 s máximo (Shorts ≤ 3 min)
# 20-12-2026: medido fotograma a fotograma, el 3D «a doses» ya se redibujaba entero en cada fotograma con cámara en movimiento
# (el reloj del mundo y el del beat saltan en fotogramas alternos), así que ir a 30 solo cuesta más en los planos de cámara quieta
# (~+23 %), y el resplandor a un cuarto de resolución quita ~14 % a todos. Con eso el tope sube de 55 a 80 palabras (≈ 34 s) sin pasar
# de lo que ya cabía (~437 s el más largo medido). Subirlo más: medir antes con coste-visual.yml.
# Medido en el runner de GitHub (coste-visual.yml, 20-12-2026, toma zaza-date): 30 imágenes/s cuesta ×1,10, no ×2 (282 s → 311 s).
# 24-12-2026: vuelto a medir a tamaño real en dos vídeos largos de verdad (60 fotogramas a 15 y a 30): 95 → 97 s y 119 → 113 s, o sea, gratis: a 15
# ya se redibujaba casi todo en cada fotograma. Sin tope: los vídeos de más de 110 palabras (los de 45–50 s) salían a tirones sin ahorrar nada.
SMOOTH_MAX_WORDS = HUMOR_WORDS[1]


def smooth_on(ep: dict) -> bool:
    """Luis, 18-12-2026: «que los gráficos y los renders sean los mejores, que se vea una mejora hoy». En el humor 3D corto
    (≤ SMOOTH_MAX_WORDS palabras) todo el 3D va a 30 imágenes por segundo (personajes, cámara y boca en cada fotograma, como los virales
    medidos, que animan «on ones»). Desde el 24-12-2026, también en los largos: cuesta lo mismo."""
    if not clay_on(ep):
        return False
    words = sum(len(str(s.get("narration") or "").split()) for s in ep.get("scenes") or [])
    return 0 < words <= SMOOTH_MAX_WORDS


def hook_header(ep: dict) -> dict | None:
    """Gancho fijo arriba (5-12-2026): {text, hi?} si el episodio lo lleva y su primera escena no trae ya titular propio
    (inv/info tienen titular por beat)."""
    h = ep.get("hook") or {}
    if not h.get("header"):
        return None
    first = ((ep.get("scenes") or [{}])[0].get("visual") or {}).get("kind")
    if first in ("inv", "info") and not h.get("header_always"):
        return None
    return {"text": h["header"], "hi": h.get("header_hi")}


def _hook_header_rules(ep: dict, errs: list[str]) -> None:
    """Gancho fijo arriba, obligatorio desde el 6-12-2026 en vídeos cuya primera escena no tiene titular (corte transversal):
    el primer fotograma tiene que decir qué desastre es sin sonido (TikTok: mediana ~4 s vistos; primer fotograma sin contexto)."""
    h = ep.get("hook") or {}
    first = ((ep.get("scenes") or [{}])[0].get("visual") or {}).get("kind")
    needs = str(ep.get("episode_id", ""))[:10] >= HOOK_HEADER_FROM and first not in ("inv", "info")
    if needs and not h.get("header"):
        errs.append("hook.header obligatorio (gancho fijo arriba, ≤24 caracteres; hook.header_hi opcional en rojo): "
                    "el suceso físico que se ve, p. ej. «50-FT WAVE OF MOLASSES» + «HITS BOSTON»")
    claims = " ".join(c.get("text", "") for c in ep.get("claims", [])).lower()
    for k in ("header", "header_hi"):
        t = h.get(k)
        if t is None:
            continue
        if not isinstance(t, str) or not t.strip() or len(t) > HOOK_HEADER_MAX:
            errs.append(f"hook.{k}: texto de 1–{HOOK_HEADER_MAX} caracteres")
            continue
        if t.rstrip().endswith("?"):
            errs.append(f"hook.{k}: no puede ser una pregunta (muestra el desastre pasando)")
        for num in re.findall(r"\d[\d,.]*", t):
            if num.replace(",", "") not in claims.replace(",", ""):
                errs.append(f"hook.{k}: la cifra {num} no aparece en ninguna claim")


def _viral_rules(ep: dict, errs: list[str]) -> None:
    """Normas de viralidad (análisis de 19 vídeos, 3-12-2026), obligatorias desde el 3-12-2026:
    a) TikTok decide en 1–2 s (todos los vídeos se abandonan a los 4–8 s): la primera frase es el desastre ocurriendo, ≤10 palabras
       y no es una pregunta (el gancho `question` ya no vale);
    b) casi nadie comenta (9 comentarios en 19 vídeos): la última frase del vídeo es una pregunta dicha en voz alta (sale en subtítulos);
    c) duración 50–60 s: como mucho MAX_WORDS palabras de narración."""
    if str(ep.get("episode_id", ""))[:10] < VIRAL_RULES_FROM:
        return
    sc = ep.get("scenes") or []
    if not sc:
        return
    first = (_sentences(sc[0].get("narration", "")) or [""])[0]
    if _exp.active(ep):   # humor con experimento: entrada y final los decide exp (experiments.check); se mantiene lo corto
        if len(words(first)) > 12:
            errs.append(f"viral a: la primera frase tiene {len(words(first))} palabras; máximo 12 (se oye en ~2 s)")
        return
    if len(words(first)) > 10:
        errs.append(f"viral a (TikTok, 1–2 s): la primera frase tiene {len(words(first))} palabras; máximo 10 y tiene que ser el desastre pasando")
    if first.endswith("?") or (ep.get("hook") or {}).get("type") == "question":
        errs.append("viral a: no empezar con una pregunta: la primera frase muestra el desastre ocurriendo")
    last = (_sentences(sc[-1].get("narration", "")) or [""])[-1]
    if not last.endswith("?"):
        errs.append("viral b (comentarios): la última frase de la última escena debe ser una pregunta de opinión o dilema, dicha en voz alta")
    elif len(words(last)) > 16:
        errs.append("viral b: la pregunta final debe ser corta (≤16 palabras)")
    total = sum(len(words(s.get("narration", ""))) for s in sc)
    if total > MAX_WORDS:
        errs.append(f"viral c (duración): {total} palabras de narración; máximo {MAX_WORDS} (≈60 s)")


def viral_ref_target(ep: dict) -> dict | None:
    """Ficha del vídeo viral que recrea el episodio (`viral_ref`): palabras y planos que tocan. None si no hay o no se lee."""
    ref = ep.get("viral_ref")
    if not ref:
        return None
    root = Path(__file__).resolve().parents[2]
    for base in (root, root.parent):
        j = base / str(ref).replace(".md", ".json")
        if j.exists():
            try:
                f = json.loads(j.read_text(encoding="utf-8"))
                wps = float((f.get("pacing") or {}).get("words_per_second") or 0)
                return {"words": round(float(f.get("duration_s") or 0) * wps), "shots": len(f.get("shots") or []),
                        "duration_s": f.get("duration_s"), "wps": wps}
            except (OSError, ValueError, TypeError):
                return None
    return None


VIRAL_REF_FROM = "2026-12-21"
VIRAL_REF_TOL = 0.25


def _viral_ref_rules(ep: dict, errs: list[str]) -> None:
    """Recreación de un viral (Luis, 20-12-2026: «copia el tiempo, los cambios de plano, todo»): el 20-12 dos recreaciones se fueron
    un 37 % de palabras y el doble de planos. Desde el 21-12, palabras y planos (escenas + beats) a ±25 % de la ficha."""
    if not ep.get("viral_ref") or str(ep.get("episode_id", ""))[:10] < VIRAL_REF_FROM:
        return
    t = viral_ref_target(ep)
    if not t:
        errs.append(f"viral_ref: no encuentro la ficha {ep['viral_ref']} (y su .json): analízala antes con viral-analyze.yml")
        return
    sc = ep.get("scenes") or []
    n = sum(len(words(s.get("narration", ""))) for s in sc)
    cuts = sum(max(1, len((s.get("visual") or {}).get("beats") or s.get("beats") or [])) for s in sc)
    for what, have, want in (("palabras", n, t["words"]), ("planos (escenas + beats)", cuts, t["shots"])):
        if want and abs(have - want) > VIRAL_REF_TOL * want:
            errs.append(f"viral_ref: {have} {what}; la referencia tiene {want} (±25 %): recorta o junta para copiar su ritmo")


def _story_rules(ep: dict, errs: list[str]) -> None:
    """Tres reglas de historia (Luis, 1-12-2026, de un análisis de 39 mil vs 3 millones de vistas), obligatorias desde el 2-12-2026:
    1) en los primeros 5 s pasa algo con riesgo (no un plano quieto); 2) hay un protagonista con nombre y una meta, presentado en las
    2 primeras escenas; 3) se promete algo en los primeros ~10 s y la respuesta no se da hasta las 2 últimas escenas (reveal)."""
    if str(ep.get("episode_id", ""))[:10] < STORY_RULES_FROM:
        return
    sc = ep.get("scenes") or []
    if len(sc) < 3:
        return
    n = len(sc)
    nar = [" " + _plain(s.get("narration", "")) + " " for s in sc]
    # 1) acción en los primeros 5 s
    v = sc[0].get("visual") or {}
    k = v.get("kind")
    moving = (k == "world" and (v.get("fx") or any(a.get("action") or a.get("emote") for a in v.get("actors") or [])))\
        or (k == "inv" and (v.get("alert") or v.get("sky") == "storm" or v.get("lost") is not None or any(b.get("flash") for b in v.get("beats") or [])))\
        or (k == "info" and (v.get("beats") or [{}])[0].get("graphic") is not None)\
        or k == "map"
    if not moving:
        errs.append("regla 1 (primeros 5 s): la escena 1 debe mostrar algo pasando con riesgo (world: fx o actor con action/emote; "
                    "inv: alert, storm, lost o flash; info: graphic en el primer beat)")
    if _exp.active(ep):   # humor con experimento (Luis, 14-12-2026): protagonista, promesa y respuesta son piezas que se prueban
        return
    # 2) protagonista
    pr = ep.get("protagonist")
    if not isinstance(pr, dict) or not pr.get("name") or not pr.get("goal"):
        errs.append("regla 2: falta protagonist {name, goal} — a quién le pasa (persona o grupo con nombre) y qué quiere o arriesga")
    else:
        toks = [w for w in _plain(pr["name"]).split() if len(w) >= 3]
        def said(i: int) -> bool:
            return any(f" {w} " in nar[i] for w in toks)
        if not toks or not (said(0) or said(1)):
            errs.append(f"regla 2: el protagonista «{pr['name']}» debe nombrarse en la narración de las 2 primeras escenas")
        if not (said(n - 1) or said(n - 2)):
            errs.append(f"regla 2: el protagonista «{pr['name']}» debe volver en las 2 últimas escenas (cómo acaba para él)")
    # 3) promesa al principio, respuesta al final
    pm = ep.get("promise")
    if not isinstance(pm, dict) or not pm.get("line") or not pm.get("payoff"):
        errs.append("regla 3: falta promise {line, payoff} — la pregunta o promesa de los primeros 10 s y la escena que la responde")
        return
    line = _plain(pm["line"])
    head = " ".join(_plain(s.get("narration", "")) for s in sc[:2])
    pos = head.find(line)
    if not line or pos < 0:
        errs.append("regla 3: promise.line debe estar, tal cual, en la narración de las 2 primeras escenas")
    elif len(head[: pos + len(line)].split()) > 32:
        errs.append("regla 3: la promesa debe oírse en los primeros ~10 s (≤32 palabras desde el inicio)")
    ids = [s.get("id") for s in sc]
    if pm["payoff"] not in ids:
        errs.append(f"regla 3: promise.payoff '{pm['payoff']}' no es una escena")
        return
    j = ids.index(pm["payoff"])
    if j < n - 2:
        errs.append("regla 3: la respuesta (promise.payoff) debe estar en una de las 2 últimas escenas")
    if not sc[j].get("reveal"):
        errs.append("regla 3: la escena de la respuesta debe llevar reveal: true")
    before = {c for s in sc[:j] for c in (s.get("claim_ids") or [])}
    if set(sc[j].get("claim_ids") or []) <= before:
        errs.append("regla 3: la escena de la respuesta debe traer al menos un dato nuevo (un claim que no salga antes): no des la respuesta antes")


def _norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def _cap(w: str) -> bool:
    """¿Empieza con mayúscula? (sin contar comillas ni signos)"""
    c = next((x for x in w if x.isalpha()), ""); return c.isupper()


MUTE_S = (0.4, 1.8)        # cuánto puede durar un plano mudo (`mute`)
MUTE_RUN, MUTE_ALL = 5.0, 12.0   # y cuántos segundos sin voz, seguidos y en todo el vídeo


def beat_word_indices(narration: str, beats: list[dict]) -> list[int | None]:
    """Índice de palabra (dentro de la escena) donde arranca cada beat de una escena info; None si `on` no aparece.
    Se busca en orden: cada beat a partir de la palabra siguiente al anterior. El primer beat siempre es 0.
    Un plano mudo (`mute`, 2-1-2027) no tiene palabra: lleva la del siguiente que sí la tiene, o el número de palabras si ya no queda ninguna en la escena."""
    raw = words(narration); ws = [_norm(w) for w in raw]
    out: list[int | None] = []
    pos = 0
    for k, b in enumerate(beats):
        if k == 0:
            out.append(0)
            continue
        if b.get("mute"):
            out.append(-1)
            continue
        target = [_norm(w) for w in words(str(b.get("on") or ""))]
        found = None
        if target:
            for j in range(pos, len(ws) - len(target) + 1):
                if ws[j:j + len(target)] == target:
                    found = j
                    break
        if found is not None and _cap(str(b.get("on"))) and not _cap(raw[found]):   # «You hook it up to the lawn mower. The lawn mower dies.»: `on` copiado con su mayúscula es el que empieza la frase, no el de dentro de la anterior (2-1-2027)
            found = next((j for j in range(found + 1, len(ws) - len(target) + 1) if ws[j:j + len(target)] == target and _cap(raw[j])), found)
        out.append(found)
        if found is not None:
            pos = found + 1
    nxt: int | None = len(ws)
    for k in range(len(out) - 1, -1, -1):
        if out[k] == -1:
            out[k] = nxt
        else:
            nxt = out[k]
    return out


def mark_indices(narration: str, beats: list[dict]) -> list[list[int | None]]:
    """Índice de palabra de cada `marks` de cada beat (26-12-2026): las palabras de un plano largo en las que pasa algo dentro del sitio («m0», «m1»… = timeline._marks, Beat.when). Se buscan en orden desde la palabra del beat."""
    ws = [_norm(w) for w in words(narration)]; out: list[list[int | None]] = []
    for b, j in zip(beats, beat_word_indices(narration, beats)):
        got: list[int | None] = []; pos = j or 0
        for m in b.get("marks") or []:
            want = [_norm(w) for w in words(str(m))]; q = next((i for i in range(pos, len(ws) - len(want) + 1) if want and ws[i:i + len(want)] == want), None)
            got.append(q); pos = q + len(want) if q is not None else pos
        out.append(got)
    return out


def _info_graphic(g: dict, where: str, errs: list[str]) -> None:
    t = g.get("type")
    if t not in SPEC["info_graphics"]:
        errs.append(f"{where}.type '{t}' no existe ({', '.join(SPEC['info_graphics'])})")
        return
    for k in ("tone", "unit_tone", "b_tone"):
        if k in g and g[k] not in SPEC["info_tones"]:
            errs.append(f"{where}.{k} '{g[k]}' no existe ({', '.join(SPEC['info_tones'])})")
    if t == "vehicle":
        if g.get("vehicle") not in SPEC["vehicles"]:
            errs.append(f"{where}.vehicle '{g.get('vehicle')}' no existe")
        if g.get("motion", "still") not in SPEC["info_motions"]:
            errs.append(f"{where}.motion '{g.get('motion')}' no existe ({', '.join(SPEC['info_motions'])})")
    elif t == "map":
        bb = g.get("bbox")
        if not (isinstance(bb, list) and len(bb) == 4 and bb[0] < bb[2] and bb[1] < bb[3]):
            errs.append(f"{where}.bbox obligatorio: [lon0, lat0, lon1, lat1] con lon0<lon1 y lat0<lat1")
        for i, r in enumerate(g.get("routes") or ([g["route"]] if g.get("route") else [])):
            if len(r.get("coords") or []) < 2:
                errs.append(f"{where}.routes[{i}] necesita al menos 2 coordenadas")
        ll = lambda q: isinstance(q, (list, tuple)) and len(q) == 2 and -180 <= q[0] <= 180 and -90 <= q[1] <= 90
        for key in ("points", "blasts", "tokens", "storms"):
            for i, p in enumerate(g.get(key) or []):
                if not ll([p.get("lon", 999), p.get("lat", 999)]):
                    errs.append(f"{where}.{key}[{i}] lon/lat fuera de rango")
        for i, a in enumerate(g.get("arrows") or []):
            if not (ll(a.get("from")) and ll(a.get("to"))):
                errs.append(f"{where}.arrows[{i}]: from y to = [lon, lat]")
        for i, f in enumerate(g.get("fills") or []):
            if not f.get("country") or (f.get("tone") not in (None, *SPEC["info_fills"]) and not re.match(r"^#[0-9a-fA-F]{6}$", str(f.get("color", "")))):
                errs.append(f"{where}.fills[{i}]: country + tone ({', '.join(SPEC['info_fills'])}) o color #RRGGBB")
        for i, f in enumerate(g.get("faces") or []):
            if not f.get("country") or f.get("mood", "neutral") not in ("angry", "worried", "happy", "neutral"):
                errs.append(f"{where}.faces[{i}]: country + mood angry|worried|happy|neutral")
    elif t == "icons":
        n = g.get("n")
        if not (isinstance(n, int) and 1 <= n <= 400):
            errs.append(f"{where}.n debe ser un entero entre 1 y 400")
        if g.get("icon", "person") not in SPEC["info_icons"]:
            errs.append(f"{where}.icon '{g.get('icon')}' no existe ({', '.join(SPEC['info_icons'])})")
        if isinstance(n, int) and not 0 <= int(g.get("filled", n)) + int(g.get("lost", 0)) <= n + int(g.get("lost", 0)):
            errs.append(f"{where}: filled fuera de rango")
    elif t == "counter":
        if not isinstance(g.get("to"), (int, float)):
            errs.append(f"{where}.to (número) obligatorio")
    elif t == "versus":
        if not g.get("a") or not g.get("b"):
            errs.append(f"{where}: versus necesita a (rumor/creencia) y b (lo que pasó)")
    elif t == "timeline":
        its = g.get("items") or []
        if not 1 <= len(its) <= 5:
            errs.append(f"{where}.items: entre 1 y 5")
    elif t == "chapter":
        if g.get("n") in (None, ""):
            errs.append(f"{where}.n (número del capítulo) obligatorio")
    elif t == "radar":
        bl = g.get("blips") or []
        if not 1 <= len(bl) <= 6:
            errs.append(f"{where}.blips: entre 1 y 6 ecos")
        for i, b in enumerate(bl):
            for k in ("x", "y"):
                if not isinstance(b.get(k, 0), (int, float)) or abs(b.get(k, 0)) > 1:
                    errs.append(f"{where}.blips[{i}].{k} entre -1 y 1 (relativo al centro)")
    elif t == "bars":
        its = g.get("items") or []
        if not 2 <= len(its) <= 4:
            errs.append(f"{where}.items: entre 2 y 4 barras")
        for i, it in enumerate(its):
            if not isinstance(it.get("value"), (int, float)) or it["value"] < 0:
                errs.append(f"{where}.items[{i}].value: número ≥ 0 (proporción real, con fuente)")
    elif t == "clock":
        if not isinstance(g.get("minutes"), (int, float)) or not 0 < g["minutes"] <= 60:
            errs.append(f"{where}.minutes: número entre 0 y 60")
    elif t == "calendar":
        if not g.get("month") or not g.get("year"):
            errs.append(f"{where}: calendar necesita month y year")
    elif t == "cards":
        its = g.get("items") or []
        if not 1 <= len(its) <= 3:
            errs.append(f"{where}.items: entre 1 y 3 tarjetas")
        for k in ("pick",):
            if k in g and not (isinstance(g[k], int) and 0 <= g[k] < len(its)):
                errs.append(f"{where}.pick: índice de una tarjeta")
    elif t == "globe":
        if not (isinstance(g.get("lon"), (int, float)) and isinstance(g.get("lat"), (int, float)) and -180 <= g["lon"] <= 180 and -90 <= g["lat"] <= 90):
            errs.append(f"{where}: globe necesita lon y lat del lugar")
        if not 1 <= float(g.get("zoom", 9)) <= 40:
            errs.append(f"{where}.zoom entre 1 y 40")
    elif t == "photo":
        from .photos import host_ok, license_ok
        if not host_ok(str(g.get("url", ""))):
            errs.append(f"{where}.url: solo https de fuentes con licencia clara (Wikimedia Commons, NASA, NOAA, NTSB, LOC, DVIDS, .mil/.gov de EE. UU.)")
        if not license_ok(g.get("license", "")):
            errs.append(f"{where}.license: Public domain, CC0, CC BY o CC BY-SA (comprobada en la página de la foto)")
        if not str(g.get("credit", "")).strip():
            errs.append(f"{where}.credit obligatorio (autor/organismo tal como lo pide la licencia)")
    elif t == "cockpit":
        if g.get("view", "sky") not in ("sky", "night", "storm", "sea", "ground") or len(g.get("alarms") or []) > 3 \
                or not all(isinstance(x, (int, float)) and 0 <= x <= 1 for x in (g.get("throttles") or [0])):
            errs.append(f"{where}: cockpit {{view sky|night|storm|sea|ground, bank, pitch, alarms ≤3 (textos reales del avión), throttles 0–1, stall?, shake?}}")
    elif t == "descent":
        if not isinstance(g.get("to"), (int, float)) or g.get("object", "cage") not in ("cage", "diver", "sub"):
            errs.append(f"{where}: descent necesita to (número) y object cage|diver|sub")
    elif t == "scale_stack":
        ref = g.get("ref") or {}
        if not isinstance(g.get("value"), (int, float)) or not isinstance(ref.get("value"), (int, float)) or ref["value"] <= 0 \
                or ref.get("icon", "tower") not in ("tower", "building", "person", "bus") or not 0 < g["value"] / ref["value"] <= 30:
            errs.append(f"{where}: scale_stack necesita value y ref {{label, value>0, icon tower|building|person|bus}}, con value/ref ≤ 30")
    elif t == "thermo":
        if not isinstance(g.get("to"), (int, float)):
            errs.append(f"{where}.to (temperatura con fuente) obligatorio")
    elif t == "flow":
        if not 1 <= int(g.get("pipes", 2)) <= 3:
            errs.append(f"{where}.pipes: entre 1 y 3")
    elif t == "lens":
        if g.get("subject", "worm") not in ("worm", "bacteria", "crack", "text") or (g.get("subject") == "text" and not g.get("text")):
            errs.append(f"{where}.subject: worm|bacteria|crack|text (text necesita text)")
    elif t == "chart":
        pts = g.get("points") or []
        if not (2 <= len(pts) <= 12 and all(isinstance(x, (int, float)) for x in pts)):
            errs.append(f"{where}.points: entre 2 y 12 números (datos con fuente)")
    elif t == "section":
        ls = g.get("layers") or []
        if not 1 <= len(ls) <= 5:
            errs.append(f"{where}.layers: entre 1 y 5")
        for i, l in enumerate(ls):
            if l.get("material") not in SPEC["info_layers"] and not re.match(r"^#[0-9a-fA-F]{6}$", str(l.get("color", ""))):
                errs.append(f"{where}.layers[{i}]: material ({', '.join(SPEC['info_layers'])}) o color #RRGGBB")


def _info(v: dict, narration: str, where: str, errs: list[str]) -> None:
    beats = v.get("beats")
    if not isinstance(beats, list) or not beats:
        errs.append(f"{where}.beats: lista obligatoria (al menos 1 beat)")
        return
    if len(beats) > LIM["info_max_beats"]:
        errs.append(f"{where}: máximo {LIM['info_max_beats']} beats por escena")
    for k in ("bg",):
        if k in v and v[k] not in SPEC["info_backgrounds"]:
            errs.append(f"{where}.bg '{v[k]}' no existe ({', '.join(SPEC['info_backgrounds'])})")
    if len(str(v.get("tag", ""))) > LIM["info_tag_chars"]:
        errs.append(f"{where}.tag supera {LIM['info_tag_chars']} caracteres")
    idx = beat_word_indices(narration, beats)
    n = len(words(narration))
    marks = [i for i in idx if i is not None] + [n]
    for k, b in enumerate(beats):
        w = f"{where}.beats[{k}]"
        if k > 0 and idx[k] is None:
            errs.append(f"{w}.on '{b.get('on')}' no aparece en la narración de la escena después del beat anterior")
        if not (b.get("head") or b.get("hi") or b.get("pre")) and b.get("insert") != "plano":   # con la cámara puesta a mano y un corte por frase, el subtítulo basta (`_plano_rules`, 26-12-2026)
            errs.append(f"{w}: necesita head (o hi/pre): el titular cuenta la historia")
        for f, lim in (("head", "info_head_chars"), ("hi", "info_head_chars"), ("pre", "info_head_chars"), ("sub", "info_sub_chars"), ("note", "info_sub_chars"), ("tag", "info_tag_chars")):
            if len(str(b.get(f) or "")) > LIM[lim]:
                errs.append(f"{w}.{f} supera {LIM[lim]} caracteres")
        for f in ("tone", "hi_tone", "note_tone"):
            if f in b and b[f] not in SPEC["info_tones"]:
                errs.append(f"{w}.{f} '{b[f]}' no existe ({', '.join(SPEC['info_tones'])})")
        if "pause" in b and not (isinstance(b["pause"], (int, float)) and 0 <= b["pause"] <= 0.8):
            errs.append(f"{w}.pause: segundos entre 0 y 0,8")
        if "breath" in b and not (isinstance(b["breath"], list) and len(b["breath"]) <= len(b.get("marks") or []) and all(isinstance(q, (int, float)) and 0 <= q <= 0.8 for q in b["breath"])):
            errs.append(f"{w}.breath: lo que calla la voz antes de cada palabra de `marks` (segundos entre 0 y 0,8, en el mismo orden)")   # 2-1-2027
        if b.get("mute"):   # plano mudo (2-1-2027): un gag que se ve sin que nadie hable
            if not (isinstance(b["mute"], (int, float)) and MUTE_S[0] <= b["mute"] <= MUTE_S[1]):
                errs.append(f"{w}.mute: segundos entre {MUTE_S[0]} y {MUTE_S[1]}".replace(".", ","))
            if k == 0:
                errs.append(f"{w}.mute: el primer plano de una escena empieza hablando; pon los mudos al final de la escena anterior")
            if b.get("insert") != "plano":
                errs.append(f"{w}.mute: solo en planos con la cámara puesta a mano (`insert: plano`)")
            if b.get("on") or b.get("marks"):
                errs.append(f"{w}.mute: un plano mudo no lleva `on` ni `marks` (sus tiempos, en segundos desde que entra)")
            if idx[k] and idx[k] < n and not words(narration)[idx[k] - 1].rstrip("\"'”’)»").endswith((".", "!", "?", "…")):
                errs.append(f"{w}.mute: va entre dos frases, no en mitad de una (el plano siguiente entra en «{words(narration)[idx[k]]}»)")
        if b.get("pop") not in (None, "?", "!", "?!"):
            errs.append(f"{w}.pop: ?, ! o ?!")
        if "bg" in b and b["bg"] not in SPEC["info_backgrounds"]:
            errs.append(f"{w}.bg '{b['bg']}' no existe")
        if "extras" in b:   # caricaturas a los lados de Earl (14-12-2026): ["tourist", "texan:2e8b3a"] (tipo[:color de camiseta])
            ex = b["extras"]
            if not isinstance(ex, list) or not 1 <= len(ex) <= 2:
                errs.append(f"{w}.extras: lista de 1 o 2 caricaturas")
            else:
                for e in ex:
                    tp, _, col = str(e).partition(":")
                    if tp not in SPEC["caricatures"]:
                        errs.append(f"{w}.extras '{tp}' no existe ({', '.join(SPEC['caricatures'])})")
                    if col and not re.fullmatch(r"[0-9a-fA-F]{6}", col):
                        errs.append(f"{w}.extras '{e}': color en hex de 6 cifras (tourist:2e8b3a)")
            if not str(b.get("bg", "")).startswith("toon_"):
                errs.append(f"{w}.extras: solo en escenarios 3D (toon_*)")
            if not _caricatures_ok():
                errs.append(f"{w}.extras: las caricaturas esperan el visto bueno de Luis a su aspecto (channel.json → humor.caricatures_approved)")
        g = b.get("graphic")
        for j, gg in enumerate(g if isinstance(g, list) else ([g] if g else [])):
            _info_graphic(gg, f"{w}.graphic" + (f"[{j}]" if isinstance(g, list) else ""), errs)
    if beats and beats[0].get("graphic") is None and "graphic" not in beats[0]:
        pass   # un titular solo sobre fondo es válido
    # ritmo de la referencia: el titular cambia cada 2–3 s → como mucho ~14 palabras entre cambios
    mk = mark_indices(narration, beats)
    for k, (b, got) in enumerate(zip(beats, mk)):
        for m, i in zip(b.get("marks") or [], got):
            if i is None:
                errs.append(f"{where}.beats[{k}].marks: «{m}» no se dice en la escena después de «{b.get('on')}»")
        if b.get("marks") and b.get("insert") != "plano":
            errs.append(f"{where}.beats[{k}].marks: solo con la cámara puesta a mano (\"insert\": \"plano\"), que es donde el sitio las usa («m0», «m1+0.2»)")
    good = sorted({i for i in idx if i is not None} | {i for got in mk for i in got if i is not None})   # lo que cambia dentro del plano también cuenta como cambio
    for a, b in zip(good, good[1:] + [n]):
        if b - a > LIM["info_beat_words"]:
            errs.append(f"{where}: {b - a} palabras sin cambiar de titular (máximo {LIM['info_beat_words']}; añade un beat)")
            break


def _plain(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", str(s).lower())).strip()


def _inv_screen(sc: dict, claim_text: str, where: str, errs: list[str]) -> None:
    t = sc.get("type")
    if t not in SPEC["inv_screens"]:
        errs.append(f"{where}.type '{t}' no existe ({', '.join(SPEC['inv_screens'])})")
        return
    if t == "transcript":
        lines = sc.get("lines") or []
        if not 1 <= len(lines) <= LIM["inv_lines"]:
            errs.append(f"{where}.lines: entre 1 y {LIM['inv_lines']} líneas")
        for i, l in enumerate(lines):
            if not l.get("who") or not l.get("text"):
                errs.append(f"{where}.lines[{i}]: who y text obligatorios")
            elif len(l["text"]) > LIM["inv_line_chars"]:
                errs.append(f"{where}.lines[{i}].text supera {LIM['inv_line_chars']} caracteres")
            # nada de transcripciones inventadas: cada frase debe estar, tal cual, en una afirmación con fuente de la escena
            elif _plain(l["text"]).strip(". ") not in claim_text:
                errs.append(f"{where}.lines[{i}].text no aparece en las claims de la escena (solo transcripciones con fuente)")
    elif t == "news":
        if not sc.get("headline") or len(sc["headline"]) > LIM["inv_headline_chars"]:
            errs.append(f"{where}.headline obligatorio (≤{LIM['inv_headline_chars']} caracteres)")
        if len(str(sc.get("body", ""))) > 260:
            errs.append(f"{where}.body supera 260 caracteres")
    elif t == "report":
        if not sc.get("agency") or not sc.get("title"):
            errs.append(f"{where}: agency y title obligatorios (organismo real del informe citado)")
        lines = sc.get("lines") or []
        if not 1 <= len(lines) <= LIM["inv_lines"]:
            errs.append(f"{where}.lines: entre 1 y {LIM['inv_lines']} líneas")
        for i in sc.get("hl") or []:
            if not (isinstance(i, int) and 0 <= i < len(lines)):
                errs.append(f"{where}.hl: índices de lines")
        for i, l in enumerate(lines):
            if len(str(l)) > LIM["inv_line_chars"]:
                errs.append(f"{where}.lines[{i}] supera {LIM['inv_line_chars']} caracteres")
            elif _plain(l) not in claim_text:   # un informe en pantalla parece cita: cada línea, tal cual, en una claim con fuente
                errs.append(f"{where}.lines[{i}] no aparece en las claims de la escena (el informe solo muestra texto con fuente)")
    elif t == "file":
        if not sc.get("title") or not 1 <= len(sc.get("fields") or []) <= 4:
            errs.append(f"{where}: title y 1–4 fields {{k, v}}")
        if sc.get("icon", "plane") not in SPEC["inv_icons"]:
            errs.append(f"{where}.icon '{sc.get('icon')}' no existe ({', '.join(SPEC['inv_icons'])})")
        if len(str(sc.get("stamp", ""))) > 12:
            errs.append(f"{where}.stamp supera 12 caracteres")


def _inv(v: dict, narration: str, claim_text: str, framing: bool, where: str, errs: list[str]) -> None:
    if v.get("set") not in SPEC["inv_sets"]:
        errs.append(f"{where}.set '{v.get('set')}' no existe ({', '.join(SPEC['inv_sets'])})")
    for k, opts in (("sky", "inv_skies"), ("cam", "inv_cams")):
        if k in v and v[k] not in SPEC[opts]:
            errs.append(f"{where}.{k} '{v[k]}' no existe ({', '.join(SPEC[opts])})")
    lv = v.get("level")
    if lv is not None and not (isinstance(lv, list) and len(lv) == 2 and all(isinstance(x, (int, float)) and 0 <= x <= 1 for x in lv)):
        errs.append(f"{where}.level: [inicio, fin] entre 0 y 1 (solo set mine)")
    for f, only in (("level", "mine"), ("air", "mine"), ("breach", "mine"), ("capsule", "drillsite"), ("landing", "ditching"), ("rescue", "ditching")):
        if f in v and v.get("set") != only:
            errs.append(f"{where}.{f} solo vale para set {only}")
    if "lost" in v and not isinstance(v["lost"], (int, float)):
        errs.append(f"{where}.lost: segundos desde el inicio de la escena")
    beats = v.get("beats")
    if not isinstance(beats, list) or not beats:
        errs.append(f"{where}.beats: lista obligatoria (al menos 1 beat)")
        return
    if len(beats) > LIM["inv_max_beats"]:
        errs.append(f"{where}: máximo {LIM['inv_max_beats']} beats por escena")
    idx = beat_word_indices(narration, beats)
    n = len(words(narration))
    for k, b in enumerate(beats):
        w = f"{where}.beats[{k}]"
        if k > 0 and idx[k] is None:
            errs.append(f"{w}.on '{b.get('on')}' no aparece en la narración de la escena después del beat anterior")
        for f in ("head", "hi"):
            if len(str(b.get(f) or "")) > LIM["inv_head_chars"]:
                errs.append(f"{w}.{f} supera {LIM['inv_head_chars']} caracteres")
        for f in ("tone", "hi_tone"):
            if f in b and b[f] not in SPEC["inv_tones"]:
                errs.append(f"{w}.{f} '{b[f]}' no existe ({', '.join(SPEC['inv_tones'])})")
        if "date" in b and (not isinstance(b["date"], dict) or not b["date"].get("big") or len(str(b["date"]["big"])) > 10 or len(str(b["date"].get("small", ""))) > 24):
            errs.append(f"{w}.date: {{big ≤10, small ≤24}}")
        sc = b.get("screen")
        if sc:
            if framing:
                errs.append(f"{w}.screen: una escena framing (sin claims) no puede mostrar pruebas")
            _inv_screen(sc, claim_text, f"{w}.screen", errs)
    good = [i for i in idx if i is not None]
    for a, b in zip(good, good[1:] + [n]):
        if b - a > LIM["inv_beat_words"]:
            errs.append(f"{where}: {b - a} palabras sin cambiar de titular o pantalla (máximo {LIM['inv_beat_words']}; añade un beat)")
            break


def _common(v: dict, where: str, errs: list[str]) -> None:
    """Transición y sonidos explícitos (cualquier tipo de escena)."""
    if v.get("transition", "fade") not in SPEC["transitions"]:
        errs.append(f"{where}.transition '{v.get('transition')}' no existe ({', '.join(SPEC['transitions'])})")
    for i, snd in enumerate(v.get("sounds") or []):
        w = f"{where}.sounds[{i}]"
        if snd.get("type") not in SPEC["sounds"]:
            errs.append(f"{w}.type '{snd.get('type')}' no existe ({', '.join(SPEC['sounds'])})")
        if snd.get("params") is not None and (not isinstance(snd["params"], list) or len(snd["params"]) > 21
                                              or not all(x is None or isinstance(x, (int, float)) for x in snd["params"])):
            errs.append(f"{w}.params: lista de hasta 21 números de ZzFX")
        for k in ("start", "end", "gain", "pan"):
            if k in snd and not isinstance(snd[k], (int, float)):
                errs.append(f"{w}.{k} debe ser un número")
    for i, a in enumerate(v.get("actors") or []):
        if "crowd" in a and not (isinstance(a["crowd"], int) and 1 <= a["crowd"] <= 40):
            errs.append(f"{where}.actors[{i}].crowd debe ser un entero entre 1 y 40")
    for i, h in enumerate(v.get("hud") or []):
        if h.get("format", "number") not in ("number", "clock"):
            errs.append(f"{where}.hud[{i}].format debe ser number o clock")


# Objetos que son dibujos 2D del decorado (no rótulos ni cifras): en un vídeo con escenarios 3D tienen que ser 3D (Luis, 11-12-2026).
FLAT_OBJECTS = {"fire_river", "rocket", "shark", "gull"}


CAST_NEW = {"cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "santa", "margaret"}   # reparto nuevo (19-12-2026): necesita humor.cast_approved
MOCKER = {"mocker"}   # personaje burlón (20-12-2026): necesita humor.mocker_approved
FAMILY_PEOPLE = {"dad", "mom", "brother", "sister", "girlfriend"} | CAST_NEW | MOCKER   # familia de Toon3D.tsx (FAMILY; 18-12-2026)
FAMILY_PETS = {"dog", "cat"}   # mascotas de Toon3D.tsx (PETS): salen pero no hablan
FAMILY_WHO = FAMILY_PEOPLE | FAMILY_PETS
SECONDARIES = {"gary"}   # personajes secundarios construidos en Toon3D.tsx (cast: secondary, 14-12-2026; channel.json → humor.secondary.character)
NARRATORS = {"earl", "rocco"}   # personajes de humor construidos en Toon3D.tsx (motor común; cada canal elige el suyo en channel.json → humor.narrator)


def _channel() -> dict:
    try:
        return json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _channel_humor_rules(ep: dict, errs: list[str], ch: dict | None = None) -> None:
    """Motor común para 2 canales (Luis, 13-12-2026): el humor solo se produce con el personaje del CANAL (channel.json →
    humor.narrator). Un canal sin personaje construido no puede renderizar humor (ORYNAX hasta que Luis elija el suyo)."""
    if ep.get("format") != "humor":
        return
    if ch is None:
        try:
            ch = json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
        except FileNotFoundError:
            return
    n = (ch.get("humor") or {}).get("narrator")
    if n not in NARRATORS:
        errs.append(f"channel.json: el canal {ch.get('brand')} no tiene personaje de humor construido (humor.narrator={n!r}; hay: {sorted(NARRATORS)})")
    sec = ((ch.get("humor") or {}).get("secondary") or {})
    if sec and (sec.get("character") not in SECONDARIES or not sec.get("voice")):
        errs.append(f"channel.json: humor.secondary necesita character construido ({sorted(SECONDARIES)}) y voice")


DROPS = {"boxes", "cans", "balls", "presents", "money", "pizza", "tp", "samples", "suitcases", "fries", "drumsticks", "donuts", "burgers", "tacos", "hotdogs", "cookies", "sandwiches"}   # = Toon3D.tsx DROPS (caídas con física, 18-12-2026)


def _drop_rules(ep: dict, errs: list[str]) -> None:
    """Campo `drop` del beat: lluvia de objetos con física a los lados del protagonista; solo en 3D y sin plano de detalle."""
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            d = b.get("drop")
            if d is None:
                continue
            bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
            if d not in DROPS:
                errs.append(f"escena {s.get('id')}: drop «{d}» no existe (hay: {sorted(DROPS)})")
            elif not bg.startswith("toon_") or b.get("insert"):
                errs.append(f"escena {s.get('id')}: drop solo en escenarios 3D (toon_) y sin insert")


WEATHERS = {"rain", "snow", "storm", "wind"}   # = Atmos.ts WEATHERS (clima del humor 3D, 18-12-2026)
TIMES_OF_DAY = {"sunset", "night", "day"}      # = Atmos.ts TIMES (`day` fuerza el día en un sitio nocturno o si la frase despista: daylight.py)


def indoor_sets() -> set[str]:
    """Interiores 3D: los hechos a mano (INDOOR de Toon3D.tsx) y los del kit (`indoor: true` en kit_places.json)."""
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    m = re.search(r"const INDOOR = new Set\(\[([^\]]*)\]", (src / "Toon3D.tsx").read_text(encoding="utf-8"))
    names = set(re.findall(r'"(toon_[a-z0-9]+)"', m.group(1))) if m else set()
    kit = json.loads((src / "kit_places.json").read_text(encoding="utf-8"))
    places = kit.get("places", kit) if isinstance(kit, dict) else kit
    names |= {f"toon_{p['name']}" for p in places if isinstance(p, dict) and p.get("indoor")}
    return names


def windowed_sets() -> set[str]:
    """Interiores con ventanas a la calle (25-12-2026): ahí la lluvia y la nieve se ven caer al otro lado del cristal (WallLife.hourPanes)."""
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    kit = json.loads((src / "kit_places.json").read_text(encoding="utf-8"))
    places = kit.get("places", kit) if isinstance(kit, dict) else kit
    # las casas sin `windows` escrito también las llevan (KitSets.homeWindows, la misma regla)
    home = re.compile(r"living ?room|bedroom|nursery|home kitchen|dining room|hotel room|apartment|foyer", re.I)
    not_home = re.compile(r"basement|garage|attic|warehouse|restaurant|bakery|office|school|nightclub|aisle|church|911|server|submarine|\bboat\b|\bbus\b|\bvan\b|haze|rgb|neon|split", re.I)
    auto = lambda p: (not p.get("deep") and p.get("dress") is not False and home.search(p.get("desc") or "") and not not_home.search(p.get("desc") or "")
                      and not any(q[0] in ("night_window", "window") for q in p.get("props") or []))
    return {f"toon_{p['name']}" for p in places if isinstance(p, dict) and p.get("indoor") and p.get("windows", auto(p))}


def _toon_base(bg: str) -> str:
    parts = bg.split("_")
    return "_".join(parts[:2])


def _dance_rules(ep: dict, errs: list[str]) -> None:
    """`dance` de la mascota: qué baile (29-12-2026, engine/dances.py), con `pose: dance`."""
    from .dances import NAMES
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            gs = b.get("graphic")
            for g in gs if isinstance(gs, list) else [gs] if gs else []:
                if isinstance(g, dict) and "dance" in g and g.get("type") == "mascot" and (g["dance"] not in NAMES or g.get("pose") != "dance"):
                    errs.append(f"escena {s.get('id')}: dance = {', '.join(NAMES)}, y con pose: dance")


def _path_rules(ep: dict, errs: list[str]) -> None:
    """`path` del gráfico mascota (andar de verdad por el escenario, 18-12-2026): 2–6 puntos [x de pantalla 0–1, profundidad −8…1,5 m],
    solo en 3D. Con pose walk/run sin path el personaje ya anda solo hacia el centro."""
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            gs = b.get("graphic")
            for g in gs if isinstance(gs, list) else [gs] if gs else []:
                if not isinstance(g, dict) or "path" not in g:
                    continue
                pth, bg = g["path"], str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
                ok = isinstance(pth, list) and 2 <= len(pth) <= 6 and all(
                    isinstance(q, list) and len(q) == 2 and 0 <= q[0] <= 1 and -8 <= q[1] <= 1.5 for q in pth)
                if not ok:
                    errs.append(f"escena {s.get('id')}: path = 2–6 puntos [x 0–1, profundidad −8…1,5 m]")
                elif not bg.startswith("toon_"):
                    errs.append(f"escena {s.get('id')}: path solo en escenarios 3D (toon_)")
                elif g.get("move"):
                    errs.append(f"escena {s.get('id')}: path o move, no los dos")


LIGHTS = ("party", "off")   # off: sala a oscuras, solo la luna y lo que dé luz (25-12-2026)


DOORS = ("slide", "swing", "enter", "close")   # enter (23-12-2026): entra por la puerta del fondo y anda hacia la cámara


def _door_rules(ep: dict, errs: list[str]) -> None:
    """Campo `door` del beat (19-12-2026): `slide` (automáticas de cristal, se abren al acercarse) o `swing` (la abre él)."""
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            v = b.get("door")
            if v is None:
                continue
            bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
            if v not in DOORS:
                errs.append(f"escena {s.get('id')}: door «{v}» no existe (hay: {list(DOORS)})")
            elif not bg.startswith("toon_") or b.get("insert"):
                errs.append(f"escena {s.get('id')}: door solo en escenarios 3D (toon_) y sin insert")


STAGES_FILE = Path(__file__).resolve().parent.parent / "render" / "src" / "stages.json"
STAGES = json.loads(STAGES_FILE.read_text(encoding="utf-8"))["stages"]
STAGE_FROM = "2026-12-19"
# poses del protagonista en 3D (= Toon3D.tsx POSES_3D; 19-12-2026: 22 movimientos nuevos sacados de lo que piden los guiones del canal)
POSES_3D = ("stand", "talk", "point", "think", "shrug", "jump", "fall", "dance", "panic", "cheer", "facepalm", "cross_arms", "wave",
            "recoil", "plead", "look", "walk", "run", "sit", "stand_up", "climb", "drink", "open_door", "kneel", "flex", "scream", "salute", "stretch",
            "hang", "hide", "bow", "kiss", "sneak", "spin", "lie", "shiver", "punch", "hug", "phone", "nod", "shake_head", "sore", "cover", "clap", "give", "grab", "write",
            "pull", "eat", "thumbs_up", "throw", "laugh", "clench", "ready",
            "shove", "high_five", "handshake", "whisper", "pat", "shake",
            "inspect", "work", "hammer", "finger_pull", "zip", "sprinkle", "ears", "hands_up", "cradle", "use", "crawl", "kick", "raise_hand", "touch", "loaded", "shush", "cheek", "hold_up", "cough", "listen",
            "slip", "trip", "faceplant", "faint", "knocked", "splat", "tumble", "slide", "almost_fall")   # caídas (28-12-2026, engine/spills.py; `fall` = la que diga la frase)   # a dos (24-12-2026): Gestures.DUO; el otro personaje tiene que estar en el beat   # ready: salida de carrera, agachado con las manos en el suelo (24-12-2026)
PANTS = ("soiling", "soiled")
FLY = ("up", "hover", "launch", "land", "sputter", "crash")   # = Flight.FLY (22-12-2026): vuela con los sopladores de la armadura casera   # pantalón manchado (21-12-2026): crece en el beat / ya está
GAITS = ("waddle",)   # andar de pato con pose walk (21-12-2026)
HUMOR_TR = ("cut", "auto", "whippan", "punch", "spin", "swipe", "glitch", "iris", "smash", "blink", "whipv", "star", "poof", "splat")   # transiciones del humor (19-12-2026)
_KIT_INDOOR: dict[str, bool] | None = None


def kit_indoor(bg: str) -> bool | None:
    """¿Es interior el sitio del kit? (None si no es del kit)."""
    global _KIT_INDOOR
    if _KIT_INDOOR is None:
        _KIT_INDOOR = {f"toon_{p['name']}": bool(p.get("indoor")) for p in json.loads((STAGES_FILE.parent / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    if bg in _KIT_INDOOR:
        return _KIT_INDOOR[bg]
    return _KIT_INDOOR.get("_".join(bg.split("_")[:2]))   # desde aquí, lo que se narra se ve (Luis, 19-12-2026)
_KIT_PROPS: set[str] | None = None


def _kit_props() -> set[str]:
    global _KIT_PROPS
    if _KIT_PROPS is None:
        src = (STAGES_FILE.parent / "KitSets.ts").read_text(encoding="utf-8")
        _KIT_PROPS = set(re.findall(r"^  ([a-z_0-9]+)\(A, k", src, re.M))
    return _KIT_PROPS


LOOK_GRADES = ("base", "party", "boss", "power", "sad", "night", "sunset", "warm", "cool", "none", "sepia", "dream", "oldfilm")   # = Toon3D.GRADES
GLANCES = ("left", "right", "up", "down", "cam")
TAKES = ("eyes_pop", "jaw_drop", "steam", "heart_eyes", "money_eyes", "flat", "soul", "bighead", "frozen", "burnt", "float", "angel", "devil", "tiny", "grow", "fire_ears")
FX = ("fireworks", "boom", "zap", "hearts", "notes", "zzz", "cash", "clones", "stink", "siren", "feetfire", "splash", "dust", "breach", "breached", "chirp")   # stink: peste con moscas (21-12-2026)   # fireworks/boom/zap + Cartoon.STREAMS
LINES = ("speed", "focus")
HATS = ("cowboy", "chef", "party", "helmet", "grad", "sunglasses", "santa", "armor", "crown", "beard", "nest", "veil", "mourning", "headset", "captain", "mail", "army", "army2", "nightcap", "fedora", "snorkel", "sunhat", "visor", "headphones", "quarter", "plu", "leaf", "shako", "sailor", "surgeon", "shower", "fire", "hard", "ninja", "sweatband", "halfcut", "pharaoh", "knight", "charro", "disguise", "backcap", "bikehelm", "bikehelm_red", "ranger", "ranger_off", "whistle")   # = Cartoon.HATS   # = Cartoon.TAKES
RIDES = ("cart", "scooter", "bumper", "golf", "truck", "bar", "table", "chimney", "jetski", "trashcan", "clothes", "clothes_big", "clothes_belt", "clothes_car", "car",
         "push_cart", "push_mower", "push_stroller", "push_barrow", "push_dolly", "push_bin")   # = Cartoon.RIDES; push_*: lo lleva delante, por el asa (Push.ts, 26-12-2026)
SMASHES = ("vase", "tv", "cake", "plate", "piggy", "lamp")   # = Cartoon.SMASHES


def _look_rules(ep: dict, errs: list[str]) -> None:
    """Acabado de dibujos (19-12-2026): `freeze` («ese soy yo», texto ≤ 40), `grade` (color del momento), y en la mascota `pov`
    (plano en primera persona), `sides` (dos bandos sobre los hombros) y `glance` (a dónde mira). Solo en escenarios 3D."""
    for s in ep.get("scenes") or []:
        v = s.get("visual") or {}
        for i, b in enumerate(v.get("beats") or []):
            where = f"escena {s.get('id')} beat {i}"
            in3d = str(b.get("bg") or v.get("bg") or "").startswith("toon_")
            errs += _phone.errors(b, where, in3d)
            ph = b.get("photo")   # foto (26-12-2026): destello y marco con su pie (InfoScene.SnapShot)
            if ph is not None and (not isinstance(ph, str) or not 2 <= len(ph) <= 28 or not in3d or b.get("insert") or b.get("freeze") or b.get("slowmo")):
                errs.append(f"{where}: photo es el pie de la foto (2–28 letras), solo en escenarios 3D y no con insert, freeze ni slowmo")
            fz = b.get("freeze")
            if fz is not None and (not isinstance(fz, str) or not 2 <= len(fz) <= 40 or not in3d):
                errs.append(f"{where}: freeze es el rótulo del «ese soy yo» (2–40 letras) y solo en escenarios 3D")
            if b.get("smash") is not None and (b["smash"] not in SMASHES or not in3d):
                errs.append(f"{where}: smash «{b['smash']}» no existe o no es 3D (hay: {', '.join(SMASHES)})")
            if b.get("tv") is not None and (not isinstance(b["tv"], str) or not 1 <= len(b["tv"]) <= 22 or not in3d):
                errs.append(f"{where}: tv es el texto de la tele (1–22 letras), solo 3D")
            if b.get("slowmo") and (not in3d or fz):
                errs.append(f"{where}: slowmo solo en 3D y no junto a freeze")
            if b.get("panels") is not None and (b["panels"] not in (2, 3) or not in3d or b.get("insert")):
                errs.append(f"{where}: panels = 2 o 3 viñetas, solo 3D y sin insert")
            errs += _film_errors(b, where, in3d)
            tx = b.get("texts")
            if tx is not None and (not isinstance(tx, list) or not 1 <= len(tx) <= 3 or any(not isinstance(x, dict) or not x.get("from") or not x.get("msg") or len(str(x["msg"])) > 34 for x in tx)):
                errs.append(f"{where}: texts = 1–3 notificaciones {{\"from\": \"MOM\", \"msg\": \"≤ 34 letras\"}}")
            if b.get("fx") is not None and (b["fx"] not in FX or not in3d):
                errs.append(f"{where}: fx «{b['fx']}» no existe (hay: {', '.join(FX)}), solo 3D")
            for fl in ("crack_screen", "tbc", "dream"):
                if b.get(fl) is not None and (not isinstance(b[fl], bool) or not in3d):
                    errs.append(f"{where}: {fl} es true/false, solo 3D")
            if b.get("tbc") and (fz or b.get("slowmo")):
                errs.append(f"{where}: tbc no va junto a freeze ni slowmo (ya congela la imagen)")
            if b.get("news") is not None and (not isinstance(b["news"], str) or not 3 <= len(b["news"]) <= 40 or not in3d):
                errs.append(f"{where}: news es el titular del periódico que entra girando (3–40 letras), solo 3D")
            if b.get("achievement") is not None and (not isinstance(b["achievement"], str) or not 3 <= len(b["achievement"]) <= 30 or not in3d):
                errs.append(f"{where}: achievement es el logro desbloqueado (3–30 letras), solo 3D")
            if b.get("stamp") is not None and (not isinstance(b["stamp"], str) or not 2 <= len(b["stamp"]) <= 14 or not in3d):
                errs.append(f"{where}: stamp es el sello que cae de golpe (2–14 letras: DENIED, APPROVED…), solo 3D")
            rt = b.get("rating")
            if rt is not None and (not in3d or not isinstance(rt, dict) or not isinstance(rt.get("stars"), int) or not 0 <= rt["stars"] <= 5
                                   or (rt.get("text") is not None and (not isinstance(rt["text"], str) or len(rt["text"]) > 22))):
                errs.append(f"{where}: rating = {{\"stars\": 0–5, \"text\": \"WORST NAP EVER\"}} (texto ≤ 22, opcional), solo 3D")
            ch = b.get("chat")
            if ch is not None and (not in3d or not isinstance(ch, list) or not 1 <= len(ch) <= 6 or any(not isinstance(m, str) or not 1 <= len(m) <= 22 for m in ch)):
                errs.append(f"{where}: chat = 1–6 mensajes del directo (≤ 22 letras cada uno), solo 3D")
            if b.get("loading") is not None and (not isinstance(b["loading"], str) or not 2 <= len(b["loading"]) <= 18 or not in3d):
                errs.append(f"{where}: loading es lo que «carga» hasta dar ERROR (2–18 letras: BRAIN, PATIENCE…), solo 3D")
            for fl, lo, hi, what in (("call", 2, 10, "quien llama (MOM, BOSS…)"), ("typing", 2, 10, "quien escribe sin parar (MOM…)"),
                                     ("gps", 3, 16, "el aviso del GPS (RECALCULATING…)")):
                if b.get(fl) is not None and (not isinstance(b[fl], str) or not lo <= len(b[fl]) <= hi or not in3d):
                    errs.append(f"{where}: {fl} es {what}, {lo}–{hi} letras, solo 3D")
            cn = b.get("count")
            if cn is not None and (not in3d or not isinstance(cn, list) or len(cn) != 2 or any(not isinstance(x, int) or not 0 <= x <= 99 for x in cn) or not 1 <= abs(cn[1] - cn[0]) <= 19):
                errs.append(f"{where}: count = [1, 10]: los números de la cuenta, de cuál a cuál (como mucho 20), solo 3D")
            cal = b.get("calendar")
            if cal is not None and (not in3d or not isinstance(cal, list) or not 2 <= len(cal) <= 5 or any(not isinstance(x, str) or not 1 <= len(x) <= 9 for x in cal)):
                errs.append(f"{where}: calendar = 2–5 hojas [\"MON\", \"TUE\", \"WED\"] (≤ 9 letras), solo 3D")
            if sum(1 for fl in ("call", "typing", "gps", "calendar", "choice", "poll", "chart", "vs", "timecard", "stamp", "rating", "chat", "loading",
                                  "news", "achievement", "receipt", "travel") if b.get(fl)) > 2:
                errs.append(f"{where}: como mucho 2 rótulos en un mismo beat (se tapan entre ellos y no se leen)")
            ch2 = b.get("choice")
            if ch2 is not None and (not in3d or not isinstance(ch2, list) or len(ch2) != 2 or any(not isinstance(x, str) or not 2 <= len(x) <= 14 for x in ch2) or b.get("poll") or b.get("vs")):
                errs.append(f"{where}: choice = [\"CALL MOM\", \"RUN\"]: dos opciones (2–14 letras) para que elijan en los comentarios; sin poll ni vs en ese beat, solo 3D")
            pl = b.get("poll")
            if pl is not None and (not in3d or not isinstance(pl, dict) or not isinstance(pl.get("q"), str) or not 3 <= len(pl["q"]) <= 22
                                   or not isinstance(pl.get("a"), list) or len(pl["a"]) != 2 or any(not isinstance(x, str) or not 1 <= len(x) <= 12 for x in pl["a"])
                                   or pl.get("win", 0) not in (0, 1)):
                errs.append(f"{where}: poll = {{\"q\": \"SHOULD EARL?\" (≤ 22), \"a\": [\"YES\", \"NO\"] (2, ≤ 12), \"win\": 0|1}}, solo 3D")
            if b.get("chart") is not None and (b["chart"] not in ("up", "down", "crash") or not in3d):
                errs.append(f"{where}: chart es la gráfica de bolsa: up|down|crash, solo 3D")
            vs = b.get("vs")
            if vs is not None and (not in3d or not isinstance(vs, list) or len(vs) != 2 or any(not isinstance(x, str) or not 1 <= len(x) <= 9 for x in vs)):
                errs.append(f"{where}: vs = [\"EGO\", \"WALLET\"] (2 bandos, ≤ 9 letras), solo 3D")
            if b.get("timecard") is not None and (not isinstance(b["timecard"], str) or not 3 <= len(b["timecard"]) <= 18 or not in3d):
                errs.append(f"{where}: timecard es el rótulo de salto de tiempo (3–18 letras: THURSDAY 3:12 AM), solo 3D")
            rc = b.get("receipt")
            if rc is not None and (not in3d or not isinstance(rc, list) or not 1 <= len(rc) <= 5 or any(not isinstance(x, list) or len(x) != 2 for x in rc)):
                errs.append(f"{where}: receipt = 1–5 líneas [[\"PRETZEL\", \"$9\"], [\"TOTAL\", \"$84\"]], solo 3D")
            tv_ = b.get("travel")
            if tv_ is not None and (not in3d or not isinstance(tv_, list) or not 2 <= len(tv_) <= 4 or any(not isinstance(x, str) or len(x) > 12 for x in tv_)):
                errs.append(f"{where}: travel = 2–4 paradas de ≤ 12 letras [\"VEGAS\", \"OHIO\"], solo 3D")
            if b.get("lines") is not None and (b["lines"] not in LINES or not in3d):
                errs.append(f"{where}: lines «{b['lines']}» no existe (hay: speed, focus), solo 3D")
            if b.get("spotlight") is not None and (not isinstance(b["spotlight"], bool) or not in3d):
                errs.append(f"{where}: spotlight es true/false, solo 3D")
            if b.get("ball") is not None and (b["ball"] not in ("drop", "down") or "nyeroof" not in str(b.get("bg") or v.get("bg") or "")):
                errs.append(f"{where}: ball = drop|down (la bola de Nochevieja baja por el mástil), solo en toon_nyeroof")
            if b.get("grade") is not None and b["grade"] not in LOOK_GRADES:
                errs.append(f"{where}: grade «{b['grade']}» no existe (hay: {', '.join(LOOK_GRADES)})")
            gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
            for g in gs:
                if not isinstance(g, dict) or g.get("type") != "mascot":
                    continue
                if g.get("take") is not None and g["take"] not in TAKES:
                    errs.append(f"{where}: take «{g['take']}» no existe (hay: {', '.join(TAKES)})")
                if in3d and g.get("scale") is not None and (not isinstance(g["scale"], (int, float)) or not 0.3 <= g["scale"] <= 6):   # gigante (23-12-2026; en 2D «scale» es otra cosa)
                    errs.append(f"{where}: scale «{g['scale']}» va de 0,3 a 6")
                if g.get("ride") is not None and (g["ride"] not in RIDES or not in3d):
                    errs.append(f"{where}: ride «{g['ride']}» no existe o no es 3D (hay: {', '.join(RIDES)})")
                if g.get("pants") is not None and (g["pants"] not in PANTS or not in3d or g.get("who", "earl") not in ("earl", "rocco", "main")):
                    errs.append(f"{where}: pants «{g['pants']}»: solo {', '.join(PANTS)}, en 3D y en el protagonista")
                if g.get("fly") is not None and (g["fly"] not in FLY or not in3d or g.get("who", "earl") not in ("earl", "rocco", "main")
                                                 or not isinstance(g.get("outfit"), dict) or g["outfit"].get("kind") not in ("armor", "hero", "hero_plus")):
                    errs.append(f"{where}: fly «{g['fly']}»: {', '.join(FLY)}, en 3D, en el protagonista y con \"outfit\": {{\"kind\": \"armor\"}} (vuela con sus sopladores)")
                if g.get("gait") is not None and (g["gait"] not in GAITS or g.get("pose") != "walk"):
                    errs.append(f"{where}: gait «{g['gait']}»: solo {', '.join(GAITS)} y con pose walk")
                if g.get("hat") is not None and g["hat"] not in HATS:
                    errs.append(f"{where}: hat «{g['hat']}» no existe (hay: {', '.join(HATS)})")
                if g.get("think") is not None and (not isinstance(g["think"], str) or not 1 <= len(g["think"]) <= 24):
                    errs.append(f"{where}: think es el texto del bocadillo de pensamiento (1–24 letras)")
                if g.get("sign") and g.get("pose") in ("facepalm", "think", "plead", "cover", "phone", "drink", "eat", "hug", "clap", "call", "pay"):
                    errs.append(f"{where}: sign (cartel en la mano) no va con pose {g.get('pose')}: las manos van a la cara o delante y el cartel le tapa")
                if g.get("sign") is not None and (not isinstance(g["sign"], str) or not 1 <= len(g["sign"]) <= 18):
                    errs.append(f"{where}: sign es el texto del cartel en la mano (1–18 letras)")
                if g.get("glance") is not None and g["glance"] not in GLANCES:
                    errs.append(f"{where}: glance «{g['glance']}» no existe (hay: {', '.join(GLANCES)})")
                sd = g.get("sides")
                if sd is not None and (not isinstance(sd, dict) or not sd.get("left") or not sd.get("right") or sd.get("talk") not in (None, "left", "right")
                                       or len(str(sd["left"])) > 14 or len(str(sd["right"])) > 14 or not in3d):
                    errs.append(f"{where}: sides = {{\"left\": \"EGO\", \"right\": \"WALLET\", \"talk\": \"left|right\"}} (≤ 14 letras cada uno, solo 3D)")
                if g.get("pov") and (not in3d or b.get("insert") or b.get("stage")):
                    errs.append(f"{where}: pov solo en escenarios 3D, sin insert ni stage")


def _stage_rules(ep: dict, errs: list[str]) -> None:
    """Campo `stage` del beat (19-12-2026, Luis: «si se casa debería aparecer un cura, las dos personas y la acción de casarse»):
    «boda» o «boda:paso» de stages.json; solo 3D (toon_), sin insert, con el protagonista quieto (la acción se monta a su alrededor).
    `stage_partner`: una pieza del kit hace de pareja (casarse con un nacho). `shows`: el escenario hecho a mano ya enseña esa acción."""
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            where = f"escena {s.get('id')}"
            for key in ("stage", "shows"):
                v = b.get(key)
                if v is None:
                    continue
                kind, _, step = str(v).partition(":")
                if kind not in STAGES:
                    errs.append(f"{where}: {key} «{kind}» no existe (hay: {', '.join(STAGES)})")
                    continue
                if key == "stage" and step and step not in [x["n"] for x in STAGES[kind]["steps"]]:
                    errs.append(f"{where}: stage {kind} no tiene el paso «{step}» (hay: {', '.join(x['n'] for x in STAGES[kind]['steps'])})")
            if b.get("stage") is None:
                if b.get("stage_partner") is not None:
                    errs.append(f"{where}: stage_partner va con stage")
                continue
            bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
            if not bg.startswith("toon_") or b.get("insert"):
                errs.append(f"{where}: stage solo en escenarios 3D (toon_) y sin insert")
            g = b.get("graphic") or {}
            if isinstance(g, list):   # varios gráficos en el beat (mascota + marcador): manda el de la mascota
                g = next((x for x in g if isinstance(x, dict) and x.get("type") == "mascot"), {})
            if g.get("pose") in ("walk", "run") or g.get("path"):
                errs.append(f"{where}: con stage el protagonista está en la acción (sin walk/run/path en ese beat; que ande en el beat anterior)")
            sp = b.get("stage_partner")
            if sp is not None and (sp not in _kit_props() or "partner" not in STAGES[str(b["stage"]).split(":")[0]]["roles"]):
                errs.append(f"{where}: stage_partner «{sp}» tiene que ser una pieza del kit (p. ej. nacho_cop, beer_soldier) y la acción tener pareja")


BOSS_FROM = "2026-12-22"


def _boss_rules(ep: dict, errs: list[str]) -> None:
    """Luis, 22-12-2026: «hay escenas que de repente pones que está batallando contra un jefe y no sale ningún jefe». El rótulo
    `boss` (cartel FINAL BOSS con barra de vida) solo vale si el jefe SE VE en ese beat: otro personaje en plano (mascota con otro
    `who`) o una acción montada (`stage`) con su gente. El cartel solo, con el protagonista solo, se rechaza."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < BOSS_FROM or ep.get("seen_legacy"):
        return
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            g = b.get("graphic")
            gl = [x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict)]
            if not any(x.get("type") == "boss" for x in gl):
                continue
            who = [x.get("who") for x in gl if x.get("type") == "mascot"]
            if len(who) < 2 and not b.get("stage") and not b.get("stage_partner"):
                errs.append(f"escena {s.get('id')}: el rótulo «boss» sale sin jefe: pon al jefe en ese beat (otra mascota: who boss, cop, "
                            f"cashier, cat…) o monta la acción con \"stage\" (boss_fight, eating_contest:stare…); el cartel solo no vale")


def _already_out(eid: str) -> bool:
    """Los vídeos ya programados o publicados no se tocan (la norma vale para los que se hagan a partir de ahora)."""
    try:
        log = json.loads((Path.cwd() / "episodes" / "_produced.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return any(r.get("id") == eid and r.get("status") in ("scheduled", "published") for r in log.get("episodes", []))


def _stage_alt(alt: dict, b: dict, s: dict) -> bool:
    g = b.get("graphic") or {}
    gl = [x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict)]  # el gráfico puede ser una lista (varios personajes)
    bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
    return all((bg and re.search(v, bg)) if k == "bg_re" else (any(x.get(k) == v for x in gl) if k in ("pose", "prop") else b.get(k) == v) for k, v in alt.items())


def narrated_actions(ep: dict) -> list[str]:
    """Lo que se narra se ve (Luis, 19-12-2026: «esas cosas tienen que aparecer al detalle, en cambios de plano, cambios de cámara»):
    si una frase de una escena 3D cuenta una acción del catálogo (boda, detención, juicio, despido…), algún beat de esa escena la
    monta con `stage` (o la enseña el escenario: `shows`, o una de sus formas `alt`)."""
    if str(ep.get("episode_id", ""))[:10] < STAGE_FROM or ep.get("format") != "humor" or _already_out(str(ep.get("episode_id"))):
        return []
    out = []
    for s in ep.get("scenes") or []:
        beats = (s.get("visual") or {}).get("beats") or []
        bgs = [str(b.get("bg") or (s.get("visual") or {}).get("bg") or "") for b in beats] or [str((s.get("visual") or {}).get("bg") or "")]
        if not any(x.startswith("toon_") for x in bgs):
            continue
        text = str(s.get("narration", "")).lower().replace("’", "'")
        for kind, d in STAGES.items():
            m = next((m for t in d["triggers"] if (m := re.search(t, text))), None)
            if not m:
                continue
            done = any(str(b.get("stage", "")).split(":")[0] == kind or str(b.get("shows", "")).split(":")[0] == kind for b in beats)
            done = done or any(_stage_alt(a, b, s) for a in d.get("alt", []) for b in beats)
            if not done:
                out.append(f"escena {s.get('id')}: la narración dice «{m.group(0)}» y no se ve: pon \"stage\": \"{kind}\" en el beat de esa frase "
                           f"({d['desc']}; pasos {', '.join(x['n'] for x in d['steps'])}: un beat por paso para cambiar de plano)")
    return out


def _lights_rules(ep: dict, errs: list[str]) -> None:
    """Campo `lights` del beat (19-12-2026): `party` = focos de colores, bola de espejos y sala en penumbra; `off` = sala a oscuras con la luna por la ventana
    (25-12-2026, solo interiores); solo 3D y sin insert."""
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            v = b.get("lights")
            if v is None:
                continue
            bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
            if v not in LIGHTS:
                errs.append(f"escena {s.get('id')}: lights «{v}» no existe (hay: {list(LIGHTS)})")
            elif not bg.startswith("toon_") or b.get("insert"):
                errs.append(f"escena {s.get('id')}: lights solo en escenarios 3D (toon_) y sin insert")


def _atmos_rules(ep: dict, errs: list[str]) -> None:
    """Campos `weather` (rain|snow|storm|wind; en un interior, solo si tiene ventanas y nunca `wind`) y `time_of_day` (sunset|night|day, 3D) del beat."""
    indoor = glass = None
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            w, t = b.get("weather"), b.get("time_of_day")
            if w is None and t is None:
                continue
            bg = str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")
            if not bg.startswith("toon_"):
                errs.append(f"escena {s.get('id')}: weather/time_of_day solo en escenarios 3D (toon_)")
                continue
            if t is not None and t not in TIMES_OF_DAY:
                errs.append(f"escena {s.get('id')}: time_of_day «{t}» no existe (hay: {sorted(TIMES_OF_DAY)})")
            if w is not None:
                indoor = indoor if indoor is not None else indoor_sets()
                if w not in WEATHERS:
                    errs.append(f"escena {s.get('id')}: weather «{w}» no existe (hay: {sorted(WEATHERS)})")
                elif _toon_base(bg) in indoor:
                    glass = glass if glass is not None else windowed_sets()
                    if w == "wind" or _toon_base(bg) not in glass:
                        errs.append(f"escena {s.get('id')}: weather «{w}» en un interior ({bg}): la lluvia o la nieve solo van en exteriores o en una sala con ventanas (se ven caer fuera)")


def _outfit_rules(ep: dict, errs: list[str]) -> None:
    """Equipación de parodia (S4, 18-12-2026): {"kind": "jersey", "c1": "#rrggbb", "c2": "#rrggbb", "num": "33", "scarf": bool} en el
    gráfico mascota de Earl/Rocco. Solo colores y número: nada de nombres ni escudos oficiales (van en pancartas de parodia)."""
    import re as _re
    for s in ep.get("scenes") or []:
        for b in ((s.get("visual") or {}).get("beats") or []):
            g = b.get("graphic")
            for m in g if isinstance(g, list) else [g] if g else []:
                o = m.get("outfit") if isinstance(m, dict) else None
                if o is None:
                    continue
                if isinstance(o, dict) and o.get("kind") == "hero_plus" and not _channel().get("humor", {}).get("hero_plus_approved"):
                    errs.append(f"escena {s.get('id')}: outfit hero_plus (traje de héroe grande): falta que Luis apruebe su aspecto (channel.json → humor.hero_plus_approved)")
                    continue
                if isinstance(o, dict) and o.get("kind") == "armor":   # armadura casera (22-12-2026): caja, cinta y sopladores; original, nada de Iron Man
                    if set(o) != {"kind"}:
                        errs.append(f"escena {s.get('id')}: outfit armor no lleva colores ni número: {{\"kind\": \"armor\"}}")
                    elif m.get("who") not in (None, "earl", "rocco", "main"):
                        errs.append(f"escena {s.get('id')}: la armadura casera solo la lleva el protagonista")
                    continue
                if isinstance(o, dict) and o.get("kind") in ("necktie", "pet_collar"):   # corbata de oficina y collar de perro con su chapa (26-12-2026)
                    if set(o) - {"kind", "c1"} or not _re.fullmatch(r"#[0-9a-fA-F]{6}", str(o.get("c1", "#000000"))):
                        errs.append(f"escena {s.get('id')}: outfit {o.get('kind')}: solo kind y c1 en #rrggbb")
                    continue
                if isinstance(o, dict) and o.get("kind") == "tee":   # camiseta con letras (26-12-2026: la de la reunión familiar)
                    tx = o.get("text", ["JOHNSON", "FAMILY", "REUNION"])
                    if set(o) - {"kind", "c1", "c2", "text"} or any(not _re.fullmatch(r"#[0-9a-fA-F]{6}", str(o.get(c, "#000000"))) for c in ("c1", "c2")) or not isinstance(tx, list) or not 1 <= len(tx) <= 3 or any(not isinstance(t, str) or not 1 <= len(t) <= 12 for t in tx):
                        errs.append(f"escena {s.get('id')}: outfit tee: {{\"kind\": \"tee\", \"text\": [1–3 renglones de ≤ 12 letras], \"c1\": color, \"c2\": letras}}")
                    elif m.get("who") not in (None, "earl", "rocco", "main"):
                        errs.append(f"escena {s.get('id')}: la camiseta con letras (outfit tee) solo la lleva el protagonista; en la gente del sitio va con \"tee\"")
                    continue
                if isinstance(o, dict) and o.get("kind") == "bowtie":   # pajarita (25-12-2026): bodas, galas y juicios; la lleva cualquiera
                    if set(o) - {"kind", "c1"} or not _re.fullmatch(r"#[0-9a-fA-F]{6}", str(o.get("c1", "#000000"))):
                        errs.append(f"escena {s.get('id')}: outfit bowtie: solo kind y c1 en #rrggbb")
                    continue
                if isinstance(o, dict) and o.get("kind") in ("hero", "hero_plus"):   # héroe de videojuego inventado (19-12-2026): capa y cinta
                    if set(o) - {"kind", "c1", "c2"} or any(not _re.fullmatch(r"#[0-9a-fA-F]{6}", str(o.get(c, "#000000"))) for c in ("c1", "c2")):
                        errs.append(f"escena {s.get('id')}: outfit hero: solo kind, c1 (capa) y c2 (cinta) en #rrggbb")
                    elif m.get("who") not in (None, "earl"):
                        errs.append(f"escena {s.get('id')}: el traje de héroe solo lo lleva el personaje del canal")
                    continue
                bad = (not isinstance(o, dict) or o.get("kind") != "jersey"
                       or any(not _re.fullmatch(r"#[0-9a-fA-F]{6}", str(o.get(c, "#000000"))) for c in ("c1", "c2"))
                       or not _re.fullmatch(r"\d{1,2}", str(o.get("num", "1"))) or set(o) - {"kind", "c1", "c2", "num", "scarf", "teen"})
                if bad:
                    errs.append(f"escena {s.get('id')}: outfit {o} no válido (kind jersey, c1/c2 en #rrggbb, num de 1–2 cifras, scarf)")
                elif m.get("who") not in (None, "earl"):
                    errs.append(f"escena {s.get('id')}: la equipación solo la lleva el personaje del canal")


WHO_FROM = "2026-12-22"
WHO_ALIAS = {"gary": "secondary", "neighbor": "secondary"}   # = InfoScene.WHO_ALIAS (el render los trata como el secundario)


def _who_rules(ep: dict, errs: list[str]) -> None:
    """21-12-2026 (Luis: «de repente aparecen dos personajes»): dos guiones escribieron `who: "gary"` en vez de `secondary`; el render
    no lo conocía y dibujaba el muñeco plano 2D del canal antiguo junto a Earl en plena escena 3D (y para el resto del motor Gary no
    era el secundario: ni reaccionaba ni contaba en `cast`). En un escenario 3D solo valen el protagonista y el reparto."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < WHO_FROM:
        return
    ok = {None, "earl", "secondary"} | FAMILY_WHO
    for s in ep.get("scenes") or []:
        v = s.get("visual") or {}
        for b in v.get("beats") or []:
            if not str(b.get("bg") or v.get("bg") or "").startswith("toon_"):
                continue
            g = b.get("graphic")
            for m in (g if isinstance(g, list) else [g]):
                if isinstance(m, dict) and m.get("type") == "mascot" and m.get("who") not in ok:
                    w = str(m.get("who"))
                    fix = f'usa "who": "{WHO_ALIAS[w.lower()]}"' if w.lower() in WHO_ALIAS else f"vale: earl (protagonista), secondary (Gary) o {', '.join(sorted(FAMILY_WHO))}"
                    errs.append(f'escena {s.get("id")}: personaje "who": "{w}" no existe en 3D (saldría un muñeco plano encima de la escena): {fix}')


SAYS_ROLE = {   # cómo llama la narración a cada personaje con voz (en inglés), para ver diálogo contado con la voz del narrador
    "cop": r"cop|officer|police(?:man|woman)?|sheriff|deputy|doug", "boss": r"boss|manager|supervisor|hargrove|ceo",
    "doctor": r"doctor|doc|nurse|dr\.? reyes|reyes", "cashier": r"cashier|clerk|tasha|teller", "loretta": r"loretta", "mei": r"\bmei\b", "grandma": r"grandma|granny|grandmother|june", "margaret": r"margaret|ghost",
    "mom": r"mom|mother|mama|linda", "dad": r"dad|father|pops", "brother": r"brother|danny", "sister": r"sister|kayla",
    "girlfriend": r"girlfriend|brittany|date", "mocker": r"brayden|dex", "santa": r"santa|saint nick|st\.? nick|ho,? ho", "secondary": r"gary|neighbou?r",
}
SAYS_VERB = r"says?|said|asks?|asked|yells?|screams?|shouts?|whispers?|tells? (?:you|me|him|earl|rocco)|goes|replies|snaps|mutters|sighs"


def _film_errors(b: dict, where: str, in3d: bool) -> list[str]:
    """Lo que sale de su móvil encima de la imagen (1-1-2027, `PhoneFilm.tsx`): `film` (la escena es un vídeo grabado: hora, «2/6» y rótulos) y `ping` (le llega un mensaje, o el aviso de un pago)."""
    out: list[str] = []; f, p = b.get("film"), b.get("ping")
    if f is not None:
        say = (f.get("say") or []) if isinstance(f, dict) else []
        if not in3d or not isinstance(f, dict) or not re.fullmatch(r"\d{1,2}:\d\d ?(AM|PM)", str(f.get("time", ""))) or not re.fullmatch(r"\d{1,2}/\d{1,2}", str(f.get("n", ""))) or len(say) > 2 or any(not isinstance(x, dict) or not 1 <= len(str(x.get("t", ""))) <= 24 for x in say):
            out.append(f'{where}: film = {{"time": "2:08 AM", "n": "1/6", "say": [{{"t": "≤ 24 letras", "at": "m0"}}]}} (≤ 2 rótulos), solo 3D')
    if p is not None:
        q = p.get("pay") if isinstance(p, dict) else None
        if not in3d or not isinstance(p, dict) or not (isinstance(q, dict) and q.get("to") and q.get("amount") and 1 <= len(str(q.get("note", ""))) <= 16 if q is not None else 1 <= len(str(p.get("msg", ""))) <= 40):
            out.append(f'{where}: ping = {{"from": "BRO", "msg": "≤ 40 letras", "more": "6 VIDEOS", "thumb": true}} o {{"pay": {{"to": "TO: MY EX", "amount": "$0.01", "note": "≤ 16 letras"}}}}, solo 3D')
    return out


def _says_rules(ep: dict, errs: list[str], ch: dict | None = None) -> None:
    """Voces distintas en las conversaciones (Luis, 21-12-2026). `says` bien escrito: trozo exacto de la narración en palabras enteras,
    de alguien con voz (secundario o reparto con voz, nunca mascotas) que salga en esa escena. Y desde WHO_FROM, si la narración cuenta
    que habla un personaje que está en plano («the cashier asks how I am») y su frase no va en `says`, se rechaza: en vez de
    contarlo, se dice en estilo directo con su voz («Tasha leans in: How are you today?» + says)."""
    if ep.get("format") != "humor":
        return
    if ch is None:
        try:
            ch = json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
        except FileNotFoundError:
            ch = {}
    # voces de cosas del sitio (el canguro de la moneda, 26-12-2026): en channel.json con `"piece": true`; quien la lleva es una pieza con `"voice": "<nombre>"`
    things = {w for w, x in ((ch.get("humor") or {}).get("family") or {}).items() if isinstance(x, dict) and x.get("piece")}
    for s in ep.get("scenes") or []:
        text, sid = s.get("narration") or "", s.get("id")
        beats = (s.get("visual") or {}).get("beats") or []
        shown = {m.get("who") for b in beats for m in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")])
                 if isinstance(m, dict) and m.get("type") == "mascot"}
        shown |= {p[4].get("voice") for b in beats if things for p in _kit_place(str(b.get("bg") or (s.get("visual") or {}).get("bg") or "")) if len(p) > 4 and isinstance(p[4], dict) and p[4].get("voice") in things}
        for q in s.get("says") or []:
            w, t = (q or {}).get("who"), str((q or {}).get("text") or "").strip()
            if w not in FAMILY_PEOPLE | {"secondary"} | things:
                errs.append(f"escena {sid}: says who «{w}»: solo hablan con su voz secondary o {', '.join(sorted(FAMILY_PEOPLE))} (las mascotas no hablan)")
                continue
            i = text.find(t) if t else -1
            if i < 0:
                errs.append(f"escena {sid}: says «{t[:40]}» no está tal cual en la narración de la escena (cópialo exacto)")
            elif (i > 0 and not text[i - 1].isspace()) or (i + len(t) < len(text) and not text[i + len(t)].isspace()):
                errs.append(f"escena {sid}: says «{t[:40]}» tiene que empezar y acabar en palabra entera (con su puntuación pegada)")
            if w not in shown:
                errs.append(f"escena {sid}: says de «{w}»: tiene que salir en la escena (mascota who «{w}») para que se le vea hablar")
            w2 = (q or {}).get("with")   # a coro (2-1-2027): la dicen los dos a la vez
            if w2 is not None and (w2 == w or w2 not in FAMILY_PEOPLE | {"secondary", "main"} | things or len(words(t)) > 6):
                errs.append(f"escena {sid}: says «{t[:40]}» with «{w2}»: a coro la dicen dos voces distintas (main o alguien con voz) y son seis palabras como mucho")
        if str(ep.get("episode_id", ""))[:10] < WHO_FROM:
            continue
        done = {str((q or {}).get("who")) for q in s.get("says") or []} | {str(s.get("speaker"))}
        for w in sorted((shown - done) & set(SAYS_ROLE)):
            m = re.search(rf"\b(?:{SAYS_ROLE[w]})\b[^.!?]{{0,30}}?\b(?:{SAYS_VERB})\b", text, re.I)
            if m:
                errs.append(f"escena {sid}: «{m.group(0)}…» cuenta lo que dice {w} con la voz del narrador: escribe su frase en estilo "
                            f"directo y añade \"says\": [{{\"who\": \"{w}\", \"text\": \"<su frase exacta>\"}}] para que hable con su voz")
    talk = {str(s.get("speaker")) for s in ep.get("scenes") or [] if s.get("speaker") not in (None, "main")}
    talk |= {str(q.get("who")) for s in ep.get("scenes") or [] for q in s.get("says") or [] if isinstance(q, dict)}
    if talk:   # dos que hablan en el mismo vídeo nunca con la misma voz (brother y mocker eran los dos Fenrir)
        h = ch.get("humor") or {}
        vo = {"main": ep.get("voice", {}).get("name") or h.get("voice"), "secondary": (h.get("secondary") or {}).get("voice")}
        vo.update({k: (x or {}).get("voice") for k, x in (h.get("family") or {}).items() if isinstance(x, dict)})
        seen: dict[str, str] = {}
        for w in ["main", *sorted(talk)]:
            v = vo.get(w)
            if v and v in seen:
                errs.append(f"voces: {seen[v]} y {w} hablan los dos con la voz {v} en el mismo vídeo (no se distinguirían): usa a otro personaje")
            elif v:
                seen[v] = w


def _family_rules(ep: dict, errs: list[str], ch: dict | None = None) -> None:
    """Familia y mascotas (Luis, 18-12-2026: «su padre, su madre, hermano y hermana, novia, un perrete y un gato … cuando sea
    necesario»). Salen en el hueco del secundario (uno por beat, solo en 3D) y solo con el aspecto aprobado por Luis
    (channel.json → humor.family_approved); hablan con speaker = su nombre y la voz de humor.family; las mascotas no hablan."""
    if ep.get("format") != "humor":
        return
    beats = [(s, b) for s in ep.get("scenes") or [] for b in ((s.get("visual") or {}).get("beats") or [])]
    def masc(b: dict) -> list[dict]:
        g = b.get("graphic")
        return [x for x in (g if isinstance(g, list) else [g] if g else []) if isinstance(x, dict) and x.get("type") == "mascot"]
    used = {m.get("who") for _, b in beats for m in masc(b)} & FAMILY_WHO
    spk = {s.get("speaker") for s in ep.get("scenes") or []} & (FAMILY_WHO | {"dog", "cat"})
    if not used and not spk:
        return
    if ch is None:
        try:
            ch = json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
        except FileNotFoundError:
            ch = {}
    h = ch.get("humor") or {}
    if (used | spk) - CAST_NEW - MOCKER and not h.get("family_approved"):
        errs.append(f"familia {sorted((used | spk) - CAST_NEW - MOCKER)}: falta que Luis apruebe su aspecto (channel.json → humor.family_approved)")
    if (used | spk) & MOCKER and not h.get("mocker_approved"):
        errs.append("personaje burlón (mocker): falta que Luis apruebe su aspecto y voz (channel.json → humor.mocker_approved)")
    if (used | spk) & CAST_NEW and not h.get("cast_approved"):
        errs.append(f"reparto nuevo {sorted((used | spk) & CAST_NEW)}: falta que Luis apruebe su aspecto y voz (channel.json → humor.cast_approved)")
    for w in sorted(spk & FAMILY_PETS):
        errs.append(f"speaker {w}: las mascotas no hablan (salen y reaccionan)")
    for w in sorted(spk & FAMILY_PEOPLE):
        if not ((h.get("family") or {}).get(w) or {}).get("voice"):
            errs.append(f"speaker {w}: sin voz en channel.json → humor.family.{w}.voice")
        if not any(m.get("who") == w for s in ep["scenes"] if s.get("speaker") == w for b in ((s.get("visual") or {}).get("beats") or []) for m in masc(b)):
            errs.append(f"speaker {w}: la escena que dice tiene que enseñarlo (mascota who «{w}»)")
    for s, b in beats:
        two = [m.get("who") for m in masc(b) if m.get("who") in FAMILY_WHO | {"secondary"}]
        if len(two) > 1:
            errs.append(f"escena {s.get('id')}: solo cabe un acompañante por beat ({two})")
        if two and not str(b.get("bg") or (s.get("visual") or {}).get("bg") or "").startswith("toon_"):
            errs.append(f"escena {s.get('id')}: la familia y las mascotas solo existen en 3D (fondo toon_)")


def _toon_rules(ep: dict, errs: list[str]) -> None:
    """Escenarios 3D de dibujos (bg toon_*): todo el vídeo en 3D, sin mezclar fondos planos ni objetos 2D del decorado.
    Luis, 11-12-2026: «al principio la habitación está en 2D, la cuna está en 2D… deberían ser normas aplicadas»."""
    bgs, flat = [], []
    for i, sc in enumerate(ep["scenes"]):
        v = sc.get("visual", {})
        if v.get("kind") != "info":
            continue
        bgs.append((i, v.get("bg", "")))
        for b in v.get("beats", []):
            bgs.append((i, b.get("bg", v.get("bg", ""))))
            gs = b.get("graphic") or []
            for g in gs if isinstance(gs, list) else [gs]:
                if isinstance(g, dict) and g.get("type") in FLAT_OBJECTS:
                    flat.append((i, g["type"]))
                # 19-12-2026: `sit` ya lleva su silla debajo en 3D (Actions3D.buildSeat): no flota
    if not any(str(b).startswith("toon_") for _, b in bgs):
        return
    for i, b in bgs:
        if not str(b).startswith("toon_"):
            errs.append(f"scenes[{i}]: fondo «{b}» plano en un vídeo con escenarios 3D (todo el vídeo en toon_*)")
            break
    for i, t in flat:
        errs.append(f"scenes[{i}]: objeto 2D «{t}» en un vídeo con escenarios 3D (tiene que estar en el escenario 3D)")


def opening_staging(ep: dict) -> str | None:
    """El modelo actúa de pie. No deducir poses de metáforas ni de acciones pasadas."""
    first = (ep.get("scenes") or [{}])[0]
    visual = first.get("visual") or {}
    beat = (visual.get("beats") or [{}])[0]
    if ep.get("format") != "humor" or not str(beat.get("bg", visual.get("bg"))).startswith("toon_"):
        return None
    line = str(first.get("narration") or "").lower().replace("’", "'")
    if re.match(r"^\W*(?:pov\W+)?(?:i'm|i am|you're|you are)\s+(?:(?:currently|now|still)\s+)?"
                r"(?:hiding|crouching|crawling|lying)\s+(?:under|beneath|underneath)\s+"
                r"(?:(?:our|your|the|a|my)\s+)?(?:(?:diner|dining|kitchen|office|coffee)\s+)?"
                r"(?:table|desk|counter|bed|sofa|couch)\b", line):
        return ("arranque: la voz sitúa al protagonista bajo un mueble pero las poses disponibles son de pie. "
                "Abre con una reacción visible y adapta la frase sin cambiar el remate.")
    return None


def _opening_errors(ep: dict) -> list[str]:
    """La cámara de detalle oculta al protagonista incluso si hay mascota en el JSON."""
    if str(ep.get("episode_id", ""))[:10] < "2026-12-15" and "hook_freeze" not in (ep.get("upgrades") or []):
        return []  # conservar la validación de los episodios históricos
    v = (ep.get("scenes") or [{}])[0].get("visual") or {}
    b = (v.get("beats") or [{}])[0]
    errs = []
    if mismatch := opening_staging(ep):
        errs.append(mismatch)
    if v.get("kind") != "info" or not str(b.get("bg", v.get("bg"))).startswith("toon_"):
        errs.append("arranque: la primera imagen debe ser una escena toon_*")
    byhand = b.get("insert") == "plano"   # cámara puesta a mano: el protagonista va en el sitio como pieza (26-12-2026)
    if (b.get("insert") and not byhand) or ep.get("title_card"):
        errs.append("arranque: muestra al protagonista antes del detalle, sin insert ni title_card")
    if not any(str(b.get(f) or "").strip() for f in ("head", "hi")):
        errs.append("arranque: falta un titular legible desde el fotograma 0 (head o hi)")
    g = b.get("graphic")
    hero = next((x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict)
                 and x.get("type") == "mascot" and x.get("who") not in FAMILY_WHO | {"secondary"}
                 and (x.get("look") == "3d" or (x.get("who") in NARRATORS and x.get("look") != "2d"))), None)
    if not hero:
        errs.append("arranque: falta el protagonista (mascot con look 3d)")
    elif not ({hero.get("pose")} if not byhand else set(_hero_poses(str(b.get("bg", v.get("bg")))))) & {"panic", "run", "point", "cheer", "shrug", "facepalm", "wave", "recoil", "plead", "jump", "fall", "slip", "trip", "faint", "knocked", "splat", "tumble", "slide", "almost_fall", "shove", "pull", "scream", "open_door", "crawl", "use", "kick", "slap", "thumbs_up", "write", "eat", "raise_hand", "phone", "hide", "sneak", "hold_up"}:   # de puntillas y enseñando algo en alto (28-12-2026)
          # darse en las rodillas («welp»), escribir, comer, fingir que hablas por teléfono y esconderse (27-12-2026); empujar, tirar, gritar y abrir también son acción (25-12-2026)
        errs.append("arranque: empieza en plena acción (panic, run, point, cheer, shrug, facepalm, wave, recoil, plead, jump o fall)")
    return errs


# ── El arranque enseña la situación entera (Luis, 23-12-2026: «analiza por qué los vídeos no se están haciendo virales y haz los
# cambios necesarios»). Datos del 12 al 22-12 de los dos canales: YouTube clava ~1.000 visitas por vídeo (la tanda de prueba) y
# TikTok ~250; en TikTok la gente se va a los 3,5 s (Earl) y 5,8 s (Rocco) sin importar el guion, y las 56 aperturas medidas
# empezaban igual: el protagonista SOLO, de pie, mientras la voz termina la primera frase. Lo que provoca el lío llegaba a los ~2,5 s,
# cuando ya se habían ido. Desde OPEN_FROM: fotograma 0 con la situación completa y primera
# frase corta. La duración sigue libre (Luis, 19-12): solo se deja de PLANIFICAR «long» (retirada en experiments.json), porque los
# de 96+ palabras retienen 10–20 puntos menos en Instagram en los dos canales.
# «Segunda imagen antes de la 6.ª palabra» estuvo unas horas como norma y se quitó el mismo 23-12: medido en los 57 vídeos reales
# (diferencia de imagen cada 0,25 s en los 3 primeros segundos), que la imagen cambie antes o después de 1 s no mueve la retención
# (TikTok 3,57 s frente a 3,19 s en Earl; 5,84 s frente a 6,38 s en Rocco). No se bloquea un guion por algo que los datos no apoyan.
OPEN_FROM = "2026-12-23"   # Luis, 23-12 09:15: «quiero que los cambios se produzcan al instante, no te esperes a mañana»
OPEN_DONE = {"2026-12-23-doorbell-dance-01-en"}   # ya renderizado y programado cuando entró la norma: la ficha refleja lo que salió
OPEN_FIRST_MAX = 10     # palabras de la primera frase


def opening_alone(ep: dict) -> bool:
    """¿El primer plano enseña solo al protagonista? Acompañan: otro personaje, gente (crowd), un stage/shows, el objeto que lleva
    o en el que va (prop, ride), lo que cae (drop) o un objeto del gancho declarado en `seen` de la escena 1."""
    s1 = (ep.get("scenes") or [{}])[0]
    b = ((s1.get("visual") or {}).get("beats") or [{}])[0]
    g = b.get("graphic")
    cast = [x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict) and x.get("type") == "mascot"]
    held = any(x.get("prop") or x.get("ride") for x in cast)   # lo lleva en la mano o va metido en ello (atascado en la chimenea)
    return not (len(cast) >= 2 or held or b.get("crowd") or b.get("stage") or b.get("shows") or b.get("drop")
                or (isinstance(s1.get("seen"), dict) and s1["seen"]))


def opening_ready(ep: dict) -> bool:
    """Desde OPEN_FROM el render pone los gestos del primer plano ya enteros en el fotograma 0 (protagonista y acompañante)."""
    return ep.get("format") == "humor" and str(ep.get("episode_id", ""))[:10] >= OPEN_FROM and ep.get("episode_id") not in OPEN_DONE


def auto_face(ep: dict) -> bool:
    """El render pone un primer plano de reacción en el último beat cuando el guion no lleva ningún `cam: face` (desde OPEN_FROM)."""
    if not opening_ready(ep):
        return False
    return not any((b or {}).get("cam") == "face" for sc in ep.get("scenes") or [] for b in ((sc.get("visual") or {}).get("beats") or []))


def _opening_scene_rules(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < OPEN_FROM or ep.get("episode_id") in OPEN_DONE:
        return
    s1 = (ep.get("scenes") or [{}])[0]
    v = s1.get("visual") or {}
    beats = v.get("beats") or []
    nar = str(s1.get("narration") or "")
    if v.get("kind") != "info" or not beats:
        return
    if opening_alone(ep):
        errs.append("arranque: el protagonista sale solo en el fotograma 0. Enseña la situación entera desde el principio: él Y lo que "
                    "provoca el lío (el otro personaje, gente con crowd, un stage, el objeto en la mano con prop, o declarado en \"seen\" de la escena 1). "
                    "Si falta el personaje, el objeto o la acción, se construye en el motor")
    first = re.split(r"(?<=[.?!])\s+", nar.strip())[0] if nar.strip() else ""
    if len(words(first)) > OPEN_FIRST_MAX:
        errs.append(f"arranque: la primera frase tiene {len(words(first))} palabras (máximo {OPEN_FIRST_MAX}: tiene que acabar antes de los 3 s)")


def _humor_rules(ep: dict, errs: list[str]) -> None:
    """Humor de Earl (Luis, 11-12-2026, referencia @elrizoloco): de tú al espectador, corto, cortes secos, subtítulos karaoke."""
    if ep.get("format") != "humor":
        return
    from .story import story_errors
    errs.extend(story_errors(ep))
    errs.extend(_opening_errors(ep))
    if _exp.active(ep):   # primera frase y duración: las decide exp (experiments.check)
        for i, sc in enumerate(ep["scenes"][1:], 1):
            if sc.get("visual", {}).get("transition", "auto") not in HUMOR_TR:
                errs.append(f"scenes[{i}]: humor: transition auto (la elige el motor) o una de {', '.join(HUMOR_TR[2:])}")
        if ep.get("captions_style") != (ep["exp"].get("captions") or "karaoke"):
            errs.append(f"humor: captions_style {ep['exp'].get('captions') or 'karaoke'} (lo marca exp.captions)")
        if ep.get("frame") not in (None, "rec"):
            errs.append("frame: solo \"rec\" (marco de grabadora)")
        return
    first = re.split(r"(?<=[.!?])\s+", ep["scenes"][0]["narration"].strip())[0].lower()
    if not re.search(r"\byou('re|'ve|'d|'ll)?\b|\byour\b", first):
        errs.append("humor: la primera frase le habla al espectador de tú («you…», «if you…»)")
    n = sum(len(s["narration"].split()) for s in ep["scenes"])
    if not HUMOR_WORDS[0] <= n <= HUMOR_WORDS[1]:   # 19-12-2026 (Luis): sin límite fijo; lo que pida la historia hasta el tope de un Short
        errs.append(f"humor: {n} palabras; entre {HUMOR_WORDS[0]} y {HUMOR_WORDS[1]} (tope de YouTube Shorts ≈ 170 s)")
    for i, sc in enumerate(ep["scenes"][1:], 1):
        if sc.get("visual", {}).get("transition", "auto") not in HUMOR_TR:
            errs.append(f"scenes[{i}]: humor: transition auto (la elige el motor) o una de {', '.join(HUMOR_TR[2:])}")
    if ep.get("captions_style") != "karaoke":
        errs.append("humor: captions_style karaoke (subtítulos de 2–3 palabras con la que suena en amarillo)")


def validate(ep: dict) -> list[str]:
    errs: list[str] = []
    for s in ep.get("scenes") or []:   # `phone` es un plano de detalle: que todas las reglas lo traten como tal (25-12-2026)
        for b in ((s.get("visual") or {}).get("beats") or []) if isinstance(s, dict) else []:
            if isinstance(b, dict) and isinstance(b.get("phone"), dict) and not b.get("insert"):
                b["insert"] = "phone"
    for k in ("episode_id", "title", "scenes", "sources", "claims", "characters"):
        if k not in ep:
            errs.append(f"falta el campo obligatorio '{k}'")
    if errs:
        return errs
    if not ID_RE.match(ep["episode_id"]):
        errs.append("episode_id debe ser AAAA-MM-DD-slug-en (minúsculas y guiones)")
    if ep.get("nets") is not None and not (isinstance(ep["nets"], list) and ep["nets"] and set(ep["nets"]) <= {"instagram", "tiktok", "youtube"}):
        errs.append("nets: lista de redes en las que sale (instagram, tiktok, youtube); sin ella, todas las suyas")   # 28-12-2026
    # Norma de Luis (25-11-2026): un vídeo = 1 parte; como mucho 2 si la historia lo merece de verdad.
    if str(ep["episode_id"])[:10] >= "2026-11-26" and int(ep.get("parts") or 1) > 2:
        errs.append("parts: como mucho 2 partes por caso (norma de 25-11-2026)")
    _hook(ep, errs)
    _story_rules(ep, errs)
    _viral_rules(ep, errs)
    _hook_header_rules(ep, errs)
    _variety_rules(ep, errs)
    _humor_set_rules(ep, errs)
    _cam_rules(ep, errs)
    _toon_rules(ep, errs)
    _channel_humor_rules(ep, errs)
    _who_rules(ep, errs)
    _family_rules(ep, errs)
    _says_rules(ep, errs)
    _seen_rules(ep, errs)
    _object_rules(ep, errs)
    _opening_scene_rules(ep, errs)
    _face_rules(ep, errs)
    _crowd_rules(ep, errs)
    _snd_rules(ep, errs)
    _plano_rules(ep, errs)
    if ep.get("end_hold") is not None and (not isinstance(ep["end_hold"], (int, float)) or not 0 <= ep["end_hold"] <= 2.5 or ep.get("loop")):
        errs.append("end_hold: segundos (0–2,5) que se queda la última imagen después de la última palabra; con el final en bucle, no")
    if ep.get("own_pace") is not None and ep["own_pace"] is not True:
        errs.append("own_pace: true (la voz va a su paso, sin acelerarla: diálogos que se actúan) o nada")
    _mood_rules(ep, errs)
    _hand_rules(ep, errs)
    _pose_rules(ep, errs)
    _no_facts(ep, errs)
    _outfit_rules(ep, errs)
    _drop_rules(ep, errs)
    _atmos_rules(ep, errs)
    _lights_rules(ep, errs)
    _door_rules(ep, errs)
    _stage_rules(ep, errs)
    _boss_rules(ep, errs)
    _look_rules(ep, errs)
    errs.extend(narrated_actions(ep))
    _path_rules(ep, errs)
    _dance_rules(ep, errs)
    _humor_rules(ep, errs)
    _viral_ref_rules(ep, errs)
    errs.extend(_exp.check(ep))
    ups = ep.get("upgrades", [])
    if not isinstance(ups, list) or any(u not in SPEC.get("upgrades", []) for u in ups):
        errs.append(f"upgrades: mejoras desconocidas {ups} (válidas: {SPEC.get('upgrades', [])})")
    elif "clay_depth" in ups:
        errs.append("clay_depth ya va siempre en el humor (norma del 18-12-2026): no lo escribas en upgrades")
    elif "hook_30" in ups and ep.get("lane") != "test":
        errs.append("hook_30 solo se puede usar en pruebas")
    elif "smooth_30" in ups:
        errs.append("smooth_30 solo se puede medir en local con preview --upgrade smooth_30, pendiente de verificar el tiempo en Actions")
    elif ep.get("format") == "humor" and isinstance(ep.get("exp"), dict) and ep["exp"].get("upgrade"):
        up = ep["exp"]["upgrade"]
        if ups != ([] if up == "none" else [up]):
            errs.append("exp.upgrade debe coincidir con la única mejora en upgrades para poder comparar resultados")
    runs, run, last = [], 0.0, False   # planos mudos (2-1-2027): cuánto dura cada rato sin voz
    for b in [x for sc in ep["scenes"] for x in ((sc.get("visual") or {}).get("beats") or []) if isinstance(x, dict)]:
        m = b.get("mute") if isinstance(b.get("mute"), (int, float)) else 0
        run = run + m if m else 0.0
        runs.append(run); last = bool(m)
    if last:
        errs.append("mute: el último plano del vídeo no puede ser mudo (para que la imagen se quede, `end_hold`)")
    if max(runs or [0]) > MUTE_RUN + 1e-6 or sum(float(b["mute"]) for sc in ep["scenes"] for b in ((sc.get("visual") or {}).get("beats") or []) if isinstance(b, dict) and isinstance(b.get("mute"), (int, float))) > MUTE_ALL + 1e-6:
        errs.append(f"mute: como mucho {MUTE_RUN:g} s seguidos sin voz y {MUTE_ALL:g} en todo el vídeo")
    for i, sc in enumerate(ep["scenes"]):   # voz que actúa (acting.py)
        rings = bool(i and ((((ep["scenes"][i - 1].get("visual") or {}).get("beats")) or [{}])[-1] or {}).get("ping"))   # el silencio lo llena el móvil: suena, se lee y se abre
        if "pause_before" in sc and not (isinstance(sc["pause_before"], (int, float)) and 0 <= sc["pause_before"] <= (2.2 if rings else 0.8)):
            errs.append(f"scenes[{i}].pause_before: segundos entre 0 y 0,8 (hasta 2,2 si en el plano de antes le llega algo al móvil, `ping`)")
        if sc.get("pace") not in (None, "fast", "slow"):
            errs.append(f"scenes[{i}].pace: fast o slow")
        if sc.get("reveal") not in (None, True, False):
            errs.append(f"scenes[{i}].reveal: true o false")
    if ep.get("loop") not in (None, True, False):
        errs.append("loop: true o false")
    if ep.get("captions_position", "bottom") not in ("bottom", "top"):
        errs.append("captions_position: bottom o top")
    if ep.get("captions_style", "chunk") not in ("chunk", "word", "karaoke", "none"):
        errs.append("captions_style: chunk (bloques), word (una palabra) o karaoke (2–3 palabras con la que suena en amarillo)")
    if ep.get("look", "clean") not in SPEC.get("looks", ["clean"]):
        errs.append(f"look: {' o '.join(SPEC.get('looks', ['clean']))}")
    # Luis, 3-12-2026: «el efecto papel queda fatal» → prohibido el acabado ink en los episodios nuevos
    if ep.get("look") == "ink" and str(ep.get("episode_id", ""))[:10] >= "2026-12-03":
        errs.append("look: el acabado «ink» (papel con líneas) está prohibido desde el 3-12-2026 (Luis: queda fatal); usa clean")
    if ep.get("payoff_silence") not in (None, True, False):
        errs.append("payoff_silence: true o false")
    hd = ep.get("header")
    if hd is not None and (not isinstance(hd, dict) or not str(hd.get("text", "")).strip() or len(str(hd.get("text"))) > 48 or len(str(hd.get("label", ""))) > 14):
        errs.append("header: {text ≤48 caracteres, label ≤14} (cabecera fija de serie)")
    style = ep.get("style", "cutaway")
    if style not in SPEC["episode_styles"]:
        errs.append(f"style '{style}' no existe ({', '.join(SPEC['episode_styles'])})")
    elif style == "investigation":
        kinds = [(s.get("visual") or {}).get("kind") for s in ep["scenes"]]
        if sum(k == "inv" for k in kinds) < 0.5 * len(kinds):
            errs.append("style investigation: al menos el 50 % de las escenas deben ser kind inv")
        # plano a plano escrito a mano (norma de Luis, 2-12-2026): desde el 3-12-2026 cada escena 3D lleva visual.plan
        if str(ep.get("episode_id", "")) >= PLAN_RULES_FROM:
            from .locations import BASES as _B
            for i, sc in enumerate(ep.get("scenes", [])):
                v = sc.get("visual") or {}
                if v.get("kind") != "inv":
                    continue
                if not v.get("plan"):
                    errs.append(f"scenes[{i}] ({sc.get('id')}): falta visual.plan (cada plano con su sitio según la frase)")
                for p in v.get("plan") or []:
                    if p.get("set") not in _B:
                        errs.append(f"scenes[{i}] ({sc.get('id')}): plan con sitio desconocido '{p.get('set')}'")
    elif style == "infographic":
        kinds = [(s.get("visual") or {}).get("kind") for s in ep["scenes"]]
        if sum(k == "info" for k in kinds) < 0.6 * len(kinds):
            errs.append("style infographic: al menos el 60 % de las escenas deben ser kind info")
    if ep.get("music", "dread") not in SPEC["music"]:
        errs.append(f"music '{ep.get('music')}' no existe ({', '.join(SPEC['music'])})")
    if ep.get("tune") is not None:
        from .comedy_music import tunes
        if ep.get("music") != "comedy" or ep["tune"] not in tunes():
            errs.append(f"tune «{ep['tune']}»: solo con music comedy y una de: {', '.join(sorted(tunes()))}")
    if ep.get("music") == "comedy":   # la música de una escena y los golpes de orquesta pedidos a mano (score.py)
        from . import score
        from .comedy_music import tunes
        for i, s in enumerate(ep["scenes"]):
            v = s.get("visual") or {}
            if v.get("tune") is not None and v["tune"] not in tunes(): errs.append(f"scenes[{i}] ({s.get('id')}): tune «{v['tune']}» no existe: {', '.join(sorted(tunes()))}")
            for b in v.get("beats") or []:
                if b.get("music_at") is not None and (b.get("music") != "stop" or not isinstance(b["music_at"], (int, float)) or not 0 <= b["music_at"] <= 4): errs.append(f"scenes[{i}] ({s.get('id')}): music_at: segundos del plano (0–4) en los que se para la música, con \"music\": \"stop\"")
                if b.get("sting") not in (None, False, *score.NAMES): errs.append(f"scenes[{i}] ({s.get('id')}): sting «{b['sting']}» no existe: {', '.join(score.NAMES)} (o false)")
    src = {s.get("id") for s in ep["sources"]}
    for s in ep["sources"]:
        if not str(s.get("url", "")).startswith("https://"):
            errs.append(f"fuente {s.get('id')}: url https obligatoria")
    claims = {}
    for c in ep["claims"]:
        claims[c.get("id")] = c
        if not c.get("source_ids") or not set(c["source_ids"]) <= src:
            errs.append(f"afirmación {c.get('id')}: source_ids vacío o con fuentes inexistentes")
    chars = set()
    for c in ep["characters"]:
        chars.add(c.get("id"))
        if c.get("style", "solid") not in SPEC["figure_styles"]:
            errs.append(f"personaje {c.get('id')}: style '{c.get('style')}' no existe ({', '.join(SPEC['figure_styles'])})")
        if c.get("age", "adult") not in SPEC["ages"]:
            errs.append(f"personaje {c.get('id')}: age '{c.get('age')}' no existe ({', '.join(SPEC['ages'])})")
        if c.get("gear", "none") not in SPEC["gear"]:
            errs.append(f"personaje {c.get('id')}: gear '{c.get('gear')}' no existe ({', '.join(SPEC['gear'])})")
        if not re.match(r"^#[0-9a-fA-F]{6}$", str(c.get("color", ""))):
            errs.append(f"personaje {c.get('id')}: color debe ser #RRGGBB")
    scenes = ep["scenes"]
    if not 2 <= len(scenes) <= LIM["max_scenes"]:
        errs.append(f"entre 2 y {LIM['max_scenes']} escenas (hay {len(scenes)})")
    ids = [s.get("id") for s in scenes]
    if len(set(ids)) != len(ids):
        errs.append("ids de escena repetidos")
    total = 0
    for i, s in enumerate(scenes):
        where = f"scenes[{i}] ({s.get('id')})"
        ws = words(s.get("narration", ""))
        n = len(ws)
        bad = [w for w in ws if not WORD_RE.search(w) or not re.search(r"[A-Za-z0-9]", w)]
        if bad:
            errs.append(f"{where}: tokens sin letras {bad} (no uses guiones o símbolos sueltos)")
        total += n
        if n < LIM["min_scene_words"] or n > LIM["max_scene_words"]:
            errs.append(f"{where}: narración de {n} palabras (entre {LIM['min_scene_words']} y {LIM['max_scene_words']})")
        if i == 0 and n > LIM["hook_max_words"]:
            errs.append(f"{where}: el gancho tiene {n} palabras (máximo {LIM['hook_max_words']})")
        if not s.get("framing"):
            cids = s.get("claim_ids") or []
            if not cids:
                errs.append(f"{where}: sin claim_ids (marca \"framing\": true solo si no afirma ningún hecho)")
            for c in cids:
                if c not in claims:
                    errs.append(f"{where}: claim '{c}' no existe")
        v = s.get("visual") or {}
        kind = v.get("kind")
        if kind not in SPEC["visual_kinds"]:
            errs.append(f"{where}.visual.kind '{kind}' no existe ({', '.join(SPEC['visual_kinds'])})")
        elif kind == "world":
            _world(v, f"{where}.visual", chars, errs)
        elif kind == "map":
            _map(v, f"{where}.visual", errs)
        elif kind == "info":
            _info(v, s.get("narration", ""), f"{where}.visual", errs)
        elif kind == "inv":
            ctext = " | ".join(_plain(claims[c].get("text", "")) for c in (s.get("claim_ids") or []) if c in claims)
            _inv(v, s.get("narration", ""), ctext, bool(s.get("framing")), f"{where}.visual", errs)
        else:
            _card(v, f"{where}.visual", errs)
        _common(v, f"{where}.visual", errs)
    wr = _exp.word_range(ep)
    if wr is None and not LIM["min_words"] <= total <= LIM["max_words"]:
        errs.append(f"narración total de {total} palabras (entre {LIM['min_words']} y {LIM['max_words']})")
    return errs


STILL_CAM_MAX = 0.60        # parte de los beats 3D que puede llevar `cam`; por encima, aviso (los virales contados: 50 % de planos quietos)
_SELF_MOVING = ("stage", "drop", "smash", "fx", "slowmo", "freeze", "photo", "panels", "door")   # el beat ya se mueve solo: ahí sobra la cámara
_MOVING_POSES = ("walk", "run", "jump", "fall", "slip", "trip", "faceplant", "faint", "knocked", "splat", "tumble", "slide", "almost_fall", "dance", "panic", "spin", "throw", "punch", "sneak", "cheer")


def _mascots(b: dict) -> list[dict]:
    """Gráficos mascota del beat. El campo es `graphic` (uno o lista); `graphics` se acepta por si acaso (el aviso de cámara
    leía solo `graphics`, que ningún guion usa: no veía las poses de movimiento; arreglado el 21-12-2026)."""
    out: list[dict] = []
    for key in ("graphic", "graphics"):
        g = b.get(key)
        out += [x for x in (g if isinstance(g, list) else [g] if g else []) if isinstance(x, dict) and x.get("type", "mascot") == "mascot"]
    return out


def _beat_moves_alone(b: dict) -> bool:
    if any(b.get(k) for k in _SELF_MOVING):
        return True
    return any(g.get("pose") in _MOVING_POSES or g.get("take") or g.get("path") or g.get("ride") for g in _mascots(b))


def advice(ep: dict) -> list[str]:
    """Avisos que NO bloquean (B4, 21-12-2026): lo que nos separa de los virales y se arregla al escribir el guion.

    Cámara quieta (`viral_gap`): los virales contados dejan la cámara fija en la mitad de los planos; nosotros la movíamos en el 97 %
    de los beats. Con más del 60 % de los beats 3D con `cam`, se dice cuántos sobran y en cuáles quitarla primero (donde la acción
    ya mueve el plano). Las recreaciones (`viral_ref`) copian la cámara de su ficha: no se avisa.
    """
    out: list[str] = []
    if ep.get("format") != "humor":
        return out
    if ep.get("viral_ref"):
        return _unseen_actions(ep)
    beats: list[tuple[str, int, dict]] = []
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        bg = v.get("bg")
        for i, b in enumerate(v.get("beats") or []):
            bg = b.get("bg", bg)
            if isinstance(bg, str) and bg.startswith("toon_"):
                beats.append((str(sc.get("id")), i, b))
    moving = [(sid, i, b) for sid, i, b in beats if b.get("cam")]
    if len(beats) >= 4 and len(moving) / len(beats) > STILL_CAM_MAX:
        spare = len(moving) - int(len(beats) * STILL_CAM_MAX)
        first = [f"{sid} beat {i}" for sid, i, b in moving if _beat_moves_alone(b) and b["cam"] != "whip"]
        rest = [f"{sid} beat {i}" for sid, i, b in moving if not _beat_moves_alone(b) and b["cam"] in ("orbit", "track", "dutch")]
        where = (first + rest)[:spare]
        out.append(f"cámara: {len(moving)} de {len(beats)} beats llevan `cam` ({len(moving) / len(beats):.0%}); los virales dejan la cámara "
                   f"quieta en la mitad. Quita `cam` en {spare} beat(s) (máx. {STILL_CAM_MAX:.0%})"
                   + (f", primero donde la acción ya mueve el plano: {', '.join(where)}" if where else ""))
    out += _unseen_actions(ep)
    out += _unseen_objects(ep) + _cover_unseen(ep) + _heaps_unseen(ep)
    if (len(beats) >= 6 and str(ep.get("episode_id", ""))[:10] >= FACE_FROM
            and not any(b.get("cam") == "face" or b.get("insert") for _, _, b in beats)):
        out.append("variedad de plano: ningún primer plano en todo el vídeo. Pon `cam: face` en la reacción del remate (1–3 por vídeo) "
                   "y un `insert` del objeto del que se habla cuando la frase va de un objeto")
    out += _spread_advice(ep)
    return out


def _spread_advice(ep: dict) -> list[str]:
    """Avisos de NORMAS §18 (análisis del 25-12-2026; no bloquean): los vídeos de 16–20 s no saltaron nunca en Instagram (los que saltan
    duran 34–61 s), en ~80 vídeos por red hubo 5 comentarios, y todos los títulos empezaban por «POV:»."""
    if str(ep.get("episode_id", ""))[:10] < SPREAD_FROM:
        return []
    out: list[str] = []
    scenes = ep.get("scenes") or []
    n = sum(len(str(sc.get("narration") or "").split()) for sc in scenes)
    if 0 < n < SPREAD_WORDS:
        out.append(f"duración: {n} palabras (≈ {n / 2.85:.0f} s). Los vídeos de 16–20 s se quedaron todos en la tanda de prueba; los que "
                   f"saltan duran 40–60 s. Añade giros (no relleno) hasta ≥ {SPREAD_WORDS} palabras, mejor 100–160 (NORMAS §18.1)")
    exp = ep.get("exp") or {}
    tbc = any(b.get("tbc") for sc in scenes for b in ((sc.get("visual") or {}).get("beats") or []))
    if not (ep.get("easter_egg") or ep.get("comment_hook") or tbc or exp.get("ending") in ("spot_it", "cliffhanger")):
        out.append("comentarios: el vídeo no lleva nada que comentar. Pon un detalle escondido (`easter_egg`), un final discutible o un "
                   "fallo a propósito y dilo en `\"comment_hook\": \"<qué es>\"` (NORMAS §18.4); la pregunta de la descripción no da comentarios")
    if str(ep.get("title") or "").strip().lower().startswith("pov"):
        out.append("título: empieza por «POV:». Como mucho 1 de cada 3 seguidos; mira los dos anteriores del canal (NORMAS §18.7)")
    return out


# Lo que se narra se ve, 2.ª parte (B5, 21-12-2026): verbos de acción de la vida diaria que el motor ya sabe enseñar con una pose, un
# gag o un campo del beat. `narrated_actions` (bloquea) cubre las acciones grandes del catálogo `stages`; esto avisa de las pequeñas.
# (nombre, patrón en la narración, poses que la enseñan, campos del beat que la enseñan, campos de la mascota, stages, arreglo)
_WHEELED = (r"(?:(?:shopping|grocery) )?carts?|strollers?|pram|baby carriages?|lawn ?mowers?|mowers?|wheel ?barrows?|dolly|hand ?trucks?|(?:(?:trash|garbage|recycling) )?(?:cans?|bins?)")   # lo que se empuja por el asa (26-12-2026)
_SPILL_POSES = ("slip", "trip", "faceplant", "faint", "knocked", "splat", "tumble", "slide", "almost_fall")   # = spills.POSES (test)
_SEEN = (
    ("empujar algo con ruedas", rf"\b(?:push(?:es|ed|ing)?|wheel(?:s|ed|ing)?|roll(?:s|ed|ing)?) (?:out |back )?(?:the|a|an|my|your|his|her|their|our) (?:\w+ )?(?:{_WHEELED})\b|\bmow(?:s|ed|ing)? (?:the|my|your|his|her|their|our|a) (?:\w+ )?(?:lawns?|grass|yard)\b",
     (), (), (), (), '"ride": "push_cart|push_mower|push_stroller|push_barrow|push_dolly|push_bin" en la mascota (lo lleva por el asa, y con `walk` o `run` anda con ello)'),
    ("correr", r"\b(?:runs?|ran|running|sprint(?:s|ed)?|chas(?:e|es|ed|ing)|flee|flees|fled|escap(?:e|es|ed))\b(?! out of| a | an | the (?:show|company|business|numbers))",
     ("run",), (), ("path", "ride"), (), '"pose": "run" (con "path" si va a un sitio)'),
    ("andar / entrar", r"\b(?:walk(?:s|ed)?|stroll(?:s|ed)?|march(?:es|ed)?|wander(?:s|ed)?|storm(?:s|ed)?|burst(?:s)?) (?:in|into|to|out|up|over|through|across|away|back|past|down)\b|\benter(?:s|ed)?\b",
     ("walk", "run", "sneak", "open_door"), ("door",), ("path", "ride"), (), '"pose": "walk" (+ "door": "slide"|"swing" si entra en un sitio)'),
    ("salida de carrera", r"\b(?:olympic sprinter|starting (?:blocks?|line)|on your marks?|get set|sprinter'?s? stance)\b", ("ready", "run"), (), ("path",), (), '"pose": "ready" (agachado en la salida; el beat siguiente, "run")'),
    ("saltar", r"\b(?:jump(?:s|ed)?|leap(?:s|ed|t)?|hop(?:s|ped)?)\b", ("jump",), (), (), (), '"pose": "jump"'),
    ("caerse", r"\b(?:falls?|fell|slip(?:s|ped)?|trip(?:s|ped)?|face-?plant(?:s|ed)?|collaps(?:e|es|ed))\b(?! in love| asleep| for | behind| apart| short)",
     ("fall", "lie", "dead", *_SPILL_POSES), (), (), (), '"pose": "fall" (resbala, tropieza o se desmaya según la frase; a mano: slip, trip, faceplant, faint, knocked, splat, tumble, slide)'),
    ("bailar", r"\b(?:danc(?:e|es|ed|ing)|twerk(?:s|ed|ing)?)\b", ("dance",), ("lights",), (), ("party", "concert", "wedding"), '"pose": "dance"'),
    ("gritar", r"\b(?:scream(?:s|ed|ing)?|yell(?:s|ed|ing)?|shriek(?:s|ed)?)\b", ("scream", "panic"), (), (), (), '"pose": "scream"'),
    ("esconderse", r"\b(?:hides?|hid|hiding|sneak(?:s|ed)?|snuck|tiptoe(?:s|d)?|creeps?|crept)\b", ("hide", "sneak"), (), (), (), '"pose": "hide" o "sneak"'),
    ("comer", r"\b(?:eats?|ate|eating|bites?|bit|swallow(?:s|ed)?|devour(?:s|ed)?|chew(?:s|ed)?)\b",
     ("eat",), (), (), ("powerup", "eating_contest", "bbq", "date"), '"pose": "eat" (come lo que nombra la frase; si no nombra nada, hamburguesa; otra cosa con "prop")'),
    ("beber", r"\b(?:drinks?|drank|drinking|sip(?:s|ped)?|chug(?:s|ged)?)\b", ("drink",), (), (), ("party", "bbq", "date"), '"pose": "drink" (botella; vaso con "prop": "cup")'),
    ("sentarse", r"\b(?:sits?|sat) (?:down|on|in|at|next|there|here)\b", ("sit", "stand_up"), (), ("ride",), ("date", "flight", "trial", "doctor"), '"pose": "sit" (aparece su silla)'),
    ("dormir / desmayarse", r"\b(?:sleeps?|slept|naps?|napped|pass(?:es|ed)? out|faint(?:s|ed)?|fall(?:s)? asleep|fell asleep|wakes? up|woke up|knocked out)\b",
     ("lie", "sleep", "faint", "dead", "stand_up", "stretch"), ("dream",), (), (), '"pose": "lie" (y "fx": "zzz"); al despertar, "stretch" o "stand_up"'),
    ("llorar", r"\b(?:cry|cries|cried|crying|sob(?:s|bed|bing)?|weep(?:s|ing)?|wept)\b", ("cover", "plead"), (), (), ("funeral",), '"mood": "cry"'),
    ("reírse", r"\b(?:laugh(?:s|ed|ing)?|cackl(?:e|es|ed))\b", ("laugh",), (), (), (), '"pose": "laugh"'),
    ("abrazar / besar", r"\b(?:hug(?:s|ged)?|kiss(?:es|ed)?)\b", ("hug", "kiss"), (), (), ("wedding", "proposal", "date"), '"pose": "hug" o "kiss"'),
    ("chocar los cinco", r"\bhigh[- ]fiv(?:e|es|ed)\b", ("high_five",), (), (), (), '"pose": "high_five" (los dos chocan la mano a la vez)'),
    ("dar la mano", r"\b(?:shakes?|shaking|shook) (?:hands|(?:his|her|your|my|their) hand)\b|\bhandshake\b", ("handshake",), (), (), (), '"pose": "handshake"'),
    ("sacudir", r"\bsh(?:ak(?:e|es|ing)|ook) (?:you|him|her|me|them|it|santa|your (?:mom|dad|brother|sister|boss|buddy|friend|wife|husband))\b", ("shake", "pull"), (), (), (), '"pose": "shake" (agarra al otro por los hombros; también a un personaje del decorado que esté dormido)'),
    ("cuchichear", r"\bwhisper(?:s|ed|ing)?\b", ("whisper", "plead", "sneak", "hug"), (), (), (), '"pose": "whisper" (al oído del otro personaje)'),
    ("empujar", rf"\b(?:shov(?:e|es|ed|ing)|push(?:es|ed|ing)?) (?:you|him|her|me|them|past|aside|your|his|the (?:guy|cop|boss|lady|man))\b(?! (?:\w+ )?(?:{_WHEELED})\b)", ("shove", "pull"), (), (), (), '"pose": "shove" (el otro sale hacia atrás)'),
    ("dolor de espalda", r"\b(?:your|my|his|her|their) backs? (?:hurts?|aches?|goes out|went out|cracks?|gives out|is (?:killing|gone|broken|out))\b|\bthr(?:ows?|ew) out (?:your|my|his|her|their) backs?\b", ("sore", "lie", "fall"), (), (), (), '"pose": "sore" (una mano en los riñones, doblado)'),
    ("asentir", r"\bnod(?:s|ded|ding)?\b(?! off)", ("nod", "thumbs_up", "lie", "sit"), (), (), (), '"pose": "nod" (dos cabezadas: sí)'),
    ("negar con la cabeza", r"\bsh(?:akes?|ook|aking) (?:his|her|your|my|their) heads?\b", ("shake_head", "facepalm"), (), (), (), '"pose": "shake_head" (no)'),
    ("palmadita", r"\bpat(?:s|ted|ting)? (?:you|him|her|me|them|your|his|my) ?(?:on|back|shoulder|head)?\b", ("pat",), (), (), (), '"pose": "pat"'),
    ("pegar", r"\b(?:punch(?:es|ed)?|fights?|fought|slap(?:s|ped)?|kick(?:s|ed)?)\b", ("punch", "kick"), ("vs",), (), ("boss_fight",), '"pose": "punch" (o "stage": "boss_fight")'),
    ("lanzar", r"\b(?:throws?|threw|toss(?:es|ed)?|yeet(?:s|ed)?)\b", ("throw",), ("drop", "smash"), (), ("dunk", "touchdown"), '"pose": "throw" (el "prop" vuela hasta el otro personaje)'),
    ("llamar / escribir al móvil", r"\b(?:calls?|called|texts?|texted|dial(?:s|ed)?|facetime(?:s|d)?) (?:you|your|his|her|my|the|him|me|mom|dad|911|them|a|an)\b",
     ("phone", "call"), ("call", "texts", "typing", "phone", "ping"), (), (), '"pose": "phone", su móvil de cerca (`"phone": {"screen": "chat", "text": "MOM", "msgs": [...]}`) o el rótulo "call"/"texts"/"ping"'),
    ("pagar / dar", r"\b(?:pays?|paid|tip(?:s|ped)?|venmo(?:s|ed)?|hand(?:s|ed)? (?:over|you|him|her|them))\b", ("give", "pay"), ("receipt",), (), ("checkout",), '"pose": "give" (billetes en la mano) o "receipt"'),
    ("coger / robar", r"\b(?:grab(?:s|bed)?|steals?|stole|snatch(?:es|ed)?)\b", ("grab", "pull", "run"), (), (), (), '"pose": "grab"'),
    ("barrer", r"\b(?:sweep(?:s|ing)?|swept) (?:up |the |your |my |his |her |a )", ("use",), (), (), (), '"pose": "use" con "prop": "broom"'),
    ("pasar la aspiradora", r"\bvacuum(?:s|ed|ing)\b", ("use",), (), (), (), '"pose": "use" con "prop": "vacuum"'),
    ("palear", r"\bshovel(?:s|ed|ing)\b", ("use",), (), (), (), '"pose": "use" con "prop": "snow_shovel"'),
    ("regar", r"\bwater(?:s|ed|ing) (?:the|your|his|her|my|their) (?:plants?|flowers?|lawn|grass|garden|cactus|ferns?|roses?)\b", ("use",), (), (), (), '"pose": "use" con "prop": "watering_can"'),
    ("taladrar", r"\bdrill(?:s|ed|ing) (?:a|the|into|through|holes?)\b", ("use", "work"), (), (), (), '"pose": "use" con "prop": "drill"'),
    ("soplar hojas", r"\bleaf[- ]?blow(?:s|ing|ed)\b|\bblow(?:s|ing)? (?:the |all the )?leaves\b", ("use",), (), (), (), '"pose": "use" con "prop": "leaf_blower"'),
    ("batear / golf", r"\b(?:swings?|swung) (?:the|a|his|her|your|my) (?:bat|club|golf club)\b|\b(?:tees?|teed) off\b", ("use",), (), (), (), '"pose": "use" con "prop": "baseball_bat" o "golf_club"'),
    ("desatascar", r"\bplung(?:es|ed|ing) (?:the|a|your|his|her|my)\b|\bunclog(?:s|ged|ging)?\b", ("use",), (), (), (), '"pose": "use" con "prop": "plunger"'),
    ("cepillarse los dientes", r"\bbrush(?:es|ed|ing)? (?:your|his|her|my|their) teeth\b", ("use",), (), (), (), '"pose": "use" con "prop": "toothbrush"'),
    ("firmar / escribir", r"\b(?:signs?|signed|writes?|wrote)\b", ("write", "sign"), ("stamp",), (), ("hired", "wedding"), '"pose": "write"'),
    ("trepar / colgarse", r"\b(?:climb(?:s|ed)?|hang(?:s)? (?:from|off|on)|dangl(?:e|es|ed))\b", ("hang", "jump", "climb"), (), (), (), '"pose": "hang"; por una escalera, "climb"'),
    ("arrodillarse / suplicar", r"\b(?:kneel(?:s|ed)?|knelt|beg(?:s|ged)?|plead(?:s|ed)?)\b", ("kneel", "plead"), (), (), ("proposal",), '"pose": "kneel" o "plead"'),
    ("aplaudir / celebrar", r"\b(?:clap(?:s|ped)?|applaud(?:s|ed)?|celebrat(?:e|es|ed)|cheer(?:s|ed)?)\b", ("clap", "cheer", "dance", "jump"), (), (), ("award", "graduation", "party"), '"pose": "cheer" o "clap"'),
    ("atascarse en la chimenea", r"\b(?:stuck|wedged|jammed|trapped) (?:in|inside|halfway down) (?:the|a|an|his|her|your|their|some|santa's) (?:\w+ )?chimney\b|\b(?:down|into) (?:the|a|his|her|your|their) (?:\w+ )?chimney\b",
     (), (), ("ride",), (), '"ride": "chimney" en la mascota (metido en la chimenea hasta la cintura)'),
    ("meterse en el cubo", r"\b(?:hid(?:es?|ing)?|climb(?:s|ed)?|jump(?:s|ed)?|dives?|dove|falls?|fell|stuck|lives?|sleeps?|gets?|got) (?:in|into|inside) (?:the|a|an|his|her|your|their) (?:\w+ )?(?:trash ?cans?|garbage cans?|trash|dumpster|bin)\b",
     (), (), ("ride",), (), '"ride": "trashcan" en la mascota (dentro del cubo, con la cabeza fuera)'),
    ("conducir / ir montado", r"\b(?:driv(?:e|es|ing)|drove|rides?|rode)\b", (), (), ("ride",), (), '"ride": "cart|scooter|bumper|golf" en la mascota'),
)
# Gestos nuevos: solo se exigen en los vídeos hechos desde que existen (el 24-12 pararon la actualización del motor en el canal de Rocco por un
# «you whisper» de un vídeo ya publicado).
_SEEN_SINCE = {**{n: "2026-12-28" for n in ("empujar algo con ruedas", "barrer", "pasar la aspiradora", "palear", "regar", "taladrar", "soplar hojas", "batear / golf", "desatascar", "cepillarse los dientes")}, "dolor de espalda": "2026-12-27", "asentir": "2026-12-27", "negar con la cabeza": "2026-12-27", "sacudir": "2026-12-25", "atascarse en la chimenea": "2026-12-25", "meterse en el cubo": "2026-12-25", "chocar los cinco": "2026-12-25", "dar la mano": "2026-12-25", "cuchichear": "2026-12-25", "empujar": "2026-12-25", "palmadita": "2026-12-25"}
UNSEEN_MAX = 4          # avisos de acción sin verse por guion, como mucho (los primeros: el gancho pesa más)


def _action_seen(row: tuple, beats: list[dict]) -> bool:
    _, _, poses, bkeys, mkeys, stages, _ = row
    for b in beats:
        if any(b.get(k) for k in bkeys) or str(b.get("stage") or b.get("shows") or "").split(":")[0] in stages:
            return True
        for g in _mascots(b):
            if g.get("pose") in poses or any(g.get(k) for k in mkeys) or (row[0] == "llorar" and g.get("mood") in ("cry", "sad")):
                return True
            if row[0].startswith("trepar") and g.get("ride") in ("truck", "bar", "table"):   # subirse encima (22-12-2026)
                return True
            if row[0] == "empujar algo con ruedas" and (str(g.get("ride") or "").startswith("push_") or g.get("ride") == "cart"):   # «cart» + «push» en la frase: el motor lo pone delante (26-12-2026)
                return True
        if _stage_role_shows(row[0], str(b.get("stage") or "")):   # lo hace la gente de la acción (bomberos cenando, 23-12-2026)
            return True
        act = str(b.get("crowd") or "").split(":")[0]   # lo hace la gente de alrededor (22-12-2026)
        if act and act in _CROWD_SHOWS.get(row[0], ()):
            return True
        if row[0] == "llorar" and "cry" in _set_poses(str(b.get("bg") or ""), "mood"):   # el policía que llora de pie, a lágrima viva, también se ve (26-12-2026)
            return True
        if any(q in poses for q in _set_poses(str(b.get("bg") or ""))):   # lo hace quien está puesto en el sitio (pieza `actor`: la gata que se va, el que corre; 25-12-2026)
            return True
    return False


@functools.lru_cache(maxsize=None)
def _set_poses(bg: str, what: str = "pose") -> tuple:
    """Lo que hacen (o, con `what="mood"`, la cara que ponen) los personajes puestos en un sitio del kit con la pieza `actor`."""
    try:
        kit = json.loads((Path(__file__).resolve().parents[1] / "render" / "src" / "kit_places.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return ()
    for pl in kit.get("places", []):
        if "toon_" + pl["name"] == bg:
            acts = [o for q in pl.get("props") or [] if len(q) > 4 and isinstance(q[4], dict) and (q[0] == "actor" or q[4].get("seq")) for o in [q[4], *(q[4].get("seq") or [])]]   # `seq`: lo que hace en cada momento del plano (26-12-2026)
            return tuple(str(o.get(what)) for o in acts if o.get(what))
    return ()


def _hero_poses(bg: str) -> list[str]:
    """Lo que hace el protagonista en un sitio con la cámara puesta a mano: va dentro como pieza (`actor` con `who: "hero"`, o la que ya lo lleva, como `coin_drop`)."""
    return ["slap" if o.get("slap") is not None else str(o.get("pose")) for q in _kit_place(bg) if len(q) > 4 and isinstance(q[4], dict) and (q[4].get("who") == "hero" or q[0] in HERO_PIECES) for o in ([q[4]] if q[4].get("pose") else []) + list(q[4].get("seq") or []) if o.get("pose")]


HERO_PIECES = ("coin_drop",)   # piezas que ya llevan dentro al protagonista


def _plano_rules(ep: dict, errs: list[str]) -> None:
    """LA CÁMARA PUESTA A MANO (26-12-2026, recreaciones que manda Luis): el sitio que lleva la pieza `plano` se ve con `insert: "plano"` (si no, el protagonista del beat sale encima del que ya está en el sitio)
    y al revés. Y sin titular ni subtítulos no se entiende sin sonido: uno de los dos."""
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        for k, b in enumerate(b for b in v.get("beats") or [] if isinstance(b, dict)):
            bg = str(b.get("bg") or v.get("bg") or ""); has = any(p and p[0] == "plano" for p in _kit_place(bg)); ins = b.get("insert") == "plano"; w = f"escena {sc.get('id')}, beat {k}"
            if has != ins:
                errs.append(f"{w}: {bg} lleva la cámara puesta a mano (pieza «plano»): pon \"insert\": \"plano\"" if has else f"{w}: \"insert\": \"plano\" y {bg} no tiene la pieza «plano» que coloca la cámara")
            if ins and ep.get("captions_style") == "none" and not (b.get("head") or b.get("hi") or b.get("pre")):
                errs.append(f"{w}: sin subtítulos hace falta el titular (head o hi)")
            errs += [f"{w}: glance «{g}» no es nadie de ese plano (hay: {', '.join(GLANCES)} o el `who` de otro actor)" for g in _lost_glances(bg)] if ins else []


def _lost_glances(bg: str) -> list[str]:
    """`glance` de un actor puesto a mano: un lado o el nombre de otro del mismo plano (28-12-2026, EyeLine.ts). Si no hay nadie con ese nombre, miraría al público sin avisar."""
    acts = [q[4] for q in _kit_place(bg) if len(q) > 4 and isinstance(q[4], dict) and q[0] == "actor"]
    return [str(o["glance"]) for i, a in enumerate(acts) for o in [a, *(a.get("seq") or [])] if o.get("glance") and o["glance"] not in GLANCES and all(o["glance"] != str(b.get("who") or "dad") for j, b in enumerate(acts) if j != i)]


_STAGE_ROLE_ACTS = {"comer": ("eat",), "beber": ("drink",), "bailar": ("dance",), "aplaudir / celebrar": ("clap", "cheer"), "llorar": ("cry",)}


def _stage_role_shows(act: str, spec: str) -> bool:
    """¿Algún papel del paso de la acción (`stage: nombre:paso`) hace ese gesto? Sin paso, cualquiera de sus pasos."""
    want = _STAGE_ROLE_ACTS.get(act)
    if not want or not spec:
        return False
    try:
        st = json.loads(STAGES_FILE.read_text(encoding="utf-8")).get("stages", {}).get(spec.split(":")[0]) or {}
    except (OSError, ValueError):
        return False
    step = spec.split(":")[1] if ":" in spec else None
    return any(g in want for s in st.get("steps") or [] if step in (None, s.get("n")) for g in (s.get("roles") or {}).values())


_CROWD_SHOWS = {"gritar": ("panic", "cheer", "chant", "flee"), "bailar": ("dance", "follow"), "reírse": ("laugh",), "aplaudir / celebrar": ("clap", "cheer", "dance"),
                "correr": ("panic", "follow", "flee"), "sentarse": ("sit_around",), "llorar": ("cry",)}


def _unseen_actions(ep: dict) -> list[str]:
    """Una frase de una escena 3D con un verbo de acción que ninguna pose, gag ni campo de esa escena enseña → aviso con el arreglo.
    No bloquea (los verbos se usan también en sentido figurado). Vale también para las recreaciones: lo narrado se tiene que ver."""
    out: list[str] = []
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        beats = [b for b in v.get("beats") or [] if isinstance(b, dict)]
        if not any(str(b.get("bg") or v.get("bg") or "").startswith("toon_") for b in beats):
            continue
        text = str(sc.get("narration", "")).lower().replace("’", "'")
        fig = {str(w).lower() for w in sc.get("figurative") or []}   # verbos en sentido figurado («she fights back» = se venga)
        for row in _SEEN:
            if str(ep.get("episode_id", ""))[:10] < _SEEN_SINCE.get(row[0], ""):
                continue
            m = re.search(row[1], text)
            if m and m.group(0).strip() not in fig and not _action_seen(row, beats):
                out.append(f"escena {sc.get('id')}: se narra «{m.group(0).strip()}» ({row[0]}) y ningún beat lo enseña: {row[6]}")
    if len(out) > UNSEEN_MAX:
        out = out[:UNSEEN_MAX] + [f"… y {len(out) - UNSEEN_MAX} acción(es) narrada(s) más sin verse"]
    return out


# Todo lo que se narra se ve (Luis, 21-12-2026 19:03: «cada cosa que se diga en el guion se vea representada; eso es lo que le da la
# viralidad»). Desde SEEN_FROM bloquea: (1) un verbo de acción narrado que ningún beat de su escena enseña (`_SEEN`; un uso figurado se
# declara en la escena con "figurative": ["fights"]) y (2) una escena 3D con más frases que beats: cada frase lleva su propio plano
# con lo que cuenta (pose, gag, rótulo, objeto o viñeta). Los vídeos de antes no cambian.
SEEN_FROM = "2026-12-22"


def _seen_rules(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < SEEN_FROM:
        return
    for msg in _unseen_actions(ep):
        if not msg.startswith("…"):
            errs.append("lo que se narra se ve: " + msg)
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        beats = [b for b in v.get("beats") or [] if isinstance(b, dict)]
        if not any(str(b.get("bg") or v.get("bg") or "").startswith("toon_") for b in beats):
            continue
        sents = [x for x in re.split(r"(?<=[.!?])\s+", str(sc.get("narration", "")).strip()) if len(x.split()) >= 3]
        if len(beats) + sum(len(b.get("marks") or []) for b in beats) < len(sents):   # `marks`: lo que pasa dentro de un plano largo, en su palabra (26-12-2026)
            errs.append(f"lo que se narra se ve: escena {sc.get('id')} tiene {len(sents)} frases y {len(beats)} beat(s); cada frase "
                        "necesita su beat (on = una palabra de esa frase) que enseñe lo que cuenta")


# Multitudes y subirse a cosas (Luis, 22-12-2026 08:23: «el audio dice que se subió a una camioneta y no se sube; se dice que toda la
# discoteca empezó a bailar y nadie empieza a bailar; dice que hay una reunión y no hay nadie»). Campo del beat «crowd» (Crowd3D.ts):
# gente alrededor y detrás del protagonista haciendo el acto; «ride: truck|bar|table» le sube encima. Control: si la frase de una escena
# 3D cuenta que un grupo hace algo, que se sube a algo o que hay una reunión/clase/fiesta, algún beat de esa escena lo tiene que enseñar.
CROWD_CAST = {"n_dad", "n_mom", "n_brother", "n_sister", "soldier", "soldier2", "dave", "banker", "owner", "judge", "detective", "pj_dad", "pj_mom", "pj_guy", "pj_gal", "jk_a", "jk_b", "jk_c", "jk_d", "bernice", "odessa", "otis", "deejay", "tanya", "marcus", "denise", "nia", "jay", "herdad"} | {
    f"h_{w}" for w in ("dad", "mom", "brother", "sister", "girlfriend", "cop", "boss", "doctor", "cashier", "mocker", "santa", "grandma", "loretta", "mei")}   # = Toon3D.CROWD_CAST
CROWD_ACTS = ("dance", "cheer", "chant", "stare", "laugh", "point", "clap", "panic", "follow", "lift", "sit_around", "lineup", "vote", "offer", "flee", "sing", "sled", "cry")   # = Crowd3D.CROWD_ACTS
CROWD_FROM = "2026-12-22"
_GROUP = (r"\b(?:every(?:body|one)|the (?:whole |entire )?(?:crowd|room|club|party|bar|office|stadium|lot|parking lot|team|class|town|audience|"
          r"neighborhood|street|internet|restaurant|store|plane|bus)|people|the fans|fans|strangers|they all|all of them|the guests|coworkers|"
          r"\d[\d,]* (?:people|fans|strangers|guys|men|women|kids|coworkers)|(?:sixty|forty|ten|two|five)? ?(?:hundred|thousand|million)s? (?:of )?(?:people|fans|strangers))\b")
_CROWD_VERBS = [   # (verbo narrado, actos que lo enseñan)
    (r"danc\w*|conga|party|parties|twerk\w*", ("dance", "follow")),
    (r"cheer\w*|chant\w*|scream\w* your name|go(?:es)? wild|celebrat\w*", ("cheer", "chant", "dance")),
    (r"star(?:e|es|ed|ing)|look\w* at|watch\w*|turn\w* around|gasp\w*|freez\w*", ("stare", "laugh", "point", "sit_around", "offer", "vote")),
    (r"laugh\w*|crying laughing|giggl\w*", ("laugh",)),
    (r"point\w*", ("point", "laugh")),
    (r"clap\w*|applaud\w*", ("clap", "cheer")),
    (r"follow\w*|chas\w*", ("follow", "panic")),
    (r"carr(?:y|ies|ied)|lift\w*|crowd.?surf\w*", ("lift",)),
    (r"panic\w*|run\w*|flee\w*|scream\w*", ("panic", "cheer", "flee")),
    (r"vot(?:e|es|ed|ing)", ("vote", "sit_around")),   # 23-12-2026: votan a mano alzada
    (r"bring\w*|brought|hand\w* (?:me|him|her)", ("offer",)),   # le traen algo (chocolate, café…)
    (r"lines? up|line-?up|squeez\w*|pack\w* into|flood\w*|pile\w* into", ("lineup", "dance", "stare", "panic", "cheer", "follow")),
    (r"cr(?:y|ies|ied|ying)(?! laugh)|sob(?:s|bed|bing)?|weep(?:s|ing)?|wept|bawl(?:s|ing)?|(?:in|into) tears|tears? up|tearing up", ("cry",)),   # 25-12-2026: «everybody is crying» con la gente celebrándolo
]
_CROWD_SINCE = {"cry": "2026-12-26"}   # actos nuevos: se exigen en los vídeos hechos desde que existen
_CLIMB = re.compile(r"\b(?:climb|jump|hop|stand|get|got)s?(?:ed|ing)? (?:up )?on(?:to)? (?:\w+'s |a |an |the |your |some )*\w*\s*(truck|pickup|car|bar|counter|table|desk|hood)\b", re.I)
_GATHER = re.compile(r"\b(meeting|class|lecture|board ?room|seminar|interview panel|wedding|funeral|party)\b", re.I)


def _place_people(bg: str) -> int:
    try:
        kit = json.loads((Path(__file__).resolve().parents[1] / "render" / "src" / "kit_places.json").read_text(encoding="utf-8"))
    except Exception:
        return 99
    for pl in kit.get("places", []):
        if f"toon_{pl.get('name')}" == bg:
            return sum(1 for pr in pl.get("props", []) if pr and pr[0] in ("figure", "fans", "pro_stands", "actor"))
    return 99   # escenario hecho a mano: no se sabe, no se bloquea


MOODS = ("neutral", "happy", "angry", "sad", "shock", "scared", "smug", "love", "evil", "cry", "disgust", "confused", "bored", "stoned", "grin", "fake", "pain")   # = Acting.MOODS


def _buzz_states() -> tuple[str, ...]:
    from .buzz import STATES
    return STATES


def _mood_rules(ep: dict, errs: list[str]) -> None:
    """Una cara que no existe («proud», «excited») salía neutra sin avisar (25-12-2026)."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < "2026-12-25":
        return
    if ep.get("hics") not in (None, True, False):
        errs.append(f'"hics" es true o false (el hipo del borracho), no {ep["hics"]!r}')
    for sc in ep.get("scenes") or []:
        for bg in dict.fromkeys(str(q.get("bg")) for q in [sc.get("visual") or {}, *((sc.get("visual") or {}).get("beats") or [])] if isinstance(q, dict) and q.get("bg")):
            if odd := sorted({x for x in _set_poses(bg, "state") if x not in _buzz_states()}):
                errs.append(f"escena {sc.get('id')}: en {bg} hay un actor con state {', '.join(odd)}, que no existe (hay: {', '.join(_buzz_states())})")
        for b in ((sc.get("visual") or {}).get("beats") or []):
            g = b.get("graphic") if isinstance(b, dict) else None
            for m in g if isinstance(g, list) else [g] if g else []:
                if isinstance(m, dict) and m.get("type") == "mascot" and m.get("mood") is not None and m["mood"] not in MOODS:
                    errs.append(f"escena {sc.get('id')}: mood «{m['mood']}» no existe (hay: {', '.join(MOODS)})" + (f'; es un estado, dura todo el vídeo: "state": "{m["mood"]}"' if m["mood"] in _buzz_states() else ""))
                if isinstance(m, dict) and m.get("state") is not None and m["state"] not in _buzz_states():   # fumado, borracho, de resaca o sobrio (buzz.py)
                    errs.append(f"escena {sc.get('id')}: state «{m['state']}» no existe (hay: {', '.join(_buzz_states())})")
                bl = m.get("belly") if isinstance(m, dict) else None   # tripa que se hincha (25-12-2026): 0–2, o [de, a(, segundos)]
                if bl is not None and not ((isinstance(bl, (int, float)) and 0 <= bl <= 2) or (isinstance(bl, list) and len(bl) in (2, 3) and all(isinstance(q, (int, float)) and 0 <= q <= 4 for q in bl) and max(bl[:2]) <= 2)):
                    errs.append(f"escena {sc.get('id')}: belly es un número de 0 a 2 o [de, a] (o [de, a, segundos]), no {bl!r}")


OLD_POSES = {"dead", "faint", "sleep", "struggle", "shock", "call", "surrender", "arms_up", "sprint_start", "on_your_marks", "yell", "pay", "sign", "yawn", "duck", "tiptoe", "twirl", "hold", "steal", "cold", "hold_it", "clutch"}   # = Toon3D.POSE_ALIAS (test)


def _pose_rules(ep: dict, errs: list[str]) -> None:
    """Un gesto que no existe («swim», «cry») era quedarse de pie sin avisar (26-12-2026)."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < "2026-12-27":
        return
    for sc in ep.get("scenes") or []:
        for b in ((sc.get("visual") or {}).get("beats") or []):
            g = b.get("graphic") if isinstance(b, dict) else None
            for m in g if isinstance(g, list) else [g] if g else []:
                p = str(m.get("pose") or "") if isinstance(m, dict) and m.get("type") == "mascot" else ""
                if p == "use":
                    from .foley import TOOLS, USE_OWN
                    q = str(m.get("prop") or "")
                    if q not in TOOLS and q not in USE_OWN and not q.startswith("phone"):
                        errs.append(f"escena {sc.get('id')}: `use` necesita una herramienta en `prop`" + (f" y «{q}» no lo es" if q else "") + f". Las que hay: {', '.join(sorted({**TOOLS, **USE_OWN}))}")
                if p and p not in POSES_3D and p not in OLD_POSES:
                    errs.append(f"escena {sc.get('id')}: el gesto «{p}» no existe y sale de pie" + (f'; es un ánimo: "mood": "{p}"' if p in MOODS else "") + ". Los que hay: python3 -m cutaway.engine.catalogo")


def _hand_rules(ep: dict, errs: list[str]) -> None:
    """Un objeto de mano que no existe («letter», «colander») salía como una mano vacía sin avisar (26-12-2026)."""
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < "2026-12-26":
        return
    from .catalogo import any_hand_prop, words
    for sc in ep.get("scenes") or []:
        for b in ((sc.get("visual") or {}).get("beats") or []):
            g = b.get("graphic") if isinstance(b, dict) else None
            for m in g if isinstance(g, list) else [g] if g else []:
                p = str(m.get("prop") or "") if isinstance(m, dict) and m.get("type") == "mascot" else ""
                if p and p not in any_hand_prop():
                    near = sorted(q for q in any_hand_prop() if words(q) & words(p) or p[:4] == q[:4])
                    errs.append(f"escena {sc.get('id')}: el objeto de mano «{p}» no existe y la mano sale vacía" + (f" (parecidos: {', '.join(near)})" if near else "")
                                + ". Todos: python3 -m cutaway.engine.catalogo")


def _snd_rules(ep: dict, errs: list[str]) -> None:
    """`snd` del beat (25-12-2026): sonidos sueltos [[nombre, segundo, volumen(, hasta)]] de piece_sounds; `beat_lead`/`hit` no necesitan control."""
    for sc in ep.get("scenes") or []:
        for b in ((sc.get("visual") or {}).get("beats") or []):
            if not isinstance(b, dict) or b.get("snd") is None:
                continue
            from . import piece_sounds as P
            ok = isinstance(b["snd"], list) and all(isinstance(q, list) and 1 <= len(q) <= 4 and (q[0] in P.HIT or q[0] in P.LOOP) and all(isinstance(z, (int, float)) and 0 <= z <= 20 for z in q[1:3])
                                                    and (len(q) < 3 or q[2] <= 0.8) for q in b["snd"])
            if not ok:
                errs.append(f"escena {sc.get('id')}: snd = [[nombre, segundo, volumen ≤ 0,8(, hasta)]] con nombres de piece_sounds ({', '.join(sorted(P.HIT) + sorted(P.LOOP))})")


def _crowd_rules(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor":
        return
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        beats = [b for b in v.get("beats") or [] if isinstance(b, dict)]
        for b in beats:
            cc = b.get("crowd_cast")   # 23-12-2026: los primeros del grupo son personajes del reparto o vecinos (Toon3D.CROWD_CAST)
            if cc is not None and (not b.get("crowd") or not isinstance(cc, list)
                                   or any(w not in set(FAMILY_WHO) | CROWD_CAST for w in cc)):
                errs.append(f"escena {sc.get('id')}: crowd_cast = lista de {sorted(set(FAMILY_WHO) | CROWD_CAST)} y necesita crowd")
            c = b.get("crowd")
            if c is None:
                continue
            act, n, face = (str(c).split(":") + ["", ""])[:3]   # «acto:cuántos:cara» (25-12-2026)
            if act not in CROWD_ACTS or (n and not (n.isdigit() and 3 <= int(n) <= 40)) or (face and face not in MOODS) or str(c).count(":") > 2:
                errs.append(f"escena {sc.get('id')}: crowd «{c}» no vale (acto: {', '.join(CROWD_ACTS)}; opcional «:n» 3–40 y «:cara» de mood)")
            if not str(b.get("bg") or v.get("bg") or "").startswith("toon_"):
                errs.append(f"escena {sc.get('id')}: crowd solo en escenarios 3D (toon_)")
            if act == "lineup" and "lineup" not in str(b.get("bg") or v.get("bg") or ""):
                # en la comisaría normal el mostrador no deja sitio a la fila y salía Earl solo (22-12-2026)
                errs.append(f"escena {sc.get('id')}: la rueda de reconocimiento (crowd lineup) va en «toon_lineup», la sala con la pared de alturas")
        if str(ep.get("episode_id", ""))[:10] < CROWD_FROM or ep.get("seen_legacy"):
            continue
        if not any(str(b.get("bg") or v.get("bg") or "").startswith("toon_") for b in beats):
            continue
        acts = {str(b.get("crowd", "")).partition(":")[0] for b in beats if b.get("crowd")}
        staged = any(b.get("stage") or b.get("shows") for b in beats)
        rides = {str(g.get("ride")) for b in beats for g in (b.get("graphic") or []) if isinstance(g, dict) and g.get("ride")}
        figurative = {str(w).lower() for w in sc.get("figurative") or []}
        for sent in re.split(r"(?<=[.!?])\s+", str(sc.get("narration", ""))):
            low = sent.lower()
            if re.search(_GROUP, low) and not staged:
                for verb, ok in _CROWD_VERBS:
                    m = re.search(r"\b(?:" + verb + r")\b", low)
                    if m and m.group(0) not in figurative and not (acts & set(ok)) and str(ep.get("episode_id", ""))[:10] >= _CROWD_SINCE.get(ok[0], ""):
                        errs.append(f"lo que se narra se ve: escena {sc.get('id')} dice «{sent.strip()}» y nadie del grupo lo hace; "
                                    f"pon en ese beat \"crowd\": \"{ok[0]}\" (la gente lo hace alrededor de él)")
                        break
            mc = _CLIMB.search(sent)
            if mc and not rides & {"truck", "bar", "table"} and mc.group(1).lower() not in figurative:
                kind = {"truck": "truck", "pickup": "truck", "car": "truck", "hood": "truck", "bar": "bar", "counter": "bar"}.get(mc.group(1).lower(), "table")
                errs.append(f"lo que se narra se ve: escena {sc.get('id')} dice «{sent.strip()}» y no se sube a nada; "
                            f"pon en la mascota \"ride\": \"{kind}\" (aparece debajo y él sube encima)")
            mg = _GATHER.search(sent)
            if mg and not staged and not acts and all(_place_people(str(b.get("bg") or v.get("bg") or "")) < 3 for b in beats) \
                    and mg.group(1).lower() not in figurative:
                errs.append(f"lo que se narra se ve: escena {sc.get('id')} habla de «{mg.group(1)}» y en el sitio no hay nadie; "
                            "pon \"crowd\": \"sit_around\" (o \"stare\") en un beat")


# Sin datos reales (Luis, 21-12-2026 19:03: «cortan el rollo de humor y no hacen nada; no usarlos nunca más»): desde SEEN_FROM un vídeo
# de humor no lleva dato real, ni claims, ni «Real fact» en la voz. La pieza `fact` queda fijada en none en los dos canales.
FACT_WORDS = re.compile(r"\b(real fact|fun fact|true fact|true story|according to (a |the )?(study|survey|data))\b", re.I)


# Los OBJETOS que se narran se ven, y la portada enseña el chiste (Luis, 22-12-2026 19:13: «debería verse cada cosa que se narra, al
# detalle en la pantalla, siempre»; revisión del vídeo del Super Bowl del 21-12: se hablaba de sillón reclinable, mando, proyector,
# generador y jacuzzi y solo se veían dos personajes hablando; la portada era Earl solo delante de una pizarra en blanco).
# `_seen_rules` cubre los VERBOS; esto cubre (1) el objeto que la frase mete en la historia («he brings his own recliner», «you hide
# the remote», «he rolls in a generator and a hot tub») y (2) la persona con la que arranca el gancho («what if your brother…»), que
# tiene que estar en el primer plano del vídeo. Un objeto «se ve» si su nombre está en la escena: objeto de mano (`prop`), `insert`,
# rótulo/pieza del beat, pieza del sitio (`kit_places.json`) o de la acción (`stages.json`). Si lo enseña otra pieza se declara en la
# escena: "seen": {"recliner": "armchair"} (y esa pieza tiene que estar de verdad). Sentido figurado: "figurative": ["recliner"].
# Si el motor no tiene el objeto, se construye antes (norma del 22-12: cada guion, sus escenarios y sus acciones a medida).
OBJ_FROM = "2026-12-23"
_OBJ_VERB = (r"(?:brings?|brought|buys?|bought|builds?|built|(?:rolls?|rolled|wheels?|wheeled|drags?|dragged|hauls?|hauled) in|pulls? out|pulled out|"
             r"carr(?:y|ies|ied)|rents?|rented|orders?|ordered|installs?|installed|wears?|wore|steals?|stole|hides?|hid|holds?|held|"
             r"(?:shows?|showed) up with|(?:arrives?|arrived) with|(?:comes?|came) (?:back |home |in )?with|sets? up|parks?|parked|plugs? in|plugged in|"
             r"unwraps?|unwrapped|microwaves?|microwaved|returns?|returned|sells?|sold|adopts?|adopted)")
_OBJ_DET = r"(?:his own|her own|your own|their own|my own|a|an|the|his|her|your|my|their|its|some|every|all the|two|three|four|five|six|seven|eight|nine|ten|twelve|\d+)"
_OBJ_STOP = {"in", "on", "at", "of", "for", "to", "from", "with", "into", "onto", "over", "under", "by", "and", "but", "or", "so", "then", "that",
             "who", "which", "the", "a", "an", "size", "like", "as", "while", "when", "before", "after", "until", "because", "just", "too",
             "again", "back", "home", "out", "off", "up", "down", "now", "instead", "anyway", "is", "was", "are", "he", "she", "you", "it", "they"}
_OBJ_ABSTRACT = {"power", "time", "way", "day", "night", "chance", "idea", "plan", "job", "problem", "moment", "rest", "truth", "lead", "lot", "look",
                 "score", "point", "deal", "fun", "nerve", "right", "word", "name", "life", "mind", "news", "peace", "war", "line", "record", "show",
                 "game", "party", "thing", "things", "stuff", "one", "ones", "same", "place", "spot", "town", "county", "city", "state", "country",
                 "world", "family", "friend", "friends", "crowd", "team", "people", "guy", "man", "woman", "kid", "kids", "brother", "sister", "mom",
                 "dad", "boss", "neighbor", "neighbour", "wife", "husband", "girlfriend", "boyfriend", "grandma", "grandpa", "cousin", "uncle", "aunt",
                 "energy", "vibe", "vibes", "attitude", "grudge", "breath", "tears", "feelings", "silence", "noise", "attention", "blame", "credit",
                 "week", "month", "year", "hour", "minute", "second", "weekend", "morning", "evening", "lawyer", "cop", "cops", "police", "everyone",
                 "everything", "nothing", "something", "anything", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "it", "him", "her", "them", "this", "that", "whole", "entire", "meeting", "class"}
_OBJ_SKIP_KEYS = {"head", "hi", "on", "says", "caption", "sub", "note", "why"}
_PLACES_FILE = STAGES_FILE.parent / "kit_places.json"
_PLACE_WORDS: dict | None = None


def _toks(x) -> set[str]:
    return set(re.findall(r"[a-z]{3,}", str(x).lower().replace("_", " ")))


# Papeles que se leen (pieza `paper`, render/src/Papers.ts): cómo los llama un guion
PAPER_IS = {"note": "note", "receipt": "receipt bill invoice check", "letter": "letter notice mail contract lawsuit", "fine": "fine ticket citation", "list": "list"}


# …y lo que lleva en la mano, con los nombres que le da un guion (Props27.ts, 26-12-2026)
HAND_IS = {"parcel": "package box delivery mail", "letter": "mail envelope notice contract", "receipt": "bill invoice check", "ticket": "fine citation", "list": "resolutions", "note": "message", "bouquet": "flowers flower roses rose", "car_keys": "keys key",
           "frying_pan": "pan skillet", "tumbler": "cup", "snow_shovel": "shovel", "spade": "shovel", "quarter": "coin", "dumbbell": "weights weight", "teddy": "bear", "controller": "game", "laptop": "computer", "glass_water": "glass water drink", "black_book": "book bible", "champagne": "glass drink", "champagne_bottle": "bottle",
           "tissues": "tissue kleenex", "party_horn": "horn noisemaker", "leaf_blower": "blower", "flashlight": "light torch", "toilet_paper": "roll", "smartphone": "phone", "tv_remote": "remote", "trash_bag": "trash garbage", "gift": "present",
           "jacket": "coat hoodie sweatshirt", "sweater": "jumper pullover cardigan", "stopwatch": "timer clock", "coupon": "coupons discount", "newspaper": "paper news", "baseball_bat": "bat", "golf_club": "club", "bowling_ball": "ball", "pill_bottle": "pills pill medicine aspirin vitamins", "thermometer": "fever temperature",
           "alarm_clock": "alarm clock", "piggy_bank": "savings piggy", "gas_nozzle": "gas pump", "fire_extinguisher": "extinguisher", "plant_pot": "plant plants", "lightbulb": "bulb light", "tape_measure": "tape", "fishbowl": "goldfish fish", "scratch_ticket": "lottery ticket scratch"}


def _place_words(bg: str) -> set[str]:
    global _PLACE_WORDS
    if _PLACE_WORDS is None:
        _PLACE_WORDS = {}
        try:
            for pl in json.loads(_PLACES_FILE.read_text(encoding="utf-8")).get("places", []):
                w = _toks(pl.get("name", "")) | _toks(pl.get("desc", "")) | _toks(pl.get("sign", ""))
                for pr in pl.get("props") or []:
                    w |= _toks(pr[0] if isinstance(pr, list) and pr else pr)
                    if isinstance(pr, list) and pr[:1] == ["paper"]:   # papel que se lee: cuenta por lo que es (24-12-2026)
                        w |= _toks(PAPER_IS.get(str((pr[-1] if isinstance(pr[-1], dict) else {}).get("of", "note")), ""))
                _PLACE_WORDS["toon_" + str(pl.get("name"))] = w
        except (OSError, ValueError):
            pass
    return _PLACE_WORDS.get(bg, set())


def _stage_words(name: str) -> set[str]:
    try:
        st = (json.loads(STAGES_FILE.read_text(encoding="utf-8")).get("stages") or {}).get(name) or {}
    except (OSError, ValueError):
        return set()
    return _toks(json.dumps(st.get("pieces", []))) | _toks(json.dumps(st.get("roles", st.get("cast", [])))) | _toks(st.get("desc", "")) | _toks(name)


def _visible_words(v: dict, beats: list[dict]) -> set[str]:
    """Todo lo que la escena pone en pantalla, en palabras: campos y valores de los beats (menos titulares y voz), piezas del sitio y de la acción."""
    out: set[str] = set()

    def walk(x, key=""):
        if isinstance(x, dict):
            for kk, vv in x.items():
                if kk in _OBJ_SKIP_KEYS:
                    continue
                if vv not in (None, False, "", [], {}):
                    out.update(_toks(kk))
                walk(vv, kk)
        elif isinstance(x, list):
            for y in x:
                walk(y, key)
        elif isinstance(x, str):
            out.update(_toks(x))
    for b in beats:
        walk(b)
        for m in _mascots(b):   # lo que lleva puesto también se ve (26-12-2026: «I wore a tie» con la corbata puesta)
            out |= _OUTFIT_WORDS.get(str((m.get("outfit") or {}).get("kind")) if isinstance(m.get("outfit"), dict) else "", set())
            out |= _toks(HAND_IS.get(str(m.get("prop") or ""), ""))
        bg = str(b.get("bg") or v.get("bg") or "")
        out |= _place_words(bg)
        st = str(b.get("stage") or b.get("shows") or "").split(":")[0]
        if st:
            out |= _stage_words(st)
    return out


_OUTFIT_WORDS = {"necktie": {"tie", "necktie"}, "bowtie": {"tie", "bowtie", "bow"}, "pet_collar": {"collar", "leash"}, "jersey": {"jersey", "shirt"}, "tee": {"shirt", "t-shirt", "tee", "tshirt"}, "hero": {"cape", "suit"},
                 "hero_plus": {"cape", "suit"}, "armor": {"armor", "suit"}}


def _forms(w: str) -> set[str]:
    w = w.lower().strip("'")
    f = {w}
    if w.endswith("ies"):
        f.add(w[:-3] + "y")
    if w.endswith("es"):
        f.add(w[:-2])
    if w.endswith("s"):
        f.add(w[:-1])
    f |= {w + "s"}
    return {x for x in f if len(x) >= 3}


def narrated_objects(text: str) -> list[tuple[str, str]]:
    """(verbo, objeto) de cada cosa que la frase mete en la historia. El objeto es el núcleo del grupo nominal («hot tub» → 'hot tub')."""
    t = re.sub(r"[’`]", "'", text.lower())
    out: list[tuple[str, str]] = []
    for m in re.finditer(rf"\b({_OBJ_VERB})\s+{_OBJ_DET}\s+", t):
        pos, verb = m.end(), m.group(1)
        while True:
            np_: list[str] = []
            for w in re.finditer(r"[a-z][a-z'\-]*|[.,;:!?]", t[pos:]):
                if w.group(0) in ".,;:!?" or w.group(0) in _OBJ_STOP or len(np_) >= 4:
                    break
                np_.append(w.group(0)); end = pos + w.end()
            if np_:
                out.append((verb, " ".join(np_[-2:]) if len(np_) > 1 else np_[0]))
            nxt = re.match(rf"\s*,?\s*and\s+{_OBJ_DET}\s+", t[end:]) if np_ else None   # «a generator and a hot tub»
            if not nxt:
                break
            pos = end + nxt.end()
    return out


def _unseen_objects(ep: dict) -> list[str]:
    out: list[str] = []
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        beats = [b for b in v.get("beats") or [] if isinstance(b, dict)]
        if not any(str(b.get("bg") or v.get("bg") or "").startswith("toon_") for b in beats):
            continue
        vis = _visible_words(v, beats)
        fig = {str(w).lower() for w in sc.get("figurative") or []}
        seen = {str(k).lower(): v2 for k, v2 in (sc.get("seen") or {}).items()} if isinstance(sc.get("seen"), dict) else {}
        for verb, obj in narrated_objects(str(sc.get("narration", ""))):
            head = obj.split()[-1]
            if head in _OBJ_ABSTRACT or obj in fig or head in fig:
                continue
            if any(f in vis for w in obj.split() if w not in _OBJ_ABSTRACT for f in _forms(w)):
                continue
            decl = seen.get(obj) or seen.get(head)
            if decl:
                if all(_toks(d) & vis for d in ([decl] if isinstance(decl, str) else decl)):
                    continue
                out.append(f'escena {sc.get("id")}: "seen" dice que «{obj}» lo enseña «{decl}», pero eso no está en ningún beat ni en el sitio')
                continue
            from . import catalogo
            hay = [how for _, _, how in catalogo.find(obj, sites=False)][:4]   # lo que ya está hecho y nadie pide (24-12-2026)
            out.append(f"escena {sc.get('id')}: se narra «{verb} … {obj}» y el objeto no se ve (ni objeto de mano, ni `insert`, ni pieza del "
                       f"sitio o de la acción con ese nombre). " + (f"El motor ya tiene: {'; '.join(hay)}. " if hay else "") +
                       f"Ponlo en pantalla; si el motor no lo tiene, constrúyelo (pieza en KitSets.ts "
                       f'`PROPS` + sitio/`stage`); si lo enseña otra pieza: "seen": {{"{head}": "<pieza>"}}; si es figurado: "figurative": ["{head}"]')
    return out


# CANTIDADES ENORMES (24-12-2026, vídeo de Papá Noel visto entero: «there are two billion presents on your lawn» y en pantalla había tres). La
# exageración es medio chiste: si la frase dice cuarenta gofres o dos mil millones de regalos, se ve la montaña (pieza `heap`, render/src/Heaps.ts).
HEAP_FROM = "2026-12-25"
_HEAP_OF = (("gifts", r"presents?|gifts?"), ("packages", r"packages?|parcels?|(?:cardboard )?boxes"), ("pizza", r"pizzas?"), ("cookies", r"cookies"),
            ("waffles", r"waffles|pancakes"), ("donuts", r"do(?:ugh)?nuts"), ("hotdogs", r"hot ?dogs"), ("burgers", r"(?:cheese|ham)?burgers"),
            ("cans", r"(?:beer |soda )?cans|beers|sodas"), ("books", r"books"), ("toys", r"toys|teddy bears|stuffed animals|plushies"),
            ("candy", r"cand(?:y|ies)(?: canes?)?|lollipops"), ("laundry", r"socks|shirts|sweaters|clothes|laundry"),
            ("toilet_paper", r"(?:rolls of )?toilet paper(?: rolls)?"))
_HEAP_MANY = (r"(?:(?:hundreds|thousands|millions|billions|tons|piles|mountains|truckloads) of|a (?:mountain|pile|ton|wall|truckload) of|"
              r"(?:(?:a|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|\d[\d,.]*)[ -])?"
              r"(?:hundred|thousand|million|billion)|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?|"
              r"[2-9]\d|\d{3,}|\d{1,3}(?:,\d{3})+)")
_HEAP_SAID = re.compile(rf"\b{_HEAP_MANY}\s+(?:[a-z'-]+\s+){{0,2}}?({'|'.join(q for _, q in _HEAP_OF)})\b")
_PLACE_HEAPS: dict | None = None


def _place_heaps(bg: str) -> set[str]:
    """De qué son los montones que lleva el sitio."""
    global _PLACE_HEAPS
    if _PLACE_HEAPS is None:
        _PLACE_HEAPS = {}
        try:
            for pl in json.loads(_PLACES_FILE.read_text(encoding="utf-8")).get("places", []):
                hs = {str((pr[4] if len(pr) > 4 and isinstance(pr[4], dict) else {}).get("of", "gifts")) for pr in pl.get("props") or []
                      if isinstance(pr, list) and pr and pr[0] == "heap"}
                if hs:
                    _PLACE_HEAPS["toon_" + str(pl.get("name"))] = hs
        except (OSError, ValueError):
            pass
    return _PLACE_HEAPS.get(bg, set())


def _heaps_unseen(ep: dict) -> list[str]:
    if str(ep.get("episode_id", ""))[:10] < HEAP_FROM:
        return []
    out: list[str] = []
    for sc in ep.get("scenes") or []:
        v = sc.get("visual") or {}
        bgs = {str(b.get("bg") or v.get("bg") or "") for b in v.get("beats") or [] if isinstance(b, dict)}
        if not any(b.startswith("toon_") for b in bgs):
            continue
        have = set().union(*(_place_heaps(b) for b in bgs))
        skip = {str(w).lower() for w in sc.get("figurative") or []} | ({str(k).lower() for k in sc["seen"]} if isinstance(sc.get("seen"), dict) else set())
        for m in _HEAP_SAID.finditer(re.sub(r"[’`]", "'", str(sc.get("narration", "")).lower())):
            kind = next(k for k, q in _HEAP_OF if re.fullmatch(q, m.group(1)))
            if kind in have or m.group(1) in skip or m.group(1).split()[-1] in skip:
                continue
            out.append(f"escena {sc.get('id')}: se dice «{m.group(0)}» y en pantalla no hay un montón. Pon en el sitio de ese beat la pieza "
                       f'["heap", x, z, 0, {{"of": "{kind}", "w": 4, "h": 3}}] (montaña de verdad); si es figurado: "figurative": ["{m.group(1)}"]')
    return out


_COVER_ROLE = (r"\b(?:your|my|his|her|the|a|an)\s+(brother|sister|mom|mother|dad|father|grandma|granny|grandpa|boss|manager|neighbou?r|wife|husband|"
               r"girlfriend|boyfriend|ex|roommate|landlord|coworker|co-worker|teacher|coach|cousin|uncle|aunt|kid|son|daughter|date|cop|"
               r"officer|doctor|dentist|barber|waiter|waitress|cashier|pastor|priest|dog|cat)\b")


@functools.lru_cache(maxsize=1)
def _kit_by_place(stamp: float) -> dict:
    """Las piezas de cada sitio del kit (se vuelve a leer si el archivo cambia)."""
    return {f"toon_{p['name']}": p.get("props") or [] for p in json.loads((STAGES_FILE.parent / "kit_places.json").read_text(encoding="utf-8"))["places"]}


def _kit_place(bg: str) -> list:
    """Piezas del sitio del kit (lista vacía si no es del kit)."""
    return _kit_by_place((STAGES_FILE.parent / "kit_places.json").stat().st_mtime).get(bg, [])


def _cover_unseen(ep: dict) -> list[str]:
    """El primer plano (portada y primer segundo) enseña a la persona con la que arranca el gancho."""
    scs = ep.get("scenes") or []
    if not scs:
        return []
    v = scs[0].get("visual") or {}
    beats = [b for b in v.get("beats") or [] if isinstance(b, dict)]
    if not beats or not str(beats[0].get("bg") or v.get("bg") or "").startswith("toon_"):
        return []
    first = re.split(r"(?<=[.!?])\s+", str(scs[0].get("narration", "")).strip())[0].lower()
    m = re.search(_COVER_ROLE, first)
    if not m or m.group(1) in {str(w).lower() for w in scs[0].get("figurative") or []}:
        return []
    # ya está en el sitio (25-12-2026: el gato que empuja el vaso es una pieza): se declara con "seen": {"cat": "cat_push"} y tiene que estar de verdad
    piece = (scs[0].get("seen") or {}).get(m.group(1)) if isinstance(scs[0].get("seen"), dict) else None
    if piece and any(p[0] == piece for p in _kit_place(str(beats[0].get("bg") or v.get("bg") or ""))):
        return []
    b0 = beats[0]
    others = [g for g in _mascots(b0) if g.get("who") not in (None, "earl")]
    g0 = b0.get("graphic")
    figs = [g for g in (g0 if isinstance(g0, list) else [g0]) if isinstance(g, dict) and g.get("type") in ("figure", "caricature", "cast")]
    if others or figs or b0.get("crowd") or b0.get("stage") or b0.get("shows"):
        return []
    return [f"portada: el gancho nombra a «{m.group(1)}» y en el primer plano (escena {scs[0].get('id')}, beat 0) el protagonista está solo: "
            f"pon a ese personaje en el primer beat haciendo lo que dice la frase (el primer segundo se tiene que entender sin sonido)"]


def _object_rules(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor" or ep.get("viral_ref"):
        return
    if str(ep.get("episode_id", ""))[:10] < OBJ_FROM:
        return
    for msg in _unseen_objects(ep):
        errs.append("lo que se narra se ve: " + msg)
    for msg in _cover_unseen(ep):
        errs.append("lo que se narra se ve: " + msg)
    for msg in _heaps_unseen(ep):
        errs.append("lo que se narra se ve: " + msg)


def _no_facts(ep: dict, errs: list[str]) -> None:
    if ep.get("format") != "humor" or str(ep.get("episode_id", ""))[:10] < SEEN_FROM:
        return
    if (ep.get("exp") or {}).get("fact", "none") != "none":
        errs.append("sin datos reales (norma de Luis, 21-12-2026): exp.fact tiene que ser none")
    if ep.get("claims"):
        errs.append("sin datos reales (norma de Luis, 21-12-2026): el humor no lleva claims")
    for sc in ep.get("scenes") or []:
        m = FACT_WORDS.search(str(sc.get("narration", "")))
        if m:
            errs.append(f"sin datos reales: escena {sc.get('id')} dice «{m.group(0)}»; todo es humor")


def load_and_validate(path: Path) -> dict:
    ep = json.loads(Path(path).read_text(encoding="utf-8"))
    errs = validate(ep)
    if errs:
        raise ValueError("Episodio inválido:\n- " + "\n- ".join(errs))
    return ep
