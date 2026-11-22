"""Catálogo visual del motor 2D y revisión previa al render.

`preflight(sb)` revisa cada escena antes de gastar cupo de voz o tiempo de render:
- escenario desconocido → el más parecido por palabras clave (o uno neutro), anotado;
- props que el motor no sabe dibujar → se quitan, anotado;
- tipos de plano sin datos (mapa sin puntos, línea temporal sin eventos…) → tarjeta de título, anotado;
- figuras con cast_id inexistente → se quitan, anotado;
- escenas vacías (inserto sin props) → aviso.
Nunca falla: devuelve el storyboard corregido y la lista de notas para el manifest.
"""
from __future__ import annotations

import copy

SETTINGS = {
    "shop_day", "interior_night", "street_night", "insert",
    "aircraft_cabin_1971", "runway_dusk", "sky_night", "ticket_counter_1971", "pharmacy_1982",
    "nursery_exterior_1932", "gas_station_1934", "riverbank_1980", "investigation_office_1980",
    "courtroom", "car_night", "house_interior", "prison_corridor", "newsroom", "police_station",
    "museum_gallery_night", "security_desk_night", "generated",
    # decorados detallados para el Actor 2D (render3d/src/Sets2D.tsx; los elige actor_director.py)
    "gallery_interior", "service_corridor", "building_exit", "period_room",
}
INSERT_PROPS = {"folded_suit", "telephone", "medicine_bottle", "sealed_bottle", "cash_stack", "blank_note",
                "parachutes", "newspaper", "handcuffs", "gavel", "fingerprint_card"}
SETTING_PROPS = {"ladder", "police_car", "cash_stack", "empty_frames"}
BOARD_SHOTS = {"evidence_board", "title_card", "document", "calendar", "map", "timeline"}
SCENE_SHOTS = {"reconstruction_3d"}

# palabra clave → escenario (se prueba en orden; el primero que aparezca en el nombre pedido gana)
ALIASES = [
    ("security", "security_desk_night"), ("guard", "security_desk_night"),
    ("gas", "gas_station_1934"), ("fuel", "gas_station_1934"),
    ("court", "courtroom"), ("trial", "courtroom"), ("judge", "courtroom"),
    ("prison", "prison_corridor"), ("jail", "prison_corridor"), ("cell", "prison_corridor"), ("penitent", "prison_corridor"),
    ("police", "police_station"), ("precinct", "police_station"), ("sheriff", "police_station"), ("station", "police_station"),
    ("news", "newsroom"), ("press", "newsroom"), ("paper", "newsroom"),
    ("car", "car_night"), ("vehicle", "car_night"), ("parking", "car_night"), ("highway", "car_night"), ("road", "car_night"),
    ("cabin", "aircraft_cabin_1971"), ("plane", "aircraft_cabin_1971"), ("aircraft", "aircraft_cabin_1971"), ("flight", "aircraft_cabin_1971"),
    ("runway", "runway_dusk"), ("airfield", "runway_dusk"), ("tarmac", "runway_dusk"),
    ("airport", "ticket_counter_1971"), ("terminal", "ticket_counter_1971"), ("counter", "ticket_counter_1971"),
    ("sky", "sky_night"), ("parachut", "sky_night"),
    ("pharma", "pharmacy_1982"), ("drug", "pharmacy_1982"), ("store", "shop_day"), ("shop", "shop_day"), ("market", "shop_day"),
    ("river", "riverbank_1980"), ("lake", "riverbank_1980"), ("beach", "riverbank_1980"), ("shore", "riverbank_1980"),
    ("forest", "riverbank_1980"), ("woods", "riverbank_1980"), ("field", "riverbank_1980"),
    ("nursery", "nursery_exterior_1932"), ("exterior", "nursery_exterior_1932"), ("window", "nursery_exterior_1932"),
    ("house", "house_interior"), ("home", "house_interior"), ("living", "house_interior"), ("apartment", "house_interior"),
    ("kitchen", "house_interior"), ("bedroom", "house_interior"), ("hotel", "house_interior"), ("motel", "house_interior"),
    ("office", "investigation_office_1980"), ("bureau", "investigation_office_1980"), ("fbi", "investigation_office_1980"),
    ("lab", "investigation_office_1980"), ("interrog", "police_station"),
    ("street", "street_night"), ("alley", "street_night"), ("city", "street_night"), ("town", "street_night"),
    ("bank", "shop_day"), ("museum", "museum_gallery_night"), ("gallery", "museum_gallery_night"),
    ("guard", "security_desk_night"), ("security", "security_desk_night"), ("cctv", "security_desk_night"),
]
NEUTRAL = "interior_night"


def nearest_setting(name: str) -> str:
    n = (name or "").lower()
    if n in SETTINGS:
        return n
    if n.startswith("lib:"):                      # fondo por capas de la biblioteca ORYNAX (assets/orynax)
        from .asset_library import background_info
        if background_info(n[4:]):
            return n
    for key, target in ALIASES:
        if key in n:
            return target
    return NEUTRAL


