"""Narration-to-shot lock: prove the *current spoken phrase* has a concrete image.

The existing semantic_story director links a shot to the CASE. That is not
enough: a desk can be historically plausible and still communicate nothing
about an overturned conviction. This contract checks *each narrated sentence*.

Author a scene.narration_visual_lock.beats list, one entry per sentence, in
spoken order. Each beat has exactly the spoken text (quote), claim_ids and
anchors. Each anchor binds a function to an actually drawn physical prop or
a source-compiled narrative_v2 evidence node. No generic title, prompt,
background, staging recipe, or unverifiable on-screen text is accepted as
visual proof. Underlying source claims are never inferred from image prompts.

The early gate runs before speech, external models and rendering; the late
gate runs after visual compilation and before rendering. This is a rigorous
structural contract, NOT proof of pixel-level readability; real video still
needs visual review. Legacy episodes can opt in without being silently edited.
"""
from __future__ import annotations

from collections import defaultdict
import re

from .evidence_narrative_design import compile_render_payload, source_says_street_nonexistent

# Only cues with a clear literal semantic entailment are inferred. Ambiguous
# cases need an explicit "physical_detail" anchor linked to the spoken claim.
CUE_RULES = (
    ("nonexistent_address", re.compile(
        r"\b(?:did(?:n['’]t| not) exist|never existed|does not exist|"
        r"nonexistent|no such (?:street|address)|address was fake)\b", re.I)),
    ("judicial_outcome", re.compile(
        r"\b(?:conviction (?:was )?overturned|overturned (?:the )?conviction|"
        r"acquitted|acquittal|appeal court|court of criminal appeal|"
        r"overturned.{0,45}conviction|found not guilty|convicted|"
        r"sentenced|sentence was quashed)\b", re.I)),
    ("spatial_fact", re.compile(
        r"\b(?:\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|"
        r"hundred|thousand)\s+(?:hundred\s+)?(?:yards?|meters?|metres?|"
        r"miles?|kilometers?|kilometres?)\b", re.I)),
    ("communication", re.compile(
        r"\b(?:phone call|telephone call|called|caller|phone rang|"
        r"telephone|dialled|dialed|telephone message)\b", re.I)),
    ("unresolved", re.compile(
        r"\b(?:remains? unsolved|never (?:identified|solved)|"
        r"who (?:made|killed|called)|killer (?:was|is) unknown)\b", re.I)),
)

# These are meaningful physical subjects ONLY when selected as the camera focus
# or directly rendered in a tightly limited shot; an ordinary backdrop is not.
PROP_FUNCTIONS = {
    "communication": frozenset({"phone", "telephone", "phone_booth", "rotary_phone", "early_public_call_box"}),
    "physical_detail": None,  # any explicitly focused, claimed prop other than ambient
}
# No prop-only proof is allowed for an absent location, conviction reversal or
# unsolved attribution: an image of a road / courthouse / suspect is NOT proof.
EVIDENCE_KIND_FUNCTIONS = {
    "nonexistent_address": frozenset({"document", "statement"}),
    "judicial_outcome": frozenset({"event", "document", "statement"}),
    "spatial_fact": frozenset({"place", "document", "statement", "event"}),
    "communication": frozenset({"communication", "document", "statement"}),
    "unresolved": frozenset({"unknown", "statement"}),
    "physical_detail": frozenset({"document", "statement", "event",
                                  "physical_object", "communication",
                                  "place", "unknown", "coverage", "layout_room"}),
}
DECOR_ONLY = frozenset({
    "desk", "table", "chair", "bench", "sofa", "wall", "window", "door",
    "floor_lamp", "streetlamp", "gas_streetlamp", "rug", "fence", "pine",
    "tree", "bush", "rock", "house", "bookshelf", "cabinet", "file_boxes",
    "period_shopfront", "blank_note",
})

