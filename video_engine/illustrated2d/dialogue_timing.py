"""Resolve direct quotes independently of narration, using only explicit or unambiguous cast IDs."""
import re
import wave
import math
from pathlib import Path
from video_engine.illustrated2d.speech_envelope import envelope

# Single-quoted dialogue requires whitespace/punctuation before opening quote;
# apostrophes inside contractions are not quote boundaries.
QUOTES=re.compile(r'“([^”]+)”|"([^"]+)"|‘([^’]+)’|(?<!\w)\'(.+?)\'(?!\w)')

def parts(line, cast):
    text=line["text"]
    speaker=line.get("speaker") or line.get("dialogueActor")
    if speaker is not None and speaker not in cast:
        raise ValueError("Unknown speaker "+str(speaker))
    primary=line.get("subject") or ((line.get("actors") or [{}])[0].get("id"))
    conversation=line.get("intent")=="conversation"
    # Infer only when a named/explicit subject is doing the speaking.
    direct=re.match(r"^(?:then |suddenly |at last )?(?:you|he|she|they|the [a-z ]+?|[a-z]+)\\s+(?:says?|said|speaks?|spoke|whispers?|whispered|asks?|asked|answers?|answered|tells?|told|talks?|talked)\\b",text.strip(),re.I)
    reported=bool(direct and (line.get("subject") or len(line.get("actors") or [])==1) and primary in cast and not line.get("speechOffscreen"))
    if speaker is None and (conversation or reported) and primary in cast:speaker=primary
    matches=list(QUOTES.finditer(text))
    if speaker is not None and matches:
        result=[];at=0
        for m in matches:
            before=text[at:m.start()].strip()
            if before:result.append((before,None,"narration"))
            result.append((next(x for x in m.groups() if x is not None).strip(),speaker,"dialogue"))
            at=m.end()
        after=text[at:].strip()
        if after:result.append((after,None,"narration"))
        return [x for x in result if x[0]]
    if speaker is not None and (line.get("speaker") or line.get("dialogueActor")):
        return [(text,speaker,"dialogue")]
    # An illustrative conversation follows the measured narration envelope,
    # not a claim that these are the literal words spoken by the character.
    if (conversation or reported) and primary in cast and not line.get("speechOffscreen"):
        return [(text,primary,"illustrative")]
    return [(text,None,"narration")]

def join_pcm(paths,dest):
    with wave.open(str(dest),"wb") as out:
        out.setparams((1,2,24000,0,"NONE","not compressed"))
        for p in paths:
            with wave.open(str(p),"rb") as src:
                if (src.getnchannels(),src.getsampwidth(),src.getframerate())!=(1,2,24000):
                    raise ValueError("Unexpected speech format")
                out.writeframes(src.readframes(src.getnframes()))

def measured_cue(path,actor,start,mode):
    cue=envelope(path,actor,start)
    cue["mode"]=mode
    return cue
