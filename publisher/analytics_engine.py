#!/usr/bin/env python3
"""ORYNAX cross-platform longitudinal analytics. Read-only aggregation.

No impressions/views are guessed, 0 is different from missing, and metrics
from different networks are not directly assumed to use identical definitions.
Run on snapshots from the analytics branch. No external service needed.
"""
from collections import defaultdict
from datetime import datetime,timezone
from statistics import median
from pathlib import Path
import argparse,csv,html,json,math,re
from analytics_quality import reconcile, milestones as metric_milestones

NETWORKS=("youtube","tiktok","instagram")
COUNT_METRICS=("views","reactions","comments","shares","saves","reach",
               "impressions","averageTimeWatched","follows")
TAXONOMY={
 "unsolved_mystery":["unsolved","disappeared","missing","unknown","mystery","vanished","cooper"],
 "historical_heist":["heist","robbery","museum","stolen","theft","ransom","hijack"],
 "poisoning":["poison","cyanide","tylenol","medicine","capsule"],
 "kidnapping":["kidnap","abduct","lindbergh"],
 "serial_crime":["serial","multiple victims"],
 "court_case":["trial","convicted","court","sentence","verdict"],
 "forensic_breakthrough":["dna","fingerprint","forensic","evidence","trace"],
 "historical_homicide":["murder","murders","homicide","killer","slaying","killed"]
}
HASTAG=re.compile(r"(?<!\w)#[\w]+",re.UNICODE)

def classify(topic,override=None):
    if override:
        if not isinstance(override,list) or any(t not in TAXONOMY for t in override):
            raise ValueError("Unrecognized story taxonomy override")
        return sorted(set(override))
    low=(topic or "").lower()
    tags=[cat for cat,phrases in TAXONOMY.items() if any(re.search(r"\b"+re.escape(p)+r"\b",low) for p in phrases)]
    return tags or ["other"]

def hashtags(text):
    return list(dict.fromkeys(s.lower() for s in HASTAG.findall(text or "")))

def number(x):
    if isinstance(x,bool) or x is None:return None
    try:
        val=float(x)
        return val if math.isfinite(val) and val>=0 else None
    except (TypeError,ValueError):return None

def normalize_metrics(metrics):
    out={}
    for obj in metrics or []:
        key=obj.get("type")
        value=number(obj.get("value"))
        if key and value is not None:
            out[key]=value
    return out

def rates(metrics):
    result={}
    views=number(metrics.get("views"))
    likes=number(metrics.get("reactions"))
    comments=number(metrics.get("comments"))
    for name,numer in (("like_per_view",likes),("comment_per_view",comments)):
        result[name]=round(numer/views*100,3) if views and numer is not None else None
    if views and likes is not None and comments is not None:
        result["interactions_per_view"]=round((likes+comments)/views*100,3)
    else:result["interactions_per_view"]=None
    return result

def episode_meta(episode,editorials):
    doc=editorials.get(episode,{})
    title=doc.get("case_name") or episode
    topics=classify(title+" "+doc.get("verified_summary",""),doc.get("topic_tags"))
    return {"case_name":title,"topics":topics}

def watch_ratio(metrics,duration):
    """Retención aproximada: segundos medios vistos / duración del vídeo. None si falta cualquiera de los dos."""
    avg=number(metrics.get("averageTimeWatched"))
    if avg is None or not duration:return None
    return round(avg/duration,3)

def like_ratio_age_milestones(rows, asof):
    """Likes per hundred views using one exact 24h-age-matched observation."""
    from analytics_quality import age_window, WINDOWS, NATIVE_SOURCES, quality
    result={}
    for label,(target,_) in WINDOWS.items():
        candidates=[]
        for row in rows:
            age=age_window(row,label)
            if age is None or row.get("status")!="sent":
                continue
            metrics=row.get("metrics") or {}
            views=number(metrics.get("views"))
            likes=number(metrics.get("reactions"))
            if not views or likes is None:
                continue
            if likes==0 and row.get("source") not in NATIVE_SOURCES:
                if quality(row,"reactions",asof)!="confirmed":
                    continue
            candidates.append((int(row.get("source") in NATIVE_SOURCES),
                               -abs(age-target),row.get("metrics_updated_at") or "",
                               round(likes/views*100,4)))
        candidates.sort(reverse=True)
        result[label]=candidates[0][-1] if candidates else None
    return result


