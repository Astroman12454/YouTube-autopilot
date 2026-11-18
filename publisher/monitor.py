#!/usr/bin/env python3
"""ORYNAX health and Buffer metrics report. Read-only. No post mutation."""
import argparse,datetime,json,os,urllib.error,urllib.request
from pathlib import Path

def get_actions(owner_repo,token):
    req=urllib.request.Request("https://api.github.com/repos/"+owner_repo+"/actions/runs?per_page=35",
        headers={"Accept":"application/vnd.github+json",
                 **({"Authorization":"Bearer "+token} if token else {})})
    with urllib.request.urlopen(req,timeout=30) as resp:
        runs=json.load(resp).get("workflow_runs",[])
    relevant={"Video Engine","ORYNAX - Auto-Prepare All New Render Drafts",
              "ORYNAX - Stage MP4 to Cloudinary","ORYNAX - Create Branded Assets"}
    report={}
    for run in runs:
        if run.get("name") in relevant and run.get("name") not in report:
            report[run["name"]]={"status":run["status"],"conclusion":run.get("conclusion"),"url":run.get("html_url")}
    return report

def buffer_metrics(api_key):
    from buffer_check import graphql,GET_ORGS,get_channels
    orgs=(graphql(GET_ORGS,api_key).get("account") or {}).get("organizations") or []
    channels=[c for c in get_channels(api_key) if c.get("service","").lower() in {"youtube","instagram","tiktok"}]
    today=datetime.datetime.now(datetime.timezone.utc)
    start=(today-datetime.timedelta(days=7)).strftime("%Y-%m-%dT00:00:00Z")
    end=today.strftime("%Y-%m-%dT%H:%M:%SZ")
    out=[]
    for org in orgs:
        oid=str(org["id"])
        # Only query metrics for matching three configured channels.
        for c in channels:
            cid=str(c["id"])
            q=("query { aggregatedPostMetrics(input: { organizationId: "+json.dumps(oid)
               +" startDateTime: "+json.dumps(start)+" endDateTime: "+json.dumps(end)
               +" channelIds: ["+json.dumps(cid)+"] }) { metrics { type value unit } metricsUpdatedAt } }")
            try:
                item=graphql(q,api_key)["aggregatedPostMetrics"]
                out.append({"channel":c.get("service"),"channel_id":cid,"metrics":item.get("metrics",[]),
                            "updated_at":item.get("metricsUpdatedAt")})
            except Exception:
                out.append({"channel":c.get("service"),"channel_id":cid,"metrics_unavailable":True})
    return out

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",required=True)
    args=p.parse_args()
    report={"date_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "actions":{},"buffer_metrics":[],"warnings":[]}
    try:
        report["actions"]=get_actions(os.getenv("GITHUB_REPOSITORY","Astroman12454/YouTube-autopilot"),os.getenv("GH_TOKEN",""))
    except Exception as exc:
        report["warnings"].append("Cannot read Actions health: "+exc.__class__.__name__)
    api_key=os.getenv("BUFFER_API_KEY","")
    if api_key:
        try:report["buffer_metrics"]=buffer_metrics(api_key)
        except Exception as exc:report["warnings"].append("Buffer analytics not available: "+exc.__class__.__name__)
    else: report["warnings"].append("Buffer key not present; analytics skipped")
    failures=[name for name,v in report["actions"].items() if v.get("conclusion")=="failure"]
    report["failed_workflows"]=failures
    Path(args.output).write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print("ORYNAX health:",len(failures),"failed workflows;",len(report["buffer_metrics"]),"channel metric reports")
if __name__=="__main__":main()
