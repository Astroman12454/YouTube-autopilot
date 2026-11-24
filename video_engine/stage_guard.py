"""Guardián de escena: posiciones físicamente válidas para las personas de un plano, durante TODA la animación.

Se aplica justo antes del render (providers/render3d.build_props) a todo lo que dibuja personas, venga de donde venga
(Actor 2D, figuras AV3 `figure_walk`/`figures_cross`, figuras antiguas de Scene2D con x/z, director visual):
  1. Suelo: los pies siempre sobre la línea de suelo del decorado o un poco por delante (profundidad), nunca por encima
     (antes una `y` baja dibujaba a la persona caminando por la pared o el techo). Una caminata no cambia de altura.
  2. Zona transitable: x (inicio y destino) dentro del encuadre útil; no se sale atravesando las paredes laterales.
  3. Objetos sólidos de suelo (mesas, cajas, coches…): una caminata se detiene antes del objeto en vez de atravesarlo.
  4. Sin solapes: el recorrido completo de cada persona (de x a x2) no puede invadir el de otra. Si no hay sitio,
     la persona secundaria se aparta; si aun así no cabe, se quita del plano (mejor una persona bien que dos fundidas).
  5. Como mucho 2 personas por plano (MAX_PEOPLE); grupos `figures_cross` limitados a 2 y bien separados.
Devuelve notas legibles de cada corrección (van al manifiesto/log).
"""
from __future__ import annotations

GROUND = 1390 / 1920
X_MIN, X_MAX = 0.12, 0.88            # pies dentro del encuadre útil (paredes laterales)
DEPTH = 0.12                         # cuánto puede adelantarse una persona respecto a la línea de suelo
HALF_W = 0.085                       # medio ancho de una persona a escala 1 (≈ 92 px)
GAP = 0.05                           # aire mínimo entre dos personas (≈ 54 px)
MAX_PEOPLE = 2
PEOPLE = {"actor_idle", "actor_walk", "actor_talk", "actor_phone", "actor_point", "actor_read", "actor_take", "actor_stash",
          "actor_write", "actor_work", "actor_run", "actor_look", "actor_sit", "actor_door", "actor_window", "actor_examine",
          "actor_react", "actor_raise_hands", "actor_crouch", "actor_exchange", "actor_meet", "actor_handshake", "actor_enter_vehicle", "actor_exit_vehicle", "actor_contact_reaction", "actor_offscreen_impact", "figure_walk", "figures_cross"}
MOVING = {"actor_walk", "actor_run", "figure_walk", "figures_cross"}
SOLID = {"train_carriage", "city_bus", "luggage_trolley", "warehouse_rack", "hotel_luggage_cart", "hospital_bed", "privacy_screen", "filing_cabinet", "interview_table", "kitchen_sink", "waiting_seats", "table", "desk", "counter", "bookshelf", "cabinet", "crate", "boxes", "barrel", "safe", "car_sedan", "car_police", "van",
         "file_boxes", "vault_door", "bed", "sofa", "podium", "phone_booth", "tent", "boat",
         "bench", "chair", "armchair", "tv_crt", "shredder", "stretcher", "dummy_bed", "coat_rack",
         "wood_cabin", "period_shopfront", "early_public_call_box", "horse_cart", "gas_streetlamp", "church_pew", "cinema_seats", "diner_booth", "chess_table", "garage_workbench"}
# Normalized collision half-widths for floor-layer props; previously unlisted
# objects defaulted to 0.08 and narrow props like benches could be crossed.
SOLID_HALF = {"car_sedan": 0.2, "car_police": 0.2, "van": 0.22, "bed": 0.16, "sofa": 0.14,
              "table": 0.12, "desk": 0.12, "counter": 0.16, "bench": 0.16, "chair": 0.06,
              "armchair": 0.11, "tv_crt": 0.11, "shredder": 0.05, "stretcher": 0.17,
              "dummy_bed": 0.17, "coat_rack": 0.05, "wood_cabin": 0.31, "period_shopfront": 0.32, "early_public_call_box": 0.14, "horse_cart": 0.29,
              "gas_streetlamp": 0.045, "church_pew": 0.28, "cinema_seats": 0.25,
              "diner_booth": 0.27, "chess_table": 0.2, "garage_workbench": 0.27}


