"""Original fiction has a separate narrative contract, never verified facts."""
from __future__ import annotations
import re

PROFILE="fictional_simulation"
DISCLOSURE="Fictional scenario. No real case or person is depicted."

def enabled(sb):
    return sb.get("content_profile")==PROFILE

def tokens(value):
    return re.findall(r"[a-z0-9]+",str(value).lower())

def includes(text,trigger):
    a,b=tokens(text),tokens(trigger)
    return bool(b) and any(a[i:i+len(b)]==b for i in range(len(a)-len(b)+1))

def audit(sb):
    if not enabled(sb):return []
    from .narration_visual_lock import sentences
    from .validate import graphic_visual_requests
    errors=[]
    if sb.get("case") or sb.get("persons") or sb.get("claims") or sb.get("sources"):
        errors.append("Fiction must not include real-case, persons, source or factual claim records.")
    if (sb.get("fiction") or {}).get("disclosure")!=DISCLOSURE or (sb.get("fiction") or {}).get("original_characters") is not True:
        errors.append("Explicit original-fiction disclosure required.")
    if (sb.get("disclosure") or {}).get("reconstruction_note")!=DISCLOSURE:
        errors.append("The release description must carry the fiction disclosure.")
    if (sb.get("editorial_flags") or {}).get("narrative_format")!="cinematic_fear":
        errors.append("Fiction simulations use the cinematic_fear format.")
    if sb.get("timing")!="audio_led" or (sb.get("style") or {}).get("render_style")!="stickman_2d":
        errors.append("Fiction requires audio-led native stickman production.")
    if (sb.get("provenance") or {}).get("narration_visual_lock_required"):
        errors.append("Fiction uses fiction_beats, not the factual narration lock.")
    cast=sb.get("cast") or []
    ids=[c.get("cast_id") for c in cast]
    if not ids or None in ids or len(set(ids))!=len(ids) or any(c.get("person_id") or c.get("representation")!="generic_figure" or c.get("traits_source_ids") for c in cast):
        errors.append("Fiction cast must consist of distinct original generic characters.")
    segs=(sb.get("narration") or {}).get("segments") or []
    if any(s.get("claim_ids") for s in segs):
        errors.append("Fiction narration may not carry factual claim IDs.")
    if tokens(" ".join(s.get("text","") for s in segs))!=tokens((sb.get("narration") or {}).get("full_text","")):
        errors.append("Fiction segment text must exactly cover the full narration.")
    for sc in sb.get("scenes",[]):
        sid=sc["scene_id"];st=sc.get("staging") or {};req=sc.get("visual_requirements") or {}
        def fail(msg):errors.append(sid+": "+msg)
        if sc.get("shot_type")!="reconstruction_3d" or sc.get("board") or sc.get("narrative_evidence"):
            fail("Use physical animated shots, not evidence boards.")
        if sc.get("narration_visual_lock") or (sc.get("evidence_basis") or {}).get("claim_ids") or req.get("evidence_claim_ids"):
            fail("Fiction must not reference factual claims.")
        if any(f.get("cast_id") not in ids for f in st.get("figures",[])):
            fail("Unknown fictional cast.")
        if graphic_visual_requests(sc.get("visual_prompt","")+" "+sc.get("character_action","")):
            fail("Graphic visuals not supported.")
        relevant=[s for s in segs if s.get("scene_id")==sid]
        if len(relevant)!=1:
            fail("One exact narration segment per physical shot required.")
        phrases=[phrase for seg in relevant for phrase in sentences(seg.get("text"))]
        beats=sc.get("fiction_beats") or []
        if [b.get("quote") for b in beats]!=phrases or not beats:
            fail("Fiction beats must match each spoken sentence exactly.")
        for b in beats:
            anchors=b.get("anchors") or []
            if not anchors:fail("Missing concrete visual anchor.")
            for a in anchors:
                pool=req.get("actions",[]) if a.get("kind")=="actor_action" else req.get("props",[])
                if a.get("kind") not in ("prop","actor_action") or a.get("id") not in pool or not includes(b.get("quote",""),a.get("trigger","")):
                    fail("Anchor must name a declared drawable resource and exact spoken trigger.")
        visible={f.get("cast_id") for f in st.get("figures",[])}
        if st.get("fiction_target_cast_id") and st["fiction_target_cast_id"] not in visible:
            fail("Reaction target must be in the actual fictional cast.")
        expressions=st.get("fiction_expressions") or {}
        if set(expressions)-visible or set(expressions.values())-{"neutral","smile","stern","shock","nervous","think"}:
            fail("Unrecognized fictional expression or actor.")
        explicit=st.get("visual_action") or {}
        if explicit and not action_approved(sb,sc):
            fail("Fiction action needs a matching local spoken anchor, not source_checked.")
        if sc.get("narrative_evidence") or st.get("timed_attention"):
            fail("Do not reuse documentary evidence as fictional proof.")
    return errors

def action_approved(sb,sc):
    if not enabled(sb):return False
    v=(sc.get("staging") or {}).get("visual_action") or {}
    return bool(v.get("fiction_checked") is True and not v.get("source_checked") and not v.get("claim_id")
                and any(a.get("kind")=="actor_action" and a.get("id")==v.get("type") and tokens(a.get("trigger"))==tokens(v.get("trigger")) and includes(b.get("quote"),a.get("trigger"))
                        for b in sc.get("fiction_beats",[]) for a in b.get("anchors",[])))

def visual_anchors(sc):
    return [a for b in sc.get("fiction_beats",[]) for a in b.get("anchors",[])]

def timed_beats(sc):
    # The existing shared motion clock consumes a common anchor shape.
    # A fictional event never becomes a sourced claim or evidence node.
    return [{"quote":b["quote"],"anchors":[{**a,"function":"physical_detail","claim_id":None} for a in b["anchors"]]} for b in sc.get("fiction_beats",[])]
