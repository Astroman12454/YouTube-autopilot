#!/usr/bin/env python3
"""One-time 19 Nov 2026 owner-authorized 3x3 ORYNAX Buffer scheduling.

D. B. Cooper already sent on all 3 and is NEVER requeued here.
Each selected episode must be independently source/visual reviewed with exact
MP4 SHA approval, must have no Issue #1 claim, and must pass technical QA.
Set for fixed UTC times (11:00,16:00,21:00 Madrid).
"""
import os,json,pathlib,subprocess,sys
from datetime import datetime,timezone
from autopilot_publish import run_episode
from publication_gate import GateError

EPISODES=[
 ("2026-11-19-bernie-madoff-2008-01-en","2026-11-19T10:00:00.000Z"),
 ("2026-11-19-brinks-robbery-1950-01-en","2026-11-19T15:00:00.000Z"),
 ("2026-11-19-morris-worm-1988-01-en","2026-11-19T20:00:00.000Z")
]
def git_show(path):
 return subprocess.check_output(["git","show","origin/renders:"+path])
def main():
 if os.getenv("ORYNAX_SCHEDULE_NOV19_APPROVED")!="YES":
  raise SystemExit("One-time authorization missing; NO LIVE POSTS")
 if os.getenv("GITHUB_REPOSITORY")!="Astroman12454/YouTube-autopilot":
  raise SystemExit("Unexpected repository; NO LIVE POSTS")
 if os.getenv("GITHUB_REF")!="refs/heads/main":
  raise SystemExit("Unexpected branch; NO LIVE POSTS")
 os.environ["ORYNAX_MANUAL_RELEASE_AUTHORIZED"]="YES"
 os.environ["ORYNAX_PUBLISH_ENABLED"]="NO"  # global unattended launches stay OFF
 output={"date":"2026-11-19","mode":"one_time_customScheduled","results":{}}
 out=pathlib.Path("/tmp/orynax-nov19-scheduled.json")
 for episode_id,due_at in EPISODES:
  due=datetime.fromisoformat(due_at.replace("Z","+00:00"))
  if datetime.now(timezone.utc)>=due:
   output["results"][episode_id]={"status":"SKIPPED_PAST_DUE_AT","due_at":due_at}
   out.write_text(json.dumps(output,indent=2))
   continue
  manifest=json.loads(git_show("renders_out/"+episode_id+"/manifest.json"))
  video=git_show("renders_out/"+episode_id+"/final.mp4")
  f=pathlib.Path("/tmp")/(episode_id+".mp4");f.write_bytes(video)
  editorial=json.loads(pathlib.Path("publisher/editorials/"+episode_id+".json").read_text())
  approval=json.loads(pathlib.Path("publisher/approvals/"+episode_id+".json").read_text())
  try:
   result=run_episode(episode_id,manifest,editorial,f,approval,execute=True,due_at=due_at)
   output["results"][episode_id]={"status":result.get("status"),"due_at":due_at,"buffer_posts":result.get("buffer_posts"),"reasons":result.get("reasons")}
   out.write_text(json.dumps(output,indent=2))
   print(episode_id,result.get("status"),due_at)
   if result.get("status")!="QUEUED_IN_BUFFER":
    raise RuntimeError("Publishing gate blocked "+episode_id)
  except Exception as exc:
   output["results"][episode_id]={"status":"AMBIGUOUS_OR_BLOCKED_DO_NOT_RETRY","due_at":due_at,"error_type":type(exc).__name__}
   out.write_text(json.dumps(output,indent=2))
   raise
  finally:
   f.unlink(missing_ok=True)
 print("Scheduling attempted; verify each Buffer ID and scheduled dueAt independently.")
if __name__=="__main__":main()