def floor_of(setting: str, set_anchors: dict | None = None) -> float:
    s = str(setting or "")
    if s.startswith("lib:"):
        from .asset_library import background_info
        return float(((background_info(s[4:]) or {}).get("anchors") or {}).get("floor", GROUND))
    if set_anchors and s in set_anchors:
        return float(set_anchors[s].get("floor", GROUND))
    return GROUND


def _half(a: dict) -> float:
    """Broad carried props extend beyond the torso and must not clip furniture.

    ActorActions positions the prop at local x=78, scaled 0.8. The safe
    symmetric radius covers either facing direction without guessing its side.
    """
    scale = float(a.get("scale") or 1.0)
    if a.get("type") in ("actor_enter_vehicle","actor_exit_vehicle"):
        return 405 * float(a.get("vehicle_scale") or .75) / 1080
    body = HALF_W * scale
    if a.get("type") != "actor_walk" or not a.get("carry"):
        return body
    half_width = {
        "painting": 120, "gioconda": 100, "briefcase": 90,
        "bag": 80, "bundle": 60, "cash": 32, "papers": 38,
    }.get(str(a.get("kind") or "bundle"), 60)
    if a.get("kind") == "painting" and a.get("portrait") == "gioconda":
        half_width = 100
    if a.get("kind") == "lib" and a.get("asset_w"):
        half_width = max(0.0, float(a["asset_w"]) / 2)
    prop_radius = (78 + 0.8 * half_width) / 1080 * scale
    return max(body, prop_radius)


def _span(a: dict) -> tuple[float, float]:
    """Franja horizontal que ocupa la persona a lo largo de toda la acción (recorrido incluido)."""
    x = float(a.get("x", 0.4))
    xs = [x]
    if a["type"] in (MOVING | {"actor_exchange", "actor_meet", "actor_handshake", "actor_contact_reaction"}) and a.get("x2") is not None:
        xs.append(float(a["x2"]))
    if a["type"] == "actor_door" and a.get("ox") is not None:       # da dos pasos hasta el umbral
        xs.append(float(a["ox"]))
    if a["type"] == "figures_cross":
        xs.append(x - float(a.get("gap", 0.2)) * (int(a.get("count", 3)) - 1))
    h = _half(a)
    return min(xs) - h, max(xs) + h


def _solids(spec: dict | None) -> list[tuple[float, float, str]]:
    out = []
    for it in ((spec or {}).get("items") or []):
        if isinstance(it, dict) and it.get("layer") in (None, "floor") and it.get("type") in SOLID and it.get("x") is not None:
            h = SOLID_HALF.get(it["type"], 0.08) * float(it.get("scale") or 1)
            out.append((float(it["x"]) - h, float(it["x"]) + h, it["type"]))
    return out


POINT_REACH = 0.33     # brazo extendido de actor_point (hombro+brazo+antebrazo+mano ≈ 245 px) + cabeza del otro + aire
DEPTH_SCALE = 1.6      # escala relativa por unidad de profundidad (y por debajo del suelo): igual que _figure_place
LOW_ACTIONS = {"actor_stash", "actor_work", "actor_sit"}     # la acción ocurre a ras de suelo: no puede quedar tapada


# Decorados compuestos (Composer.tsx): medio ancho en px a escala 1 de cada mueble sólido y suelo/escala de cada capa
COMPOSER_HALF = {"hollow_tree": 138, "train_carriage": 478, "city_bus": 448, "luggage_trolley": 150, "warehouse_rack": 176, "hotel_luggage_cart": 148, "hospital_bed": 249, "privacy_screen": 175, "filing_cabinet": 90, "interview_table": 205, "kitchen_sink": 194, "waiting_seats": 225, "table": 170, "desk": 200, "counter": 320, "rustic_table": 210, "garage_workbench": 300, "bed": 300, "sofa": 260, "bookshelf": 130, "cabinet": 110, "crate": 100,
                 "boxes": 140, "bench": 200, "phone_booth": 110, "early_public_call_box": 150, "door": 110, "armchair": 140, "chair": 60, "tv_crt": 120, "safe": 120,
                 "barrel": 70, "car_sedan": 384, "car_police": 384, "van": 404, "file_boxes": 100, "vault_door": 150, "podium": 90,
                 "tent": 200, "boat": 300, "chess_table": 220, "shredder": 50, "dummy_bed": 200, "stretcher": 180, "raincoat_raft": 200, "coat_rack": 40}
