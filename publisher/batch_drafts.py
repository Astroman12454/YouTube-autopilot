#!/usr/bin/env python3
"""Discover completed ORYNAX English renders and generate safe per-platform drafts.

Uses only GitHub checkout and git show on the renders branch; never calls Buffer
or Cloudinary and cannot publish. Skips episodes with missing editorial briefs.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
from prepare_release import prepare
from auto_editorial import build as build_editorial

EP_RE = re.compile(r"renders_out/([a-z0-9][a-z0-9-]{4,100}-en)/manifest\.json$")

def collect_candidates(paths):
    return sorted({m.group(1) for path in paths if (m := EP_RE.fullmatch(path))})

def generate_batch(episode_ids, editorial_dir, manifest_loader, output_dir, limit=12):
    output_dir=Path(output_dir)
    output_dir.mkdir(parents=True,exist_ok=True)
    prepared=[]
    skipped={}
    for episode_id in episode_ids[:limit]:
        editorial_file=Path(editorial_dir)/(episode_id+".json")
        try:
            if editorial_file.is_file():
                editorial=json.loads(editorial_file.read_text(encoding="utf-8"))
            else:
                # Fact-source-locked draft derived from a valid storyboard.
                from video_engine.validate import validate_storyboard
                storyboard=None
                for ref in ("HEAD","origin/feature/director"):
                    proc=subprocess.run(["git","show",f"{ref}:storyboards/{episode_id}.json"],
                                        capture_output=True,text=True,timeout=15)
                    if proc.returncode==0:
                        storyboard=json.loads(proc.stdout)
                        break
                if storyboard is None:
                    skipped[episode_id]="no local/sourced storyboard for editorial derivation"
                    continue
                validate_storyboard(storyboard)
                editorial=build_editorial(storyboard)
                (output_dir/(episode_id+".editorial.json")).write_text(json.dumps(editorial,ensure_ascii=False,indent=2)+"\\n")
            manifest=manifest_loader(episode_id)
            if manifest.get("ready_for_publish") is not True:
                skipped[episode_id]="engine has not marked render technically ready"
                continue
            package=prepare(manifest,episode_id,editorial)
            (output_dir/(episode_id+".json")).write_text(
                json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            prepared.append(episode_id)
        except (ValueError,KeyError,TypeError,json.JSONDecodeError) as exc:
            skipped[episode_id]=str(exc)[:180]
    report={"operation":"DRAFT_ONLY_NO_PUBLICATION","prepared":prepared,"skipped":skipped}
    (output_dir/"batch-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    return report

def git_output(*args):
    proc=subprocess.run(["git",*args],capture_output=True,text=True,check=True,timeout=40)
    return proc.stdout

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--editorials",default="publisher/editorials")
    ap.add_argument("--output-dir",default="/tmp/orynax-batch")
    args=ap.parse_args()
    files=git_output("ls-tree","-r","--name-only","origin/renders").splitlines()
    episodes=collect_candidates(files)
    def load_manifest(episode_id):
        return json.loads(git_output("show",f"origin/renders:renders_out/{episode_id}/manifest.json"))
    report=generate_batch(episodes,args.editorials,load_manifest,args.output_dir)
    print(f"Prepared {len(report['prepared'])} non-publishable releases; skipped {len(report['skipped'])}")
if __name__=="__main__":
    main()
