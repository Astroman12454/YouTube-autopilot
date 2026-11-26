"""Generate 30-fps amplitude cues from isolated character dialogue, not narration."""
import argparse, array, json, math, subprocess
from pathlib import Path
def envelope(p, actor, start):
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(p),"-ac","1","-ar","24000","-f","s16le","-"])
    pcm=array.array("h");pcm.frombytes(raw)
    if not pcm:raise ValueError("Empty dialogue audio")
    blocks=[pcm[i:i+800] for i in range(0,len(pcm),800)]
    rms=[math.sqrt(sum((v/32768)**2 for v in b)/len(b)) for b in blocks]
    peak=max(.015,sorted(rms)[min(len(rms)-1,int(len(rms)*.92))])
    amp=[max(0,min(1,(v-.012)/max(.01,peak-.012))) for v in rms]
    result=[];roundness=[];prev=0;old_round=.3
    for a,b in zip(amp,blocks):
        prev=a if a>prev else .28*prev+.72*a
        result.append(round(prev if a>.015 else 0,4))
        # Acoustic shape proxy (not phoneme alignment): lower spectral
        # activity tends toward a rounder mouth; silence closes the jaw.
        crossings=sum((x>=0)!=(y>=0) for x,y in zip(b,b[1:]))/max(1,len(b)-1)
        target=max(.12,min(.9,.92-crossings*7.0)) if a>.015 else .3
        old_round=.5*old_round+.5*target
        roundness.append(round(old_round,4))
    return {"actor":actor,"from":start,"to":start+len(result)-1,"amplitude":result,"round":roundness}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("audio",type=Path);p.add_argument("actor");p.add_argument("start",type=int);p.add_argument("output",type=Path);a=p.parse_args()
    if a.start<0:raise ValueError("Negative start frame")
    a.output.write_text(json.dumps({"fps":30,"cues":[envelope(a.audio,a.actor,a.start)]}))