from .prop_support import LAYERS as COMPOSER_LAYER
CONTAINER_W = {"trunk": 320, "safe": 240, "crate": 280, "suitcase": 300}
OBJECT_BOUND = {"actor_enter_vehicle", "actor_exit_vehicle", "actor_exchange", "actor_meet", "actor_handshake", "actor_contact_reaction", "actor_take", "actor_write", "actor_stash", "actor_work", "actor_sit", "actor_door", "actor_window"}   # se colocan respecto a su objeto


def composer_solids(spec: dict | None) -> list[tuple[float, float, float, str]]:
    """(x0, x1, suelo, tipo) de los muebles sólidos de un decorado compuesto en capas «back» y «mid»."""
    out = []
    for it in ((spec or {}).get("items") or []):
        if not isinstance(it, dict) or it.get("type") not in COMPOSER_HALF or it.get("layer") not in ("back", "mid"):
            continue
        gy, ls = COMPOSER_LAYER[it["layer"]]
        half = COMPOSER_HALF[it["type"]] * ls * max(0.5, min(1.8, float(it.get("scale") or 1))) / 1080
        x = max(0.0, min(1.0, float(it.get("x", 0.5))))
        out.append((x - half, x + half, gy / 1920, it["type"]))
    return out


# muebles delanteros macizos de los decorados clásicos de Scene2D [x0, top, x1, bottom] (medidos de su dibujo)
CLASSIC_OCCLUDERS = {
    "shop_day": [[0.417, 0.615, 1.0, 0.745]], "pharmacy_1982": [[0.0, 0.661, 1.0, 0.849]],
    "gas_station_1934": [[0.333, 0.62, 1.0, 0.854]], "ticket_counter_1971": [[0.0, 0.625, 1.0, 0.859]],
    "courtroom": [[0.519, 0.651, 1.0, 0.807]], "newsroom": [[0.0, 0.677, 0.685, 0.854]],
    "police_station": [[0.0, 0.656, 0.574, 0.856]], "security_desk_night": [[0.0, 0.635, 1.0, 0.855]],
}


def occluders_of(setting: str) -> list[list[float]]:
    s = str(setting or "")
    if s in CLASSIC_OCCLUDERS:
        return [list(o) for o in CLASSIC_OCCLUDERS[s]]
    if not s.startswith("lib:"):
        return []
    from .asset_library import background_info
    return list(((background_info(s[4:]) or {}).get("anchors") or {}).get("occluders") or [])


def _clamp_x(a: dict, notes: list[str], sid: str) -> None:
    h = _half(a)
    lo, hi = X_MIN + h * 0.4, X_MAX - h * 0.4
    if a.get("exit") and a["type"] in MOVING:          # entra/sale del plano por un lateral (carrera): puede cruzar el borde
        lo, hi = -0.2, 1.2
    for k in ("x", "x2"):
        if a.get(k) is not None:
            v = float(a[k])
            if not lo <= v <= hi:
                a[k] = round(min(hi, max(lo, v)), 3)
                notes.append(f"{sid}: {a['type']} {k}={v:.2f} fuera de la zona transitable → {a[k]}")


