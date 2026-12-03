"""Check the locked shot list against its scene dependencies and finished audio."""
import argparse
import ast
import json
from pathlib import Path
import re
import subprocess

from cobertura import COVERAGE

HERE=Path(__file__).resolve().parent


def check(master):
    episode=json.loads((HERE/"episodio.json").read_text())
    audio=json.loads((HERE/"sonido.json").read_text())
    shots=episode["shots"]
    assert audio["fps"]==episode["fps"]==30 and audio["frames"]==episode["frames"]==1575
    assert tuple(COVERAGE)==tuple(shot["role"] for shot in shots)
    assert all(shot["first"]==i*75 and shot["stop"]==(i+1)*75 for i,shot in enumerate(shots))
    stage=ast.parse((HERE/"stage.py").read_text())
    definitions=next(node for node in stage.body if isinstance(node,ast.Assign)
                     and isinstance(node.targets[0],ast.Name) and node.targets[0].id=="ASSETS")
    assets=set(ast.literal_eval(definitions.value))
    assert all(set(deps)<=assets for *_,deps in COVERAGE.values())
    assert all(shot["visual"] and shot["foley"] for shot in shots)
    assert shots[0]["role"]=="ringing_phone" and shots[1]["role"]=="cut_cable"
    assert 18<=sum(bool(shot["voice"]) for shot in shots)<=21
    assert [(part["from"],part["to"]) for part in audio["score"]]==[(0,1575)]
    assert len({event["frame"] for event in audio["events"]})==len(audio["events"])
    assert all(0<=event["frame"]<1575 for event in audio["events"])
    assert (HERE/"subtitulos.ass").read_text().count("Dialogue:")>=21
    tracks=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries",
        "stream=codec_name,channels,sample_rate:format=duration","-of","json",str(master)]))
    stream,=tracks["streams"]
    assert (stream["codec_name"],stream["channels"],stream["sample_rate"])==("aac",2,"48000")
    assert float(tracks["format"]["duration"])==52.5
    result=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(master),"-af",
        "ebur128=peak=true","-f","null","-"],capture_output=True,text=True,check=True)
    lufs=float(re.findall(r"^\s+I:\s+(-?[\d.]+) LUFS",result.stderr,re.M)[-1])
    peaks=float(re.findall(r"^\s+Peak:\s+(-?[\d.]+) dBFS",result.stderr,re.M)[-1])
    assert -18<=lufs<=-12 and peaks<=-1.5
    return dict(plans=len(shots),duration=52.5,assets=len(assets),lufs=lufs,dbtp=peaks)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("master",type=Path)
    print(json.dumps(check(cli.parse_args().master)))
