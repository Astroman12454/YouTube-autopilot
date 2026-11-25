"""Director de actores 2D, válido para cualquier storyboard y cualquier decorado.

Dos momentos en el generador:
1. `assign_sets(sb)` — ANTES del director visual: si un plano de reconstrucción no fija decorado y su lugar encaja
   con un arquetipo detallado (galería, pasillo, salida, habitación: Sets2D.tsx), lo fija y lo bloquea para que no se
   sustituya por una composición genérica. Si el guion ya eligió decorado, manda el guion.
2. `direct_scene(sb, scene, anim, dur, words, lead)` — dentro de AV3, en CUALQUIER decorado: cada figura del plano
   pasa a ser un Actor (rostro, IK, vestuario de época y papel) y el protagonista recibe la acción que describe la
   frase (coger, guardar, escribir, leer, teléfono, señalar, hablar, caminar o actuar en reposo), colocada junto al
   objeto real del decorado cuando existe (marco de pared, mesa con dinero/papeles, caja fuerte, baúl…). Encuadre
   hacia lo que importa y sonidos en el instante en que ocurren (mismas fórmulas que el render).

Reglas por significado, no por episodio. Los personajes `silhouette` (rol editorial) siguen siendo siluetas.
"""
from __future__ import annotations

import math
import re

from . import asset_library, costume, synced_audio
from .shot_pacing import COORDINATED_ACTION_SECONDS

W, H = 1080, 1920
GROUND = 1390
# Debe coincidir con SET_ANCHORS de render3d/src/Sets2D.tsx (lo comprueba un test).
SET_ANCHORS = {"gallery_interior": {"painting": [0.62, 0.5], "floor": 0.815}, "service_corridor": {"floor": 0.8},
               "building_exit": {"door": [0.84, 0.56], "floor": 0.81},
               "period_room": {"trunk": [0.63, 0.81], "desk": [0.2, 0.81], "floor": 0.81}}
ACTOR_ACTIONS = ["actor_idle", "actor_walk", "actor_talk", "actor_phone", "actor_point", "actor_read", "actor_take", "actor_stash", "actor_write", "actor_work"]
# segunda tanda (ActorMore.tsx), verificadas con fotogramas en experiments/action_sheet.py
ACTOR_ACTIONS += ["actor_run", "actor_look", "actor_sit", "actor_door", "actor_window", "actor_examine"]
REACTION_ACTIONS = ("actor_react", "actor_raise_hands", "actor_crouch", "actor_offscreen_impact")
PAIR_ACTIONS = ("actor_exchange", "actor_meet", "actor_handshake", "actor_contact_reaction")
VEHICLE_ACTIONS = ("actor_enter_vehicle", "actor_exit_vehicle")
ACTOR_ACTIONS += list(REACTION_ACTIONS) + list(PAIR_ACTIONS) + list(VEHICLE_ACTIONS)
MAX_PEOPLE = 2          # regla editorial: como mucho 2 personas por plano, con acciones independientes (sin conversaciones cara a cara)
STRIDE = 2 * 2 * 278 * math.sin(math.radians(22))   # igual que ActorActions.tsx

V = {   # verbos y sustantivos (frase narrada del plano)
    "take": r"\b(st[eo]al\w*|stole|stolen|took|take[sn]?|grabb\w*|snatch\w*|remov\w*|lift\w*|picked up|seiz\w*|robb\w*|withdr[ae]w)\b",
    "stash": r"\b(hid|hide[sn]?|hidden|hiding|stash\w*|stored|kept|keep|conceal\w*|locked|buried|packed)\b",
    "write": r"\b(wr[io]te|written|writing|letter|note|signed|forg\w*|typed|ransom note|contacted|mailed)\b",
    "work": r"\b(carv\w*|dug|digg\w*|chisel\w*|drill\w*|stitch\w*|sew\w*|built|build\w*|made|mak\w*|cut|cutting|widen\w*|repair\w*|assembl\w*|craft\w*|forg(?:ed|ing) (?:a|the) key)\b",
    "plan": r"\b(plann\w*|plott\w*|schem\w*|prepar\w*|stud(?:y|ied)|map\w*|recruit\w*|met|meet\w*|partner\w*|join\w*|conspir\w*)\b",
    "read": r"\b(read|reads|newspaper|headlines?|article|reported|studied|reviewed|count(?:ed|ing|s)?|check(?:ed|ing|s)?|records?|ledgers?|accounts?)\b",
    "phone": r"\b(call\w*|phon\w*|telephon\w*|dial\w*)\b",
    "point": r"\b(identif\w*|accus\w*|point\w*|recogni[sz]\w*|picked out)\b",
    "talk": r"\b(told|said|say[s]?|confess\w*|question\w*|interrogat\w*|ask\w*|testif\w*|denied|claim\w*|admit\w*|explain\w*|argu\w*|interview\w*|warn\w*|order\w*|demand\w*|negotiat\w*|convinc\w*|promis\w*|offer\w*|persuad\w*|bribe\w*|paid|pay\w*)\b",
    "walk": r"\b(walk\w*|enter\w*|left|leav\w*|arriv\w*|fled|flee\w*|ran|run\w*|follow\w*|cross\w*|escap\w*|climb\w*|went|head\w*|slipp\w*|return\w*|approach\w*|corridors?|halls?)\b",
    "carry": r"\b(wrapped|carr\w*|under (?:his|her)|with (?:the|it)|smuggl\w*|conceal\w*)\b",
    "run": r"\b(ran|run\w*|fled|flee\w*|rush\w*|chas\w*)\b",
    "examine": r"\b(examin\w*|inspect\w*|scrutini[sz]\w*|circled|stared at|pored over|went through the)\b",
    "window": r"\b(window|looked out|gaz\w* (?:at|into) the (?:sky|night|street)|watch\w* the (?:sky|street))\b",
    "sit": r"\b(sat (?:down|at|alone)|seated|stood up|got up|rose from)\b",
    "door": r"\b(opened the door|knock\w*|door ?bell|at the door|through the door|doorway)\b",
}
V = {k: re.compile(p) for k, p in V.items()}
OBJ = [("painting", r"\b(painting|portrait|canvas|masterpiece|artwork|picture|mona lisa)\b"),
       ("cash", r"\b(cash|money|loot|bills|dollars|payroll|ransom money|banknotes)\b"),
       ("papers", r"\b(documents?|papers?|files?|records?|ledgers?|letters?|notes?|bonds?|plans?)\b"),
       ("briefcase", r"\b(briefcase|attach[eé] case)\b"), ("bag", r"\b(bags?|sacks?|duffel)\b")]
CONTAINERS = [("safe", r"\b(safe|vault|strongbox)\b"), ("suitcase", r"\b(suitcase|luggage)\b"),
              ("crate", r"\b(crates?|box(?:es)?)\b"), ("trunk", r"\b(trunk|chest)\b")]
RIG_KEEP = ("figures_cross", "raft_launch", "grate_stuck")
ITEM_OF = {"painting": ("frame", "empty_frame"), "cash": ("cash",), "papers": ("papers", "ledger", "ransom_note"),
           "briefcase": ("briefcase",), "bag": ()}
from .prop_support import SURFACES as SUPPORT_GEOMETRY, LAYERS as LAYER
SURFACES = {name: height for name, (height, _) in SUPPORT_GEOMETRY.items()}


def _seg_text(sb: dict, sc: dict) -> str:
    return " ".join(g["text"] for g in (sb.get("narration") or {}).get("segments", []) if g.get("scene_id") == sc.get("scene_id")).lower()


def _first(pat: re.Pattern, text: str) -> int:
    m = pat.search(text)
    return m.start() if m else 10 ** 6


def _kind(text: str, table) -> str | None:
    for k, p in table:
        if re.search(p, text):
            return k
    return None


def _cast_by_id(sb: dict) -> dict:
    return {c.get("cast_id"): c for c in sb.get("cast", [])}


