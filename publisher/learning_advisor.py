"""Conservative ORYNAX learning adviser over existing real analytics snapshots.

Groups only 24h-age-matched metrics within each social platform. No automated
editorial change, causality claim or artificially populated metric. A title
or visual feature is a correlation at most, and may be confounded by case,
release slot, distribution, audio, audience and age.
"""
from collections import defaultdict
from statistics import median

NETWORKS=("youtube","tiktok","instagram")
MIN_GROUP=5


def _positive(v):
    return isinstance(v,(float,int)) and not isinstance(v,bool) and v>=0


def _features(post):
    tags=list(post.get("topics") or [])
    hook=post.get("hook_type")
    if hook:tags.append("hook:"+str(hook))
    variant=post.get("visual_variant")
    if variant:tags.append("visual:"+str(variant)[:50])
    # Use only measured, age-matched observations. Visual buckets are
    # descriptive associations, never predictions or automatic edit orders.
    for key, value in (post.get("visual_progression_features") or {}).items():
        if key in ("exterior_mix", "actor_action_mix", "location_mix", "camera_mix") and isinstance(value, str):
            tags.append("story_visual:" + key + ":" + value[:40])
    scenes=post.get("scene_types") or []
    for kind in set(scenes):
        tags.append("scene:"+str(kind))
    for item in post.get("narrative_modules") or []:
        module=item.get("module") if isinstance(item,dict) else None
        if module:tags.append("evidence:"+str(module))
    length=post.get("video_duration_s")
    if _positive(length):
        band="short_25_35" if 25<=length<=35 else "long_40_50" if 40<=length<=50 else "other"
        tags.append("duration:"+band)
    return set(tags)


def advise(posts):
    result={}
    for platform in NETWORKS:
        rows=[p for p in posts if p.get("platform")==platform and p.get("status")=="sent"]
        groups=defaultdict(list)
        for post in rows:
            ratio=(post.get("watch_ratio_milestones") or {}).get("24h")
            views=(post.get("view_milestones") or {}).get("24h")
            if not _positive(ratio) or not _positive(views):
                continue
            for feature in _features(post):
                groups[feature].append((post["episode_id"],ratio,views))
        profile=[]
        for name,items in sorted(groups.items()):
            # Deduplicate the same original within a platform/feature; one
            # video repolled at multiple dates is not another observation.
            unique={}
            for episode,ratio,views in items:
                unique[episode]=(ratio,views)
            watch=[r for r,v in unique.values()]
            views=[v for r,v in unique.values()]
            n=len(unique)
            profile.append({
                "feature":name,"originals":n,
                "median_watch_ratio_24h":round(median(watch),4),
                "median_views_24h":median(views),
                "status":"EXPLORATORY_ASSOCIATION_ONLY" if n>=MIN_GROUP else "INSUFFICIENT_SAMPLE",
                "warning":"Nonrandomised observational correlation; not proof the feature caused the result.",
            })
        # Do not overfit: recommendations are ONLY requests for more controlled
        # experimentation when both cohorts have enough observations.
        byname={row["feature"]:row for row in profile}
        questions=[]
        short=byname.get("duration:short_25_35")
        long=byname.get("duration:long_40_50")
        if short and long and min(short["originals"],long["originals"])>=MIN_GROUP:
            questions.append({
                "hypothesis":"duration_association",
                "status":"NEEDS_CONTROLLED_VALIDATION",
                "evidence":{"short_median_watch_ratio":short["median_watch_ratio_24h"],
                            "long_median_watch_ratio":long["median_watch_ratio_24h"]},
                "next_action":"Continue balanced 16-original duration trial; do not adopt a winner yet."
            })
        result[platform]={
            "published_tracked":len(rows),
            "retention_24h_observed":sum(
                _positive((p.get("watch_ratio_milestones") or {}).get("24h")) for p in rows),
            "feature_cohorts":profile,
            "experiment_questions":questions,
            "uncertainty":"Insufficient native retention curves for second-by-second dropout. Associations are not causal.",
        }
    return result
