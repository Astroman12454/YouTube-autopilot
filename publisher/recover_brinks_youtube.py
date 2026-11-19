#!/usr/bin/env python3
"""One-time live recovery for the existing failed Brink's YouTube Buffer post.

No createPost, no TikTok or Instagram side effects. This script checks the
original post's identity and current status before changing anything.
"""
import json,os,urllib.request,sys,pathlib
ID="6afe428ba588bd6687aa118c"
API="https://api.buffer.com"
OUT=pathlib.Path("/tmp/orynax-brinks-youtube-recovery.json")
def query(q):
    req=urllib.request.Request(API,method="POST",data=json.dumps({"query":q}).encode(),headers={"Authorization":"Bearer "+os.environ["BUFFER_API_KEY"],"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=40) as response: out=json.load(response)
    if out.get("errors"):raise RuntimeError("GraphQL returned errors: "+str([e.get("message") for e in out["errors"][:2]]))
    return out.get("data") or {}
def status():
    data=query("query { post(input:{id:"+json.dumps(ID)+"}) { id status schedulingType text externalLink channelId channelService } }")
    p=data.get("post") or {}
    if p.get("id")!=ID or "brink" not in (p.get("text") or "").lower() or p.get("channelService")!="youtube":
        raise RuntimeError("Original post is not verified as ORYNAX Brink's YouTube")
    return p
def record(x):OUT.write_text(json.dumps(x,indent=2)+"\n")
def main():
    if os.getenv("ORYNAX_RETRY_BRINKS_YOUTUBE")!="YES" or os.getenv("GITHUB_REPOSITORY")!="Astroman12454/YouTube-autopilot":
        raise RuntimeError("One-time owner authorization not enabled")
    p=status()
    report={"post_id":ID,"platform":"youtube","initial_status":p["status"],"external_link":p.get("externalLink"),"attempted":False}
    record(report)
    if p["status"]=="sent":
        print("Already sent; no action")
        return
    if p["status"] in {"scheduled","sending"}:
        print("Post already scheduled/sending; no action")
        return
    if p["status"]!="error":
        raise RuntimeError("Unexpected post state; no action")
    # Use existing post ONLY; never create another. Buffer may refuse editPost
    # on failed posts; if so, capture the rejection, do not retry blindly.
    report["attempted"]=True;record(report)
    q='mutation { editPost(input: {id: '+json.dumps(ID)+', mode: shareNow, schedulingType: automatic}) { ... on PostActionSuccess { post { id status externalLink } } ... on MutationError { message } } }'
    try:
        data=query(q).get("editPost") or {}
        if (data.get("post") or {}).get("id")!=ID:
            report["result"]="BUFFER_REJECTED_OR_AMBIGUOUS"
            report["message"]=str(data.get("message","No matching post confirmation"))[:280]
            record(report)
            raise RuntimeError("Buffer did not acknowledge editing the original post")
        new=status()
        report.update(result="BUFFER_ACCEPTED",current_status=new.get("status"),external_link=new.get("externalLink"))
        record(report)
        print("Buffer response status:",new.get("status"))
    except Exception as e:
        if report.get("result")!="BUFFER_ACCEPTED":
            report.setdefault("result","AMBIGUOUS_MANUAL_RECONCILIATION_REQUIRED")
            report["error_type"]=type(e).__name__
            record(report)
        raise
if __name__=="__main__":main()
