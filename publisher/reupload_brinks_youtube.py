#!/usr/bin/env python3
"""ONE-TIME retry of failed Brink's YouTube post only.
User explicitly requested reupload 2026-11-19.
Never touches other networks, and never repeats after ledger marker.
"""
import json,os,subprocess,hashlib,pathlib,sys,urllib.request
from buffer_status import post_status
from buffer_check import get_channels
from buffer_drafts import identify_accounts,graphql
from buffer_preview import video_post_query
from cloudinary_upload import upload
from prepare_release import prepare

EP="2026-11-19-brinks-robbery-1950-01-en"
ORIGINAL="6afe428ba588bd6687aa118c"
MARKER="ORYNAX-BRINKS-YOUTUBE-RECOVERY-ONE-TIME-2026-11-19"
OUT=pathlib.Path("/tmp/orynax-brinks-youtube-second-upload.json")
def gh(*parts):
 p=subprocess.run(["gh",*parts],capture_output=True,text=True,timeout=35)
 if p.returncode:raise RuntimeError("Cannot access issue ledger")
 return p.stdout
def main():
 if os.getenv("ORYNAX_RETRY_BRINKS_YOUTUBE")!="YES" or os.getenv("GITHUB_REPOSITORY")!="Astroman12454/YouTube-autopilot":
  raise RuntimeError("Explicit one-time recovery approval missing")
 token=os.environ["BUFFER_API_KEY"]; repo=os.environ["GITHUB_REPOSITORY"]
 previous=post_status(ORIGINAL,token)
 if previous["status"]!="error" or previous.get("external_link"):
  print("Original publication not exclusively failed: no retry allowed",previous["status"])
  return
 comments=gh("api","--paginate",f"repos/{repo}/issues/1/comments","-q",".[].body")
 if MARKER in comments:raise RuntimeError("Recovery was already attempted: no retry")
 video=subprocess.check_output(["git","show",f"origin/renders:renders_out/{EP}/final.mp4"])
 manifest=json.loads(subprocess.check_output(["git","show",f"origin/renders:renders_out/{EP}/manifest.json"]))
 sha=hashlib.sha256(video).hexdigest()
 approval=json.loads(pathlib.Path("publisher/approvals/"+EP+".json").read_text())
 if sha!=approval["video_sha256"] or not approval["editorial_approved"] or not approval["visual_approved"] or "youtube" not in approval["approved_channels"]:
  raise RuntimeError("Video approval / SHA mismatch")
 if manifest.get("status")!="succeeded" or manifest.get("ready_for_publish") is not True or manifest.get("subtitles",{}).get("burned") is not False:
  raise RuntimeError("Video technical gate failed")
 editorial=json.loads(pathlib.Path("publisher/editorials/"+EP+".json").read_text())
 # Persist one-time recovery claim BEFORE any external mutations.
 gh("api",f"repos/{repo}/issues/1/comments","-f","body="+MARKER+" / ORIGINAL_POST_ID:"+ORIGINAL+" / SHA256:"+sha)
 OUT.write_text(json.dumps({"episode_id":EP,"original_post_id":ORIGINAL,"status":"CLAIMED_NO_RETRY","sha256":sha},indent=2))
 p=pathlib.Path("/tmp/brinks-youtube-final.mp4");p.write_bytes(video)
 asset=upload(p,EP,os.environ["CLOUDINARY_CLOUD_NAME"],os.environ["CLOUDINARY_API_KEY"],os.environ["CLOUDINARY_API_SECRET"],execute=True)
 release=prepare(manifest,EP,editorial,asset["secure_url"])
 channels=identify_accounts(get_channels(token))
 # Create ONLY a new YouTube post. Buffer can choose whether it supports shareNow creation.
 query=video_post_query("youtube",release["channels"]["youtube"],asset["secure_url"],channels["youtube"],save_to_draft=False)
 query=query.replace("mode: addToQueue","mode: shareNow")
 if "mode: shareNow" not in query:raise RuntimeError("Unable to build explicit send-now mutation")
 post_id=graphql(query,token)
 OUT.write_text(json.dumps({"episode_id":EP,"status":"BUFFER_CREATED_NEW_YOUTUBE_POST","post_id":post_id,"original_post_id":ORIGINAL},indent=2))
 gh("api",f"repos/{repo}/issues/1/comments","-f","body="+MARKER+" / NEW_BUFFER_POST_ID:"+post_id)
 state=post_status(post_id,token)
 OUT.write_text(json.dumps({"episode_id":EP,"status":state["status"],"post_id":post_id,"original_post_id":ORIGINAL,"external_link":state.get("external_link")},indent=2))
 print("NEW YouTube Buffer post",post_id,"current status:",state["status"],"link:",state.get("external_link"))
if __name__=="__main__":main()
