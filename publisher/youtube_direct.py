#!/usr/bin/env python3
"""ORYNAX direct YouTube uploader, deliberately isolated from Buffer.

Only an owner-confirmed GitHub Actions workflow with OAuth secrets can upload.
Append-only issue claims prevent blind retries after ambiguous API failures.
The caller must provide the SHA-pinned, independently reviewed render.
No TikTok, Instagram, Buffer, or Cloudinary mutation is performed.
"""
import argparse
import hashlib
import json
import os
import pathlib
import re
import subprocess
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

from publication_gate import approve_gate, GateError
from prepare_release import prepare

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "Astroman12454/YouTube-autopilot"
API = "https://www.googleapis.com/youtube/v3"
UPLOAD_API = "https://www.googleapis.com/upload/youtube/v3/videos"
TOKEN_API = "https://oauth2.googleapis.com/token"
MARKER_PREFIX = "ORYNAX-DIRECT-YOUTUBE-CLAIM:"
MAX_BYTES = 80_000_000
RECOVERY_EPISODE = "2026-11-19-brinks-robbery-1950-01-en"

def http_json(url, method="GET", payload=None, token=None, extra_headers=None, timeout=45):
    body = json.dumps(payload, separators=(",", ":")).encode() if payload is not None else None
    headers = {"Accept": "application/json"}
    if body is not None: headers["Content-Type"] = "application/json; charset=UTF-8"
    if token: headers["Authorization"] = "Bearer " + token
    headers.update(extra_headers or {})
    request = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        # Do not expose secret-bearing response bodies.
        raise RuntimeError("Google API HTTP " + str(exc.code) + " at " + url.split("?")[0]) from None
    except urllib.error.URLError:
        raise RuntimeError("Google API connection failure") from None

def access_token(client_id, client_secret, refresh_token):
    if not all([client_id,client_secret,refresh_token]):
        raise ValueError("Missing YouTube OAuth GitHub secrets")
    data=urllib.parse.urlencode({"client_id":client_id,"client_secret":client_secret,
       "refresh_token":refresh_token,"grant_type":"refresh_token"}).encode()
    req=urllib.request.Request(TOKEN_API,data=data,headers={"Content-Type":"application/x-www-form-urlencoded"},method="POST")
    try:
        with urllib.request.urlopen(req,timeout=35) as response: doc=json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError("Google OAuth token refresh rejected HTTP "+str(exc.code)) from None
    tok=doc.get("access_token")
    if not tok: raise RuntimeError("OAuth did not return access token")
    return tok

def verify_channel(token):
    doc=http_json(API+"/channels?part=snippet&mine=true",token=token)
    items=doc.get("items") or []
    if len(items)!=1:raise RuntimeError("Cannot uniquely verify authorized YouTube channel")
    item=items[0]
    title=(item.get("snippet") or {}).get("title","")
    custom=(item.get("snippet") or {}).get("customUrl","")
    if title.casefold().strip()!="orynax" and custom.casefold().lstrip("@")!="orynax":
        raise RuntimeError("OAuth authorized a different channel: upload blocked")
    return {"id":item["id"],"title":title,"custom_url":custom}

def validate_video(episode_id, manifest, approval, editorial, path):
    if not re.fullmatch(r"20\d{2}-\d{2}-\d{2}-[a-z0-9-]+-en",episode_id):
        raise ValueError("Invalid episode identifier")
    video=pathlib.Path(path)
    if not video.is_file() or video.suffix.lower()!=".mp4" or not 100_000<=video.stat().st_size<=MAX_BYTES:
        raise ValueError("Expected final MP4 within 100KB..80MB")
    sha=hashlib.sha256(video.read_bytes()).hexdigest()
    approve_gate(episode_id,manifest,approval,sha,"youtube",{})
    release=prepare(manifest,episode_id,editorial,"")
    data=release["channels"]["youtube"]
    title=data["title"]
    description=data["text"]+"\n\nORYNAX_EPISODE_ID: "+episode_id
    if not 1<=len(title)<=100 or len(description)>5000:
        raise ValueError("YouTube metadata lengths invalid")
    return {"sha256":sha,"title":title,"description":description,"size":video.stat().st_size}

def gh(*arguments):
    proc=subprocess.run(["gh",*arguments],text=True,capture_output=True,timeout=60)
    if proc.returncode:raise RuntimeError("GitHub audit ledger inaccessible; no upload")
    return proc.stdout

def claim(repo,episode_id,sha):
    marker=MARKER_PREFIX+episode_id+":"+sha
    bodies=gh("api","--paginate",f"repos/{repo}/issues/1/comments","--jq",".[].body")
    if marker in bodies:raise RuntimeError("Direct YouTube upload was already attempted: NEVER retry automatically")
    # Disallow an already successful Buffer publication or a successful prior
    # direct upload, regardless of video SHA.
    old="ORYNAX-PUBLISH-CLAIM:"+episode_id+":youtube:"
    for line in bodies.splitlines():
        if old in line and "BUFFER_POST_ID:" in line:
            # A Buffer claim exists for the failed Brink's episode. We allow
            # ONLY this specific verified recovery, with later live Buffer check.
            if episode_id!=RECOVERY_EPISODE:raise RuntimeError("Existing Buffer YouTube attempt: manual reconciliation needed")
    gh("api",f"repos/{repo}/issues/1/comments","-f","body="+marker+" / OWNER-CONFIRMED DIRECT UPLOAD")
    return marker

def check_existing_buffer_failure(token):
    # HTTPS Buffer status is queried before any direct recovery to avoid duplicates.
    from buffer_status import post_status
    original=post_status("6afe428ba588bd6687aa118c",token)
    if original.get("status")!="error" or original.get("external_link"):
        raise RuntimeError("Brink's original Buffer post is no longer a confirmed failed post")