def _stop_before_solids(a: dict, solids, notes: list[str], sid: str) -> None:
    """Detiene en el PRIMER obstáculo del trayecto, independiente del orden de los muebles."""
    if a["type"] not in MOVING or a.get("x2") is None:
        return
    start, target, h = float(a.get("x", 0.4)), float(a["x2"]), _half(a)
    blockers = []
    for lo, hi, typ in solids:
        if lo - h <= start <= hi + h:
            # Distinguish escaping an obstacle from moving INTO it.
            # The old blanket skip let actors standing just beside furniture
            # clip straight through the first piece before hitting the next.
            if lo <= start <= hi:
                # A malformed spawn inside a solid is not permission to walk
                # through the entire piece of furniture. A moving character
                # may be visibly inside the prop already, but a full crossing
                # must be cancelled rather than amplified into a long clip.
                if target > hi + h or target < lo - h:
                    blockers.append((start, typ))
                continue
            if start < lo and target > start:
                blockers.append((start, typ))  # already at collision boundary
            elif start > hi and target < start:
                blockers.append((start, typ))
            continue
        if target > start and start < lo - h and target + h > lo:
            blockers.append((lo - h - 0.005, typ))
        elif target < start and start > hi + h and target - h < hi:
            blockers.append((hi + h + 0.005, typ))
    if not blockers:
        return
    # Cerca del obstáculo puede no quedar recorrido útil; nunca forzar 0,02 a través del sólido.
    if target > start:
        stop, typ = min(blockers, key=lambda p: p[0])
        a["x2"] = round(max(start, stop), 3)
    else:
        stop, typ = max(blockers, key=lambda p: p[0])
        a["x2"] = round(min(start, stop), 3)
    notes.append(f"{sid}: {a['type']} se detiene antes de '{typ}' (no lo atraviesa)")

def _overlap(p: tuple[float, float], q: tuple[float, float]) -> bool:
    return p[0] < q[1] + GAP and q[0] < p[1] + GAP


def _actor_overlap(a: dict, b: dict) -> bool:
    # Authored ensemble walks share a stage and can use the same strip of
    # ground at DIFFERENT times. Compare simultaneous positions, not the
    # union of every position occupied during the shot. Linear authored
    # walks attain minimum separation at a phase boundary or a crossing.
    if not (a.get("ensemble") and b.get("ensemble")
            and a["type"] == b["type"] == "actor_walk"
            and a.get("scroll") and b.get("scroll")):
        return _overlap(_span(a), _span(b))
    def timing(v):
        start = float(v.get("at",0))
        return start, start + max(.01,float(v.get("dur",1)))
    def position(v,t):
        start,end=timing(v)
        k=max(0.,min(1.,(t-start)/(end-start)))
        return float(v["x"])+(float(v.get("x2",v["x"]))-float(v["x"]))*k
    bounds=sorted(set([0.,*timing(a),*timing(b)]))
    distances=[position(a,t)-position(b,t) for t in bounds]
    if any(x*y <= 0 for x,y in zip(distances,distances[1:])):
        return True
    return min(map(abs,distances)) < _half(a)+_half(b)+GAP


def _free_actor_span(a: dict, kept: list[dict], solids, csol, floor: float) -> bool:
    """Check the corrected placement against other people AND physical props."""
    span = _span(a)
    if any(_actor_overlap(a,k) for k in kept):
        return False
    obstacles = [(lo, hi) for lo, hi, _ in solids]
    obstacles += [(lo, hi) for lo, hi, depth, _ in csol
                  if float(a.get("y", floor)) < depth + .012]
    return all(span[1] <= lo or span[0] >= hi for lo, hi in obstacles)


