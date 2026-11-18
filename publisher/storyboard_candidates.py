#!/usr/bin/env python3
"""Generate source-anchored, 2D English true-crime STORYBOARD CANDIDATES.

The candidate generator uses an FBI research packet, asks Gemini for short
statements and verbatim supporting quotes, then enforces direct quote presence,
lexical grounding, engine's own storyboard validator, no identifiable cast,
and a separate independent audit pass. ALL outputs are drafts and are never
approved or distributed automatically.
"""
import argparse, datetime, json, os, re, time, urllib.error, urllib.request
from pathlib import Path
from difflib import SequenceMatcher

SOURCE_CASES={
 "gardner-museum-1990":{"judicial_status":"unsolved","event_date":"1990-03-18","case_title":"Isabella Stewart Gardner Museum Heist"},
 "black-dahlia-1947":{"judicial_status":"unsolved","event_date":"1947-01-15","case_title":"Black Dahlia (Elizabeth Short)"},
 "unabomber-1996":{"judicial_status":"convicted_final","event_date":"1996-04-03","case_title":"Unabomber Investigation"}
}
COMMON={"the","a","an","is","of","at","in","to","and","for","on","with","was","were","from","that","by","as","it","had","his","her","their","after","before","during","case","people","this","these"}

def words(text):
    return {w.lower() for w in re.findall(r"[A-Za-z0-9]+",text) if len(w)>2 and w.lower() not in COMMON}

def quote_proves_claim(claim,quote,source):
    norm=lambda s:" ".join(re.findall(r"[a-z0-9]+",s.lower()))
    q=norm(quote)
    body=norm(source)
    if not 45 <= len(quote) <= 320 or q not in body:
        return False
    a=words(claim);b=words(quote)
    if not a or len(a&b)<max(3,int(len(a)*0.5)):
        return False
    return True

def gemini_json(prompt,api_key,model):
    # A single 503 is common on shared free-tier Gemini capacity; retry
    # modestly and use the already configured text fallback if necessary.
    body={"contents":[{"parts":[{"text":prompt}]}],
          "generationConfig":{"temperature":0.15,"responseMimeType":"application/json","maxOutputTokens":5000}}
    last_http=None
    for candidate in dict.fromkeys([model,"gemini-3.1-flash-lite"]):
        for attempt in range(2):
            req=urllib.request.Request(
                f"https://generativelanguage.googleapis.com/v1beta/models/{candidate}:generateContent",
                data=json.dumps(body).encode("utf-8"),method="POST",
                headers={"x-goog-api-key":api_key,"Content-Type":"application/json"})
            try:
                with urllib.request.urlopen(req,timeout=90) as response:
                    result=json.load(response)
                parts=result["candidates"][0]["content"]["parts"]
                raw="".join(p.get("text","") for p in parts)
                return json.loads(raw)
            except urllib.error.HTTPError as exc:
                last_http=exc.code
                if exc.code not in (404,429,500,502,503,504):
                    raise RuntimeError(f"Gemini text failed HTTP {exc.code}") from None
                if exc.code == 404: break
                if attempt==0:time.sleep(4 if exc.code!=429 else 12)
            except urllib.error.URLError:
                if attempt==0:time.sleep(4)
    raise RuntimeError(f"Gemini text unavailable after bounded retries; last HTTP {last_http or 'network'}")

