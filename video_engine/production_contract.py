"""Source-aware ORYNAX visual preproduction. Run BEFORE TTS, AI and Remotion.

The production brief must make the physical visual assets executable, not merely
describe them. Generic context art can be assembled from existing recipes, but
suspects, evidence, violence and factual actions are NEVER invented to plug gaps.

A production packet consists of sources/claims + each scene's visual_requirements:
  recipe, props, cast_ids, actions, sound_cues, approved_items, evidence_claim_ids.
Only researched and cited intent may add material to a shot. The post-render
visual/audio review and owner's release approval remain separate requirements.
"""
from __future__ import annotations

import argparse
from copy import deepcopy
import json
from pathlib import Path
import re

# Unambiguous *place* vocabulary, never infer proof, a suspect or a physical
# action from these keywords. Specific phrases precede general ones.
LOCATION_RECIPES = [
    (r"\b(railway platform|train platform|station platform)\b", "railway_platform"),
    (r"\b(bus stop|bus station)\b", "bus_stop"),
    (r"\b(parking lot|car park|parking area)\b", "parking_area"),
    (r"\b(warehouse interior|inside the warehouse)\b", "warehouse_interior"),
    (r"\b(hotel lobby|hotel reception)\b", "hotel_lobby"),
    (r"\b(hotel room|motel room)\b", "hotel_room"),
    (r"\b(hospital waiting room|clinic waiting room)\b", "hospital_waiting_room"),
    (r"\b(hospital room|hospital ward|patient room)\b", "hospital_room"),
    (r"\b(interview room|interrogation room)\b", "interview_room"),
    (r"\b(records office|filing room)\b", "records_office"),
    (r"\b(clinical lab|medical laboratory)\b", "clinical_lab"),
    (r"\b(kitchen|domestic kitchen)\b", "domestic_kitchen"),
    (r"\b(lake|lakeside|lakefront|campsite|campground|camping|tent|shoreline)\b", "lake_campsite"),
    (r"\b(forest|woods|woodland|pine forest|wooded path)\b", "forest_path"),
    (r"\b(barn|hayloft)\b", "barn_loft"),
    (r"\b(farmhouse|farm house)\b", "rural_farmhouse"),
    (r"\b(farmyard|farm yard|country yard)\b", "country_yard"),
    (r"\b(road at night|night road|rural road)\b", "night_road"),
    (r"\b(country road)\b", "country_road"),
    (r"\b(wood cabin|cabin exterior)\b", "cabin_exterior"),
    (r"\b(cabin interior|inside the cabin)\b", "cabin_interior"),
    (r"\b(chess club)\b", "chess_club"),
    (r"\b(phone desk|telephone desk)\b", "telephone_desk"),
    (r"\b(police archive|records archive|investigation archive)\b", "police_archive"),
    (r"\b(forensic lab|crime lab)\b", "forensic_lab"),
    (r"\b(courtroom|trial court)\b", "courtroom"),
    (r"\b(cinema|movie theater)\b", "cinema_interior"),
    (r"\b(diner|restaurant booth)\b", "diner_interior"),
    (r"\b(garage interior)\b", "garage_interior"),
    (r"\b(rail yard|railway yard)\b", "rail_yard"),
    (r"\b(victorian street|gaslit street)\b", "gaslit_street"),
    (r"\b(urban street|historic street)\b", "historic_street"),
    (r"\b(map room|map office)\b", "map_room"),
    (r"\b(suburban home|living room)\b", "suburban_home"),
    (r"\b(bedroom|bed chamber)\b", "period_bedroom"),
]
GENERIC_SET = {"", "interior_night", "street_night", "insert", "generated"}
SAFE_CONTEXT = {
    "tree", "pine", "bush", "rock", "fence", "farmhouse", "wood_cabin",
    "tent", "boat", "bench", "chair", "crate", "barrel", "gas_streetlamp",
    "streetlamp", "shutter_window", "window", "hay_bale",
}
# A stylized red stain is a real supported prop, but not an unsourced
# decorative default: it may only be explicitly authored and linked to proof.
RISKY = {"weapon", "gun", "knife", "body", "blood", "stylized_red_stain", "victim", "suspect", "fingerprint"}