def _repair_secondary(a: dict, kept: list[dict], solids, csol, floor: float) -> bool:
    """Keep secondary performers when there is a safe lane; never move a
    hand-bound action away from its physical target or reverse a walk."""
    if a["type"] in OBJECT_BOUND:
        return False
    original = float(a.get("x", .4))
    h = _half(a)
    lo, hi = X_MIN + h * .4, X_MAX - h * .4
    # A small rounding margin ensures that serializing coordinates cannot
    # put otherwise valid placements back inside the other actor's span.
    margin = GAP + .002
    bounds = [_span(k) for k in kept]
    if a["type"] in ("actor_walk", "actor_run") and a.get("x2") is not None:
        target = float(a["x2"])
        if not lo <= original <= hi:
            return False
        stop = target
        for left, right in bounds:
            if left - margin - h < original < right + margin + h:
                return False
            if target > original and original <= left - margin - h:
                stop = min(stop, left - margin - h)
            elif target < original and original >= right + margin + h:
                stop = max(stop, right + margin + h)
        # A meaningful shortened walk is preferable to losing a performer.
        if abs(stop - original) < .035:
            return False
        trial = dict(a, x2=round(stop, 3))
        if not _free_actor_span(trial, kept, solids, csol, floor):
            return False
        a.update(trial)
        return True
    if a["type"] in MOVING:
        return False
    # Search the full valid width, nearest first, rather than only trying
    # two positions beside the first conflicting person.
    candidates = [round(lo + (hi - lo) * i / 100, 4) for i in range(101)]
    for x in sorted(candidates, key=lambda v: abs(v - original)):
        trial = dict(a, x=x)
        if _free_actor_span(trial, kept, solids, csol, floor):
            a.update(trial)
            return True
    return False