def _main_cast(sb: dict) -> dict | None:
    """Protagonista implícito de la frase: quien comete los hechos (autor, condenado, acusado, sospechoso), aunque
    sea silueta; nunca un guardia o un investigador por estar primero en el reparto."""
    cs = sb.get("cast", [])
    roles = {p.get("person_id"): p.get("role") for p in sb.get("persons", [])}
    lead = [c for c in cs if roles.get(c.get("person_id")) in ("perpetrator", "convicted", "accused", "suspect")]
    if lead:
        return lead[0]
    civil = [c for c in cs if costume.role_of(sb, c) not in ("police", "detective")]
    return (civil or cs or [None])[0]


# ------------------------------------------------------------------ 1) decorados detallados
def choose_set(sb: dict, sc: dict) -> str | None:
    if not sb.get("cast"):
        return None
    seg = _seg_text(sb, sc)
    loc = " ".join([str((sc.get("environment") or {}).get("location") or ""), sc.get("visual_prompt") or "", sc.get("character_action") or ""]).lower()
    both = seg + " " + loc
    obj = _kind(seg, OBJ)
    if obj == "painting" and V["take"].search(seg) and re.search(r"\b(museum|gallery|louvre|galleries|exhibit\w*)\b", both):
        return "gallery_interior"
    if re.search(r"\b(walked out|walk(?:ed|s)? out|slipped out|exit\w*|left the (?:museum|bank|building|office|hotel))\b", seg):
        return "building_exit"
    if re.search(r"\b(corridors?|hallways?|halls?|passages?)\b", seg + " " + loc):
        return "service_corridor"
    home = r"\b(bed ?room|living room|hotel room|(?:his|her|their) room|apartment|flat|home|attic|lodging|boarding house)\b"
    if re.search(home, both) and not re.search(r"\b(interrogation|court|class|board|waiting|control|evidence|operating)\s+room\b", both) and (
            V["stash"].search(seg) or V["write"].search(seg) or V["phone"].search(seg) or V["read"].search(seg) or V["talk"].search(seg)):
        return "period_room"
    if V["write"].search(seg) and not re.search(r"\b(museum|gallery|office|bank|court)\b", both):
        return "period_room"
    return None


def assign_sets(sb: dict) -> list[str]:
    notes = []
    for sc in sb.get("scenes", []):
        if sc.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
            continue
        st = sc.setdefault("staging", {})
        # Rural period scenes use a dedicated non-graphic composed set before generic office/room selection.
        from . import rural_crime
        rural_key = rural_crime.apply(sb, sc)
        if rural_key:
            notes.append(f"{sc['scene_id']}: rural period set {rural_key} (generated, locked)")
            continue
        if st.get("setting") and st["setting"] not in SET_ANCHORS and not str(st["setting"]).startswith("lib:"):
            continue
        name = st.get("setting") or choose_set(sb, sc)
        if not name:
            lib = asset_library.background_for(sb, sc, costume.year_of(sb, None))
            name = f"lib:{lib}" if lib else None
        if not name:
            continue
        st["setting"] = name
        st["spec_locked"] = True
        notes.append(f"{sc['scene_id']}: decorado detallado '{name}'")
    return notes


# ------------------------------------------------------------------ 2) acción con personaje
def _anchors(sc: dict) -> dict:
    """Objetos del decorado en coordenadas normalizadas: pared, superficies, contenedores (decorado compuesto o fondo
    de la biblioteca)."""
    st = sc.get("staging") or {}
    if str(st.get("setting", "")).startswith("lib:"):
        info = asset_library.background_info(st["setting"][4:]) or {}
        an = info.get("anchors", {})
        fl = an.get("floor", GROUND / H)
        return {"wall": [{"type": w.get("type", "frame"), "x": w["x"], "y": w["y"], "item": {}} for w in an.get("wall_slots", [])],
                "surface": [{"type": x.get("type", "table"), "x": x["x"], "y": x["y"], "floor": fl, "item": {}} for x in an.get("surfaces", [])],
                # los contenedores del fondo están pintados y no se pueden abrir: no se usan como anclaje (la acción
                # dibujaría un segundo baúl/caja encima del pintado)
                "container": [], "top": [], "windows": an.get("windows", []), "doors": an.get("doors", []),
                "occluders": an.get("occluders", [])}
    items = (st.get("spec") or {}).get("items", []) or []
    out = {"wall": [], "surface": [], "container": [], "top": [], "windows": [], "doors": [], "occluders": []}
    for it in items:
        tp, layer, x = it.get("type"), it.get("layer"), max(0.0, min(1.0, float(it.get("x", 0.5))))
        sc_ = max(0.5, min(1.8, float(it.get("scale", 1))))
        if layer == "wall":
            y = 420 + max(0.0, min(1.0, float(it.get("y", 0.45)))) * (GROUND - 900)
            out["wall"].append({"type": tp, "x": x, "y": y / H, "item": it})
        elif layer in LAYER:
            gy, ls = LAYER[layer]
            if tp in SURFACES:
                out["surface"].append({"type": tp, "x": x, "y": (gy - SURFACES[tp] * ls * sc_) / H, "floor": gy / H, "item": it})
            elif tp in ("safe", "vault_door", "crate", "boxes"):
                out["container"].append({"type": tp, "x": x, "floor": gy / H, "item": it})
            else:
                out["top"].append({"type": tp, "x": x, "floor": gy / H, "item": it})
    return out


SAFE_X = (0.24, 0.76)   # zona segura horizontal: con los zooms de cámara (hasta ~1,35) el personaje sigue entero


def _bind_chair(a: dict, st: dict, hide: set) -> None:
    """Use the authored chair instead of creating a second chair."""
    chairs = [it for it in (st.get("spec") or {}).get("items", [])
              if it.get("type") == "chair" and it.get("layer") in ("back", "mid")]
    if len(chairs) != 1:
        return
    chair = chairs[0]
    gy, ls = LAYER[chair["layer"]]
    cs = ls * max(.5,min(1.8,float(chair.get("scale") or 1)))
    x = float(chair.get("x", .5))
    if not .24 <= x <= .76 or not 100 <= 120*cs/float(a.get("scale") or 1) <= 180:
        return
    a.update(x=x,y=gy/H,chair_scale=cs,chair_color=chair.get("color") or "#5b3b22",
             face=-1 if chair.get("flip") else 1)
    hide.add("chair")


def _figure_place(f: dict) -> tuple[float, float, float]:
    """Posición equivalente a la figura antigua de Scene2D (x·250 px desde el centro, suelo GROUND + z·55),
    limitada a la zona segura del encuadre."""
    x, z = (f.get("start") or [0, 0])[:2]
    nx = min(SAFE_X[1], max(SAFE_X[0], (W / 2 + float(x) * 250) / W))
    return nx, (GROUND + float(z) * 55) / H, round(0.92 * (0.95 + float(z) * 0.09), 3)


def _cue(words: list, pat: re.Pattern, lead: float, dur: float, default: float) -> float:
    # Match a complete expression across consecutive spoken words.
    # Map its character onset back onto the corresponding measured word.
    chunks = [(float(t),str(w).lower()) for t,w in words]
    sentence = " ".join(w for _,w in chunks)
    match = pat.search(sentence)
    if match and chunks:
        offset = 0
        for t,w in chunks:
            if match.start() < offset+len(w)+1:
                return round(min(max(lead+t-.1,.1),max(dur-1.,.1)),2)
            offset += len(w)+1
    return round(min(default, max(dur - 1.0, 0.1)), 2)


def _cam(dur: float, z0: float, z1: float, fx: float, fy: float, t_push: float) -> list[dict]:
    ox, oy = (fx - 0.5) * W * 0.5, (fy - 0.55) * H * 0.42
    return [{"t": 0, "zoom": z0, "x": round(ox * 0.3, 1), "y": round(oy * 0.3, 1)},
            {"t": round(min(max(t_push, 0.4), dur - 0.4), 2), "zoom": round((z0 + z1) / 2, 3), "x": round(ox * 0.7, 1), "y": round(oy * 0.7, 1), "ease": "inOut"},
            {"t": round(dur, 2), "zoom": z1, "x": round(ox, 1), "y": round(oy, 1), "ease": "inOut"}]