def _issue(code, sid, detail, fix, *, blocking=True):
    return {"code": code, "scene_id": sid, "detail": detail,
            "fix": fix, "blocking": blocking}


def _recipe_for(location: str) -> str | None:
    value = (location or "").lower()
    for pattern, recipe in LOCATION_RECIPES:
        if re.search(pattern, value):
            return recipe
    return None


def _verified(sb: dict) -> set[str]:
    available = {x.get("source_id") for x in sb.get("sources", [])
                 if isinstance(x, dict) and str(x.get("url") or "").startswith("https://")}
    return {c.get("claim_id") for c in sb.get("claims", [])
            if isinstance(c, dict)
            and c.get("status") == "verified_fact"
            and available.intersection(c.get("source_ids") or [])}


def prepare(sb: dict, *, strict: bool | None = None) -> tuple[dict, dict]:
    """Enrich *safe, explicitly specified* scenery and verify a full production
    contract. Never spend API credits or silently replace an unsupported set.
    """
    from .murder_case_sets import RECIPE_SPECS, recipe_spec
    from .scene_catalog import BOARD_SHOTS, SETTINGS
    from .scene_director import FLOOR_TYPES, TOP_TYPES, WALL_TYPES
    from .actor_director import ACTOR_ACTIONS, REACTION_ACTIONS, PAIR_ACTIONS, VEHICLE_ACTIONS
    from .animation_director import WORLD_ACTIONS, SCREEN_ACTIONS, ACTION_SOUND
    from .physical_layout import audit_scene
    from .light_consistency import audit as audit_light

    output = deepcopy(sb)
    if strict is None:
        strict = bool((output.get("provenance") or {}).get("asset_preflight_required"))
    actors = {p.get("cast_id") for p in output.get("cast", [])
              if isinstance(p, dict) and p.get("cast_id")}
    from .fictional_simulation import enabled as fiction_enabled, action_approved
    fiction = fiction_enabled(output)
    verified = _verified(output)
    catalog = set(FLOOR_TYPES) | set(TOP_TYPES) | set(WALL_TYPES)
    # The Python catalog is a promise, not proof that Composer actually draws
    # an item. Check the real TSX renderer, which is present in the repository.
    composer = Path(__file__).resolve().parent / "render3d" / "src" / "Composer.tsx"
    renderer_keys: set[str] = set()
    if strict:
        if composer.is_file():
            renderer_keys = set(re.findall(
                r"^\s*([a-z][a-z0-9_]*):\s*\(", composer.read_text(encoding="utf-8"), re.M))
        else:
            renderer_keys = set()
    from . import kit3d
    native = kit3d.enabled()
    actions = set(ACTOR_ACTIONS) | set(WORLD_ACTIONS) | set(SCREEN_ACTIONS)
    if native:actions.add("actor_place")
    findings = []
    scenes = []

    for sc in output.get("scenes", []):
        sid = sc.get("scene_id", "?")
        shot = sc.get("shot_type", "reconstruction_3d")
        req = sc.get("visual_requirements")
        st = sc.setdefault("staging", {}) if shot not in BOARD_SHOTS else (sc.get("staging") or {})
        relevant = [seg for seg in (output.get("narration") or {}).get("segments", [])
                    if seg.get("scene_id") == sid]
        said = " ".join(seg.get("text", "") for seg in relevant).lower()
        scene_claims = set((sc.get("evidence_basis") or {}).get("claim_ids") or [])
        if not scene_claims:
            scene_claims = {cid for seg in relevant for cid in seg.get("claim_ids", [])}
        missing_claims = scene_claims - verified
        if strict and not fiction and not scene_claims:
            findings.append(_issue("ASSET_SOURCE", sid, "Escena sin afirmación identificable.",
                                   "Atribuir el plano a claim_ids contrastados."))
        if missing_claims:
            findings.append(_issue("ASSET_SOURCE", sid, "Afirmaciones no verificadas: " + ", ".join(sorted(missing_claims)),
                                   "Comprobar fuentes; no representar como hechos.", blocking=strict))
        if strict and not isinstance(req, dict):
            findings.append(_issue("ASSET_BRIEF", sid, "Falta inventario visual por escena.",
                                   "Investigar lugar, personajes, objetos y acciones; rellenar visual_requirements."))
        req = req if isinstance(req, dict) else {}
        if strict and req and any(k not in req for k in ("props", "cast_ids", "actions", "sound_cues")):
            findings.append(_issue("ASSET_BRIEF", sid,
                                   "Inventario parcial: faltan categorías de materiales, sujetos, acciones o audio.",
                                   "Declarar props, cast_ids, actions y sound_cues, aunque alguna lista sea vacía."))
        if strict and not req:
            findings.append(_issue("ASSET_BRIEF", sid, "Inventario visual vacío.",
                                   "Indicar como mínimo decorado, props, sujetos, acciones y sonidos previstos."))
        brief_claims = set(req.get("evidence_claim_ids") or [])
        if strict and not fiction and not brief_claims:
            findings.append(_issue("ASSET_SOURCE", sid,
                                   "Faltan claim_ids del desglose visual.",
                                   "Vincular los elementos de la escena con hechos investigados."))
        if brief_claims - (scene_claims & verified):
            findings.append(_issue("ASSET_SOURCE", sid,
                                   "El plan visual utiliza hechos no atribuidos o no verificados: " +
                                   ", ".join(sorted(brief_claims - (scene_claims & verified))),
                                   "Comprobar el hecho y conectarlo con esta frase."))
        if shot in BOARD_SHOTS:
            # Story cards have an independent sound pipeline from physical
            # animated scenes. Their required SFX MUST exist in the actual
            # evidence/legacy event generator, not just in sound_design.EVENTS.
            # Earlier we skipped ALL audio requirements for board shots.
            board_sound_cues = req.get("sound_cues") or []
            if board_sound_cues:
                from .evidence_narrative_design import compile_render_payload
                from .evidence_motion import cues as narrative_sfx_cues
                board = sc.get("board") or {}
                if sc.get("narrative_evidence") is not None:
                    payload = compile_render_payload(output, sc)
                    if not payload.get("render_ready"):
                        findings.append(_issue(
                            "ASSET_EVIDENCE_AUDIO", sid,
                            "No se puede verificar sonido: módulo documental no renderizable.",
                            "Corregir el módulo de pruebas y sus fuentes antes del inicio."))
                        available_board_sfx = set()
                    else:
                        synthetic_scene = {
                            "shot_type": shot,
                            "board": {**board, "evidence_family": "narrative_v2",
                                      "narrative_v2": payload},
                        }
                        available_board_sfx = {
                            ev.get("sound") for ev in narrative_sfx_cues(
                                synthetic_scene, float(sc.get("duration_s") or 6.0))}
                else:
                    # Only sounds actually scheduled by the existing legacy
                    # SFX renderer can be promised without an animation.
                    available_board_sfx = {
                        "evidence_board": {"paper", "pin"},
                        "calendar": {"paper"},
                        "document": {"stamp"} if board.get("stamp") else set(),
                        "title_card": {"low_hit"},
                        "map": set(),
                        "timeline": set(),
                    }.get(shot, set())
                for cue in board_sound_cues:
                    if cue not in available_board_sfx:
                        findings.append(_issue(
                            "ASSET_SOUND_UNDELIVERED", sid,
                            f"El audio {cue!r} está pedido pero no se genera "
                            "en este plano informativo.",
                            "Crear un evento realmente vinculado a una prueba "
                            "visible, o ajustar el inventario."))
            # A person-outcome infographic must be backed by the *actual*
            # sourced count. A merely decorative set of status icons could
            # otherwise claim four victims in a case with one survivor.
            board = sc.get("board") or {}
            if shot == "evidence_board" and board.get("display_mode") == "survivor_status":
                cards = [str(it.get("text") or "").upper() for it in
                         board.get("items") or [] if isinstance(it, dict)]
                count_dead = sum("DIED" in x or "KILLED" in x for x in cards)
                count_survive = sum("SURVIVED" in x for x in cards)
                claim_text = " ".join(str(c.get("text") or "") for c in
                    output.get("claims") or [] if c.get("claim_id") in (scene_claims & verified)).lower()
                if (len(cards) != 4 or count_dead != 3 or count_survive != 1 or
                    not ("three" in claim_text and ("murdered" in claim_text or "killed" in claim_text)) or
                    "surviv" not in claim_text):
                    findings.append(_issue(
                        "ASSET_OUTCOME_UNVERIFIED", sid,
                        "A 3-deceased/1-survivor diagram requires exactly four sourced outcomes.",
                        "Link a source-verified 3-deceased/1-survivor claim; never invent portraits or counts."))
            if req.get("props") or req.get("cast_ids") or req.get("actions"):
                findings.append(_issue("ASSET_SHOT", sid, "Plano informativo no puede cumplir un contrato físico.",
                                       "Usar reconstrucción con decorado o detallar un módulo de pruebas real."))
            scenes.append({"scene_id": sid, "shot_type": shot, "set": "informational",
                           "assets": [], "cast": [], "actions": [],
                           "sound": board_sound_cues})
            continue

        place = str((sc.get("environment") or {}).get("location") or "")
        named = req.get("recipe") or st.get("recipe_id")
        setting = st.get("setting", "")
        if named and named not in RECIPE_SPECS:
            findings.append(_issue("ASSET_RECIPE", sid, f"Decorado desconocido: {named}",
                                   "Crear geometría procedural y test de Composer antes de gastar minutos."))
        elif named and (not st.get("spec")):
            # A researcher chose the recipe. Fill with the actual existing
            # geometry, do not replace with a guessed generic interior.
            st.update({"setting": "generated", "recipe_id": named,
                       "spec": recipe_spec(named), "spec_locked": True})
        elif strict and not st.get("spec") and setting in GENERIC_SET:
            # Auto-fill only if the storyboard explicitly states an unambiguous
            # location. Never choose a scene from generic narration or title.
            recommended = _recipe_for(place)
            if recommended in RECIPE_SPECS:
                st.update({"setting": "generated", "recipe_id": recommended,
                           "spec": recipe_spec(recommended), "spec_locked": True})
            elif strict:
                findings.append(_issue("ASSET_SET", sid,
                                       f"No hay entorno ilustrado completo para {place!r}.",
                                       "Seleccionar un recipe conocido o crear uno nuevo."))
        spec = st.get("spec") if st.get("setting") == "generated" else None
        if strict and not spec and st.get("setting") not in SETTINGS - GENERIC_SET:
            findings.append(_issue("ASSET_SET", sid, "Escenario genérico o no representable.",
                                   "Componer un escenario específico de la época y el lugar."))

        if isinstance(spec, dict):
            items = spec.get("items") or []
            if strict and (len(items) < 3 or spec.get("kind") not in ("exterior", "interior")):
                findings.append(_issue("ASSET_DEPTH", sid, "Escenario sin suficientes capas/elementos.",
                                       "Completar silueta de fondo, objeto principal y profundidad."))
            if spec.get("kind") == "exterior" and spec.get("backdrop") in ("none", None):
                findings.append(_issue("ASSET_BACKGROUND", sid, "Exterior sin paisaje de fondo.",
                                       "Añadir backdrop real del compositor."))
            backdrop = req.get("backdrop")
            if backdrop and spec.get("backdrop") != backdrop:
                findings.append(_issue("ASSET_BACKGROUND", sid,
                                       f"El fondo es {spec.get('backdrop')}, se requiere {backdrop}.",
                                       "Revisar el paisaje específico del caso; no usar genéricos."))
            wall_style = req.get("wall_style")
            if wall_style and (spec.get("wall") or {}).get("style") != wall_style:
                findings.append(_issue("ASSET_BACKGROUND", sid,
                                       f"Pared incorrecta: se requiere {wall_style}.",
                                       "Modelar el interior específico y su época."))
            if spec.get("kind") == "interior" and not spec.get("wall"):
                findings.append(_issue("ASSET_BACKGROUND", sid, "Interior sin pared.",
                                       "Definir material de pared apropiado al lugar."))
            for item in items:
                if not isinstance(item, dict):
                    findings.append(_issue("ASSET_ITEM", sid, "Elemento sin especificación válida.",
                                           "Definir objeto procedural, capa y posición."))
                    continue
                typ, layer = item.get("type"), item.get("layer")
                if typ not in catalog or (typ in WALL_TYPES) != (layer == "wall"):
                    findings.append(_issue("ASSET_ITEM", sid, f"Objeto o capa no soportado: {typ}/{layer}",
                                           "Modelar pieza o utilizar pieza ya implementada."))
                elif strict and typ not in renderer_keys:
                    findings.append(_issue("ASSET_MISSING_DRAWING", sid,
                                           f"El catálogo declara {typ} pero Composer.tsx no lo dibuja.",
                                           "Implementar el componente SVG/TSX y añadir test visual."))
            _, light = audit_light(spec, {}, repair=False)
            if light.get("unresolved"):
                findings.append(_issue("ASSET_LIGHT", sid, "Iluminación sin fuente coherente.",
                                       "Corregir luz y origen, sin inventar objetos.", blocking=strict))
            physical = audit_scene(sc)
            for p in physical:
                if p.get("code") in ("PHYS_SUPPORT", "PHYS_OVERLAP"):
                    findings.append(_issue("ASSET_PHYSICS", sid, str(p.get("detail") or p),
                                           "Corregir soportes y colisiones antes del render.", blocking=strict))
        elif strict and st.get("setting") == "generated":
            findings.append(_issue("ASSET_SPEC", sid, "Decorado generado sin geometría.",
                                   "Fijar staging.spec con piezas conocidas."))

        actual = {x.get("type") for x in (spec or {}).get("items", []) if isinstance(x, dict)}
        # Explicit safe extra props may be placed ONLY with authored coordinates
        # and claim-linked provenance. Never improvise weapons or evidence.
        for item in (req.get("approved_items") or []):
            if not isinstance(item, dict):
                findings.append(_issue("ASSET_ITEM", sid, "approved_items requiere especificaciones.",
                                       "Detallar tipo, capa y coordenada."))
                continue
            typ = item.get("type")
            if typ not in SAFE_CONTEXT or typ not in catalog:
                findings.append(_issue("ASSET_ITEM", sid, f"No se autogenera el elemento {typ!r}.",
                                       "Diseñar/verificar el material de forma explícita."))
                continue
            if (not isinstance(spec, dict) or not scene_claims or missing_claims or
                    item.get("layer") not in ("back", "mid", "front", "wall") or
                    (typ in WALL_TYPES) != (item.get("layer") == "wall")):
                findings.append(_issue("ASSET_ITEM", sid, f"Elemento {typ!r} sin soporte o fuentes.",
                                       "Comprobar escena y atribución antes de añadir."))
                continue
            try:
                x = float(item.get("x"))
                scale = float(item.get("scale", 1))
            except (ValueError, TypeError):
                x, scale = -1, -1
            if not (0.1 <= x <= 0.9 and 0.4 <= scale <= 1.8):
                findings.append(_issue("ASSET_ITEM", sid, f"Geometría de {typ!r} fuera del plano.",
                                       "Corregir posición/escala, no insertar arbitrariamente."))
                continue
            if typ not in actual:
                spec["items"].append(dict(item))
                actual.add(typ)

        required_props = set(req.get("props") or []) | set(st.get("required_props") or [])
        for name in sorted(required_props):
            if name not in catalog:
                findings.append(_issue("ASSET_MISSING_MODEL", sid, f"Modelo 2D no existe: {name}",
                                       "Crear/registrar el modelo en Composer y pruebas."))
            elif name not in actual and spec:
                findings.append(_issue("ASSET_MISSING_PROP", sid, f"Objeto relevante no aparece: {name}",
                                       "Incluir objeto justificado en decorado y asegurar soporte/escala."))
            elif not spec and strict:
                findings.append(_issue("ASSET_MISSING_PROP", sid, f"Sin comprobación visible de {name}",
                                       "Usar decorado con inventario de piezas."))
        figures = st.get("figures") or []
        visible = {f.get("cast_id") for f in figures if isinstance(f, dict) and f.get("cast_id")}
        for actor in sorted(visible):
            if actor not in actors:
                findings.append(_issue("ASSET_ACTOR", sid, f"Figura {actor!r} sin diseño/cast.",
                                       "Crear ficha de personaje y continuidad antes de animar."))
        for actor in req.get("cast_ids") or []:
            if actor not in visible or actor not in actors:
                findings.append(_issue("ASSET_ACTOR", sid, f"Sujeto requerido ausente: {actor}",
                                       "Diseñar personaje y ponerlo físicamente en el plano."))
        requested_actions = set(req.get("actions") or [])
        if (output.get("style") or {}).get("render_style") == "stickman_2d":
            # Never silently drop a specific requested rig and replace it with idle.
            for instruction in (st.get("visual_action"), st.get("actor_action")):
                if isinstance(instruction, dict) and isinstance(instruction.get("type"), str):
                    requested_actions.add(instruction["type"])
            if isinstance(sc.get("visual_requirements"), dict):
                sc["visual_requirements"]["actions"] = sorted(requested_actions)
        # A drawn red stain is permitted (illustrated, non-graphic) but
        # must not fabricate a crime-scene trace. It needs a verified claim
        # explicitly about an actual blood/stain/mark on this case.
        if "stylized_red_stain" in actual or "stylized_red_stain" in set(req.get("props") or []):
            matched = [
                c for c in output.get("claims", [])
                if isinstance(c, dict) and c.get("claim_id") in (scene_claims & verified)
                and re.search(r"\b(?:blood|bloodstain|stain|sangre|mancha)\b",
                              str(c.get("text") or ""), re.I)
            ]
            if not matched:
                findings.append(_issue("ASSET_STAIN_UNSOURCED", sid,
                                       "La marca roja ilustrada no está respaldada por un hecho verificado del plano.",
                                       "Vincular una fuente que documente la mancha, o retirar ese objeto."))
        for action in sorted(requested_actions):
            if action not in actions:
                findings.append(_issue("ASSET_ACTION", sid, f"Acción sin rig/animación: {action}",
                                       "Crear secuencia en el motor y su prueba de movimiento."))
            elif (action in ACTOR_ACTIONS or (native and action=="actor_place")) and not figures:
                findings.append(_issue("ASSET_ACTION", sid, f"Acción {action} sin personaje visible.",
                                       "Asignar un sujeto real del casting con posición y escala."))
            elif action in VEHICLE_ACTIONS and len(figures) != 1:
                findings.append(_issue("ASSET_ACTION", sid, f"{action} requiere un personaje en esta versión.",
                                       "Asignar un único participante documentado."))
            elif action in PAIR_ACTIONS and len({f.get("cast_id") for f in figures if isinstance(f, dict)}) != 2:
                findings.append(_issue("ASSET_ACTION", sid, f"{action} requiere dos personajes distintos.",
                                       "Asignar ambos participantes documentados."))
            elif action in ("actor_walk", "actor_run") and not any(
                    isinstance(f, dict) and f.get("walk_to") for f in figures):
                findings.append(_issue("ASSET_ACTION", sid, f"{action} sin destino de desplazamiento.",
                                       "Definir camino transitable y verificar colisiones."))
        explicit = st.get("visual_action")
        for reaction in set(requested_actions) & set(REACTION_ACTIONS + PAIR_ACTIONS + VEHICLE_ACTIONS):
            if not isinstance(explicit, dict) or explicit.get("type") != reaction:
                findings.append(_issue("ASSET_ACTION_SOURCE", sid,
                                       f"Reacción {reaction} sin acción documentada.",
                                       "Añadir visual_action con claim verificado y disparador narrado."))
        if isinstance(explicit, dict):
            claimed = explicit.get("claim_id")
            trigger = str(explicit.get("trigger") or "").lower()
            if not (action_approved(output,sc) if fiction else (explicit.get("source_checked") and claimed in verified and claimed in scene_claims and trigger and trigger in said)):
                findings.append(_issue("ASSET_ACTION_SOURCE", sid,
                                       "Animación de prueba sin claim verificado o disparador narrado.",
                                       "Verificar relación acción-fuente-frase; no inferir pruebas."))
        sound_cues = req.get("sound_cues") or []
        # A soundtrack asset exists only when the real synthesizer can make
        # it, not merely when an animation heuristic happens to reference it.
        from .sound_design import EVENTS
        from .animation_director import ACTION_SOUND
        from .audio_contract import SCENIC_CUES, _sound_source_valid
        supported_sounds = set(EVENTS)
        action_sounds = {ACTION_SOUND[a][0] for a in requested_actions
                         if a in ACTION_SOUND}
        # Some actor sounds are produced by synced_audio.events_for_action,
        # not ACTION_SOUND; an authored action is still mandatory.
        # The real floor governs footstep timbre; the generic gravel
        # allowance used to approve a cue the actual actor never emitted.
        from .actor_director import _floor_sound
        ground_sound = (_floor_sound(st.get("setting") or "", spec)
                        if isinstance(spec, dict) and spec.get("floor")
                        else "footstep_gravel")
        physical_audio = {
            "actor_exchange": {"paper_slide","cloth_rustle","paper_handling"},
            "actor_handshake": {"cloth_rustle"},
            "actor_sit": {"chair_shift","seat_contact"},
            "actor_read": {"paper_handling"},
            "actor_examine": {"paper_unfold", "reveal_hit"},
            "actor_phone": {"handset_lift"},
            "actor_react": {"cloth_rustle"},
            "actor_raise_hands": {"cloth_rustle"},
            "actor_crouch": {"cloth_rustle"},
            "actor_offscreen_impact": {"soft_thud"},
            "actor_enter_vehicle": {"car_hinge","car_latch","seat_contact"},
            "actor_exit_vehicle": {"car_hinge","car_latch",ground_sound},
            "actor_walk": {ground_sound},
            "actor_run": {ground_sound},
            "actor_write": {"pen_scratch"},
            "actor_work": {"tool_tap", "cloth_rustle"},
            "actor_stash": {"lid_creak", "cloth_rustle", "soft_thud", "lid_latch"},
            "actor_take": {"paper_slide", "metal_scrape"},
            "actor_door": {"door_creak", "footstep_gravel"},
        }
        for action in requested_actions:
            action_sounds.update(physical_audio.get(action, set()))
        for cue in sound_cues:
            if cue not in supported_sounds:
                findings.append(_issue("ASSET_SOUND", sid, f"Efecto sonoro no garantizado: {cue}",
                                       "Añadir síntesis y registro del sonido en sound_design."))
            elif cue in SCENIC_CUES:
                if not _sound_source_valid(cue, sc):
                    findings.append(_issue(
                        "ASSET_SOUND_SOURCE", sid,
                        f"El ambiente {cue!r} no corresponde a la geometría del plano.",
                        "Usar un decorado con una fuente visual real de ese sonido."))
            elif cue not in action_sounds:
                findings.append(_issue(
                    "ASSET_SOUND_NO_ACTION", sid,
                    f"El sonido {cue!r} existe en la biblioteca, pero ninguna "
                    "acción solicitada lo provoca en esta escena.",
                    "Añadir una acción real y comprobada con el sonido "
                    "sincronizado, o retirar ese efecto del guion."))
        scenes.append({"scene_id": sid, "shot_type": shot,
                       "set": st.get("recipe_id") or st.get("setting"),
                       "background": (spec or {}).get("backdrop") or (spec or {}).get("wall"),
                       "assets": sorted(actual), "cast": sorted(visible),
                       "actions": sorted(requested_actions), "sound": sound_cues})

    blocked = [i for i in findings if i["blocking"]]
    return output, {"version": 1, "required": bool(strict), "scenes": scenes,
                    "blocking": blocked,
                    "review": [i for i in findings if not i["blocking"]],
                    "ready_for_render": not blocked,
                    "owner_approved": False,
                    "auto_additions_are_context_only": True}