# Physical subjects must mean something in this exact phrase. Having a
# source-linked murder claim does not make a random telephone a murder visual.
PHYSICAL_CUES = {
    "phone": r"\b(?:phone|telephone|call|caller|dial)\w*\b",
    "rotary_phone": r"\b(?:phone|telephone|call|caller|dial)\w*\b",
    "telephone": r"\b(?:phone|telephone|call|caller|dial)\w*\b",
    "phone_booth": r"\b(?:phone|telephone|call|caller|dial)\w*\b",
    "chess_table": r"\b(?:chess|board game)\b",
    "tent": r"\b(?:camp|tent)\w*\b",
    "stylized_red_stain": r"\b(?:blood|murder|kill|attack)\w*\b",
    "sealed_envelope": r"\b(?:letter|mail|envelope)\w*\b",
    "typewriter": r"\b(?:typed|typing|typewriter)\b",
    "police_notebook": r"\b(?:notes|notebook|writing|recorded)\b",
}


def _physical_prop_matches_phrase(identifier: str, phrase: str) -> bool:
    pattern = PHYSICAL_CUES.get(identifier)
    if pattern is not None:
        return bool(re.search(pattern, phrase, re.I))
    # For any new procedural asset, use its meaningful name: no implicit
    # 'looks plausible in the same case' fallback.
    tokens = [t for t in identifier.lower().split("_")
              if len(t) >= 4 and t not in {"period", "historic", "wood", "old",
                                           "object", "evidence", "case", "generic"}]
    return bool(tokens) and any(
        re.search(r"\b" + re.escape(t) + r"\w*\b", phrase, re.I)
        for t in tokens)
# Concrete authored actions only. A generic walking/idle silhouette is not
# inferred by the editor just because "someone" is mentioned.
ACTION_FUNCTIONS = {
    "communication": frozenset({"actor_phone", "rotary_dial"}),
    "physical_detail": frozenset({
        "actor_walk", "actor_run", "actor_take", "actor_stash", "actor_place",
        "actor_phone", "actor_point", "actor_read", "actor_write",
        "actor_work", "actor_look", "actor_sit", "actor_door",
        "actor_window", "actor_examine", "actor_react", "actor_raise_hands",
        "actor_crouch", "actor_exchange", "actor_meet", "actor_handshake", "actor_enter_vehicle", "actor_exit_vehicle", "actor_contact_reaction", "actor_offscreen_impact", "figure_walk", "figures_cross",
        "rotary_dial", "document_slide", "letter_unfold", "date_stamp",
        "evidence_seal", "cipher_reveal", "object_drop", "door_open",
        "grate_open", "painting_lift", "painting_hide", "vehicle_pass",
        "raft_launch", "raft_drift",
    }),
}
ACTION_PHRASES = {
    "actor_place": r"\b(?:placed|put|set down|laid|returned|deposited)\b",
    "actor_handshake": r"\b(?:shook hands|handshake|shake hands|shaking hands)\b",
    "actor_contact_reaction": r"\b(?:pushed|shoved|confronted|struggled|recoiled)\b",
    "actor_offscreen_impact": r"\b(?:shot|gunshot|bang|impact|heard|struck)\b",
    "actor_enter_vehicle": r"\b(?:entered|got in|climbed in|boarded|stepped into)\b",
    "actor_exit_vehicle": r"\b(?:exited|got out|stepped out|left the car|left the van)\b",
    "actor_exchange": r"\b(?:handed|gave|passed|exchanged|received|delivered)\b",
    "actor_meet": r"\b(?:met|meet|meeting|spoke|talked)\b",
    "actor_react": r"\b(?:react|startl|recoil|flinch|shock|surpris)\w*\b",
    "actor_raise_hands": r"\b(?:hands|surrender)\w*\b",
    "actor_crouch": r"\b(?:crouch|duck|kneel)\w*\b",
    "actor_point": r"\b(?:point|found|discover|noticed)\w*\b",
    "actor_look": r"\b(?:look|found|discover|noticed|examin|search)\w*\b",
    "actor_walk": r"\b(?:walk|went|go|going|left|leav|arriv|approach|head|enter|cross)\w*\b",
    "actor_run": r"\b(?:run|ran|fled|flee|runn)\w*\b",
    "actor_phone": r"\b(?:phone|call|telephone|dial)\w*\b",
    "actor_take": r"\b(?:take|took|pick|grab|stole|lift|remov)\w*\b",
    "actor_examine": r"\b(?:examin\w*|inspect\w*|search\w*|going through|went through|looked through|sort\w*)\b",
    "actor_write": r"\b(?:wrot|write|writing|recorded|noted)\w*\b",
    "actor_read": r"\b(?:read|reading|examined|studied)\w*\b",
    "actor_door": r"\b(?:door|open|clos|shut|enter|leave|left)\w*\b",
    "actor_window": r"\b(?:window|looked out)\w*\b",
}

