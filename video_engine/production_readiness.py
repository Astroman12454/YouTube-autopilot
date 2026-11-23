"""Final no-credit source-to-render completeness check for ORYNAX.

This is a synthesis of EXISTING validators, not another fictional asset
library. Run on the actual storyboard before neural TTS, AI or Remotion.
Never make an unsupported scene silently become a generic room.
"""
from __future__ import annotations

import argparse
import json
from copy import deepcopy
from pathlib import Path
from .validate import StoryboardError, validate_storyboard
from .production_contract import prepare
from .semantic_story import direct as direct_semantic
from .visual_progression import audit as audit_progression
from .reveal_timing import preflight as preflight_reveals
from .scene_catalog import preflight as catalog_preflight
from .visual_gate import lint_storyboard, blocking as lint_blocking
from .historical_reconstruction import audit as audit_history
from .narration_visual_lock import audit as audit_narration_visual


def run(sb: dict) -> tuple[dict, dict]:
    # A real, sourced true-crime production can no longer bypass the
    # sentence-level visual contract merely by omitting its opt-in flag.
    # Old explicitly experimental/test-only media remain inspectable.
    sb = deepcopy(sb)
    provenance = sb.setdefault("provenance", {})
    if (sb.get("content_profile") == "true_crime"
            and provenance.get("asset_preflight_required")
            and not provenance.get("test_only")):
        provenance["narration_visual_lock_required"] = True
    issues = []
    reviews = []
    try:
        reviews.extend({"code":"SCHEMA_WARNING","detail":x}
                       for x in validate_storyboard(sb))
    except StoryboardError as exc:
        issues.extend({"code":"STORYBOARD_SCHEMA","detail":str(x)}
                      for x in exc.errors)
    output, assets = prepare(sb, strict=True)
    issues.extend(assets["blocking"])
    reviews.extend(assets["review"])
    output, semantic = direct_semantic(output)
    issues.extend(semantic["blocking"])
    reviews.extend(semantic["review"])
    # Every spoken sentence in new, source-locked stories must point to a
    # real visual subject, not merely a historically plausible backdrop.
    phrase_visual = audit_narration_visual(output, phase="preflight")
    issues.extend(phrase_visual["blocking"])
    reviews.extend(phrase_visual["review"])
    progression = audit_progression(output)
    issues.extend(progression["blocking"])
    reviews.extend(progression["review"])
    reveals = preflight_reveals(output)
    issues.extend(reveals["blocking"])
    reviews.extend(reveals["review"])
    lint = lint_storyboard(output)
    issues.extend(lint_blocking(lint))
    reviews.extend(x for x in lint if x["severity"] != "blocking")
    # Source-backed time/place audit. Never invent an address for a false
    # destination or add modern assets to a period reconstruction.
    history = audit_history(output)
    issues.extend(history["blocking"])
    reviews.extend(history["review"])

    # Catalog used to silently remove unsupported props and turn empty
    # research boards into a generic illustration. For this fully sourced
    # production that is a missing asset, not a successful substitution.
    cataloged, substitutions, warnings = catalog_preflight(output)
    for item in warnings:
        entry={"code":"CATALOG_UNSUPPORTED","detail":str(item)}
        (issues if str(item).startswith("BLOCKING") else reviews).append(entry)
    original_scenes = {x.get("scene_id"): x for x in output.get("scenes") or []}
    for result in cataloged.get("scenes") or []:
        sid=result.get("scene_id")
        original=original_scenes.get(sid,{})
        for key in ("shot_type",):
            if original.get(key) != result.get(key):
                issues.append({"code":"SCENE_REPLACED","scene_id":sid,
                               "detail":f"{key} silently changed from {original.get(key)} to {result.get(key)}"})
        previous=original.get("staging") or {}
        current=result.get("staging") or {}
        for key in ("setting", "figures", "props"):
            if previous.get(key,[]) != current.get(key,[]):
                issues.append({"code":"SCENE_ASSET_REMOVED","scene_id":sid,
                               "detail":f"{key} was replaced/dropped during catalog preflight"})
        before=(previous.get("spec") or {}).get("items") or []
        after=(current.get("spec") or {}).get("items") or []
        if before != after:
            issues.append({"code":"SCENE_GEOMETRY_CHANGED","scene_id":sid,
                           "detail":"Physical case geometry was altered by catalog fallback."})

    storyboard_map = []
    for sc in output.get("scenes") or []:
        sid=sc.get("scene_id")
        st=sc.get("staging") or {}
        spec=st.get("spec") or {}
        req=sc.get("visual_requirements") or {}
        storyboard_map.append({
            "scene_id":sid,
            "scenario":st.get("recipe_id") or st.get("setting"),
            "background":spec.get("backdrop") or (spec.get("wall") or {}).get("style"),
            "materials":sorted({x.get("type") for x in spec.get("items") or []
                                if isinstance(x,dict) and x.get("type")}),
            "cast":sorted({x.get("cast_id") for x in st.get("figures") or []
                           if isinstance(x,dict) and x.get("cast_id")}),
            "actions":req.get("actions") or [],
            "sounds":req.get("sound_cues") or [],
            "claims":req.get("evidence_claim_ids") or [],
            "ready":not any(x.get("scene_id")==sid for x in issues),
        })
    report={
        "version":1,"mode":"preproduction_no_render",
        "case_id":(sb.get("case") or {}).get("case_id"),
        "ready_for_render":not issues,
        "publication_authorized":False,
        "scene_count":len(storyboard_map),
        "scenes":storyboard_map,
        "blocking":issues,"review":reviews,
        "catalog_notes":substitutions,
        "historical_reconstruction":history,
        "narration_visual_lock":phrase_visual,
        "development_tasks":[{"scene_id":x.get("scene_id"),"code":x.get("code"),
                              "needed":x.get("detail") or x.get("fix")}
                             for x in issues],
        "post_render_required":["actual delivered actions","audio timing",
                                "camera and collision verification",
                                "cut continuity","owner visual approval"],
    }
    return output, report


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("storyboard")
    cli.add_argument("--report")
    a=cli.parse_args()
    sb=json.loads(Path(a.storyboard).read_text(encoding="utf-8"))
    _, report=run(sb)
    rendered=json.dumps(report,ensure_ascii=False,indent=2)+"\n"
    if a.report:
        Path(a.report).write_text(rendered,encoding="utf-8")
    print(rendered)
    return 0 if report["ready_for_render"] else 2


if __name__=="__main__":
    raise SystemExit(main())