def constrain(anim: dict | None, setting: str, spec: dict | None = None, sid: str = "", set_anchors: dict | None = None) -> tuple[dict | None, list[str]]:
    if not isinstance(anim, dict) or not anim.get("actions"):
        return anim, []
    notes: list[str] = []
    floor = floor_of(setting, set_anchors)
    solids = _solids(spec)
    csol = composer_solids(spec)
    acts = [dict(a, _source_index=i) for i,a in enumerate(anim["actions"])]
    if setting == "insert" and any(a.get("type") in PEOPLE for a in acts):
        # plano de detalle de objetos a gran escala: una persona entera delante tiene una escala imposible
        notes.append(f"{sid}: plano de detalle (insert) sin personas")
        acts = [a for a in acts if a.get("type") not in PEOPLE]
    people = [a for a in acts if a.get("type") in PEOPLE]
    # Authored ensemble only: preserve existing two-person rule elsewhere.
    ensemble = 2 < len({a.get("cast_id") for a in people if a.get("ensemble") and a.get("cast_id")}) <= 4
    people_limit = 4 if ensemble else MAX_PEOPLE
    for a in people:
        # 1) suelo: nunca por encima de la línea de suelo; poca profundidad hacia cámara; sin cambiar de altura al andar
        y = a.get("y")
        tol = 0.025 if a["type"] in ("actor_write", "actor_sit") else 0.005      # silla/escritorio: base algo por encima
        if y is None or not floor - tol <= float(y) <= floor + DEPTH:
            new = round(floor if y is None or float(y) < floor - tol else floor + DEPTH, 4)
            if y is not None:
                notes.append(f"{sid}: {a['type']} con los pies en y={float(y):.2f} (suelo {floor:.2f}) → {new}")
            a["y"] = new
        if a.get("y2") is not None and a["type"] in MOVING:
            a.pop("y2")
            notes.append(f"{sid}: {a['type']} cambiaba de altura al caminar → sigue el suelo")
        if a["type"] == "figures_cross":
            if int(a.get("count", 3)) > MAX_PEOPLE:
                notes.append(f"{sid}: figures_cross con {a.get('count', 3)} personas → {MAX_PEOPLE}")
                a["count"] = MAX_PEOPLE
            if float(a.get("gap", 0.2)) < 2 * _half(a) + GAP:
                a["gap"] = round(2 * _half(a) + GAP, 3)
        # Move the coordinated pair as a unit, preserving reach and spacing.
        if a["type"] in ("actor_exchange","actor_meet","actor_handshake","actor_contact_reaction") and a.get("x2") is not None:
            x1, x2 = float(a["x"]), float(a["x2"])
            mid, offset = (x1+x2)/2, (x2-x1)/2
            lo, hi = X_MIN+abs(offset)+_half(a)*.4, X_MAX-abs(offset)-_half(a)*.4
            candidates = [mid] + [lo+(hi-lo)*i/80 for i in range(81)] if lo <= mid <= hi else [lo+(hi-lo)*i/80 for i in range(81)]
            placed = False
            if lo <= hi:
                for center in sorted(candidates,key=lambda v:abs(v-mid)):
                    trial = dict(a,x=round(center-offset,4),x2=round(center+offset,4))
                    if _free_actor_span(trial, [], solids, csol, floor):
                        a.update(trial)
                        placed = True
                        break
            if not placed:
                # A coordinated encounter is the subject, not background
                # decoration. Try the free foreground lane in front of the
                # existing furniture before removing both people.
                original_y = float(a.get("y", floor))
                depths = sorted({round(max(original_y, depth + .015), 4)
                                 for _, _, depth, _ in csol
                                 if original_y < depth + .015 <= floor + DEPTH})
                for y in depths:
                    for center in sorted(candidates, key=lambda v: abs(v-mid)) if lo <= hi else []:
                        trial = dict(a, x=round(center-offset,4),
                                     x2=round(center+offset,4), y=y)
                        if _free_actor_span(trial, [], solids, csol, floor):
                            a.update(trial)
                            placed = True
                            notes.append(f"{sid}: {a['type']} placed in clear foreground lane")
                            break
                    if placed:
                        break
            if not placed:
                notes.append(f"{sid}: no free stage space for {a['type']}")
                a["_drop"] = True
        # 2) zona transitable y 3) objetos sólidos
        elif a["type"] not in ("actor_enter_vehicle","actor_exit_vehicle"):
            _clamp_x(a, notes, sid)
        _stop_before_solids(a, solids, notes, sid)
        # Composer furnishings have true width and depth. Moving actors may
        # pass IN FRONT of a piece, but must stop before objects at their depth
        # or closer to the camera. Nonmoving actors are handled by 2b below.
        if a["type"] in MOVING:
            actor_floor = float(a.get("y", floor))
            blocking_composer = [
                (x0, x1, typ) for x0, x1, furniture_floor, typ in csol
                if actor_floor < furniture_floor + 0.012
            ]
            _stop_before_solids(a, blocking_composer, notes, sid)
    # 2b) decorado compuesto: una persona encima de un mueble de su misma profundidad o de una más cercana se
    #     «mete» dentro del mueble (los muebles back/mid se dibujan antes que las personas) → se adelanta hasta quedar
    #     con los pies delante de la base del mueble, con la escala de esa profundidad
    for a in people:
        if not csol or a["type"] in OBJECT_BOUND or a["type"] in MOVING:
            continue
        lo, hi = _span(a)
        need = max((g_ + 0.012 for x0, x1, g_, _t in csol if x0 < hi and lo < x1 and g_ + 0.012 > float(a.get("y", floor))), default=None)
        if need is not None and need <= floor + DEPTH:
            dy = need - float(a.get("y", floor))
            a["y"] = round(need, 4)
            if a.get("scale") is not None:
                a["scale"] = round(float(a["scale"]) * (1 + DEPTH_SCALE * dy), 3)
            notes.append(f"{sid}: {a['type']} estaba dentro de un mueble del decorado → delante (y={a['y']})")
    # 2c) el contenedor de «guardar» no puede aparecer encima de otro mueble: hueco libre más cercano
    for a in people:
        if a["type"] != "actor_stash" or not csol:
            continue
        w = CONTAINER_W.get(a.get("container") or "trunk", 300) / 2 / 1080
        sc_ = float(a.get("scale") or 1)
        def free(c):
            return all(not (x0 < c + w and c - w < x1) for x0, x1, _g, _t in csol) and c - w - 150 * sc_ / 1080 > 0.1 and c + w < 0.92
        cx = float(a.get("cx", 0.6))
        if not free(cx):
            cands = [round(0.2 + i * 0.01, 2) for i in range(66)]
            ok = [c for c in cands if free(c)]
            if ok:
                a["cx"] = min(ok, key=lambda c: abs(c - cx))
                notes.append(f"{sid}: contenedor encima de un mueble en x={cx:.2f} → hueco libre x={a['cx']}")
            else:   # sin hueco: caja y persona se adelantan y quedan delante del mueble (con la escala de esa profundidad)
                need = max(g_ + 0.012 for x0, x1, g_, _t in csol if x0 < cx + w and cx - w < x1)
                if need <= floor + DEPTH and need > float(a.get("y", floor)):
                    dy = need - float(a.get("y", floor))
                    a["y"] = a["cy"] = round(need, 4)
                    a["scale"] = round(sc_ * (1 + DEPTH_SCALE * dy), 3)
                    notes.append(f"{sid}: contenedor encima de un mueble y sin hueco libre → delante del mueble (y={a['y']})")
    # 3b) primer término sólido (mostrador, sofá, cajas): una acción a ras de suelo detrás de él quedaría invisible →
    #     la persona pasa por delante del bloque (capa «front», dibujada después del primer término del decorado)
    for a in people:
        if a["type"] not in LOW_ACTIONS:
            continue
        cx = float(a.get("cx", a.get("x", 0.4)))
        hit = [o for o in occluders_of(setting) if o[0] - 0.05 <= cx <= o[2] + 0.05 and o[1] < float(a.get("y", floor)) - 0.02]
        if hit:   # un mueble puede ser varios bloques (tablero + cuerpo): cuenta el borde inferior del conjunto
            bottom = max(o[3] for o in hit)
            a["layer"] = "front"
            a["y"] = round(min(floor + DEPTH - 0.0001, max(floor, bottom + 0.01)), 4)
            if a["type"] == "actor_stash":
                a["cy"] = a["y"]
            notes.append(f"{sid}: {a['type']} quedaba tapado por el primer término (hasta y={bottom:.2f}) → delante")
    # 3c) misma profundidad → misma escala (proporciones coherentes entre personas)
    ref = next((a for a in people if a.get("scale") is not None), None)
    if ref is not None:
        k = float(ref["scale"]) / (1 + DEPTH_SCALE * (float(ref.get("y", floor)) - floor))
        for a in people:
            if a is ref or a["type"] == "figures_cross":
                continue
            want = round(k * (1 + DEPTH_SCALE * (float(a.get("y", floor)) - floor)), 3)
            if a.get("scale") is None or abs(float(a["scale"]) - want) / want > 0.04:
                notes.append(f"{sid}: {a['type']} escala {a.get('scale')} → {want} (misma profundidad que el otro personaje)")
                a["scale"] = want
    # 4) sin solapes y 5) máximo de personas
    def heads(a):
        return 2 if a["type"] in ("actor_exchange", "actor_meet", "actor_handshake", "actor_contact_reaction") else int(a.get("count", 1)) if a["type"] == "figures_cross" else 1
    kept: list[dict] = []
    for a in people:
        if a.get("_drop"):
            continue
        # Consecutive phases of a documented pickup/carry are one actor.
        previous = next((k for k in kept
                         if k.get("_source_index") == a.get("handoff_from")
                         and k["type"] == "actor_take"
                         and a["type"] == "actor_walk" and a.get("carry")
                         and k.get("cast_id") and k.get("cast_id") == a.get("cast_id")
                         and float(a.get("at",0)) >= float(k.get("at",0))+float(k.get("dur",4))-.02), None)
        active = [k for k in kept if k is not previous]
        if sum(heads(k) for k in active) + heads(a) > people_limit:
            notes.append(f"{sid}: {a['type']} quitado (más de {people_limit} personas en el plano)")
            a["_drop"] = True
            continue
        clash = [k for k in active if _actor_overlap(a,k)]
        if clash:
            old_x, old_x2 = a.get("x"), a.get("x2")
            if previous is None and _repair_secondary(a, active, solids, csol, floor):
                notes.append(f"{sid}: {a['type']} recolocado sin solape: {old_x}/{old_x2} → {a.get('x')}/{a.get('x2')}")
                if a["type"] not in MOVING:
                    towards = 1 if float(clash[0].get("x", .5)) > a["x"] else -1
                    if a["type"] == "actor_point" and a.get("ox") is None:
                        a["face"] = towards
                    else:
                        a["face"] = int(clash[0].get("face", 1))
                clash = [k for k in active if _actor_overlap(a,k)]
        if clash:
            notes.append(f"{sid}: {a['type']} quitado (su recorrido se cruza con otra persona)")
            a["_drop"] = True
            continue
        kept.append(a)
    # 6) distancia de interacción: quien señala no puede tocar al señalado con la mano
    pointer = next((a for a in kept if a["type"] == "actor_point"), None)
    other = next((a for a in kept if a is not pointer), None) if pointer else None
    if pointer and other and pointer.get("ox") is None:
        need = POINT_REACH * float(pointer.get("scale") or 1)
        px, ox_ = float(pointer.get("x", 0.4)), float(other.get("x", 0.6))
        if abs(ox_ - px) < need:
            side = 1 if ox_ >= px else -1
            lo, hi = X_MIN + _half(other) * 0.4, X_MAX - _half(other) * 0.4
            nx = px + side * need
            if lo <= nx <= hi and other["type"] not in MOVING:
                other["x"] = round(nx, 3)
            else:
                pointer["x"] = round(min(X_MAX - 0.05, max(X_MIN + 0.05, ox_ - side * need)), 3)
            pointer["face"] = 1 if float(other["x"]) > float(pointer["x"]) else -1
            notes.append(f"{sid}: actor_point a {abs(ox_ - px):.2f} del señalado (la mano le tocaba) → {need:.2f}")
    # Keep an object-directed pointing gesture aimed at its target after layout repairs.
    for a in kept:
        if a["type"] in ("actor_point", "actor_look") and a.get("ox") is not None:
            a["face"] = 1 if float(a["ox"]) >= float(a["x"]) else -1
    out = dict(anim)
    surviving = [a for a in acts if not a.get("_drop")]
    indices = {a["_source_index"]: i for i,a in enumerate(surviving)}
    for a in surviving:
        for field in ("handoff_from","follow_action"):
            if field in a:
                a[field] = indices.get(a[field], -1)
        a.pop("_source_index",None)
    out["actions"] = surviving
    if any(a.get("type") in PEOPLE for a in out["actions"]):
        out["replace_figures"] = True
    elif any(a.get("type") in PEOPLE for a in acts):
        # Never hide the authored cast when every articulated rig was removed.
        out["replace_figures"] = False
    return out, notes


