"""Convert the existing licensed CC0 recordings to the local illustrated2d Foley format."""
import argparse,json,subprocess
from pathlib import Path

def main():
    p=argparse.ArgumentParser();p.add_argument("out",type=Path);a=p.parse_args()
    root=Path(__file__).resolve().parents[2]/"assets"/"audio"/"sfx"
    manifest=json.loads((root/"manifest.json").read_text())
    mapping={"footstep":("step","concrete"),"stamp":("knock","wood"),"paper":("paper",),"low_hit":("soft_impact",)}
    count=0
    for item in manifest["files"]:
        folder=mapping.get(item["kind"])
        folders=([folder] if folder else [])+({"low_hit":[("tension_hit",)],"whoosh":[("tension_swell",)]}.get(item["kind"],[]))
        if not folders or item["license"]!="CC0-1.0":continue
        for folder in folders:
            dest=a.out.joinpath(*folder,Path(item["file"]).stem+".wav")
            dest.parent.mkdir(parents=True,exist_ok=True)
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(root/item["file"]),"-ar","48000","-ac","1","-c:a","pcm_s16le",str(dest)],check=True,timeout=15)
            count+=1
    print(json.dumps({"licensed_recordings":count,"source":"assets/audio/sfx/manifest.json"}))
if __name__=="__main__":main()