def verify_delivered_actions(sb: dict) -> dict:
    """Verify actual director output rather than trusting the proposed shot.

    Run after animation_director.direct and before generate_scenes. An action
    that is merely listed in visual_requirements is NOT visual motion.
    Do not repair a failed shot by inventing a different subject or gesture.
    """
    findings = []
    scenes = []
    strict = bool((sb.get("provenance") or {}).get("asset_preflight_required"))
    natural_motion_required = (strict and
        str(sb.get("content_profile") or "").lower() == "true_crime" and
        len(sb.get("scenes") or []) >= 6)
    for sc in sb.get("scenes") or []:
        sid = sc.get("scene_id", "?")
        req = sc.get("visual_requirements") or {}
        if not strict or not isinstance(req, dict):
            continue
        planned = set(req.get("actions") or [])
        actual = [a for a in ((sc.get("animation") or {}).get("actions") or [])
                  if isinstance(a, dict)]
        delivered = {a.get("type") for a in actual}
        missing = sorted(planned - delivered)
        for action in missing:
            findings.append(_issue("ASSET_MISSING_MOTION", sid,
                                   f"Acción investigada no aparece en el render plan: {action}",
                                   "Revisar director/actor_action y no renderizar un gesto inexistente."))
        for action in actual:
            typ = action.get("type")
            if typ in planned and typ in ("actor_walk", "actor_run", "figure_walk"):
                try:
                    start, end = float(action.get("x")), float(action.get("x2"))
                    distance = abs(end - start)
                except (TypeError, ValueError):
                    distance = 0.0
                if distance < .025:
                    findings.append(_issue("ASSET_STATIONARY_WALK", sid,
                                           f"{typ}: desplazamiento imperceptible o sin destino.",
                                           "Dar un trayecto transitable al personaje y revisar el rig."))
                # Authored actor walks use normalized x coordinates over seconds.
                # A tiny movement stretched across a whole 5-second shot looks
                # like slow motion even when the animation technically moves.
                # Check the *delivered* trajectory, never infer an unsourced walk.
                if natural_motion_required and typ == "actor_walk" and distance >= .025:
                    try:
                        seconds = float(action.get("dur"))
                    except (TypeError, ValueError):
                        seconds = 0.0
                    if seconds > 0 and distance / seconds < .10:
                        findings.append(_issue(
                            "ASSET_SLOW_WALK", sid,
                            f"actor_walk advances {distance:.3f} normalized units "
                            f"in {seconds:.2f}s ({distance / seconds:.3f}/s): unnatural slow movement.",
                            "Shorten the authored walk, increase genuine traversed distance "
                            "within the collision-free set, or replace the walk with a "
                            "grounded non-walking action. Never globally accelerate the clip."))
        scenes.append({"scene_id": sid, "requested": sorted(planned),
                       "delivered": sorted(x for x in delivered if x)})
    return {"checked": strict, "scenes": scenes,
            "blocking": findings, "ready_for_render": not findings}


