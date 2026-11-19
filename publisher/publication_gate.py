#!/usr/bin/env python3
"""ORYNAX queue publication gate with fail-closed duplicate protection.

Never directly calls Buffer or Cloudinary. Each episode is authorized ONLY by
a separately reviewed approval file pinning the MP4 SHA256 and platforms.
State transitions: new -> claimed -> posted / failed. Claimed and failed are
blocked on rerun pending reconciliation, preventing duplicate side effects.
"""
import argparse, hashlib, json, re
from pathlib import Path

PLATFORMS=("youtube","tiktok","instagram")
EP_ID=re.compile(r"^[a-z0-9][a-z0-9-]{4,100}-en$")

class GateError(ValueError):
    pass

def approve_gate(episode_id, manifest, approval, sha256, platform, state):
    if not EP_ID.fullmatch(episode_id): raise GateError("Invalid episode id")
    if platform not in PLATFORMS: raise GateError("Unknown platform")
    if manifest.get("episode_id") != episode_id or manifest.get("status")!="succeeded" or manifest.get("ready_for_publish") is not True:
        raise GateError("Renderer has not approved final MP4")
    if (manifest.get("subtitles") or {}).get("burned") is not False:
        raise GateError("Burned subtitles are forbidden; separate subs.srt is required")
    if (manifest.get("disclosure") or {}).get("synthetic_media") is not True:
        raise GateError("Synthetic media disclosure missing")
    if approval.get("episode_id")!=episode_id or approval.get("editorial_approved") is not True or approval.get("visual_approved") is not True:
        raise GateError("Independent editorial/visual approval is required")
    if approval.get("video_sha256")!=sha256 or not re.fullmatch(r"[a-f0-9]{64}",sha256):
        raise GateError("Approved MP4 hash differs from actual file")
    if platform not in approval.get("approved_channels",[]):
        raise GateError("Channel was not separately approved")
    if approval.get("authorization")!="ORYNAX_APPROVE_LIVE":
        raise GateError("Live publishing not explicitly authorized")
    current=(state.get(episode_id) or {}).get(platform)
    if current:
        raise GateError("Previously attempted channel must be reconciled before any repeat")
    return True

def sha256_file(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def claim(state,episode_id,platform,sha):
    if (state.get(episode_id) or {}).get(platform):
        raise GateError("Already attempted")
    state.setdefault(episode_id,{})[platform]={"status":"claimed","sha256":sha}
    return state

def complete(state,episode_id,platform,post_id):
    if (state.get(episode_id) or {}).get(platform,{}).get("status")!="claimed":
        raise GateError("No prior claim")
    if not post_id: raise GateError("Missing Buffer response post ID")
    state[episode_id][platform].update({"status":"created","buffer_post_id":post_id})
    return state

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--episode-id",required=True)
    p.add_argument("--manifest",required=True)
    p.add_argument("--approval",required=True)
    p.add_argument("--video",required=True)
    p.add_argument("--platform",choices=PLATFORMS,required=True)
    p.add_argument("--state",required=True)
    p.add_argument("--claim",action="store_true")
    args=p.parse_args()
    manifest=json.loads(Path(args.manifest).read_text())
    approval=json.loads(Path(args.approval).read_text())
    stfile=Path(args.state)
    state=json.loads(stfile.read_text()) if stfile.exists() else {}
    sha=sha256_file(args.video)
    approve_gate(args.episode_id,manifest,approval,sha,args.platform,state)
    if args.claim:
        claim(state,args.episode_id,args.platform,sha)
        stfile.write_text(json.dumps(state,indent=2)+"\n")
        print("CLAIMED (no Buffer request was made)")
    else:
        print("APPROVED FOR ONE CHANNEL, DRY CHECK ONLY")
if __name__=="__main__":main()
