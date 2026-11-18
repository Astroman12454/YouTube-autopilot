#!/usr/bin/env python3
"""Read-only Buffer reconciliation for posts ORYNAX created earlier.

Strictly no createPost/deletePost mutation. Fail closed if result is ambiguous.
Status is one of draft, needs_approval, scheduled, sending, sent, error.
"""
import argparse,json,os,urllib.error,urllib.request
from pathlib import Path
ENDPOINT="https://api.buffer.com"
KNOWN={"draft","error","needs_approval","scheduled","sending","sent"}

def post_status(post_id,api_key):
    if not isinstance(post_id,str) or not post_id.strip() or len(post_id)>200:
        raise ValueError("Invalid Buffer post ID")
    if not api_key:raise ValueError("Missing Buffer API key")
    query=("query VerifyPost { post(input: { id: "+json.dumps(post_id)+" }) "
           "{ ... on PostSuccess { post { id status channelId dueAt } } "
           "... on MutationError { message } } }")
    request=urllib.request.Request(
       ENDPOINT,data=json.dumps({"query":query}).encode(),
       headers={"Authorization":"Bearer "+api_key,"Content-Type":"application/json"},
       method="POST")
    try:
        with urllib.request.urlopen(request,timeout=35) as resp:
            output=json.load(resp)
    except urllib.error.HTTPError as exc:
        raise RuntimeError("Buffer read-only status HTTP "+str(exc.code)) from None
    if output.get("errors"):
        messages="; ".join(str(e.get("message","unknown"))[:180] for e in output["errors"][:2])
        raise RuntimeError("Buffer post status GraphQL error: "+messages)
    result=(output.get("data") or {}).get("post") or {}
    post=result
    if post.get("id")!=post_id or post.get("status") not in KNOWN:
        raise RuntimeError("Buffer post status missing or ambiguous")
    return {"post_id":post_id,"status":post["status"],
            "channel_id":post.get("channelId"),"due_at":post.get("dueAt"),\n            "scheduling_type":post.get("schedulingType"),"external_link":post.get("externalLink")}

def verify_posts(posts,api_key):
    out={}
    for channel,post_id in posts.items():
        if channel not in ("youtube","instagram","tiktok"):
            raise ValueError("Unsupported channel")
        out[channel]=post_status(post_id,api_key)
    return out

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--posts-file",required=True)
    ap.add_argument("--output",required=True)
    a=ap.parse_args()
    record=json.loads(Path(a.posts_file).read_text())
    posts=record.get("buffer_posts") or {}
    results=verify_posts(posts,os.getenv("BUFFER_API_KEY",""))
    Path(a.output).write_text(json.dumps(results,indent=2)+"\n")
    for channel,info in sorted(results.items()):
        print(channel,info["status"])
if __name__=="__main__":main()