def draft_facts(packet,key,model):
    if packet.get("fact_check_status")!="NOT_REVIEWED" or packet.get("publication_allowed") is not False:
        raise ValueError("Unsafe research packet")
    source=packet["source_excerpt"]
    title=packet["title"]
    prompt=("You are a meticulous American-English historical documentary source summarizer. "
            "Respond with JSON ONLY, exactly {\\\"facts\\\":[{\\\"statement\\\":\\\"...\\\",\\\"quote\\\":\\\"...\\\"}, ...]}. "
            "Provide EXACTLY 10 distinct, verifiable, single-sentence historical fact statements. "
            "Each statement must be 8-13 words, speak naturally in American English and be fit for a 45-second documentary. "
            "For every statement include a CONTIGUOUS exact substring of 45-320 characters "
            "from the included FBI source text as its quote, supporting the entire factual statement. "
            "Avoid speculation, inferred motives, unproven suspects, fake documents, details of harm, "
            "and vivid violence. Statements should form a coherent chronological narrative. "
            "Never claim an unsolved case has a convicted suspect. No statements outside the source. "
            "If there aren't ten distinct well-supported facts, return {\\\"facts\\\":[]}."
            "\\nTOPIC: "+title+"\\nFBI SOURCE TEXT:\\n"+source[:11000])
    data=gemini_json(prompt,key,model)
    facts=data.get("facts")
    if not isinstance(facts,list) or len(facts)!=10:
        raise ValueError("Insufficient evidence-backed facts")
    for fact in facts:
        if set(fact)!={"statement","quote"}:
            raise ValueError("Unexpected claim format")
        text=fact["statement"]
        if not isinstance(text,str) or not 7<=len(text.split())<=16 or not quote_proves_claim(text,fact["quote"],source):
            raise ValueError("Claim not anchored to original FBI quotation")
        if any(w in text.lower() for w in ("gore","mutilat","blood-spattered","dismember")):
            raise ValueError("Graphic content disallowed")
    return facts

def independent_audit(facts,source,key,model):
    """Second independent semantic check, smaller request to respect free-tier quotas."""
    pairs=[{"index":i,"claim":f["statement"],"primary_source_quote":f["quote"]}
           for i,f in enumerate(facts)]
    prompt=(
      "You are an independent skeptical fact checker. Only compare each historical "
      "claim against its EXACT verbatim FBI source excerpt; do not rely on memory. "
      "Evaluate all 10 claim/quote pairs. Set supported=false if attribution, "
      "meaning, identity, location, chronology or legal status is not fully "
      "proven by the paired excerpt. Respond ONLY JSON: "
      '{"approved":false,"checks":[{"index":0,"supported":false}]} '
      "with EXACTLY 10 checks indexed from 0 to 9. Set approved=true ONLY "
      "if every claim is proven. INPUT PAIRS:\\n"+
      json.dumps(pairs,ensure_ascii=False))
    result=gemini_json(prompt,key,model)
    checks=result.get("checks",[])
    if result.get("approved") is not True or len(checks)!=10 or any(
        c.get("index")!=i or c.get("supported") is not True
        for i,c in enumerate(checks)):
        raise ValueError("Independent source audit rejected the script")

def board_for(statement,idx):
    lines=statement.rstrip(".").split(" ")
    chunks=[" ".join(lines[i:i+4])[:27] for i in range(0,len(lines),4)]
    chunks=(chunks+["Source: FBI case archive","Illustrative summary"])[:5]
    if len(chunks)<3:chunks.append("Official FBI history")
    return {"title":f"CASE FILE / {idx:02d}","lines":chunks}