REVIEW_ONLY = frozenset({"NVL_GENERIC_VISUAL"})


def _issue(code: str, sid: str, detail: str, *, phrase: int | None = None) -> dict:
    return {"code": code, "scene_id": sid, "detail": detail,
            **({"phrase_index": phrase} if phrase is not None else {})}


def sentences(text: str) -> list[str]:
    """Conservative English clause split without breaking initials (R. M.).

    The exact source substring is kept: punctuation and order must match the
    narration, not an AI's approximate paraphrase.
    """
    raw = str(text or "").strip()
    if not raw:
        return []
    cuts = []
    for match in re.finditer(r"(?<=[.!?])\s+(?=(?:[A-Z]|[\"“][A-Z]))", raw):
        left = raw[:match.start()].rstrip()
        # Names/abbreviations do not end a spoken sentence.
        if re.search(r"\b(?:[A-Z]|Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr)\.$", left):
            continue
        cuts.append((match.start(), match.end()))
    result, start = [], 0
    for end, next_start in cuts:
        result.append(raw[start:end].strip())
        start = next_start
    result.append(raw[start:].strip())
    return [s for s in result if s]


def cue_functions(phrase: str) -> set[str]:
    # A sentence can contain two separate essential facts. Require BOTH.
    found = {kind for kind, pattern in CUE_RULES if pattern.search(phrase)}
    return found or {"physical_detail"}


def _source_claims(sb: dict) -> dict[str, dict]:
    ids = {s.get("source_id") for s in sb.get("sources") or []
           if isinstance(s, dict) and str(s.get("url") or "").startswith("https://")}
    return {str(c.get("claim_id") or c.get("id")): c
            for c in sb.get("claims") or [] if isinstance(c, dict)
            and c.get("status") == "verified_fact"
            and set(c.get("source_ids") or []) & ids
            and isinstance(c.get("claim_id") or c.get("id"), str)}


def _scene_claims(sc: dict, segments: list[dict], known: set[str]) -> set[str]:
    declared = set((sc.get("evidence_basis") or {}).get("claim_ids") or [])
    voiced = {cid for seg in segments for cid in seg.get("claim_ids") or []}
    return (voiced & known) & declared if declared else voiced & known