def research_inventory(case_id: str) -> dict:
    """Research-stage visual checklist from the *existing* pack. No story script
    or publishing approval is inferred from a source title.
    """
    from .murder_case_sets import case_by_id, RECIPE_SPECS
    from .scene_director import FLOOR_TYPES, TOP_TYPES, WALL_TYPES
    from .animation_director import ACTIONS
    try:
        record = case_by_id(case_id)
    except KeyError:
        return {"case_id": case_id, "status": "NEEDS_VISUAL_DESIGN",
                "ready_for_video": False, "beats": [],
                "required_next": ["research claims/sources", "select locations",
                                  "build cast, props, backdrops, action & audio plans"]}
    present = set(FLOOR_TYPES) | set(TOP_TYPES) | set(WALL_TYPES)
    beats = []
    for beat in record.get("visual_beats", []):
        recipe = beat["recipe"]
        spec = RECIPE_SPECS.get(recipe)
        unknown = sorted({i.get("type") for i in (spec or {}).get("items", [])}
                         - present) if spec else []
        beats.append({"beat": beat["shot"], "recipe": recipe,
                      "location_ready": bool(spec and not unknown),
                      "background": (spec or {}).get("backdrop") or (spec or {}).get("wall"),
                      "existing_props": sorted({x["type"] for x in (spec or {}).get("items", [])}),
                      "missing_models": unknown, "visual_intent": beat.get("visual_note"),
                      "fact_check_needed": True})
    effect = record.get("action_candidate")
    return {"case_id": case_id, "status": "RESEARCH_WITH_VISUAL_INVENTORY",
            "ready_for_video": False, "beats": beats,
            "animation_candidate": effect if effect in ACTIONS else None,
            "required_next": ["verify each claim from its source", "choose 8–12 sourced shots",
                              "name all subjects, props and actions per shot",
                              "add any missing renderer models", "run strict asset preflight",
                              "render and review actual frames, voice and audio"]}


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("storyboard", nargs="?")
    p.add_argument("--case")
    p.add_argument("--out")
    p.add_argument("--report")
    p.add_argument("--strict", action="store_true")
    args = p.parse_args()
    if args.case:
        report = research_inventory(args.case)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0
    if not args.storyboard:
        p.error("Provide a storyboard path or --case")
    sb = json.loads(Path(args.storyboard).read_text(encoding="utf-8"))
    fixed, report = prepare(sb, strict=args.strict or None)
    if args.out:
        Path(args.out).write_text(json.dumps(fixed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.report:
        Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["ready_for_render"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