def analyze(snapshots,editorials=None,asof=None,durations=None,manifest_meta=None):
    editorials=editorials or {}
    durations=durations or {}
    manifest_meta=manifest_meta or {}
    asof=asof or datetime.now(timezone.utc).isoformat()
    # Each snapshot: post_id, episode_id, platform, observed_at, status,
    # sent_at, text, metrics {views:..}, metrics_updated_at, source.
    series=defaultdict(list)
    for raw in snapshots:
        platform=raw.get("platform")
        if platform not in NETWORKS:continue
        episode=raw.get("episode_id")
        pid=raw.get("post_id")
        observed=raw.get("observed_at")
        if not episode or not pid or not observed:continue
        metrics=raw.get("metrics")
        if not isinstance(metrics,dict):metrics=normalize_metrics(metrics)
        rec={**raw,"metrics":metrics}
        rec["hashtags"]=hashtags(rec.get("text",""))
        series[(str(pid),platform,episode)].append(rec)

    latest=[]
    for (pid,platform,episode),values in series.items():
        values.sort(key=lambda a:a["observed_at"])
        # If metrics absent on latest poll, retain last known metric snapshot but mark staleness.
        current=next((r for r in reversed(values)
                      if r.get("source") not in ("youtube_studio_export", "youtube_analytics_api",
                                                "tiktok_native_export", "tiktok_analytics_api",
                                                "instagram_insights_export", "instagram_graph_api")),
                     values[-1])
        reported=[v for v in values if v["metrics"] and v.get("status")=="sent" and v.get("sent_at")]
        measured=reported[-1] if reported else None
        quality=reconcile(reported,asof) if reported else reconcile(values,asof)
        metrics=quality["metrics"] if reported else {}
        meta=episode_meta(episode,editorials)
        production=manifest_meta.get(episode,{})
        native_ids={str(v.get("native_post_id")) for v in values
                    if isinstance(v.get("native_post_id"),str) and v["native_post_id"].strip()}
        # A buffer post must never aggregate two different native video IDs:
        # this can indicate misattribution or accidental reused ledger keys.
        native_post_id=next(iter(native_ids)) if len(native_ids)==1 else None
        rates_now=rates(metrics)
        try:
            started=datetime.fromisoformat((current.get("sent_at") or "").replace("Z","+00:00"))
            age_hours=(datetime.fromisoformat(asof.replace("Z","+00:00"))-started).total_seconds()/3600
        except (ValueError,TypeError):age_hours=None
        # Sampling age is computed from the actual metrics update timestamp,
        # not from a later Buffer poll. This rejects the old 48-hour grace
        # period that compared 24h and 72h views as though equivalent.
        milestones=metric_milestones(reported,asof)
        watched_s_at_age=metric_milestones(reported,asof,metric="averageTimeWatched")
        like_ratio_at_age=like_ratio_age_milestones(reported,asof)
        elapsed_video_s=durations.get(episode) or production.get("video_duration_s")
        watch_ratio_at_age={
            window: round(seconds/elapsed_video_s,4)
            if number(seconds) is not None and elapsed_video_s else None
            for window,seconds in watched_s_at_age.items()
        }
        baseline=reported[0]["metrics"] if reported else {}
        growth=None
        if len(reported)>1 and number(metrics.get("views")) is not None and number(baseline.get("views")) is not None:
            growth=metrics["views"]-baseline["views"]
        latest.append({
            "episode_id":episode,"post_id":pid,"platform":platform,
            "native_post_id":native_post_id,
            "identity_conflict":len(native_ids)>1,
            "title":meta["case_name"],"topics":meta["topics"],
            "status":current.get("status"),"sent_at":current.get("sent_at"),
            "external_link":current.get("external_link"),
            "metrics":metrics,
            "metrics_missing":not any(v is not None for v in metrics.values()),
            "metric_status":quality["metric_status"],
            "metric_sources":quality["metric_sources"],
            "metric_updated_at":quality["metric_updated_at"],
            "metrics_quality_status":(
                "confirmed" if quality["metric_status"]["views"]=="confirmed"
                else quality["metric_status"]["views"]),
            "metrics_updated_at":quality["metric_updated_at"]["views"],
            "observed_at":current["observed_at"],
            "last_metric_observed":measured.get("observed_at") if measured else None,
            "hashtags":current["hashtags"],"rates":rates_now,
            "view_growth_since_first_snapshot":growth,"view_milestones":milestones,
            "watch_seconds_milestones":watched_s_at_age,
            "watch_ratio_milestones":watch_ratio_at_age,
            "like_per_view_milestones":like_ratio_at_age,
            "age_hours":round(age_hours,1) if age_hours is not None else None,
            "video_duration_s":durations.get(episode) or production.get("video_duration_s"),
            "engine_version":production.get("engine_version"),
            "engine_commit":production.get("engine_commit"),
            "hook_type":production.get("hook_type"),
            "narrative_variant":production.get("narrative_variant"),
            "visual_variant":production.get("visual_variant"),
            "scene_types":production.get("scene_types"),
            "visual_progression_features":production.get("visual_progression_features"),
            "narrative_modules":production.get("narrative_modules"),
            "case_id":production.get("case_id"),
            "avg_watch_ratio":watch_ratio(metrics,durations.get(episode) or production.get("video_duration_s")),
            "average_percent_viewed":number(metrics.get("averagePercentViewed")),
            "retention_curve":metrics.get("retentionCurve"),
            "avg_watch_s":number(metrics.get("averageTimeWatched")),
            "sample_count":len(values)
        })
    latest.sort(key=lambda r:(r["platform"],r["episode_id"]))
    platform_reports={}
    topic_reports={}
    hashtag_reports={}
    for platform in NETWORKS:
        posts=[p for p in latest if p["platform"]==platform and p["status"]=="sent"]
        viewful=[p for p in posts if number(p["metrics"].get("views")) is not None]
        values=[p["metrics"]["views"] for p in viewful]
        mid=median(values) if values else None
        comparable=[number(p["view_milestones"].get("24h")) for p in posts]
        comparable=[v for v in comparable if v is not None]
        mid_24h=median(comparable) if len(comparable)>=5 else None
        underperform=[]
        for p in posts:
            views=number(p["view_milestones"].get("24h"))
            if views is None or mid_24h is None:
                continue
            if views<0.25*mid_24h:
                underperform.append({"episode_id":p["episode_id"],"views":views,
                                     "benchmark":mid_24h,
                                     "reason":"below_25pct_24h_platform_median"})
        platform_reports[platform]={
            "published_count":len(posts),"measured_post_count":len(viewful),
            "total_observed_views":sum(values) if viewful or not posts else None,
            "median_views":mid,"median_views_24h":mid_24h,
            "measured_24h_count":len(comparable),
            "total_reactions":(
                sum(number(p["metrics"].get("reactions")) or 0 for p in posts)
                if any(number(p["metrics"].get("reactions")) is not None for p in posts)
                else (0 if not posts else None)),
            "total_comments":(
                sum(number(p["metrics"].get("comments")) or 0 for p in posts)
                if any(number(p["metrics"].get("comments")) is not None for p in posts)
                else (0 if not posts else None)),
            "missing_metrics_count":sum(p["metrics_missing"] for p in posts),
            "underperforming":underperform,
            "definition_warning":"views, reach and impressions can differ among platforms; only within-network rankings are comparable"
        }
        for name,extractor,store in (
            ("topic",lambda p:p["topics"],topic_reports),
            ("hashtag",lambda p:p["hashtags"],hashtag_reports)):
            groups=defaultdict(list)
            for p in posts:
                if number(p["metrics"].get("views")) is None:continue
                for key in extractor(p):groups[key].append(p)
            rows=[]
            for group,items in groups.items():
                views=[x["metrics"]["views"] for x in items]
                reaction_rates=[x["rates"]["like_per_view"] for x in items if x["rates"]["like_per_view"] is not None]
                comment_rates=[x["rates"]["comment_per_view"] for x in items if x["rates"]["comment_per_view"] is not None]
                rows.append({"name":group,"posts":len(items),"median_views":median(views),
                             "relative_median_vs_platform_pct":round(100*(median(views)/mid-1),1) if mid and len(items)>=5 else None,
                             "median_like_rate":median(reaction_rates) if reaction_rates else None,
                             "median_comment_rate":median(comment_rates) if comment_rates else None,
                             "evidence":"insufficient" if len(items)<5 else "observational",
                             "caution":"Association only. Hashtags and subjects are confounded by topic, age, posting time, and creative."})
            rows.sort(key=lambda x:(-x["posts"],-x["median_views"]))
            store[platform]=rows

    channel_progress={}
    for platform in NETWORKS:
        daily=defaultdict(lambda:{"observed_views":0,"published_posts":0,"measured_posts":0})
        for p in latest:
            if p["platform"]!=platform:continue
            dt=p.get("sent_at")
            if not dt or p["status"]!="sent":continue
            day=dt[:10]
            daily[day]["published_posts"]+=1
            if number(p["metrics"].get("views")) is not None:
                daily[day]["observed_views"]+=p["metrics"]["views"]
                daily[day]["measured_posts"]+=1
        channel_progress[platform]=[{"date":day,**values} for day,values in sorted(daily.items())]
    # Day-by-day REAL observation series (not publication-date cohorts).
    # Missing metrics are left missing; never converted to zero.
    dates=sorted({v["observed_at"][:10] for seq in series.values() for v in seq})
    observed_progress={}
    for platform in NETWORKS:
        records=[]
        for day in dates:
            view_total=0;count=0;tracked=0
            for (post_id,net,ep),seq in series.items():
                if net!=platform:continue
                available=[v for v in seq if v["observed_at"][:10]<=day]
                if not available:continue
                latest_day=max(available,key=lambda x:x["observed_at"])
                tracked+=1
                valid=[v for v in available if v.get("status")=="sent"
                       and number(v["metrics"].get("views")) is not None]
                if valid:
                    last=max(valid,key=lambda x:x["observed_at"])
                    view_total+=last["metrics"]["views"];count+=1
            records.append({"date":day,"tracked_posts":tracked,"measured_posts":count,
                            "total_observed_views":view_total if count else None})
        observed_progress[platform]=records

    comparisons=defaultdict(dict)
    for item in latest:
        comparisons[item["episode_id"]][item["platform"]]={
            "status":item["status"],"views":item["metrics"].get("views"),
            "likes":item["metrics"].get("reactions"),
            "comments":item["metrics"].get("comments"),
            "like_rate":item["rates"]["like_per_view"],
            "comment_rate":item["rates"]["comment_per_view"]}
    from retention_experiment import measure as measure_duration_trial
    from learning_advisor import advise as derive_observational_learning
    return {"generated_at":asof,
            "learning":derive_observational_learning(latest),"method":"timestamped native/Buffer observations, no imputation of missing data",
            "duration_experiment":measure_duration_trial(latest),
            "posts":latest,"platforms":platform_reports,"episode_comparison":dict(comparisons),
            "observed_channel_growth":observed_progress,"topics":topic_reports,
            "hashtags":hashtag_reports,"channel_progress":channel_progress,
            "limitations":[
                "Performance by hashtag/topic is correlation, not proof of causation.",
                "Buffer can lag behind native platform metrics; a stale Buffer zero is not a confirmed zero.",
                "Window comparisons require actual metric timestamps close to 1, 6, 24, 72 hours or 7 days.",
                "Channel follower/subscriber totals require separate authorized native integrations or official exports.",
                "Comment counts do not reveal comment sentiment; no comment text is collected.",
                "For performance comparisons, use posts of similar age and platform."
            ]}