def _floor_sound(setting: str, spec: dict | None = None) -> str:
    """Choose footsteps from the *rendered floor*, not a generic set name.

    Auto-built sets use staging.setting="generated" for forests, lakes, paved
    streets and rooms. The old string lookup made ALL those steps sound like
    wooden floors. Dry grass/sand/earth = soft, wet earth = mud, paved = stone.
    """
    spec = spec or {}
    floor = str((spec.get("floor") or {}).get("style") or "").lower()
    weather = str(spec.get("weather") or "").lower()
    if floor in ("grass", "sand", "carpet"):
        return "footstep_soft"
    if floor == "dirt":
        return "footstep_mud" if weather in ("rain", "storm") else "footstep_soft"
    if floor in ("concrete", "tile", "stone", "street"):
        return "footstep_stone"
    if floor == "wood":
        return "footstep_wood"
    if floor == "snow":
        return "footstep_soft"
    place = (setting or "").lower()
    if any(k in place for k in ("street", "road", "alley", "rain", "exterior", "outdoor", "forest")):
        return "footstep_gravel"
    if any(k in place for k in ("gallery", "museum", "bank", "court", "corridor", "prison", "cell", "hall")):
        return "footstep_stone"
    if any(k in place for k in ("office", "archive", "interrogation", "carpet", "library")):
        return "footstep_soft"
    return "footstep_wood"

def _steps(at: float, period: float, dur: float, gain: float, end: float | None = None,
           sound: str = "footstep_gravel") -> list[dict]:
    out, k, stop = [], 0, (end if end is not None else dur) - 0.05
    while at + k * period / 2 < stop:
        out.append({"sound": sound, "at": round(at + k * period / 2, 3), "gain_db": gain - (2 if k % 2 else 0),
                    "pan": 0.45 if k % 2 else 0.55, "av3": True})
        k += 1
    return out


EMPTY = re.compile(r"\b(nobody|no one|empty|deserted|without people|unoccupied|abandoned)\b")
PASSIVE_Q = re.compile(r"\b(was|were|been|being)\s+(question\w*|interrogat\w*|interview\w*|arrest\w*|detain\w*)")
SUBJ_ROLE = re.compile(r"^(?:[\w,']+\s+){0,4}?(investigators?|detectives?|police|officers?|agents?|the fbi|fbi|reporters?|journalists?|newspapers?|the judge|judges?|jurors?|the jury|prosecutors?|lawyers?|guards?|scientists?|experts?)\b")
ROLE_DESC = {r"investigators?|detectives?": "inspector investigating", r"police|officers?|guards?": "police officer",
             r"agents?|the fbi|fbi": "FBI agent", r"reporters?|journalists?|newspapers?": "journalist reporter",
             r"the judge|judges?|jurors?|the jury": "judge", r"prosecutors?|lawyers?": "lawyer prosecutor", r"scientists?|experts?": "forensic scientist"}
POINT_SUBJ = re.compile(r"\b(?:a|an|the|one)\s+(witness|victim|teller|clerk|guard|neighbou?r|cashier|driver|passenger|officer|woman|man)\b[^.]{0,20}?\b(?:pointed|identified|accused|recogni[sz]ed|picked out)")
ACTIVE_Q = re.compile(r"\b(detectives?|police|officers?|agents?|investigators?|inspectors?|fbi|prosecutors?)\b[^.]{0,30}?\b(question\w*|interrogat\w*|interview\w*|grill\w*)\s+(?:the\s+|a\s+|an\s+)?(\w+)")


def _implied_figures(sb: dict, sc: dict, seg: str, casts: dict) -> list[dict]:
    """Personas que la frase implica aunque el storyboard no las sitúe en el plano.

    - Pasiva de interrogatorio/arresto («X was questioned»): un investigador genérico de la época y el interrogado
      como silueta (no se le pone rostro a quien solo aparece como interrogado).
    - Sujeto humano con una acción representable (pronombre o nombre del reparto + verbo): el protagonista.
    Nunca si el plano pide estar vacío."""
    if EMPTY.search(" ".join([seg, (sc.get("visual_prompt") or "").lower()])):
        return []
    r = SUBJ_ROLE.search(seg)
    if r and not POINT_SUBJ.search(seg) and not ACTIVE_Q.search(seg) and not PASSIVE_Q.search(seg):
        # el sujeto de la frase es un papel (investigadores, policía, prensa, juez…), no el protagonista
        word = r.group(1)
        desc = next(v for k, v in ROLE_DESC.items() if re.match(k, word))
        cid = "_" + desc.split()[0]
        casts.setdefault(cid, {"cast_id": cid, "representation": "generic_figure", "visual_description": desc})
        return [{"cast_id": cid, "start": [-0.3, 0.1]}]
    p = POINT_SUBJ.search(seg)
    if p:   # «un testigo / la víctima lo señaló»: quien señala es ese personaje; el señalado, el protagonista
        role = p.group(1)
        who = next((c for c in casts.values() if role in (str(c.get("cast_id", "")) + " " + str(c.get("visual_description", ""))).lower()
                    and not str(c.get("cast_id", "")).startswith("_")), None)
        if not who:
            casts.setdefault(f"_{role}", {"cast_id": f"_{role}", "representation": "generic_figure", "visual_description": role})
            who = casts[f"_{role}"]
        lead = _main_cast(sb)
        return [{"cast_id": who["cast_id"], "start": [-0.7, 0.1]}] + ([{"cast_id": lead["cast_id"], "start": [0.7, 0.15]}] if lead else [])
    m = ACTIVE_Q.search(seg)
    if m:   # «los detectives interrogaron a X»: investigador + X (del reparto si existe; si no, silueta)
        casts.setdefault("_investigator", {"cast_id": "_investigator", "representation": "generic_figure",
                                           "visual_description": "inspector questioning a witness"})
        who = next((c for c in casts.values() if m.group(3) in (str(c.get("cast_id", "")) + " " + str(c.get("visual_description", ""))).lower()
                    and not str(c.get("cast_id", "")).startswith("_")), None)
        if not who:
            casts.setdefault("_witness", {"cast_id": "_witness", "representation": "silhouette", "visual_description": "person being questioned"})
            who = casts["_witness"]
        return [{"cast_id": "_investigator", "start": [-0.7, 0.1]}, {"cast_id": who["cast_id"], "start": [0.7, 0.15]}]
    if PASSIVE_Q.search(seg):
        casts.setdefault("_investigator", {"cast_id": "_investigator", "representation": "generic_figure",
                                           "visual_description": "inspector questioning a witness"})
        casts.setdefault("_witness", {"cast_id": "_witness", "representation": "silhouette", "visual_description": "person being questioned"})
        return [{"cast_id": "_investigator", "start": [-0.7, 0.1]}, {"cast_id": "_witness", "start": [0.7, 0.15]}]
    subject = re.search(r"\b(he|she|they|his|her|the thief|the man|the woman)\b", seg)
    names = [str(c.get("cast_id", "")).replace("_", " ") for c in casts.values()]
    named = any(n and n.split()[0] in seg for n in names)
    if (subject or named) and choose_verb(seg) != "idle":
        main = _main_cast(sb)
        if main:
            return [{"cast_id": main["cast_id"], "start": [-0.3, 0.1]}]
    return []


# media altura (px, escala 1) de cada objeto tal como lo dibuja Prop (ActorActions.tsx), medida desde su centro hasta la base
OBJ_HALF = {"cash": 10, "papers": 51, "briefcase": 62, "bag": 62, "bundle": 82, "painting": 92}   # = OBJ_DIM (ActorActions.tsx) + 2 px


def _obj_half(a: dict) -> float:
    if a.get("kind") == "lib" and a.get("asset_h"):
        return float(a["asset_h"]) / 2
    if a.get("kind") == "painting" and a.get("portrait") == "gioconda":
        return 142.0
    return float(OBJ_HALF.get(a.get("kind") or "bundle", 60))


