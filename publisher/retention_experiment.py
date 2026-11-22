"""ORYNAX controlled 16-original duration trial.

A: 25–35 seconds, B: 40–50 seconds. Eight matched thematic pairs
across four days with both groups in each posting slot. This creates
a *plan*, never a publish action or an invented historical claim.

Pairings are editorial strata, not source-verified factual statements.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
CASES = ROOT / "video_engine" / "murder_stories_20.json"
TRIAL_ID = "orynax-duration-v1-16"
PAIRINGS = (
    ("villisca-1912", "setagaya-2000", "household_cases"),
    ("black-dahlia-1947", "zodiac-1969", "high_profile_cold_cases"),
    ("whitechapel-1888", "texarkana-1946", "historical_series"),
    ("julia-wallace-1931", "hall-mills-1922", "historical_investigations"),
    ("lake-bodom-1960", "keddie-1981", "crime_location"),
    ("cleveland-torso-1930s", "axeman-new-orleans-1918", "historic_multiple_cases"),
    ("burger-chef-1978", "gatton-1898", "multiple_victims_cases"),
    ("clutter-family-1959", "kitty-genovese-1964", "documented_solved_cases"),
)


def prepare(pack=None):
    pack = pack or json.loads(CASES.read_text(encoding="utf-8"))
    entries = {c["id"]: c for c in pack["cases"]}
    if len(entries) < 16 or len(PAIRINGS) != 8:
        raise ValueError("Insufficient unique case seeds")
    assignments = []
    for i, (first, second, category) in enumerate(PAIRINGS):
        if first not in entries or second not in entries:
            raise ValueError("Case not found in 20-case source pack")
        day, within_day = divmod(i, 2)
        # Each thematic pair has one A and one B; alternate which slot goes
        # to which group on alternating days to balance times of publication.
        early_arm = "A" if day % 2 == 0 else "B"
        for j, case_id in enumerate((first, second)):
            slot = within_day*2 + j
            arm = early_arm if j == 0 else ("B" if early_arm == "A" else "A")
            case = entries[case_id]
            assignments.append({
                "experiment_id": TRIAL_ID, "case_id": case_id,
                "case_title": case["title"], "arm": arm,
                "target_duration_range_s": [25,35] if arm == "A" else [40,50],
                "preferred_target_s": 30 if arm == "A" else 45,
                "pair_id": f"pair-{i+1:02d}", "editorial_stratum": category,
                "day_index": day + 1, "slot_index": slot + 1,
                "approval_status": "PENDING_PER_CLAIM_VERIFICATION",
                "research_status": case.get("research_status"),
                "publish_automatically": False,
                "publish_same_mp4_to": ["youtube","tiktok","instagram"],
            })
    if len(assignments) != 16 or len({x["case_id"] for x in assignments}) != 16:
        raise ValueError("Trial requires 16 different original stories")
    for day in range(1,5):
        rows = [x for x in assignments if x["day_index"] == day]
        if [x["arm"] for x in rows].count("A") != 2 or len(rows) != 4:
            raise ValueError("Each day requires two arms and four originals")
    for slot in range(1,5):
        rows = [x for x in assignments if x["slot_index"] == slot]
        if sum(x["arm"] == "A" for x in rows) != 2:
            raise ValueError("Both groups must have balanced publication slots")
    return {
        "experiment_id": TRIAL_ID, "status": "PREPARED_NOT_AUTHORIZED_TO_PUBLISH",
        "assignment_count": 16, "source_pack": "video_engine/murder_stories_20.json",
        "fact_check_required": True, "one_original_three_platforms": True,
        "analysis": {"primary":"avg_watch_s / video_duration_s",
                     "secondary":["avg_watch_s","views_24h","views_72h",
                                  "like_per_view","shares_per_view",
                                  "comments_per_view","new_followers_if_available"],
                     "minimum_originals_per_arm":8,
                     "uncertainty":"Exploratory comparisons only; no statistical superiority claim."},
        "slots": assignments,
    }


def measure(posts):
    """Analyze measured posts without pretending networks are independent videos.

    Native watched seconds or % viewed are needed; Buffer-only studies are
    explicitly incomplete. At most one post per episode/network/arm.
    """
    result={}
    for platform in ("youtube","tiktok","instagram"):
        groups={"A":[],"B":[]}
        seen=set()
        for p in posts:
            if p.get("platform") != platform or p.get("status") != "sent":
                continue
            arm=p.get("narrative_variant")
            if arm not in groups:continue
            key=(p["episode_id"],platform)
            if key in seen:continue
            seen.add(key)
            # Only compare retention measured around the same 24h age.
            # Latest watch averages from a 3-hour and a 7-day post are not
            # interchangeable, even when both are genuine observations.
            ratio=(p.get("watch_ratio_milestones") or {}).get("24h")
            if isinstance(ratio,(int,float)) and ratio>=0:
                groups[arm].append((p,ratio))
        vals={arm:[round(x[1],4) for x in records] for arm,records in groups.items()}
        count={arm:len(groups[arm]) for arm in groups}
        enough=all(count[arm]>=8 for arm in ("A","B"))
        med={a:round(median(v),4) if v else None for a,v in vals.items()}
        result[platform]={
            "originals_with_watched_ratio":count,
            "median_watch_ratio":med,
            "state":"EXPLORATORY_ASSOCIATION_ONLY" if enough else "INSUFFICIENT_OBSERVED_RETENTION",
            "delta_B_minus_A":round(med["B"]-med["A"],4) if enough else None,
            "limitations":[
                "Paired topics/slots mitigate but do not remove creative and algorithmic confounding.",
                "Three network publications of one MP4 are one original, not three independent trials.",
                "No per-second dropout inferred without native retention curves.",
                "Small n; observed differences are not proof of a causal duration effect.",
            ],
        }
    return result


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--out",required=True)
    args=parser.parse_args()
    data=prepare()
    target=Path(args.out)
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("ORYNAX: prepared sixteen originals with matched arms; no videos approved or published")


if __name__=="__main__":
    main()