def render_html(report):
    safe=lambda s:html.escape(str(s if s is not None else "—"))
    t=['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">']
    t.append('<title>ORYNAX Analytics</title><style>body{background:#111720;color:#eee;font-family:system-ui;margin:auto;max-width:1200px;padding:24px} h1,h2{color:#fff} .muted{color:#9daabc}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:12px;border-bottom:1px solid #303c4b;text-align:left}section{margin:32px 0}a{color:#9acaff} .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px} .card{border:1px solid #384253;border-radius:12px;padding:20px}small{color:#9daabc}</style></head><body>')
    t.append('<h1>ORYNAX · Social performance</h1><p class="muted">Last report: '+safe(report["generated_at"])+' · Real metrics only, no simulated data</p>')
    t.append('<div class="cards">')
    for p,v in report["platforms"].items():
        t.append('<div class="card"><h2>'+safe(p.title())+'</h2><strong>'+safe(v["total_observed_views"])+' views</strong><p>'+safe(v["published_count"])+' posts; '+safe(v["measured_post_count"])+' measured</p><small>Median views: '+safe(v["median_views"])+'</small></div>')
    t.append('</div>')
    t.append('<section><h2>Channel evolution · observed views</h2>')
    for platform,days in report.get("observed_channel_growth",{}).items():
        t.append('<h3>'+safe(platform.title())+'</h3>')
        t.append('<table><tr><th>Snapshot date</th><th>Tracked posts</th><th>Posts with views data</th><th>Total observed views</th></tr>')
        for d in days[-30:]:
            t.append('<tr>'+''.join('<td>'+safe(d[k])+'</td>' for k in ("date","tracked_posts","measured_posts","total_observed_views"))+'</tr>')
        t.append('</table>')
    t.append('</section>')
    t.append('<section><h2>Every video · Every platform</h2><table><tr><th>Network</th><th>Case</th><th>Status</th><th>Views</th><th>Likes / reactions</th><th>Comments</th><th>Like rate</th><th>Comment rate</th></tr>')
    for p in report["posts"]:
        m=p["metrics"];rt=p["rates"]
        t.append('<tr><td>'+safe(p["platform"])+'</td><td>'+safe(p["title"])+'</td><td>'+safe(p["metrics_quality_status"])+'</td><td>'+safe(m.get("views"))+'</td><td>'+safe(m.get("reactions"))+'</td><td>'+safe(m.get("comments"))+'</td><td>'+safe(rt["like_per_view"])+'</td><td>'+safe(rt["comment_per_view"])+'</td></tr>')
    t.append('</table></section>')
    for key,label in (("topics","Story category performance"),("hashtags","Hashtag associations")):
        t.append('<section><h2>'+label+'</h2>')
        for platform,rows in report[key].items():
            t.append('<h3>'+safe(platform.title())+'</h3><table><tr><th>'+("Topic" if key=="topics" else "Hashtag")+'</th><th>Posts</th><th>Median views</th><th>Median likes %</th><th>Median comments %</th><th>Evidence</th></tr>')
            for row in rows:
                t.append('<tr>'+''.join('<td>'+safe(row.get(k))+'</td>' for k in ("name","posts","median_views","median_like_rate","median_comment_rate","evidence"))+'</tr>')
            t.append('</table>')
        t.append('</section>')
    t.append('<section><h2>Data quality and interpretation</h2><ul>')
    for item in report["limitations"]:t.append('<li>'+safe(item)+'</li>')
    t.append('</ul></section></body></html>')
    return "\n".join(t)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--snapshots",required=True)
    ap.add_argument("--editorials",default="publisher/editorials")
    ap.add_argument("--output",required=True)
    ap.add_argument("--html",required=True)
    ap.add_argument("--csv-dir",required=False)
    ap.add_argument("--manifests",required=False,help="manifests from renders branch; metadata and duration")
    ap.add_argument("--native-dir",required=False,help="optional authorized native export JSON directory")
    args=ap.parse_args()
    records=[]
    collection_errors=[]
    for file in sorted(Path(args.snapshots).glob("*.json")):
        data=json.loads(file.read_text(encoding="utf-8"))
        records.extend(data if isinstance(data,list) else data.get("snapshots",[]))
        if isinstance(data,dict):
            collection_errors.extend(data.get("errors") or [])
    if args.native_dir:
        from native_metrics import load_dir
        records.extend(load_dir(args.native_dir))
    ed={}
    for p in Path(args.editorials).glob("*.json"):
        item=json.loads(p.read_text(encoding="utf-8"))
        if item.get("episode_id"):ed[item["episode_id"]]=item
    durations={}
    production={}
    if args.manifests:
        for m in Path(args.manifests).glob("*/manifest.json"):
            try:
                man=json.loads(m.read_text(encoding="utf-8"))
                episode=man["episode_id"]
                duration=(man.get("video") or {}).get("duration_s")
                if duration is not None:
                    durations[episode]=float(duration)
                production[episode]={
                    "video_duration_s":durations.get(episode),
                    "engine_commit":(man.get("engine") or {}).get("commit"),
                    "hook_type":(man.get("engine") or {}).get("hook_type"),
                    "engine_version":(man.get("engine") or {}).get("version"),
                    "narrative_variant":(man.get("experiment") or {}).get("arm"),
                    "visual_variant":(man.get("engine") or {}).get("visual_variant"),
                    "narrative_modules":(man.get("engine") or {}).get("narrative_modules"),
                    "scene_types":(man.get("engine") or {}).get("scene_types"),
                    "visual_progression_features":(man.get("visual_progression") or {}).get("features"),
                    "case_id":(man.get("case") or {}).get("case_id"),
                }
            except (ValueError,KeyError,TypeError):
                continue
    result=analyze(records,ed,durations=durations,manifest_meta=production)
    result["collection_errors"]=collection_errors
    result["native_exports_loaded"]=bool(args.native_dir) and Path(args.native_dir).is_dir()
    Path(args.output).write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    Path(args.html).write_text(render_html(result),encoding="utf-8")
    if args.csv_dir:
        d=Path(args.csv_dir);d.mkdir(parents=True,exist_ok=True)
        with (d/"orynax_posts.csv").open("w",newline="",encoding="utf-8-sig") as stream:
            w=csv.writer(stream)
            w.writerow(["episode_id","platform","post_id","status","date_published","topics","hashtags",
                        "views","likes","comments","shares","saves","reach","impressions",
                        "like_rate_pct","comment_rate_pct","view_growth","metrics_updated_at","external_url",
                        "video_duration_s","avg_watch_s","avg_watch_ratio",
                        "engine_commit","engine_version","case_id",
                        "narrative_variant","visual_variant","narrative_modules",
                        "metrics_quality_status","views_source","views_metric_updated_at",
                        "native_post_id","native_identity_conflict",
                        "views_1h","views_6h","views_24h","views_72h","views_7d",
                        "avg_pct_viewed","completion_rate","follows","retention_curve_source"])
            for p in result["posts"]:
                m=p["metrics"];v=p["rates"]
                w.writerow([p["episode_id"],p["platform"],p["post_id"],p["status"],p["sent_at"],
                            ";".join(p["topics"]),";".join(p["hashtags"]),
                            *[m.get(k) for k in ("views","reactions","comments","shares","saves","reach","impressions")],
                            v["like_per_view"],v["comment_per_view"],p["view_growth_since_first_snapshot"],
                            p["metrics_updated_at"],p["external_link"],
                            p.get("video_duration_s"),m.get("averageTimeWatched"),p.get("avg_watch_ratio"),
                            p.get("engine_commit"),p.get("engine_version"),p.get("case_id"),
                            p.get("narrative_variant"),p.get("visual_variant"),
                            json.dumps(p.get("narrative_modules"),ensure_ascii=False) if p.get("narrative_modules") else None,
                            p.get("metrics_quality_status"),
                            p.get("metric_sources",{}).get("views"),
                            p.get("metric_updated_at",{}).get("views"),
                            p.get("native_post_id"),p.get("identity_conflict"),
                            *[p["view_milestones"].get(k) for k in ("1h","6h","24h","72h","7d")],
                            m.get("averagePercentViewed"),m.get("completionRate"),
                            m.get("follows"),p.get("metric_sources",{}).get("retentionCurve")])
        with (d/"orynax_cohorts.csv").open("w",newline="",encoding="utf-8-sig") as stream:
            w=csv.writer(stream);w.writerow(["platform","dimension","value","videos","median_views",
                    "median_like_rate_pct","median_comment_rate_pct","evidence"])
            for dimension in ("topics","hashtags"):
                for platform,rows in result[dimension].items():
                    for item in rows:w.writerow([platform,dimension,item["name"],item["posts"],
                          item["median_views"],item["median_like_rate"],item["median_comment_rate"],item["evidence"]])
    print("ORYNAX analysis:",len(result["posts"]),"tracked network posts")
if __name__=="__main__":main()
