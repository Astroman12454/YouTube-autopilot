#!/usr/bin/env python3
"""ORYNAX live pipeline: review-gated video -> Cloudinary -> Buffer queue.

Every irreversible external side effect is protected by: pinned MP4 digest,
editorial+visual approval, platform allowlist, a repo owner publish switch, and
a GitHub issue CLAIM written before Buffer API call. If a request times out,
the claim persists: NEVER retry until user/operator reconciles via Buffer UI.
Default: dry-run, NO external mutations.
"""
import argparse,hashlib,json,os,re,subprocess,tempfile
from pathlib import Path
from prepare_release import prepare
from publication_gate import GateError,approve_gate
from cloudinary_upload import upload
from buffer_check import get_channels
from buffer_drafts import identify_accounts,graphql
from buffer_preview import PLATFORMS,video_post_query

ISSUE=1

def gh(*args):
 p=subprocess.run(["gh",*args],capture_output=True,text=True,timeout=35)
 if p.returncode:raise RuntimeError("GitHub ledger unavailable; publishing aborted")
 return p.stdout

def prior_claims(repo):
 response=gh("api","--paginate",f"repos/{repo}/issues/{ISSUE}/comments","-q",".[].body")
 return {line.strip() for line in response.splitlines() if line.strip().startswith("ORYNAX-PUBLISH-CLAIM:")}

def claim(repo,episode_id,platform,sha):
 marker=f"ORYNAX-PUBLISH-CLAIM:{episode_id}:{platform}:{sha}"
 if marker in prior_claims(repo):
  raise GateError("A Buffer attempt exists for this episode/platform; no automatic retry")
 gh("api",f"repos/{repo}/issues/{ISSUE}/comments","-f","body="+marker)
 return marker

def record_result(repo,marker,post_id):
 gh("api",f"repos/{repo}/issues/{ISSUE}/comments","-f","body="+marker+" / BUFFER_POST_ID:"+post_id)

def ready_to_stage(manifest,episode_id,editorial):
 if manifest.get("ready_for_publish") is not True:raise GateError("Engine QA blocked")
 prepare(manifest,episode_id,editorial,"")
 return True

def run_episode(episode_id,manifest,editorial,video_path,approval,execute=False,due_at=None):
 ready_to_stage(manifest,episode_id,editorial)
 sha=hashlib.sha256(Path(video_path).read_bytes()).hexdigest()
 preflight={}
 for p in PLATFORMS:
  try:approve_gate(episode_id,manifest,approval,sha,p,{})
  except GateError as err:preflight[p]=str(err)
 if preflight: return {"episode_id":episode_id,"status":"BLOCKED","reasons":preflight}
 if not execute:return {"episode_id":episode_id,"status":"DRY_RUN_APPROVED","sha256":sha}
 if os.getenv("ORYNAX_PUBLISH_ENABLED")!="YES" and os.getenv("ORYNAX_MANUAL_RELEASE_AUTHORIZED")!="YES":
  raise GateError("Neither global publishing nor explicitly authorized one-time release is enabled")
 repo=os.getenv("GITHUB_REPOSITORY")
 if not repo or not os.getenv("GH_TOKEN"):
  raise GateError("Missing GitHub ledger identity or token")
 # ALL preflights must pass before making the first side effect.
 earlier=prior_claims(repo)
 if any(f"ORYNAX-PUBLISH-CLAIM:{episode_id}:{p}:" in line for line in earlier for p in PLATFORMS):
  raise GateError("Existing claims detected. Reconciliation required before rerun")
 asset=upload(video_path,episode_id,os.environ["CLOUDINARY_CLOUD_NAME"],
              os.environ["CLOUDINARY_API_KEY"],os.environ["CLOUDINARY_API_SECRET"],execute=True)
 release=prepare(manifest,episode_id,editorial,asset["secure_url"])
 channels=identify_accounts(get_channels(os.environ["BUFFER_API_KEY"]))
 results={}
 for p in PLATFORMS:
  marker=claim(repo,episode_id,p,sha)
  query=video_post_query(p,release["channels"][p],asset["secure_url"],channels[p],save_to_draft=False,due_at=due_at)
  # Mutations schedule automatically via addToQueue; Buffer queues can be full.
  post_id=graphql(query,os.environ["BUFFER_API_KEY"])
  record_result(repo,marker,post_id)
  results[p]=post_id
 return {"episode_id":episode_id,"status":"QUEUED_IN_BUFFER","buffer_posts":results,"cloudinary_url":asset["secure_url"]}

def main():
 a=argparse.ArgumentParser()
 a.add_argument("--episode-id",required=True)
 a.add_argument("--manifest",required=True)
 a.add_argument("--editorial",required=True)
 a.add_argument("--video",required=True)
 a.add_argument("--approval",required=True)
 a.add_argument("--output",required=True)
 a.add_argument("--execute",action="store_true")
 args=a.parse_args()
 manifest=json.loads(Path(args.manifest).read_text())
 editorial=json.loads(Path(args.editorial).read_text())
 approval=json.loads(Path(args.approval).read_text()) if Path(args.approval).exists() else {}
 result=run_episode(args.episode_id,manifest,editorial,args.video,approval,args.execute)
 Path(args.output).write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
 print("ORYNAX distribution result:",result["status"])
if __name__=="__main__":main()
