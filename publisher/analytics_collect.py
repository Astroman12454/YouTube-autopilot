#!/usr/bin/env python3
"""ORYNAX ingestion from the already-authorized Buffer personal API and Issue ledger.

Read-only API calls. Preserves metrics absence (not fake zeros). Collects sent,
scheduled, failed and draft posts; status is recorded separately from metrics.
Only posts carrying an ORYNAX-PUBLISH-CLAIM marker and confirmed Buffer ID are
included. Future native API adapters may add follower/retention metrics.
"""
import argparse,datetime,json,os,re,subprocess,urllib.error,urllib.request
from pathlib import Path
from analytics_engine import normalize_metrics

POST_ID_PATTERN=re.compile(r"ORYNAX-PUBLISH-CLAIM:([a-z0-9-]+-en):(youtube|tiktok|instagram):[a-f0-9]{64}[^\n]*?BUFFER_POST_ID:([A-Za-z0-9_-]+)")
ENDPOINT="https://api.buffer.com"

def ledger_posts(comment_bodies):
    results={}
    for body in comment_bodies:
        for ep,platform,postid in POST_ID_PATTERN.findall(body):
            key=(ep,platform)
            if key in results and results[key]!=postid:
                raise ValueError("Conflicting Buffer IDs in publication ledger")
            results[key]=postid
    return [{"episode_id":ep,"platform":network,"post_id":pid}
            for (ep,network),pid in sorted(results.items())]

PRODUCTION_DIR=Path(__file__).resolve().parents[1]/"produccion"
NETWORKS=("youtube","tiktok","instagram")

def production_posts(root=PRODUCTION_DIR):
    """Episodios de produccion/<slug>/ (terror desde dic. 2026): no pasan por el Issue #1, así que el colector no los veía
    y el histórico se quedó en los true crime de noviembre. Se vinculan con
    publicacion.json -> "buffer_post_ids": {"youtube": "...", "tiktok": "...", "instagram": "..."}."""
    out=[]
    for pub in sorted(Path(root).glob("*/publicacion.json")):
        try:
            data=json.loads(pub.read_text(encoding="utf-8"))
        except (OSError,ValueError):
            continue
        ids=data.get("buffer_post_ids") or {}
        ep=data.get("episode_id") or pub.parent.name
        for net in NETWORKS:
            pid=ids.get(net)
            if isinstance(pid,str) and re.fullmatch(r"[A-Za-z0-9_-]+",pid):
                out.append({"episode_id":ep,"platform":net,"post_id":pid})
    return out

def merge_ledgers(*ledgers):
    seen={}
    for ledger in ledgers:
        for item in ledger:
            key=(item["episode_id"],item["platform"])
            if key in seen and seen[key]["post_id"]!=item["post_id"]:
                raise ValueError("Conflicting Buffer IDs for "+item["episode_id"]+" "+item["platform"])
            seen[key]=item
    return [seen[k] for k in sorted(seen)]

def github_comments(repo,token):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",repo):
        raise ValueError("Unexpected repository")
    result=[];page=1
    while page<=20:
        url=f"https://api.github.com/repos/{repo}/issues/1/comments?per_page=100&page={page}"
        headers={"Accept":"application/vnd.github+json","Authorization":"Bearer "+token}
        with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=30) as resp:
            chunk=json.load(resp)
        if not isinstance(chunk,list):raise ValueError("Invalid GitHub issue payload")
        result.extend(str(x.get("body","")) for x in chunk)
        if len(chunk)<100:return result
        page+=1
    raise RuntimeError("Issue ledger exceeds 2000 comments; pagination limit reached")

def buffer_post(post_id,api_key):
    query=("query ORYNAXPostStats { post(input: { id: "+json.dumps(post_id)+" }) "
           "{ id channelId channelService status sentAt dueAt externalLink text "
           "metrics { type value unit } metricsUpdatedAt } }")
    req=urllib.request.Request(ENDPOINT,method="POST",
        data=json.dumps({"query":query}).encode("utf-8"),
        headers={"Authorization":"Bearer "+api_key,"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=35) as resp:
            out=json.load(resp)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Buffer read-only metrics HTTP {e.code}") from None
    except urllib.error.URLError:
        raise RuntimeError("Buffer metrics connection failed") from None
    if out.get("errors"):
        raise RuntimeError("Buffer GraphQL metrics query rejected")
    post=(out.get("data") or {}).get("post")
    if not isinstance(post,dict) or str(post.get("id"))!=str(post_id):
        raise RuntimeError("Unrecognized post ID")
    return post

def collect(ledger,fetch,now=None):
    now=now or datetime.datetime.now(datetime.timezone.utc).isoformat()
    rows=[];errors=[]
    for item in ledger:
        try:
            data=fetch(item["post_id"])
            service=str(data.get("channelService","")).lower()
            if service and service!=item["platform"]:
                raise RuntimeError("Buffer post belongs to wrong social network")
            metrics=data.get("metrics") if data.get("status")=="sent" else None
            rows.append({
                **item,"observed_at":now,"status":data.get("status"),
                "sent_at":data.get("sentAt"),"due_at":data.get("dueAt"),
                "external_link":data.get("externalLink"),"text":data.get("text",""),
                "metrics":normalize_metrics(metrics) if metrics is not None else None,
                "metrics_updated_at":data.get("metricsUpdatedAt"),
                "source":"buffer_graphql_personal_key",
                "metrics_available":metrics is not None,
            })
        except Exception as e:
            errors.append({"episode_id":item["episode_id"],"platform":item["platform"],
                           "post_id":item.get("post_id"),
                           "observed_at":now,
                           "source":"buffer_graphql_personal_key",
                           "error":type(e).__name__})
    return {"observed_at":now,"snapshots":rows,"errors":errors,
            "tracked_posts":len(ledger),"retrieved":len(rows)}

def main():
    a=argparse.ArgumentParser()
    a.add_argument("--output",required=True)
    args=a.parse_args()
    api_key=os.getenv("BUFFER_API_KEY")
    repo=os.getenv("GITHUB_REPOSITORY","")
    token=os.getenv("GH_TOKEN") or os.getenv("GITHUB_TOKEN")
    if not api_key or not repo or not token:
        raise SystemExit("Missing read-only API credentials, cannot invent performance")
    ledger=merge_ledgers(ledger_posts(github_comments(repo,token)),production_posts())
    result=collect(ledger,lambda pid:buffer_post(pid,api_key))
    Path(args.output).write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(f"ORYNAX metrics captured {result['retrieved']}/{result['tracked_posts']} posts; errors {len(result['errors'])}")
    if result["errors"]:
        print("WARNING: Partial Buffer retrieval; errors preserved in the analytics snapshot.",
              flush=True)
if __name__=="__main__":main()