def _visible_anchor(sc: dict, anchor: dict, compiled: dict | None,
                    *, phase: str) -> tuple[bool, str]:
    function, kind, identifier = (anchor.get("function"), anchor.get("kind"),
                                  anchor.get("id"))
    if kind == "actor_action":
        function_types = ACTION_FUNCTIONS.get(function, frozenset())
        if identifier not in function_types:
            return False, "the requested physical gesture cannot explain this phrase"
        st = sc.get("staging") or {}
        actor = (st.get("actor_action") or {})
        visual = (st.get("visual_action") or {})
        animated = (sc.get("animation") or {}).get("actions") or []
        authored = (isinstance(actor, dict) and actor.get("type") == identifier
                    or isinstance(visual, dict)
                    and visual.get("type") == identifier
                    and visual.get("source_checked") is True
                    or any(isinstance(a,dict) and a.get("type") == identifier
                           for a in animated))
        if not authored:
            return False, "no real authored physical gesture exists for this sentence"
        if phase == "delivered" and not any(
                isinstance(a,dict) and a.get("type") == identifier
                for a in animated):
            return False, "the intended physical action was lost before rendering"
        pattern = ACTION_PHRASES.get(identifier)
        if pattern and not re.search(pattern, sc.get("_nvl_spoken_phrase") or "", re.I):
            return False, "the action does not match the spoken physical verb"
        return True, ""
    if kind == "evidence_relation":
        payload = ((sc.get("board") or {}).get("narrative_v2")
                   if phase == "delivered" else compiled)
        if not isinstance(payload, dict) or not payload.get("render_ready"):
            return False, "no compiled source-backed relationship appears in the shot"
        relations = payload.get("relations") or []
        found = next((
            r for r in relations if isinstance(r, dict)
            and f"{r.get('from')}:{r.get('to')}" == identifier
            and r.get("claim_id") == anchor.get("claim_id")), None)
        if not found:
            return False, "spoken connection does not exist in the real evidence graph"
        if phase == "delivered":
            authentic = next((
                r for r in (compiled or {}).get("relations") or []
                if r.get("from") == found.get("from") and r.get("to") == found.get("to")
                and r.get("claim_id") == found.get("claim_id")
                and r.get("label") == found.get("label")), None)
            if not authentic:
                return False, "delivered relationship text changed after source validation"
        return True, ""
    if kind == "evidence_node":
        payload = ((sc.get("board") or {}).get("narrative_v2")
                   if phase == "delivered" else compiled)
        if not isinstance(payload, dict) or not payload.get("nodes"):
            return False, "source-compiled evidence component is missing"
        if phase == "delivered" and (
                not compiled or not compiled.get("render_ready")
                or payload.get("module") != compiled.get("module")):
            return False, "delivered evidence module differs from the verified source"
        node = next((n for n in payload["nodes"] if isinstance(n, dict)
                     and n.get("id") == identifier
                     and n.get("claim_id") == anchor.get("claim_id")), None)
        if not node:
            return False, "the claimed evidence node does not appear in the rendered payload"
        if node.get("kind") not in EVIDENCE_KIND_FUNCTIONS.get(function, ()):
            return False, "this evidence-node type cannot visually express that spoken fact"
        if phase == "delivered":
            verified_node = next((n for n in compiled.get("nodes", [])
                                  if n.get("id") == identifier), None)
            if not verified_node or (node.get("kind"), node.get("label"),
                                     node.get("claim_id")) != (
                                         verified_node.get("kind"),
                                         verified_node.get("label"),
                                         verified_node.get("claim_id")):
                return False, "delivered evidence text is not the verified scene claim"
        return True, ""
    if kind == "prop":
        if function not in PROP_FUNCTIONS:
            return False, "physical scenery alone cannot establish this fact"
        props = {it.get("type") for it in ((sc.get("staging") or {})
                 .get("spec") or {}).get("items") or [] if isinstance(it, dict)}
        if identifier not in props:
            return False, "the requested physical prop is not in the real scene geometry"
        if identifier in DECOR_ONLY:
            return False, "a generic atmospheric prop is not a concrete visual explanation"
        allowed = PROP_FUNCTIONS[function]
        if allowed is not None and identifier not in allowed:
            return False, "the prop cannot express the selected narrative function"
        if function == "physical_detail" and not _physical_prop_matches_phrase(
                identifier, sc.get("_nvl_spoken_phrase") or ""):
            return False, "the focused physical prop does not depict this spoken sentence"
        st = sc.get("staging") or {}
        focus = (st.get("brief") or {}).get("primary_subject")
        authored = (sc.get("visual_story") or {}).get("subject") or {}
        if focus != identifier and not (
                authored.get("kind") == "prop" and authored.get("id") == identifier):
            return False, "prop exists but is only scenery, not the shot's authored main subject"
        return True, ""
    return False, "only real focused props or source-compiled evidence nodes count"