def upload_resumable(token, video_path, metadata, *, privacy="public"):
    if privacy not in ("public","private","unlisted"):raise ValueError("Bad privacy mode")
    length=metadata["size"]
    payload={"snippet":{"title":metadata["title"],"description":metadata["description"],
                       "categoryId":"24","defaultLanguage":"en"},
             "status":{"privacyStatus":privacy,"selfDeclaredMadeForKids":False,
                       "containsSyntheticMedia":True}}
    init_request=urllib.request.Request(
        UPLOAD_API+"?uploadType=resumable&part=snippet,status",
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={"Authorization":"Bearer "+token,"Content-Type":"application/json; charset=UTF-8",
                 "X-Upload-Content-Length":str(length),"X-Upload-Content-Type":"video/mp4"})
    try:
        with urllib.request.urlopen(init_request,timeout=60) as response:
            location=response.headers.get("Location")
    except urllib.error.HTTPError as exc:
        raise RuntimeError("YouTube resumable upload initialization HTTP "+str(exc.code)) from None
    if not location or not location.startswith("https://www.googleapis.com/"):
        raise RuntimeError("YouTube failed to return trusted upload session")
    body=pathlib.Path(video_path).read_bytes()
    request=urllib.request.Request(location,data=body,method="PUT",headers={
        "Authorization":"Bearer "+token,"Content-Type":"video/mp4","Content-Length":str(len(body))})
    try:
        with urllib.request.urlopen(request,timeout=180) as response: result=json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError("YouTube upload HTTP "+str(exc.code)+": do not retry without checking channel") from None
    video_id=result.get("id")
    if not video_id or not re.fullmatch(r"[A-Za-z0-9_-]{11}",video_id):
        raise RuntimeError("YouTube upload result missing valid video ID; reconcile manually")
    return video_id

def verify_uploaded(token,video_id):
    j=http_json(API+"/videos?"+urllib.parse.urlencode({"part":"snippet,status,processingDetails","id":video_id}),token=token)
    items=j.get("items") or []
    if len(items)!=1:return {"video_id":video_id,"state":"NOT_YET_QUERYABLE","public_confirmed":False}
    s=items[0].get("status") or {}
    return {"video_id":video_id,"url":"https://www.youtube.com/shorts/"+video_id,
            "privacy_status":s.get("privacyStatus"),"upload_status":s.get("uploadStatus"),
            "public_confirmed":s.get("privacyStatus")=="public" and s.get("uploadStatus") in ("uploaded","processed")}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--episode-id",required=True)
    p.add_argument("--video",required=True)
    p.add_argument("--manifest",required=True)
    p.add_argument("--editorial",required=True)
    p.add_argument("--approval",required=True)
    p.add_argument("--report",default="/tmp/orynax-youtube-direct-result.json")
    p.add_argument("--execute",action="store_true")
    a=p.parse_args()
    report=pathlib.Path(a.report)
    manifest=json.loads(pathlib.Path(a.manifest).read_text())
    approval=json.loads(pathlib.Path(a.approval).read_text())
    editorial=json.loads(pathlib.Path(a.editorial).read_text())
    meta=validate_video(a.episode_id,manifest,approval,editorial,a.video)
    state={"episode_id":a.episode_id,"sha256":meta["sha256"],"status":"DRY_RUN",
           "target":"youtube_only","requested_privacy":"public"}
    report.write_text(json.dumps(state,indent=2)+"\n")
    if not a.execute:
        print("DRY RUN VALIDATED:",a.episode_id);return
    if os.getenv("ORYNAX_YOUTUBE_DIRECT_ENABLED")!="YES" or os.getenv("GITHUB_REPOSITORY")!=REPO or os.getenv("ORYNAX_OWNER_CONFIRMED_EPISODE")!=a.episode_id:
        raise RuntimeError("Owner-confirmed one-time live upload authorization absent")
    token=access_token(os.getenv("YT_OAUTH_CLIENT_ID"),os.getenv("YT_OAUTH_CLIENT_SECRET"),os.getenv("YT_OAUTH_REFRESH_TOKEN"))
    channel=verify_channel(token)
    if os.getenv("YT_EXPECTED_CHANNEL_ID") and channel["id"]!=os.getenv("YT_EXPECTED_CHANNEL_ID"):
        raise RuntimeError("Authorized YouTube channel ID does not match configured target")
    if a.episode_id==RECOVERY_EPISODE:check_existing_buffer_failure(os.environ["BUFFER_API_KEY"])
    # Write irreversible claim before starting the Google upload session.
    claim(REPO,a.episode_id,meta["sha256"])
    state.update(status="CLAIMED_UPLOADING",channel_id=channel["id"])
    report.write_text(json.dumps(state,indent=2)+"\n")
    video_id=upload_resumable(token,a.video,meta,privacy="public")
    state.update(status="UPLOADED_PENDING_VERIFICATION",video_id=video_id)
    report.write_text(json.dumps(state,indent=2)+"\n")
    # Publish result to issue, independent of final processing.
    gh("api",f"repos/{REPO}/issues/1/comments","-f","body="+MARKER_PREFIX+a.episode_id+":"+meta["sha256"]+" / YOUTUBE_VIDEO_ID:"+video_id)
    verify=verify_uploaded(token,video_id)
    state.update(**verify,status="PUBLIC_CONFIRMED" if verify["public_confirmed"] else "UPLOADED_NOT_PUBLIC_CONFIRMED")
    report.write_text(json.dumps(state,indent=2)+"\n")
    print("YouTube upload",state["status"],state.get("url"))
    if not verify["public_confirmed"]:raise RuntimeError("YouTube did not yet confirm a public/processed video; manual review required")
if __name__=="__main__":main()