def _verb_sfx(typ: str, a: dict, dur: float) -> list[dict]:
    """Sonido ligado a la acción (mismo instante que el gesto)."""
    at = float(a.get("at", 0.2))
    if typ == "actor_offscreen_impact":
        return [{"sound":"soft_thud","at":round(at,3),"gain_db":-14,"av3":True}]
    if typ in ("actor_run", "actor_walk", "actor_door", "actor_write", "actor_work", "actor_stash", "actor_take",
               "actor_exchange", "actor_handshake", "actor_sit", "actor_phone", "actor_read",
               "actor_react", "actor_raise_hands", "actor_crouch") + VEHICLE_ACTIONS:
        return synced_audio.events_for_action(a, dur)
    if typ == "actor_run":
        return _steps(at, a.get("period", 0.62) / 2, dur, -13)
    if typ == "actor_door":
        return [{"sound": "door_creak", "at": round(at + 0.5, 2), "gain_db": -11, "av3": True}] + _steps(at + 1.5, 0.55, min(dur, at + 2.7), -16)
    if typ == "actor_examine":
        return synced_audio.events_for_action(a, dur)
    if typ == "insert_printout":
        return [{"sound": "paper_slide", "at": round(at, 2), "gain_db": -15, "av3": True},
                {"sound": "reveal_hit", "at": round(float(a.get("reveal", at + 1.2)), 2), "gain_db": -11, "av3": True}]
    if typ == "actor_look":
        return [{"sound": "tension_swell", "at": round(max(0.0, at - 0.6), 2), "gain_db": -14, "av3": True}]
    if typ == "actor_sit":
        return [{"sound": "door_creak", "at": round(at + 0.7, 2), "gain_db": -22, "av3": True}]
    if typ == "actor_window":
        return [{"sound": "low_hum", "at": 0.0, "gain_db": -22, "av3": True}]
    if typ == "actor_walk":
        return _steps(at, a.get("period", 1.05), dur, -15)
    return []


def choose_verb(seg: str, people: int = 1, has_obj: bool | None = None) -> str:
    """Acción principal: la del primer verbo con objeto/interacción; si no, comunicación; si no, movimiento; si no, reposo."""
    if V["work"].search(seg) and not V["take"].search(seg):
        return "work"
    if V["plan"].search(seg) and not (V["take"].search(seg) or V["stash"].search(seg)):
        return "talk" if people > 1 else "read"
    order = ["take", "stash", "write", "phone", "examine", "read", "point", "talk", "door", "window", "sit", "walk"]
    hits = {k: _first(V[k], seg) for k in order}
    obj = _kind(seg, OBJ) or (asset_library.prop_for(seg) if has_obj is None else has_obj)
    if V["walk"].search(seg) and V["carry"].search(seg) and obj and hits["walk"] < 10 ** 6:
        return "walk"                     # «lo envolvió y salió andando»: la acción visible es salir con el objeto
    for k in ("take", "stash"):
        if hits[k] < 10 ** 6 and (obj or k == "stash"):
            return k
    for k in ("write", "phone", "examine", "read", "point", "talk", "door", "window", "sit", "walk"):
        if hits[k] < 10 ** 6:
            return k
    return "idle"


