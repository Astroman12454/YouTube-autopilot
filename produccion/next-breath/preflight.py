"""Check the approved visual and audio clocks before creating the first still."""
import argparse
import ast
import json
from pathlib import Path
import re
import subprocess

from cobertura import COVERAGE

HERE=Path(__file__).parent


def check(master):
    episode=json.loads((HERE/"episodio.json").read_text())
    audio=json.loads((HERE/"sonido.json").read_text())
    rows=episode["shots"]
    assert audio["fps"]==episode["fps"]==30
    assert audio["frames"]==episode["frames"]==1575
    assert len(rows)==len(COVERAGE)==21 and tuple(COVERAGE)==tuple(row["role"] for row in rows)
    assert rows[0]["first"] == 0 and rows[-1]["stop"] == 1575
    assert all(60 <= row["stop"]-row["first"] <= 90 and row["visual"] and row["foley"] for row in rows)
    assert all(left["stop"]==right["first"] for left,right in zip(rows,rows[1:]))
    cues=json.loads((HERE/"respiracion.json").read_text())
    assert len({tuple(cue["levels"]) for cue in cues.values()})==1
    for role,cue in cues.items():
        row=next(row for row in rows if row["role"]==role)
        assert row["first"]<=cue["frame"]<=row["stop"]-len(cue["levels"])
    assets=set()
    stage=ast.parse((HERE/"stage.py").read_text())
    for node in ast.walk(stage):
        if isinstance(node,ast.Subscript) and isinstance(node.value,ast.Attribute) and node.value.attr=="assets":
            if isinstance(node.slice,ast.Constant):
                assets.add(node.slice.value)
        if isinstance(node,ast.Call) and isinstance(node.func,ast.Attribute) and node.func.attr=="update":
            if isinstance(node.func.value,ast.Attribute) and node.func.value.attr=="assets":
                assets.update(keyword.arg for keyword in node.keywords)
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=assets
    assert [(span["from"],span["to"]) for span in audio["score"]]==[(0,1575)]
    assert all(0<=event["frame"]<1575 for event in audio["events"])
    assert (HERE/"subtitulos.ass").read_text().count("Dialogue:")>=15
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries",
         "stream=codec_name,channels,sample_rate:format=duration","-of","json",str(master)]))
    stream,=probe["streams"]
    assert (stream["codec_name"],stream["channels"],stream["sample_rate"])==("aac",2,"48000")
    assert float(probe["format"]["duration"])==52.5
    result=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(master),"-af",
        "ebur128=peak=true","-f","null","-"],capture_output=True,text=True,check=True)
    lufs=float(re.findall(r"^\s+I:\s+(-?[\d.]+) LUFS",result.stderr,re.M)[-1])
    peak=float(re.findall(r"^\s+Peak:\s+(-?[\d.]+) dBFS",result.stderr,re.M)[-1])
    assert -18<=lufs<=-12 and peak<=-1.5
    return dict(plans=len(rows),duration=52.5,assets=len(assets),lufs=lufs,dbtp=peak)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("master",type=Path)
    print(json.dumps(check(cli.parse_args().master)))