def constrain_figures(figures: list[dict], sid: str = "") -> tuple[list[dict], list[str]]:
    """Figuras antiguas de Scene2D (x en unidades de 250 px desde el centro, z = profundidad de 55 px)."""
    notes, kept = [], []
    xmax = (X_MAX - 0.5) * 1080 / 250
    for f in figures:
        g = dict(f)
        for key, (lo, hi) in (("x", (-xmax, xmax)), ("z", (0.0, DEPTH * 1920 / 55))):
            if not lo <= float(g.get(key, 0)) <= hi:
                notes.append(f"{sid}: figura {g.get('id')} {key}={g.get(key)} fuera del suelo/encuadre → recortada")
                g[key] = min(hi, max(lo, float(g.get(key, 0))))
        if g.get("walk_to"):
            wx, wz = (list(g["walk_to"]) + [0, 0])[:2]
            g["walk_to"] = [min(xmax, max(-xmax, float(wx))), min(DEPTH * 1920 / 55, max(0.0, float(wz)))]
        if len(kept) >= MAX_PEOPLE:
            notes.append(f"{sid}: figura {g.get('id')} quitada (más de {MAX_PEOPLE} personas)")
            continue
        span = lambda q: sorted([float(q["x"]), float((q.get("walk_to") or [q["x"]])[0])])
        # 0,76 unidades ≈ 190 px: ancho de una figura + aire
        if any(span(g)[0] - 0.76 < span(k)[1] and span(k)[0] - 0.76 < span(g)[1] for k in kept):
            free = [c for c in (-1.6, 1.6, -0.9, 0.9, 0.0) if all(abs(c - float(k["x"])) >= 0.9 and not k.get("walk_to") for k in kept)]
            if free and not g.get("walk_to"):
                notes.append(f"{sid}: figura {g.get('id')} solapaba a otra → x={free[0]}")
                g["x"] = free[0]
            else:
                notes.append(f"{sid}: figura {g.get('id')} quitada (se superponía a otra)")
                continue
        kept.append(g)
    return kept, notes
