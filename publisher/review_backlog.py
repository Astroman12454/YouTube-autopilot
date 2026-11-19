#!/usr/bin/env python3
"""Read-only original MP4 QA export for unposted ORYNAX English episodes.

Never grants approvals or sends social posts. Stores 10-frame contact grids
and objective metadata so reviewers can inspect image accuracy.
"""
import base64,hashlib,json,pathlib,subprocess,sys
IDS=["2026-11-19-al-capone-1931-01-en","2026-11-19-baby-face-nelson-1934-01-en","2026-11-19-john-dillinger-1934-01-en","2026-11-19-duquesne-spy-ring-1941-01-en","2026-11-19-enron-2001-01-en","2026-11-18-gardner-museum-1990-01-en","2026-11-19-alcatraz-escape-1962-03-en","2026-11-18-chicago-tylenol-1982-01-en","2026-11-18-jarabo-drycleaner-04-en","2026-11-18-lindbergh-ransom-1932-02-en"]
def git_show(path):return subprocess.check_output(["git","show","origin/renders:"+path])
def main():
    base=pathlib.Path("/tmp/orynax-pending-qa");base.mkdir(exist_ok=True,parents=True)
    records=[]
    for ep in IDS:
        video=git_show("renders_out/"+ep+"/final.mp4")
        manifest=json.loads(git_show("renders_out/"+ep+"/manifest.json"))
        mp4=base/(ep+".mp4");mp4.write_bytes(video)
        sheet=base/(ep+".jpg")
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(mp4),
            "-vf","fps=1/5,scale=180:320,tile=5x2","-frames:v","1","-q:v","7",str(sheet)],check=True)
        subs=git_show("renders_out/"+ep+"/subs.srt").decode("utf-8")
        record={"episode_id":ep,"sha256":hashlib.sha256(video).hexdigest(),"size_bytes":len(video),
          "video_duration_s":(manifest.get("video") or {}).get("duration_s"),
          "ready_for_publish":manifest.get("ready_for_publish"),"render_status":manifest.get("status"),
          "qa_checks":(manifest.get("qa") or {}).get("checks",[]),
          "subtitles_burned":(manifest.get("subtitles") or {}).get("burned"),
          "synthetic_media":(manifest.get("disclosure") or {}).get("synthetic_media"),
          "visual_fallbacks":manifest.get("visual_fallbacks"),"warnings":manifest.get("warnings",[]),
          "frame_grid":f"review_out/{ep}/contact_sheet.b64"}
        (base/(ep+".b64")).write_text(base64.b64encode(sheet.read_bytes()).decode("ascii"))
        (base/(ep+".srt")).write_text(subs)
        records.append(record)
        mp4.unlink()
        print(ep,"technical_ready",record["ready_for_publish"],"sha",record["sha256"][:14])
    (base/"review_index.json").write_text(json.dumps(records,indent=2)+"\n")
if __name__=="__main__":main()
