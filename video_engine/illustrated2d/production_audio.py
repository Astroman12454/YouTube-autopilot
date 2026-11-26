"""One narrated take, one ASR alignment, measured frame clock; no repeated video renders."""
from __future__ import annotations
import argparse, json, math, subprocess, time
from pathlib import Path

def derive_clock(plan, timed, direct, seconds):
    """Quantize the full continuous audio onto a 30 fps timeline, without cutting WAVs."""
    counts=[len(line["text"].split()) for line in plan["lines"]]
    if len(timed)!=sum(counts) or not math.isfinite(seconds) or seconds<=0:
        raise ValueError("Invalid measured narration")
    total=max(1,math.ceil(seconds*30))
    starts=[0]
    pos=0
    for count in counts[:-1]:
        pos+=count
        starts.append(max(0,min(total-1,round(float(timed[pos][0])*30))))
    starts.append(total)
    out={**plan,"wordAlignmentFile":"words.json","lines":[]}
    rows=[]; pos=0
    for i,(line,count) in enumerate(zip(plan["lines"],counts)):
        lo,hi=starts[i:i+2]
        if hi-lo<15:
            raise ValueError(f"Speech line {i} too short for animation: {hi-lo} frames")
        words=[]; confirmed=[]
        for j,(t,_end,word) in enumerate(timed[pos:pos+count]):
            if not math.isfinite(t) or t<0:
                raise ValueError("Invalid timestamp")
            raw=round(t*30)-lo
            f=max(0,min(hi-lo-1,raw))
            words.append([f/30,word])
            if pos+j in direct and f==raw:
                confirmed.append(j)
        rows.append({"scene_id":f"line_{i}","words":words,"confirmed_indices":confirmed})
        out["lines"].append({**line,"frames":hi-lo})
        pos+=count
    return out,rows

def main():
    p=argparse.ArgumentParser()
    p.add_argument("plan",type=Path)
    p.add_argument("out",type=Path)
    a=p.parse_args()
    from video_engine import voice
    from video_engine.config import load_config
    from video_engine.log import RunLogger
    from video_engine.editorial_pacing import speech_tempo
    from video_engine.subtitles import word_timings
    from video_engine.music import write_music
    out=a.out;out.mkdir(parents=True,exist_ok=True)
    plan=json.loads(a.plan.read_text())
    text=" ".join(l["text"] for l in plan["lines"])
    words=len(text.split());cfg=load_config();log=RunLogger(out)
    # Only the known configured models, not a remote discovery call or four speculative models.
    voice._CANDIDATES=list(dict.fromkeys(x for x in (cfg["voice"]["model"],cfg["voice"].get("fallback_model")) if x))
    sb={"episode_id":plan["id"],"language":"en-US","content_profile":"fictional_simulation",
        "narration":{"full_text":text,"voice":{}},"editorial_flags":{"narrative_format":"cinematic_fear"}}
    raw=out/"voice-original.wav";start=time.monotonic()
    if raw.is_file() and raw.stat().st_size>44:
        engine="reused"
    else:
        wav,engine=voice.synthesize(sb,cfg,raw,False,log,text=text)
        if not engine.startswith("gemini"):raise RuntimeError("Neural voice required")
        if wav!=raw:raw.write_bytes(wav.read_bytes())
    original=voice.audio_duration(raw)
    print(json.dumps({"stage":"tts","seconds":round(time.monotonic()-start,3),"engine":engine,"audioSeconds":original}),flush=True)
    # Pitch-preserving correction, then align the final voice ONCE.
    factor=speech_tempo(words,original,3.0)
    paced=out/"voice-paced.wav"
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af",f"atempo={factor}","-ar","48000","-ac","1",str(paced)],check=True)
    seconds=voice.audio_duration(paced);start=time.monotonic()
    timed,method=word_timings(paced,text,cfg,log)
    direct=set(getattr(word_timings,"last_direct_match_indices",[])) if method=="whisper" else set()
    if method!="whisper" or len(direct)<.8*words:raise RuntimeError(f"Audio alignment incomplete: {len(direct)}/{words}")
    measured,rows=derive_clock(plan,timed,direct,seconds)
    duration=sum(l["frames"] for l in measured["lines"])/30
    (out/"measured.json").write_text(json.dumps(measured,indent=2))
    (out/"words.json").write_text(json.dumps(rows,indent=2))
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(paced),"-af",f"apad,atrim=0:{duration:.9f}","-ar","48000","-ac","1",str(out/"voice.wav")],check=True)
    report={"stage":"alignment","seconds":round(time.monotonic()-start,3),"method":method,"direct":len(direct),"words":words,"actualWps":round(words/seconds,3),"tempo":factor,"duration":duration}
    (out/"voice-report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)
    start=time.monotonic();write_music(duration,out/"music.wav")
    print(json.dumps({"stage":"music","seconds":round(time.monotonic()-start,3)}),flush=True)
if __name__=="__main__":main()