def create_storyboard(packet,facts,today):
    case_id=packet["case_id"]
    case=SOURCE_CASES.get(case_id)
    if not case:raise ValueError("Unknown case legal status")
    ep=f"{today}-{case_id}-01-en"
    url=packet["url"]
    sentences=[x["statement"].strip().rstrip(".")+"." for x in facts]
    full=" ".join(sentences)
    w=len(re.findall(r"\w+",full))
    if not 72<=w<=140:
        raise ValueError(f"Narration outside English timing bounds: {w} words")
    claims=[{"claim_id":f"c{i:02d}","text":sentence,"status":"verified_fact",
             "impact":"high","source_ids":["fbi_official"],
             "evidence_quote":facts[i-1]["quote"]}
            for i,sentence in enumerate(sentences,1)]
    scenes=[]
    for i,statement in enumerate(sentences,1):
        sid=f"s{i:02d}"
        scene={
            "scene_id":sid,"order":i,"duration_s":4,"required":True,
            "shot_type":"document","character_action":"Illustrated historical investigation case file with animated text",
            "camera":{"shot":"insert","movement":"push_in"},
            "environment":{"location":"insert"},
            "visual_prompt":"Illustrated 2D vertical frame, neutral documentary source card, paper grain, readable typography, no fabricated artifacts",
            "board":board_for(statement,i),
            "evidence_basis":{"claim_ids":[f"c{i:02d}"],"reconstruction_type":"illustrative"},
            "label":"Illustration","lower_third":None}
        scenes.append(scene)
    return {
      "schema_version":"1.3.0","content_profile":"true_crime","episode_id":ep,
      "language":"en-US","target_duration_s":45,"aspect_ratio":"9:16",
      "case":{"case_id":case_id,"title":case["case_title"],
              "jurisdiction":packet.get("jurisdiction","United States"),
              "event_date":case["event_date"],"judicial_status":case["judicial_status"],
              "judicial_status_source_ids":["fbi_official"],"judicial_status_checked_at":today},
      "persons":[],"sources":[{"source_id":"fbi_official","type":"government","primary":True,
               "publisher":"Federal Bureau of Investigation","url":url,
               "accessed_at":today,"independence_group":"fbi"}],
      "claims":claims,"cast":[],
      "style":{"look":"Illustrated 2D investigation, ink and paper texture, original graphics",
               "render_style":"illustrated_2d","music":"tension_v2","violence_level":"none",
               "global_negative":"gore, identifiable people, fake archival records, graphic violence"},
      "timing":"audio_led","narration":{"full_text":full,
         "voice":{"style_prompt":"Calm, serious American English documentary narrator; empathetic and non-sensational","voice_name":"Charon"},
         "segments":[{"scene_id":f"s{i:02d}","text":sentence,"claim_ids":[f"c{i:02d}"]}
                    for i,sentence in enumerate(sentences,1)]},
      "scenes":scenes,"audio":{"use_clip_ambient":False,"ambient_library_tags":[],
                 "music":{"enabled":False,"track_id":None,"license_ref":None}},
      "subtitles":{"enabled":True,"style":"documentary_bold","max_chars_per_line":28,"position":"lower_safe"},
      "budget":{"currency":"USD","max_total":0.5,"max_attempts_per_scene":2},
      "provider_preferences":{"video":["render3d"],"resolution":"720p"},
      "disclosure":{"synthetic_visuals":True,"sources_in_description":True,
                    "reconstruction_note":"Original AI-generated 2D illustrations, not original case records or footage."},
      "editorial_flags":{"minor_victim_reviewed":False},
      "provenance":{"created_by":"gemini-source-grounded-autodirector",
                    "created_at":today,"source_audit":"two-stage automated checks, human approval still required"}
    }

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--research-packet",required=True)
    parser.add_argument("--output",required=True)
    args=parser.parse_args()
    api_key=os.getenv("GEMINI_API_KEY")
    if not api_key:raise SystemExit("GEMINI_API_KEY not configured")
    packet=json.loads(Path(args.research_packet).read_text(encoding="utf-8"))
    model=os.getenv("GEMINI_TEXT_MODEL","gemini-3.8-flash")
    # Gemini may paraphrase a quote or produce a semantically weak citation.
    # Regenerate twice at most, without ever bypassing the strict source check.
    facts=None
    errors=[]
    for attempt in range(2):
        try:
            candidate=draft_facts(packet,api_key,model)
            independent_audit(candidate,packet["source_excerpt"],api_key,model)
            facts=candidate
            break
        except ValueError as exc:
            errors.append(str(exc))
            print(f"Candidate {attempt+1} rejected by source verification; retry bounded")
    if facts is None:
        raise ValueError("No fully source-validated storyboard after two attempts: " + "; ".join(errors))
    today=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    sb=create_storyboard(packet,facts,today)
    from video_engine.validate import validate_storyboard
    validate_storyboard(sb)
    target=Path(args.output);target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(sb,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Created SOURCE-ANCHORED candidate only:",sb["episode_id"])
if __name__=="__main__":main()