def audit(sb: dict, *, phase: str = "preflight") -> dict:
    """Fail closed for new/opted-in episodes, preserve old published storyboards.

    Audit runs before any TTS/visual-director call; the delivered phase checks
    the actual v2 data after the visual director has compiled the scenes.
    """
    if phase not in {"preflight", "delivered"}:
        raise ValueError("Unknown narration-visual audit phase")
    required = bool((sb.get("provenance") or {}).get("narration_visual_lock_required"))
    findings, reviews, matches = [], [], []
    if not required:
        return {"version": 1, "required": False, "phase": phase, "blocking": [],
                "review": [], "matches": [], "passed": True,
                "publication_authorized": False}
    known = _source_claims(sb)
    segments_by_scene: dict[str, list[dict]] = defaultdict(list)
    for segment in (sb.get("narration") or {}).get("segments") or []:
        if isinstance(segment, dict):
            segments_by_scene[str(segment.get("scene_id"))].append(segment)
    for sc in sorted(sb.get("scenes") or [], key=lambda x: x.get("order", 0)):
        sid = str(sc.get("scene_id") or "?")
        segments = segments_by_scene.get(sid, [])
        phrases = [(seg, phrase) for seg in segments for phrase in sentences(seg.get("text"))]
        if not phrases:
            continue  # legitimate non-narrated transition/closing graphic
        lock = sc.get("narration_visual_lock")
        if not isinstance(lock, dict) or not isinstance(lock.get("beats"), list):
            findings.append(_issue("NVL_MISSING", sid,
                                   "No phrase-to-image contract for the spoken scene."))
            continue
        beats = lock["beats"]
        if len(beats) != len(phrases):
            findings.append(_issue("NVL_COVERAGE", sid,
                                   f"{len(phrases)} spoken phrases but {len(beats)} visual beats."))
        scene_claims = _scene_claims(sc, segments, set(known))
        authored_evidence = sc.get("narrative_evidence")
        compiled = compile_render_payload(sb, sc) if isinstance(authored_evidence, dict) else None
        for index, (segment, phrase) in enumerate(phrases):
            if index >= len(beats):
                break
            beat = beats[index]
            if not isinstance(beat, dict):
                findings.append(_issue("NVL_FORMAT", sid, "Visual beat must be an object.",
                                       phrase=index))
                continue
            if beat.get("quote") != phrase:
                findings.append(_issue("NVL_QUOTE", sid,
                                       "The beat does not reproduce its exact current spoken phrase.",
                                       phrase=index))
            beat_claims = beat.get("claim_ids") or []
            allowed = set(segment.get("claim_ids") or []) & scene_claims
            if (not isinstance(beat_claims, list) or not beat_claims or
                    any(not isinstance(c, str) for c in beat_claims) or
                    not set(beat_claims) <= allowed):
                findings.append(_issue("NVL_CLAIMS", sid,
                                       "Phrase visuals must reference verified claims narrated in THIS segment.",
                                       phrase=index))
                continue
            anchors = beat.get("anchors")
            if not isinstance(anchors, list) or not anchors:
                findings.append(_issue("NVL_NO_VISUAL", sid,
                                       "Only a scene prompt/title is present; no drawable fact-focused image.",
                                       phrase=index))
                continue
            required_functions = cue_functions(phrase)
            proven: set[str] = set()
            for anchor in anchors:
                if not isinstance(anchor, dict) or not all(
                        isinstance(anchor.get(k), str) and anchor[k]
                        for k in ("function", "kind", "id", "claim_id")):
                    findings.append(_issue("NVL_ANCHOR_FORMAT", sid,
                                           "Malformed visual anchor.", phrase=index))
                    continue
                func = anchor["function"]
                if func not in required_functions:
                    findings.append(_issue("NVL_WRONG_INTENT", sid,
                                           f"{func!r} is not the stated idea of the spoken phrase.",
                                           phrase=index))
                    continue
                trigger = anchor.get("trigger")
                if trigger is not None:
                    if not isinstance(trigger, str) or not trigger.strip():
                        findings.append(_issue("NVL_TRIGGER", sid,
                                               "Speech cue must be a nonempty exact phrase.",
                                               phrase=index))
                        continue
                    # The animation must be timed to words that are really
                    # spoken in THIS sentence, not a guessed audio timestamp.
                    norm = lambda text: re.findall(r"[a-z0-9]+", text.lower())
                    spoken_words, cue_words = norm(phrase), norm(trigger)
                    if not cue_words or not any(
                            spoken_words[k:k+len(cue_words)] == cue_words
                            for k in range(len(spoken_words)-len(cue_words)+1)):
                        findings.append(_issue("NVL_TRIGGER", sid,
                                               "Cue trigger is not contiguous in this spoken sentence.",
                                               phrase=index))
                        continue
                if anchor["claim_id"] not in beat_claims:
                    findings.append(_issue("NVL_CLAIMS", sid,
                                           "Visual anchor uses an unrelated or unverified fact.",
                                           phrase=index))
                    continue
                # A valid ID is insufficient: the referenced claim must
                # *itself* establish the spoken idea. A sourced telephone
                # call cannot be re-labelled as an overturned conviction.
                claim_text = str(known[anchor["claim_id"]].get("text") or "")
                if (func != "physical_detail"
                        and func not in cue_functions(claim_text)
                        and not (func == "nonexistent_address"
                                 and source_says_street_nonexistent(claim_text))):
                    findings.append(_issue("NVL_UNRELATED_CLAIM", sid,
                                           f"The cited claim does not establish {func}.",
                                           phrase=index))
                    continue
                if func == "physical_detail":
                    # This fallback is reserved for unambiguous visual objects
                    # whose meaning can be checked against the cited phrase.
                    # Shared crime/mystery vocabulary alone is not proof.
                    def terms(value):
                        stop = {"the", "that", "this", "with", "from", "were", "there",
                                "when", "what", "have", "been", "they", "them",
                                "about", "into", "their", "would", "could",
                                "after", "before", "then", "case", "murder",
                                "crime", "mystery", "some", "only"}
                        return {t.rstrip("s") for t in
                                re.findall(r"[a-z]{4,}", value.lower())
                                if t not in stop}
                    if len(terms(phrase) & terms(claim_text)) < 2:
                        findings.append(_issue("NVL_UNRELATED_CLAIM", sid,
                                               "Generic visual fact does not share two "
                                               "specific terms with its narrated sentence.",
                                               phrase=index))
                        continue
                # This local, non-mutating view lets the prop validator
                # compare the actual sentence, not the whole case description.
                spoken_scene = {**sc, "_nvl_spoken_phrase": phrase}
                ok, reason = _visible_anchor(spoken_scene, anchor, compiled, phase=phase)
                if not ok:
                    findings.append(_issue("NVL_NOT_RENDERED", sid, reason, phrase=index))
                else:
                    proven.add(func)
            missing = sorted(required_functions - proven)
            if missing:
                findings.append(_issue("NVL_IDEA_MISSING", sid,
                                       "Spoken ideas lack corresponding rendered evidence: "
                                       + ", ".join(missing), phrase=index))
            matches.append({
                "scene_id": sid, "phrase_index": index, "quote": phrase,
                "required_functions": sorted(required_functions),
                "rendered_functions": sorted(proven),
                "verified_claim_ids": sorted(set(beat_claims)),
                "matched": not missing,
            })
    if not matches and not findings:
        findings.append(_issue("NVL_EMPTY", "episode",
                               "No phrase-level image correspondences were checked."))
    return {"version": 1, "required": True, "phase": phase,
            "blocking": findings, "review": reviews, "matches": matches,
            "passed": not findings, "publication_authorized": False,
            "requires_postrender_visual_review": True}