def preflight(sb: dict) -> tuple[dict, list[str], list[str]]:
    """Devuelve (storyboard_corregido, notas, avisos)."""
    sb = copy.deepcopy(sb)
    notes: list[str] = []
    warns: list[str] = []
    cast_ids = {c.get("cast_id") for c in sb.get("cast", [])}
    for sc in sb.get("scenes", []):
        sid = sc.get("scene_id", "?")
        shot = sc.get("shot_type", "reconstruction_3d")
        if shot not in BOARD_SHOTS | SCENE_SHOTS:
            notes.append(f"{sid}: tipo de plano '{shot}' no soportado → reconstrucción")
            sc["shot_type"] = shot = "reconstruction_3d"
        if shot in BOARD_SHOTS:
            b = sc.get("board") or {}
            empty = (
                (shot == "map" and len(b.get("points") or []) < 1)
                or (shot == "timeline" and len(b.get("events") or []) < 1)
                or (shot == "document" and len(b.get("lines") or []) < 1)
                or (shot == "evidence_board" and len(b.get("items") or []) < 1)
                or (shot == "calendar" and not b.get("date"))
            )
            if empty and sc.get("narrative_evidence") is not None:
                # v2 stores its verified facts under narrative_evidence;
                # do not convert valid motion scenes to an empty reconstruction.
                continue
            if empty:
                # Antes se sustituía por una tarjeta de título negra ("CASE FILE 04"): era la causa principal de
                # los fotogramas vacíos de la auditoría del 19/11. Ahora el plano pasa a una reconstrucción
                # ilustrada (el director visual la compone a partir de la frase) y se marca como bloqueante
                # para que el guion se corrija: un plano informativo sin datos nunca llega a publicarse.
                notes.append(f"{sid}: '{shot}' sin datos → reconstrucción ilustrada (BLOQUEANTE: completar board)")
                warns.append(f"BLOCKING {sid}: plano '{shot}' sin datos en board")
                sc["shot_type"] = shot = "reconstruction_3d"
                sc.pop("board", None)
                st = sc.setdefault("staging", {})
                st.setdefault("setting", nearest_setting((sc.get("environment") or {}).get("location", "")))
            else:
                continue
        if shot in BOARD_SHOTS:
            continue
        st = sc.setdefault("staging", {})
        if not st.get("setting"):
            # Earlier, unset staging.setting silently became interior_night
            # inside render3d.build_props(), ignoring the author's contextual
            # environment. This created the identical dark office across
            # farmhouse, rural yard and barn scenes in a real 25s MP4.
            # Ground only the illustrative setting (never a historical action
            # or forensic prop) in the storyboard's explicit location.
            location = str((sc.get("environment") or {}).get("location") or "").lower()
            recipe = None
            if "barn" in location or "hayloft" in location:
                recipe = "barn_loft"
            elif "farmhouse" in location and not any(
                    w in location for w in ("inside", "interior", "room")):
                recipe = "rural_farmhouse"
            elif any(w in location for w in ("rural yard", "farm yard", "farmyard")):
                recipe = "country_yard"
            if recipe:
                from .murder_case_sets import recipe_spec
                st.update({"setting": "generated", "spec": recipe_spec(recipe),
                           "recipe_id": recipe, "spec_locked": True})
                notes.append(f"{sid}: contexto visual genérico '{recipe}' derivado de "
                             "environment.location (ilustrativo; no evidencia original)")
            else:
                # Retain the old scene-catalog mapping for recognized cases,
                # but never ignore an authored environment on an unset stage.
                st["setting"] = nearest_setting(location)
                notes.append(f"{sid}: staging.setting ausente; se usa "
                             f"environment.location -> {st['setting']}")
        if st.get("setting") == "generated" and not st.get("spec") and st.get("recipe_id"):
            from .murder_case_sets import RECIPE_SPECS, recipe_spec
            recipe = st["recipe_id"]
            if isinstance(recipe, str) and recipe in RECIPE_SPECS:
                st["spec"] = recipe_spec(recipe)
                st["spec_locked"] = True
                notes.append(f"{sid}: rendered sourced-agnostic illustrative set from recipe '{recipe}'")
            else:
                warns.append(f"BLOCKING {sid}: unknown authored 2D recipe '{recipe}'")
        if st.get("setting") == "generated" and not st.get("spec"):
            st["setting"] = st.get("base_setting") or NEUTRAL
            notes.append(f"{sid}: escena generada sin descripción → escenario base")
        asked = st.get("setting", NEUTRAL)
        got = nearest_setting(asked)
        if got != asked:
            notes.append(f"{sid}: escenario '{asked}' no existe → '{got}'")
            st["setting"] = got
        props = st.get("props") or []
        allowed = INSERT_PROPS if got == "insert" else (INSERT_PROPS | SETTING_PROPS if got == "generated" else SETTING_PROPS)
        bad = [p for p in props if p not in allowed]
        if bad:
            notes.append(f"{sid}: props no disponibles en '{got}' quitados: {', '.join(bad)}")
            st["props"] = [p for p in props if p in allowed]
        figs = st.get("figures") or []
        unknown = [f.get("cast_id") for f in figs if f.get("cast_id") not in cast_ids]
        if unknown:
            notes.append(f"{sid}: figuras sin ficha en cast quitadas: {', '.join(map(str, unknown))}")
            st["figures"] = [f for f in figs if f.get("cast_id") in cast_ids]
        if got == "insert" and not st.get("props"):
            warns.append(f"{sid}: inserto sin objetos (plano vacío)")
    # gancho: el primer plano entra con más fuerza
    if sb.get("scenes"):
        sb["scenes"][0]["_hook"] = True
        # titular de gancho: style.hook_text, o el título del caso; "" lo desactiva
        ht = (sb.get("style") or {}).get("hook_text")
        if ht is None:
            ht = (sb.get("case") or {}).get("title")
        if ht and sb["scenes"][0].get("shot_type") != "title_card":
            sb["scenes"][0]["_hook_text"] = ht
    # The staging camera belongs to the author/visual director. Previously
    # a blind round-robin replaced repeated intentional views with pans and
    # close-ups, sometimes cropping the only important object. Semantic
    # variation is handled by animation_director.select_camera_pattern.
    return sb, notes, warns