def direct_scene(sb: dict, sc: dict, anim: dict, dur: float, words: list, lead: float = 0.12) -> dict | None:
    if sc.get("shot_type", "reconstruction_3d") != "reconstruction_3d":
        return None
    st = sc.get("staging") or {}
    setting = st.get("setting") or ""
    if setting == "insert":
        return None                         # plano de detalle de objetos: sin personas (escala imposible)
    casts = _cast_by_id(sb)
    figs = [f for f in (st.get("figures") or []) if f.get("cast_id") in casts]
    lib = setting.startswith("lib:")
    premium = setting in SET_ANCHORS or lib
    seg = _seg_text(sb, sc)
    # Research-approved actor choreography takes precedence over automatic
    # narrator grammar inference. An impersonal phrase ("They pitched a tent",
    # "Police searched...") previously replaced the storyboard's physically
    # placed actors with an empty inferred cast, so the requested walk vanished.
    visual_checked = st.get("visual_action") or {}
    req = sc.get("visual_requirements") or {}
    checked_claims = {c.get("claim_id") for c in (sb.get("claims") or [])
                      if isinstance(c, dict) and c.get("status") == "verified_fact"}
    visual_approved = bool(
        isinstance(visual_checked, dict) and visual_checked.get("source_checked") is True
        and visual_checked.get("type") in (req.get("actions") or [])
        and visual_checked.get("claim_id") in (req.get("evidence_claim_ids") or [])
        and visual_checked.get("claim_id") in checked_claims
    )
    from .fictional_simulation import action_approved
    visual_approved = visual_approved or action_approved(sb,sc)
    from . import kit3d
    kit_place=kit3d.enabled() and visual_approved and visual_checked.get("type")=="actor_place"
    authored = st.get("actor_action") or (visual_checked if visual_approved else None)
    locked_cast = bool(figs and isinstance(authored, dict)
                       and (authored.get("type") in ACTOR_ACTIONS or (kit_place and authored.get("type")=="actor_place")))
    if ((PASSIVE_Q.search(seg) or ACTIVE_Q.search(seg) or POINT_SUBJ.search(seg))
            and not EMPTY.search(seg) and not locked_cast):
        figs = _implied_figures(sb, sc, seg, casts)   # auto-cast only in non-authored shots
    if not figs:
        figs = _implied_figures(sb, sc, seg, casts)
        if not figs and not premium:
            return None                     # plano sin personas (paisaje, objeto, plano vacío intencionado)
    year = costume.year_of(sb)
    # Acciones AV3 con coreografía propia (cruzar, remar, forzar una rejilla…): se conservan y sus figuras pasan a
    # ser Actores con el vestuario del reparto, en vez de sustituirlas por una acción genérica.
    rig = [a for a in anim.get("actions", []) if a.get("type") in RIG_KEEP]
    if rig:
        pool = [casts[f["cast_id"]] for f in figs] or [c for c in sb.get("cast", []) if costume.role_of(sb, c) not in ("police", "detective")] or sb.get("cast", [])
        looks = [costume.look_for(sb, c) for c in pool] or None
        out = dict(anim)
        out["actions"] = [dict(a, looks=looks) if a.get("type") in RIG_KEEP else a for a in anim["actions"]]
        out["set_era"] = year
        return out
    # An explicitly researched ensemble has its own wide-shot blocking.
    # The authored cast is the limit, never a crowd invented by inference.
    # Two named walkers are also an ensemble. Previously the second actor
    # could be routed through the passive-secondary branch.
    pair_walk = (len(figs)==2 and visual_checked.get("type")=="actor_walk"
                 and all(isinstance(f.get("walk_to"),list) or f.get("path") for f in figs))
    if visual_approved and (3 <= len(figs) <= 4 or pair_walk) and len({f["cast_id"] for f in figs}) == len(figs):
        typ = visual_checked["type"]
        if typ in ("actor_walk", "actor_point", "actor_look"):
            from .prop_support import LAYERS
            target = next((i for i in (st.get("spec") or {}).get("items", [])
                           if i.get("type") == "hollow_tree"), None)
            if typ in ("actor_point", "actor_look") and target is None:
                return None
            if target:
                gy, ls = LAYERS[target["layer"]]
                ox, oy = float(target["x"]), (gy - 350 * ls * float(target.get("scale", 1))) / H
            def group_x(p):
                return min(.85, max(.15, (W/2 + float(p[0]) * 250) / W))
            actions, effects = [], []
            onset = _cue(words, re.compile(re.escape(str(visual_checked.get("trigger") or "")), re.I),
                         lead, dur, .15)
            # For short, illustrative two-person walks, use a common travel
            # vector so both silhouettes actually walk together. Preserve
            # direction and the relative spacing; do not alter exact routes.
            travel_override = None
            if pair_walk and (sc.get("evidence_basis") or {}).get("reconstruction_type")=="illustrative":
                starts=[group_x(f.get("start") or [0,0]) for f in figs]
                ends=[group_x(f.get("walk_to") or f["path"][-1]) for f in figs]
                deltas=[b-a for a,b in zip(starts,ends)]
                if deltas[0]*deltas[1]>0 and abs(deltas[0]-deltas[1])<.025:
                    sign=1 if deltas[0]>0 else -1
                    room=(.85-max(starts)) if sign>0 else (min(starts)-.15)
                    target=min(room,max(abs(deltas[0]),abs(deltas[1]),min(.17,max(.10,(dur-.5)*.075))))
                    if target>=max(abs(deltas[0]),abs(deltas[1])):
                        travel_override=sign*target
            for i, f in enumerate(figs):
                c = casts[f["cast_id"]]
                pos = f.get("start") or [0, 0]
                x = group_x(pos)
                a = {"type": "actor_idle", "at": 0., "x": x,
                     "y": GROUND/H + max(0., float(pos[1])) * 55/H,
                     "scale": .52, "look": costume.look_for(sb,c), "era": year,
                     "cast_id": f["cast_id"], "seed": i*13+5, "ensemble": True,
                     "why": "authored_ensemble"}
                if typ == "actor_walk":
                    path = f.get("walk_to") or ((f.get("path") or [None,None])[-1])
                    if not isinstance(path,list):
                        return None
                    x2 = x+travel_override if travel_override is not None else group_x(path)
                    distance = abs(x2-x)
                    if distance < .035:
                        return None
                    walk_time=max(.35,distance/.13)
                    at = min(max(.08, onset+i*.08), max(.08,dur-walk_time-.10))
                    a.update(type="actor_walk", at=round(at,3), x2=x2,
                             dur=round(min(dur-at-.08,walk_time),3),
                             scroll=True, amp=.62, period=.78, face=1 if x2>x else -1,
                             footstep_sound=_floor_sound(setting,st.get("spec")))
                    effects.extend(synced_audio.events_for_action(a,dur))
                else:
                    a.update(type="actor_point" if typ=="actor_point" and i==0 else "actor_look",
                             at=round(min(onset+i*.12,max(.10,dur-.9)),3),
                             ox=ox, oy=oy, face=1 if ox>=x else -1, turn=False, expr="focused")
                actions.append(a)
            out = dict(anim, actions=actions, camera=_cam(dur,1.,1.,.5,.55,dur*.4),
                       replace_figures=True, set_era=year, hide_items=[], pattern="actor_ensemble")
            out["sfx"] = sorted(effects,key=lambda e:e["at"])
            return out
    main = casts[figs[0]["cast_id"]] if figs else _main_cast(sb)
    if not main:
        return None
    figs = figs[:MAX_PEOPLE]
    forced = st.get("actor_action") or {}          # acción fijada por el guion (solo tipos verificados de ACTOR_ACTIONS)
    # A source-checked visual_action must also be an actual delivered 2D rig.
    # Resolve the already authored cast and its explicit walk_to, never invent
    # a path, a person or an action from the narration cue alone.
    if forced.get("type") in REACTION_ACTIONS + PAIR_ACTIONS + VEHICLE_ACTIONS and not (
            visual_approved and visual_checked.get("type") == forced.get("type")):
        forced = {}
    if kit_place and figs:
        trigger=str(visual_checked.get("trigger") or "")
        if re.search(r"\b(?:plac(?:ed|es|ing)|put|set|laid|returned|deposited)\b",trigger,re.I):
            at=_cue(words,re.compile(re.escape(trigger),re.I),lead,dur,.20)
            forced={"type":"actor_place","at":at,"dur":round(min(1.6,max(.9,dur-at)),3)}
    if not forced and visual_approved and figs:
        typ = visual_checked["type"]
        if typ in REACTION_ACTIONS + PAIR_ACTIONS + VEHICLE_ACTIONS:
            at = _cue(words, re.compile(re.escape(str(visual_checked.get("trigger") or "")), re.I),
                      lead, dur, .20)
            forced = {"type": typ, "at": at, "dur": round(min(COORDINATED_ACTION_SECONDS.get(typ, 1.2), max(.25, dur-at)), 3)}
        elif typ == "actor_write":
            forced = {"type": typ, "at": 0.20,
                      "dur": round(min(1.45, max(0.85, dur - 0.5)), 3)}
        elif typ == "actor_read":
            # The existing two-hand paper rig and its contact foley must also
            # be available in the source-checked AV3-off Stickman route.
            forced = {"type": typ, "at": 0.20, "kind": "papers",
                      "expr": "focused", "dur": round(min(2.0, max(.5, dur - .5)), 3)}
        elif typ == "actor_phone":
            forced = {"type": typ, "at": .20, "expr": "focused",
                      "dur": round(min(2.4, max(.6, dur - .5)), 3)}
        elif typ == "actor_examine":
            forced = {"type": typ, "at": .20, "kind": "papers",
                      "expr": "focused", "reveal": dur + 1,
                      "dur": round(min(2.0, max(.6, dur - .5)), 3)}
        elif typ == "actor_take":
            forced = {"type": typ, "at": .20, "kind": "papers",
                      "expr": "focused", "dur": round(min(2.5, max(1.0, dur - .5)), 3)}

        elif typ == "actor_walk" and isinstance(figs[0].get("walk_to"), list):
            start = _figure_place(figs[0])[0]
            destination = _figure_place({"start": figs[0]["walk_to"]})[0]
            distance = abs(destination - start)
            if distance >= 0.06:
                # The character walks at a perceptible ~0.12 screen-width/s
                # then naturally holds position, not in slow motion all shot.
                forced = {"type": typ, "at": 0.15, "x": start,
                          "x2": destination, "dur": round(
                              max(0.65, min(1.60, distance / 0.12)), 3),
                          "period": 0.78, "amp": 0.62, "scroll": True}
    if forced and forced.get("type") not in ACTOR_ACTIONS and not (kit_place and forced.get("type")=="actor_place"):
        forced = {}
    verb = ("forced" if forced else "talk" if (PASSIVE_Q.search(seg) or ACTIVE_Q.search(seg)) else choose_verb(seg, max(1, len(figs))))
    obj = _kind(seg, OBJ) or "bundle"
    libprop = asset_library.prop_for(seg) if obj == "bundle" else None
    if libprop:
        obj = "lib"
    # Two distinct, ordered actions are justified only when the narration
    # explicitly says an identifiable object was picked up and then carried
    # away. Short shots keep the original single-action direction.
    pickup_match, departure_match = V["take"].search(seg), V["walk"].search(seg)
    sequence_pickup_walk = (
        not forced and verb == "walk" and dur >= 6.2
        and obj in ("painting", "cash", "papers", "briefcase", "bag")
        and pickup_match is not None and departure_match is not None
        and pickup_match.start() < departure_match.start()
        and bool(V["carry"].search(seg))
    )
    if sequence_pickup_walk:
        verb = "take"
    portrait = "gioconda" if "mona lisa" in (seg + " " + str((sb.get("case") or {}).get("title", ""))).lower() else None
    look = costume.look_for(sb, main)
    seed = sum(map(ord, str(main.get("cast_id")))) % 17
    anchors = _anchors(sc)
    actions, sfx, hide = [], [], set()
    camera = list(anim.get("camera") or [])

    # posición del protagonista
    if premium:
        floor = (asset_library.background_info(setting[4:]) or {}).get("anchors", {}).get("floor", GROUND / H) if lib else SET_ANCHORS[setting]["floor"]
        mx, my, ms = 0.4, floor, 1.0
    else:
        mx, my, ms = _figure_place(figs[0])
        floor = my
    # Stable identity survives changes of camera and scenery. Seed and look
    # alone are insufficient: distinct cast IDs can hash to the same seed.
    base = {"look": look, "seed": seed, "cast_id": str(main.get("cast_id")), "why": verb}
    if libprop:   # el actor coge/lleva/guarda el objeto real de la biblioteca (SVG en assets/orynax)
        base.update(asset_file=libprop["file"], asset_w=libprop["w"], asset_h=libprop["h"], asset_id=libprop["asset_id"])

    if verb == "forced":
        a = {"at": 0.2, "x": mx, "y": floor, "scale": ms, "era": year, **base, **forced}
        # Authored actor walks with a destination + duration are a bounded
        # physical trajectory. Let ActorActions move x linearly over dur
        # instead of the old period-based speed, which could finish early
        # or arrive after the scene cut. synced_audio uses the same travel
        # distance so feet, SFX and follow-camera agree.
        if (a.get("type") == "actor_walk" and a.get("x2") is not None
                and a.get("dur") is not None and not a.get("exit")):
            a["scroll"] = True
        # Forced writing must resolve the same physical support as inferred
        # writing. Without ox/oy the renderer falls back to x=.3 and a floating
        # sheet, even when the recipe already has an authored desk.
        if a["type"] == "actor_write":
            surf = min((s for s in anchors["surface"] if s["type"] in ("desk", "table")),
                       key=lambda s: abs(s["x"] - a["x"]), default=None)
            if surf:
                a.update(ox=surf["x"], oy=surf["y"], y=surf["floor"], desk=False)
            elif a.get("ox") is None or a.get("oy") is None:
                a.update(ox=max(.36, min(.72, mx + .20)), y=floor, desk=True)
            # ActorActions renders the seated person 250*scale pixels left
            # of the desk. Use that actual position for guard and camera.
            a["x"] = round(float(a.get("ox", .3)) - 250 * float(a["scale"]) / W, 4)
        if a["type"] == "actor_phone":
            # For a period call use the same physical receiver/stand in the
            # actor rig rather than leaving a second untouched phone on the desk.
            # ActorPhone draws both hand contacts and the handset motion.
            phones = [it for it in (st.get("spec") or {}).get("items", []) if it.get("type") == "phone"]
            if phones:
                phone = phones[0]
                surface = min(anchors["surface"], key=lambda v: abs(v["x"]-phone["x"]), default=None)
                if surface is not None:
                    px = float(phone["x"])
                    direction = 1 if px >= .45 else -1
                    a.update(ox=px, oy=surface["y"], x=round(max(.20,min(.80,px-direction*.17)),4),
                             face=direction, y=surface["floor"])
                    hide.add("phone")
        if a["type"]=="actor_place":
            surface=min(anchors["surface"],key=lambda v:abs(v["x"]-mx),default=None)
            if surface is None or obj not in ("papers","briefcase"):return None
            a.update(kind=obj,ox=surface["x"],oy=surface["y"],y=surface["floor"])
        if a["type"] == "actor_take":
            # The existing pickup rig must start on the real authored support.
            surf = min(anchors["surface"], key=lambda s: abs(s["x"]-mx), default=None)
            if surf is None:
                return None
            a.update(src="surface", ox=surf["x"], oy=round(surf["y"]-_obj_half(a)/H,4),
                     y=surf["floor"], face=1 if surf["x"] >= mx else -1)
            for it in (st.get("spec") or {}).get("items", []):
                if it.get("type") in ("sealed_envelope", "papers", "ledger") and abs(it.get("x",0)-surf["x"]) < .08:
                    hide.add(it["type"])
        if a["type"] in PAIR_ACTIONS:
            if len(figs) != 2 or figs[0]["cast_id"] == figs[1]["cast_id"]:
                return None
            partner = casts[figs[1]["cast_id"]]
            px, _, _ = _figure_place(figs[1])
            side = 1 if px >= a["x"] else -1
            gap = min(.32, 315 * float(a["scale"]) / W)
            if a["type"] == "actor_meet":
                gap = min(.38, 360 * float(a["scale"]) / W)
            center = max(.18+gap/2, min(.82-gap/2, (float(a["x"])+px)/2))
            a.update(x=round(center-side*gap/2,4), x2=round(center+side*gap/2,4),
                     partner_look=costume.look_for(sb,partner), partner_cast_id=str(partner["cast_id"]),
                     kind="cash" if obj=="cash" else "papers", face=side)
        if a["type"] in VEHICLE_ACTIONS:
            from .prop_support import LAYERS
            vehicles = [it for it in (st.get("spec") or {}).get("items", [])
                        if it.get("type") in ("car_sedan","car_police","van")
                        and it.get("layer") in ("back","mid")]
            if len(vehicles) != 1:
                return None
            car = vehicles[0]
            gy, layer_scale = LAYERS[car["layer"]]
            vs = layer_scale * max(.5,min(1.8,float(car.get("scale") or 1)))
            cx = float(car.get("x",.5))
            if not .35 <= cx <= .65 or vs > 1.05:
                return None
            a.update(x=cx,y=gy/H,ox=cx,oy=gy/H,vehicle_scale=vs,
                     vehicle_color=car.get("color") or "#343a40",
                     vehicle_flip=bool(car.get("flip")),kind=car["type"],scale=min(ms,vs*.9),
                     footstep_sound=_floor_sound(setting, st.get("spec")))
            hide.add(car["type"])
        if a["type"] == "actor_sit":
            _bind_chair(a, st, hide)
        a["why"] = "storyboard:" + forced["type"]
        a["footstep_sound"] = _floor_sound(setting, st.get("spec"))
        actions.append(a)
        if st.get("actor_camera"):
            camera = st["actor_camera"]
        else:
            fx = a.get("ox", a["x"]) if forced["type"] in ("actor_door", "actor_window", "actor_look") else a["x"] + 0.05
            if a["type"] == "actor_write":
                # Keep the writer and the whole tabletop in the same shot.
                camera = _cam(dur, 1.04, 1.12, (a["x"] + a["ox"]) / 2,
                              a.get("oy", a["y"] - .13) - .10, dur * .4)
            else:
                camera = _cam(dur, 1.08, 1.3, (a["x"] + fx) / 2, a["y"] - 0.2, dur * 0.4)
        sfx += _verb_sfx(forced["type"], a, dur)
    elif verb in ("examine", "window", "sit", "door"):
        typ = {"examine": "actor_examine", "window": "actor_window", "sit": "actor_sit", "door": "actor_door"}[verb]
        at = _cue(words, V[verb], lead, dur, 0.4)
        a = {"type": typ, "at": at, "x": mx, "y": floor, "scale": ms, **base}
        if verb == "examine":
            a.update(kind="lib" if libprop else ("papers" if _kind(seg, OBJ) == "papers" else "printout"), reveal=round(min(dur - 0.6, at + 1.6), 2))
        elif verb == "window":
            win = next(iter(anchors.get("windows") or []), None)
            if win:        # la ventana del propio decorado: la acción no dibuja otra (antes salían dos, desplazadas)
                wx, wy, ww, wh = win
                a.update(ox=round(wx + ww / 2, 4), oy=round(wy + wh / 2, 4), ww=ww, wh=wh, frame=False,
                         x=round(max(0.14, wx + ww / 2 - (ww / 2 + 0.13)) if wx + ww / 2 > 0.5 else min(0.86, wx + ww / 2 + ww / 2 + 0.13), 4))
            else:
                a.update(ox=min(0.72, mx + 0.26), oy=0.42, x=min(0.72, mx + 0.26) - 0.22)
            a["kind"] = "street" if re.search(r"\b(street|road|car)\b", seg) else "sky"
        elif verb == "sit":
            a.update(kind="stand_up" if re.search(r"\b(stood up|got up|rose)\b", seg) else "sit_down")
            _bind_chair(a, st, hide)
        else:
            door = next(iter(anchors.get("doors") or []), None)
            if door:       # la puerta del propio decorado: se anima encima de ella, con su tamaño exacto
                dx, dy, dw, dh = door
                # Stand outside the doorway, choosing the roomier side.
                # The renderer now respects x/face rather than inventing its
                # own starting coordinate (which could be off-screen).
                center = dx + dw / 2
                use_right = dx - 0.15 < 0.14
                stance = dx + dw + 0.12 if use_right else dx - 0.12
                stance = max(0.14, min(0.86, stance))
                a.update(ox=round(center, 4), dw=dw, dh=dh,
                         y=round(dy + dh, 4), x=round(stance, 4),
                         face=-1 if use_right else 1)
            else:
                a.update(ox=min(0.7, mx + 0.25), face=1)
        actions.append(a)
        camera = _cam(dur, 1.08, 1.3, (a["x"] + a.get("ox", a["x"] + 0.1)) / 2, floor - 0.22, dur * 0.4)
        a["footstep_sound"] = _floor_sound(setting, st.get("spec"))
        sfx += _verb_sfx(typ, a, dur)
    elif verb == "take":
        at = min(_cue(words, V["take"], lead, dur, 0.4), 0.6)
        d = round(3.0 if sequence_pickup_walk else max(3.0, dur - at - 0.2), 2)
        a = {"type": "actor_take", "at": at, "dur": d, "kind": obj, "portrait": portrait, "y": floor, **base}
        if premium and setting == "gallery_interior":
            ox, oy = SET_ANCHORS[setting]["painting"]
            a.update(src="wall", ox=ox, oy=oy, scale=1.1, kind="painting")
        else:
            wall = next((w for w in anchors["wall"] if w["type"] in ITEM_OF.get(obj, ())), None)
            surf = next((s for s in anchors["surface"]), None)
            if wall and obj == "painting":
                a.update(src="wall", ox=wall["x"], oy=wall["y"], scale=ms)
                hide.add(wall["type"])
            elif surf:
                # el objeto se APOYA en el tablero por su base (antes: centro fijo 38 px arriba → los grandes se hundían)
                a.update(src="surface", ox=surf["x"], oy=round(surf["y"] - _obj_half(a) / H, 4), y=surf["floor"], scale=ms * 1.1)
                for tp in ITEM_OF.get(obj, ()):
                    hide.add(tp)
            else:                                        # sin anclaje: el objeto ya está en sus manos y sale con él
                a = {"type": "actor_walk", "at": 0.1, "x": mx - 0.25, "x2": mx + 0.25, "y": floor, "dur": round(dur, 2), "scale": ms,
                     "period": 1.1, "amp": 0.7, "carry": True, "kind": obj, "expr": "nervous", "glance": round(dur * 0.5, 2), **base}
        if a["type"] == "actor_take":
            a["face"] = 1 if a["ox"] >= mx else -1
            camera = _cam(dur, 1.08, 1.32, a["ox"] - 0.08 * a["face"], a["oy"] + 0.08, at + d * 0.32)
            sfx += synced_audio.events_for_action(a, dur)
            sfx += _steps(at, 0.8, dur, -16, end=at + d * 0.2, sound=_floor_sound(setting, st.get("spec")))
        else:
            sfx += _steps(0.1, 1.1, dur, -15, sound=_floor_sound(setting, st.get("spec")))
        actions.append(a)
        if sequence_pickup_walk and a["type"] == "actor_take":
            # Same cast, same physical prop, same scene; automatic handoff.
            walk_at = round(at + d + 0.08, 2)
            walk_time = max(0, dur - walk_at - 0.12)
            scale = float(a.get("scale", ms))
            face = int(a["face"])
            # The take actor stands beside the prop's HALF-WIDTH, not its
            # height. Match objDim() in ActorActions.tsx.
            widths = {"painting": 120, "cash": 32, "papers": 38,
                      "briefcase": 90, "bag": 80}
            half_width = 100 if a["kind"] == "painting" and a.get("portrait") == "gioconda" else widths.get(a["kind"], 60)
            pickup_x = float(a["ox"]) - face * (half_width + 65 + 70) * scale / W
            pickup_x = max(0.02, min(0.98, pickup_x))
            destination = max(0.14, min(0.86, pickup_x + face * 0.18))
            distance = abs(destination - pickup_x) * W
            if walk_time >= 1.5 and distance >= 75:
                period = max(0.85, min(1.35, STRIDE * scale * 0.65 * walk_time / distance))
                walk = {"type": "actor_walk", "at": walk_at,
                        "dur": round(walk_time, 2), "x": round(pickup_x, 4),
                        "x2": round(destination, 4), "y": a.get("y", floor),
                        "scale": scale, "period": round(period, 3), "amp": 0.65,
                        "carry": True, "kind": a["kind"], "portrait": a.get("portrait"),
                        "look": look, "seed": seed, "cast_id": str(main.get("cast_id")),
                        "face": face, "expr": "focused",
                        "handoff_from": len(actions) - 1, "why": "narrated_take_then_leave"}
                actions.append(walk)
                sfx += _steps(walk_at, period, dur, -16, sound=_floor_sound(setting, st.get("spec")))
    elif verb == "stash":
        cont = _kind(seg, CONTAINERS)
        d = round(max(3.4, dur - 0.3), 2)
        a = {"type": "actor_stash", "at": 0.2, "dur": d, "kind": obj, "portrait": portrait, "scale": ms, **base}
        cspec = next((c for c in anchors["container"] if (cont == "safe") == (c["type"] in ("safe", "vault_door"))), None)
        if premium and setting == "period_room":
            cx, cy = SET_ANCHORS[setting]["trunk"]
            a.update(container=cont or "trunk", cx=cx, cy=cy)
        elif cspec:
            a.update(container="safe" if cspec["type"] in ("safe", "vault_door") else "crate", cx=cspec["x"], cy=cspec["floor"])
            hide.add(cspec["type"])
        else:
            a.update(container=cont or ("trunk" if re.search(r"\b(room|home|apartment)\b", seg) else "crate"), cx=min(0.75, mx + 0.25), cy=floor)
        camera = _cam(dur, 1.1, 1.3, a["cx"] - 0.12, a["cy"] - 0.12, 0.2 + d * 0.3)
        sfx += synced_audio.events_for_action(a, dur)
        actions.append(a)
    elif verb == "write":
        a = {"type": "actor_write", "at": 0.25, "dur": round(dur - 0.2, 2), "scale": ms, **base}
        surf = next((s for s in anchors["surface"] if s["type"] in ("desk", "table")), None)
        if premium and setting == "period_room":
            dx, dy = SET_ANCHORS[setting]["desk"]
            a.update(ox=dx - 0.03, y=dy - 0.021)
        elif surf:
            a.update(ox=surf["x"], oy=surf["y"], y=surf["floor"])
        else:
            a.update(ox=min(0.7, mx + 0.22), y=floor, desk=True)
        camera = _cam(dur, 1.14, 1.4, a["ox"] + 0.02, (a.get("oy") or a["y"] - 0.13) - 0.06, dur * 0.4)
        sfx += synced_audio.events_for_action(a, dur)
        actions.append(a)
    elif verb == "work":
        surf = next((s_ for s_ in anchors["surface"]), None)
        pri = {"vent_grille": 0, "window": 1, "bars": 2}           # dónde se talla/abre algo: rejilla > ventana > barrotes
        wall = min((w for w in anchors["wall"] if w["type"] in pri), key=lambda w: pri[w["type"]], default=None)
        a = {"type": "actor_work", "at": _cue(words, V["work"], lead, dur, 0.3), "x": mx, "y": floor, "scale": ms, "dur": round(dur, 2),
             "kind": "sew" if re.search(r"\b(stitch\w*|sew\w*)\b", seg) else "dig" if re.search(r"\b(dug|digg\w*)\b", seg) else "carve", **base}
        if wall:
            a.update(ox=wall["x"], oy=wall["y"] + 0.04, face=1 if wall["x"] >= mx else -1)
        elif surf:
            a.update(ox=surf["x"], oy=surf["y"], face=1 if surf["x"] >= mx else -1)
        actions.append(a)
        camera = _cam(dur, 1.12, 1.32, a.get("ox", mx + 0.1), (a.get("oy") or floor - 0.15), dur * 0.35)
        sfx += synced_audio.events_for_action(a, dur)
    elif verb in ("phone", "read", "point", "talk", "idle"):
        typ = {"phone": "actor_phone", "read": "actor_read", "point": "actor_point", "talk": "actor_talk", "idle": "actor_idle"}[verb]
        at = 0.2 if verb in ("idle", "talk") else _cue(words, V[verb], lead, dur, 0.3)
        a = {"type": typ, "at": at, "x": mx, "y": floor, "scale": ms, "era": year, "expr": "nervous" if verb == "phone" else None, **base}
        a = {k: v for k, v in a.items() if v is not None}
        if verb in ("point", "talk") and len(figs) > 1:
            ox = _figure_place(figs[1])[0]
            a["face"] = 1 if ox >= mx else -1
        actions.append(a)
        sfx += _verb_sfx(typ, a, dur)
        camera = _cam(dur, 1.1, 1.28, mx if len(figs) < 2 else 0.5, floor - 0.2, dur * 0.4) if (not premium or lib) else camera
    else:   # walk
        run = bool(V["run"].search(seg))
        carry = bool(V["carry"].search(seg) and (_kind(seg, OBJ) or libprop))
        wrapped = bool(re.search(r"\b(wrapp\w*|conceal\w*|hid\w*|under (?:his|her)|covered)\b", seg))
        if setting == "service_corridor":
            a = {"type": "actor_walk", "at": 0.1, "x": 0.28, "x2": 0.52, "y": floor - 0.005, "dur": round(dur, 2), "scale": 1.05, "period": 1.05,
                 "scroll": True, "expr": "nervous" if carry else "focused", "glance": round(dur * 0.62, 2), **base}
            if carry:      # «salió llevando el cuadro»: el objeto de la frase se ve (antes se perdía en este decorado)
                a.update(carry=True, amp=0.62, kind="bundle" if wrapped else ("lib" if libprop else (_kind(seg, OBJ) or "bundle")), portrait=portrait)
            camera = [{"t": 0, "zoom": 1.22, "x": -40, "y": 60}, {"t": round(dur, 2), "zoom": 1.26, "x": 10, "y": 60, "ease": "inOut"}]
        else:
            path = (figs[0].get("path") or [None])[-1] if figs else None
            x0 = min(SAFE_X[1], max(SAFE_X[0], mx if figs else SAFE_X[0]))
            x2 = (W / 2 + float(path[0]) * 250) / W if path else (SAFE_X[1] if x0 < 0.5 else SAFE_X[0])
            x2 = min(SAFE_X[1], max(SAFE_X[0], x2))
            scale = ms if not premium else 0.98
            # cadencia ajustada al plano: recorre el trayecto en el tiempo disponible sin patinar ni salirse del encuadre
            travel = max(1.0, dur - 0.5)
            dist = max(80.0, abs(x2 - x0) * W)
            amp = 1.0 if run else 0.62 if carry or setting == "building_exit" else 0.8
            per = STRIDE * scale * amp * travel / dist
            if per > 1.4:                          # trayecto corto: pasos más cortos en vez de andar a cámara lenta
                per = 1.4
                amp = max(0.45, dist * per / (STRIDE * scale * travel))
            per = round(max(0.55 if run else 0.85, per), 3)
            a = {"type": "actor_run" if run and not carry else "actor_walk", "at": 0.1, "x": x0, "x2": x2, "y": floor, "dur": round(dur, 2), "scale": scale,
                 "period": 0.62 if run and not carry else per, "amp": round(amp, 3), "carry": carry, "kind": "bundle" if wrapped else ("lib" if libprop else (_kind(seg, OBJ) or "bundle")), "portrait": portrait, "expr": "nervous" if carry or run else "neutral",
                 "glance": round(dur * 0.45, 2) if carry else None, **base}
            a = {k: v for k, v in a.items() if v is not None}
            if a["type"] == "actor_run":
                # zancada de carrera ≈ 2·2·278·sin38°·escala → cruza el ancho del plano en ~1,3 s: entra por un lado en
                # la palabra que lo dice y sale por el otro (exit=True permite cruzar el borde del encuadre)
                left = mx < 0.5
                a.update(x=-0.12 if left else 1.12, x2=1.12 if left else -0.12, exit=True,
                         at=round(min(max(0.1, _cue(words, V["run"], lead, dur, 0.4)), max(0.1, dur - 1.6)), 2))
            if premium:
                camera = _cam(dur, 1.12, 1.24, 0.45, 0.66, dur * 0.5)
        a["footstep_sound"] = _floor_sound(setting, st.get("spec"))
        sfx += synced_audio.events_for_action(a, dur)
        actions.append(a)

    # personajes secundarios: actúan en reposo y miran al protagonista
    for f in ([] if actions and actions[0].get("type") in PAIR_ACTIONS + VEHICLE_ACTIONS else figs[1:MAX_PEOPLE]):
        c = casts[f["cast_id"]]
        x, y, s = _figure_place(f)
        if premium:        # mismo suelo y misma profundidad que el principal → misma escala (antes salía un 11 % menor)
            y, s = floor, ms
        # regla editorial: nada de conversaciones cara a cara. El segundo personaje hace algo propio (tomar notas,
        # esperar nervioso) mirando a otro lado; solo «señalar» le mira, porque la acción es identificarle.
        sec = {"type": "actor_read" if actions and actions[0].get("type") == "actor_examine" else "actor_idle", "at": 0, "x": x, "y": y, "scale": s, "look": costume.look_for(sb, c),
               "cast_id": str(c.get("cast_id")),
               "seed": sum(map(ord, str(c.get("cast_id")))) % 17, "why": "secondary"}
        if verb == "point":
            sec.update(face=1 if mx >= x else -1, expr="nervous")
        else:
            sec.update(face=1 if x < 0.5 else -1, expr="nervous" if verb == "talk" else "neutral")
            if verb == "talk":                                                   # habla hacia fuera; el otro, detrás, a lo suyo
                actions[0]["face"] = -1 if x > actions[0].get("x", mx) else 1
                sec["face"] = actions[0]["face"]
        if sec["type"] == "actor_read":
            sec.update(kind="papers", expr="focused", at=.35)
        actions.append(sec)

    # Research-approved Julia-style narration choreography: before any
    # physical/path/audio QA, bind the EXISTING gesture to the actual measured
    # spoken word. Then re-synthesize footsteps/pen contact sounds from that
    # identical updated trajectory. Never create a gesture from a cue alone.
    visual = st.get("visual_action") or {}
    if (isinstance(visual, dict) and (visual.get("source_checked") is True or action_approved(sb,sc))
            and isinstance(visual.get("trigger"), str) and words):
        wanted = re.findall(r"[a-z0-9]+", visual["trigger"].lower())
        observed = [re.sub(r"[^a-z0-9]", "", str(w).lower()) for _, w in words]
        match = next((i for i in range(len(observed) - len(wanted) + 1)
                      if observed[i:i+len(wanted)] == wanted), None)
        physical = [a for a in actions if a.get("type") == visual.get("type")]
        if match is not None and len(physical) == 1:
            gesture = physical[0]
            old = float(gesture.get("at") or 0.)
            onset = float(words[match][0]) + lead
            if 0 <= onset < dur - .90:
                updated_at = round(onset, 3)
                gesture["at"] = updated_at
                if "dur" in gesture:
                    natural = COORDINATED_ACTION_SECONDS.get(gesture["type"], float(gesture["dur"]))
                    gesture["dur"] = round(min(natural, dur - updated_at - .08), 3)
                # The generated foley belongs to this single authored actor,
                # not to a guessed atmosphere. Rebuild it from its UPDATED
                # motion rather than shifting SFX independently.
                sfx = _verb_sfx(gesture["type"], gesture, dur)
    out = dict(anim)
    out["actions"] = actions
    out["camera"] = camera or anim.get("camera") or []
    out["replace_figures"] = True
    out["set_era"] = year
    # solo se ocultan las piezas que dibuja el propio actor: las que ocultaba una acción AV3 sustituida (p. ej. la
    # rejilla de grate_open) vuelven a verse
    out["hide_items"] = sorted(hide)
    out["ambient"] = [x for x in out.get("ambient", []) if x not in ("flicker",)]
    out["sfx"] = [e for e in out.get("sfx", []) if e.get("av3") and e.get("sound") != "footstep_gravel"] + sorted(sfx, key=lambda e: e["at"])
    out["pattern"] = "actor"
    return out
