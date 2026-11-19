#!/usr/bin/env python3
"""One-time authorized share-now on EXISTING D.B. Cooper Buffer posts only.

Never creates posts, does not touch YouTube, checks exact post IDs, status,
automatic scheduling, provenance, and textual identity. Fail closed on unknown
API responses. Requires ACTIONS_OWNER_APPROVED=YES, GITHUB_ACTOR owner and
ORYNAX_COOPER_SEND_NOW=YES; no secrets in logs.
"""
import json, os, urllib.request, urllib.error, sys
from datetime import datetime, timezone

API="https://api.buffer.com"
POSTS={"instagram":"6afe280ac462756e9e235955",
       "tiktok":"6afe2807ebd4409dc9fe0cb7"}
EPISODE="2026-11-18-db-cooper-flight-305-01-en"
def call(query, token):
    req=urllib.request.Request(API,data=json.dumps({"query":query}).encode(),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"},method="POST")
    with urllib.request.urlopen(req,timeout=35) as r:
        data=json.load(r)
    if data.get("errors"):raise RuntimeError("Buffer GraphQL rejected request")
    return data.get("data") or {}

def inspect(post_id, token):
    q="query { post(input:{id:"+json.dumps(post_id)+"}) { id status schedulingType text externalLink channelId } }"
    p=call(q,token).get("post") or {}
    if p.get("id")!=post_id or p.get("status") not in {"scheduled","sending","sent"}:
        raise RuntimeError("Post not identifiable or unexpected state; manual check required")
    if p.get("schedulingType")!="automatic" or "cooper" not in str(p.get("text","")).lower():
        raise RuntimeError("Post not matching expected D.B. Cooper automatic post")
    return p

def main():
    if os.getenv("ORYNAX_COOPER_SEND_NOW")!="YES" or os.getenv("ACTIONS_OWNER_APPROVED")!="YES":
        raise SystemExit("Safety flags not enabled")
    if os.getenv("GITHUB_ACTOR")!=os.getenv("GITHUB_REPOSITORY_OWNER"):
        raise SystemExit("Repository owner only")
    token=os.environ["BUFFER_API_KEY"]
    report={"episode_id":EPISODE,"attempted":[],"results":{},"checked_at":datetime.now(timezone.utc).isoformat()}
    for network,post_id in POSTS.items():
        p=inspect(post_id,token)
        if p["status"]=="sent":
            report["results"][network]={"status":"ALREADY_SENT","post_id":post_id,"external_link":p.get("externalLink")}
            print(network,"already sent; no action")
            continue
        if p["status"]=="sending":
            report["results"][network]={"status":"ALREADY_SENDING","post_id":post_id}
            print(network,"already sending; no action")
            continue
        # Edit the SAME post to shareNow. This is NOT createPost.
        q=("mutation { editPost(input:{id:"+json.dumps(post_id)+", mode:shareNow, schedulingType:automatic}) "
           "{ ... on PostActionSuccess {post{id status externalLink}} ... on MutationError {message} } }")
        report["attempted"].append(network)
        try:
            result=call(q,token).get("editPost") or {}
            if "post" not in result or result["post"].get("id")!=post_id:
                raise RuntimeError("Buffer did not confirm updated original post")
            refreshed=inspect(post_id,token)
            report["results"][network]={"status":refreshed["status"],"post_id":post_id,"external_link":refreshed.get("externalLink"),"mutation_ack":True}
            print(network,"shareNow accepted, current status:",refreshed["status"])
        except Exception as exc:
            report["results"][network]={"status":"AMBIGUOUS_RECONCILE_MANUALLY","post_id":post_id,"error_type":exc.__class__.__name__}
            print(network,"ambiguous response; do not retry",file=sys.stderr)
            break
    with open("/tmp/orynax-cooper-send-now.json","w") as f:json.dump(report,f,indent=2)
    if any(x["status"]=="AMBIGUOUS_RECONCILE_MANUALLY" for x in report["results"].values()):
        raise SystemExit("Ambiguous publication; reconcile in Buffer, never retry blindly")
if __name__=="__main__":main()
