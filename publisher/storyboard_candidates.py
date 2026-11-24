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
 "alcatraz-escape-1962":{"judicial_status":"unsolved","event_date":"1962-06-11","case_title":"The 1962 Alcatraz Escape"},
 "bernie-madoff-2008":{"judicial_status":"convicted_final","event_date":"2008-12-11","case_title":"Bernie Madoff Investment Fraud"},
 "brinks-robbery-1950":{"judicial_status":"convicted_final","event_date":"1950-01-17","case_title":"The 1950 Brink's Robbery"},
 "morris-worm-1988":{"judicial_status":"convicted_final","event_date":"1988-11-02","case_title":"The Morris Worm Cybercrime Investigation"},
 "unabomber-1996":{"judicial_status":"convicted_final","event_date":"1996-04-03","case_title":"Unabomber Investigation"},
 "al-capone-1931":{"judicial_status":"convicted_final","event_date":"1931-10-18","case_title":"Al Capone Tax Evasion Conviction"},
 "duquesne-spy-ring-1941":{"judicial_status":"convicted_final","event_date":"1941-06-28","case_title":"The Duquesne Spy Ring"},
 "sinatra-kidnapping-1963":{"judicial_status":"convicted_final","event_date":"1963-12-08","case_title":"Frank Sinatra Jr. Kidnapping"},
 "melissa-virus-1999":{"judicial_status":"convicted_final","event_date":"1999-03-26","case_title":"The Melissa Virus Cybercrime Case"},
 "rumrich-spy-case-1938":{"judicial_status":"convicted_final","event_date":"1938-12-02","case_title":"The Rumrich Nazi Spy Case"},
 "black-dahlia-1947":{"judicial_status":"unsolved","event_date":"1947-01-15","case_title":"Black Dahlia (Elizabeth Short)"}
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

def extract_passages(source, limit=48):
    """Source-exact overlapping passages, even when HTML lacks sentence stops."""
    passages=[]
    seen=set()
    chunks=re.split(r"(?<=[.!?])\\s+",source)
    for chunk in chunks:
        text=" ".join(chunk.split()).strip()
        if 55 <= len(text) <= 320 and len(words(text)) >= 7:
            if text.lower() not in seen:
                seen.add(text.lower())
                passages.append(text)
        if len(passages) >= limit:
            break
    # FBI pages often contain long merged HTML text blocks. Word-window
    # fallback preserves literal phrases instead of making up shorter quotes.
    if len(passages)<15:
        tokens=source.split()
        for start in range(0,max(0,len(tokens)-15),18):
            snippet=" ".join(tokens[start:start+30])
            if len(snippet)>320:
                snippet=" ".join(tokens[start:start+24])
            if len(snippet)>=55 and snippet.lower() not in seen:
                seen.add(snippet.lower())
                passages.append(snippet)
            if len(passages)>=limit:
                break
    if len(passages)<8:
        raise ValueError("Official source has insufficient usable primary text")
    return [{"id":"p"+str(i+1).zfill(2),"text":quote}
            for i,quote in enumerate(passages[:limit])]

def draft_facts(packet,key,model):
    if packet.get("fact_check_status")!="NOT_REVIEWED" or packet.get("publication_allowed") is not False:
        raise ValueError("Unsafe research packet")
    source=packet["source_excerpt"]
    passages=extract_passages(source)
    refs={p["id"]:p["text"] for p in passages}
    title=packet["title"]
    prompt=(
        "You are an evidence-first American English documentary editor. "
        "You MUST NOT invent or paraphrase citations. The SOURCE PASSAGES are literal "
        "primary source quotes with stable IDs. Return JSON only, exactly "
        '{"facts":[{"statement":"...", "passage_id":"p01"}]}. '
        "Write EXACTLY ten distinct chronological one-sentence narration statements, "
        "8-13 words each, with concise, natural phrasing at a planning target of 3 spoken words per second. Each statement MUST be fully proven by its identified "
        "passage, including dates, identities, legal status and amounts. "
        "Use at least 7 distinct passage IDs and avoid repeating facts. "
        "Avoid gore, unproven accusation, conjecture, manufactured quotes, invented motives "
        "and unsupported details. If you cannot find ten fully supported facts, "
        'return {"facts":[]}. '
        "TOPIC: "+title+"\\nSOURCE PASSAGES:\\n"+
        json.dumps(passages,ensure_ascii=False))
    data=gemini_json(prompt,key,model)
    selections=data.get("facts")
    if not isinstance(selections,list) or len(selections)!=10:
        raise ValueError("Insufficient evidence-backed facts")
    facts=[]
    used=set()
    for entry in selections:
        if not isinstance(entry,dict) or set(entry)!={"statement","passage_id"}:
            raise ValueError("Unexpected claim/passsage format")
        claim=entry["statement"]
        keyid=entry["passage_id"]
        if not isinstance(claim,str) or keyid not in refs:
            raise ValueError("Unrecognized source passage ID")
        quote=refs[keyid]
        if not 7<=len(claim.split())<=16 or not quote_proves_claim(claim,quote,source):
            raise ValueError("Claim insufficiently supported by selected official passage")
        if any(t in claim.lower() for t in ("gore","mutilat","blood-spattered","dismember")):
            raise ValueError("Graphic content disallowed")
        facts.append({"statement":claim,"quote":quote})
        used.add(keyid)
    if len(used)<7:
        raise ValueError("Too few independent evidence passages")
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

def wrap_words(text,width=24,max_lines=4):
    """Reparte el texto en líneas de pantalla SIN cortar palabras (la v1 hacía [:27] y salía «securi», «The FBI joi»)."""
    lines,cur=[],""
    for w in text.split():
        if cur and len(cur)+1+len(w)>width:
            lines.append(cur);cur=w
        else:
            cur=(cur+" "+w).strip()
    if cur:lines.append(cur)
    return lines[:max_lines] if len(lines)<=max_lines else None

def short_phrase(statement,max_words=6):
    """Frase corta y COMPLETA para pantalla: la oración entera si cabe; si no, None (no se trocea)."""
    words=statement.rstrip(".").split()
    return " ".join(words) if len(words)<=max_words else None

STATUS_STAMP={"unsolved":"CASE UNSOLVED","convicted_final":"CASE CLOSED","closed_no_charges":"CASE CLOSED"}

def board_for(statement,idx):
    lines=wrap_words(statement.rstrip("."),24,4)
    if not lines:
        return None
    return {"title":"KEY FACT","lines":lines}

def scene_card(statement,index,case,total=10):
    """v2: mayoría de escenas ilustradas (el director visual compone el lugar a partir de la frase);
    tarjetas solo cuando aportan un dato legible (fecha, cifra) y nunca con texto recortado."""
    has_number=bool(re.search(r"\d|million|thousand|hundred|dozen",statement,re.I))
    if index==2:
        year,month,day=case["event_date"].split("-")
        months=("JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC")
        return "calendar",{"title":"DOCUMENTED CASE DATE",
                           "date":{"month":months[int(month)-1],"day":str(int(day)),"year":year}}
    if index==total:
        return "title_card",{"text":short_phrase(statement) or case["case_title"]}
    if index in (5,8) and has_number:
        b=board_for(statement,index)
        if b:return "document",b
    return "reconstruction_3d",None

def create_storyboard_scene(i,sid,shot,board,statement):
    scene={"scene_id":sid,"order":i,"duration_s":4,"required":True,"shot_type":shot,
           "character_action":"Illustrated historical reconstruction of the narrated, source-backed moment",
           "camera":{"shot":"medium" if shot=="reconstruction_3d" else "insert","movement":"push_in"},
           "environment":{"location":"generated" if shot=="reconstruction_3d" else "insert"},
           "visual_prompt":"Illustrated 2D vertical frame, ORYNAX flat ink style, era-accurate place and objects for: "+statement,
           "evidence_basis":{"claim_ids":[f"c{i:02d}"],"reconstruction_type":"illustrative"},
           "label":"Illustration","lower_third":None}
    if shot=="reconstruction_3d":
        from video_engine.scene_catalog import nearest_setting
        scene["staging"]={"setting":nearest_setting(statement),"camera":"dolly_in","lighting":"lamp","figures":[],"props":[]}
    else:
        scene["board"]=board
    return scene

def hook_for(sentences,case):
    """Titular de 0–3 s: la primera frase si cabe en 9 palabras; si no, el título del caso (≤9 palabras)."""
    first=sentences[0].rstrip(".")
    if len(first.split())<=9:return first
    t=case["case_title"]
    return t if len(t.split())<=9 else " ".join(t.split()[:9])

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
        shot,board=scene_card(statement,i,case,len(sentences))
        if shot=="title_card" and board["text"]==case["case_title"]:
            board={"text":case["case_title"]}
        scene=create_storyboard_scene(i,sid,shot,board,statement)
        # Meaningful v2 evidence defaults are produced from independently
        # audited FBI-source narration claims, never decorative board links.
        # Keep the dated calendar if the first two facts are identical.
        if i==2 and sentences[0]!=sentences[1]:
            scene["evidence_basis"]["claim_ids"]=["c01","c02"]
            scene["narrative_evidence"]={
                "objective":"sequence",
                "idea":"Explain two independently source-checked events in order.",
                "preferred_module":"timeline_build",
                "nodes":[
                    {"id":"n1","kind":"event","claim_id":"c01","label":sentences[0],
                     "meta":{"order":0,"source_label":"FBI"}},
                    {"id":"n2","kind":"event","claim_id":"c02","label":sentences[1],
                     "meta":{"order":1,"source_label":"FBI"}}
                ],"relations":[],"takeaway_claim_id":"c02"}
        elif shot=="document":
            scene["narrative_evidence"]={
                "objective":"reveal",
                "idea":"Explain a documented fact reported in an FBI source.",
                "preferred_module":"document_reveal",
                "nodes":[{"id":"n1","kind":"document","claim_id":f"c{i:02d}",
                          "label":statement,
                          "meta":{"document_type":"FBI CASE SUMMARY",
                                  "source_label":"FBI"}}],
                "relations":[],"takeaway_claim_id":f"c{i:02d}"}
        if shot=="title_card":
            scene["lower_third"]=STATUS_STAMP.get(case["judicial_status"])
        scenes.append(scene)
    return {
      "schema_version":"1.3.0","content_profile":"true_crime","episode_id":ep,
      "language":"en-US","target_duration_s":max(30,min(120,round(w/3.0))),"aspect_ratio":"9:16",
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
               "hook_text":hook_for(sentences,case),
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
    from video_engine.visual_gate import blocking,lint_storyboard
    validate_storyboard(sb)
    bad=blocking(lint_storyboard(sb))
    if bad:
        raise ValueError("Storyboard rejected by visual lint: "+"; ".join(f"{b['code']} {b['detail']}" for b in bad))
    target=Path(args.output);target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(sb,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    # The FBI-text autobuilder intentionally produces draft sets, not approved
    # cinematic coverage. Report *real* drawable subjects to the editor;
    # never call a generic image with a camera push a production-ready shot.
    from video_engine.semantic_story import direct as direct_story
    _, direction = direct_story(sb)
    report_path = target.with_name(target.stem + ".visual-readiness.json")
    report_path.write_text(json.dumps(direction,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Created SOURCE-ANCHORED research candidate only; visual direction still requires editorial planning:",
          sb["episode_id"])
if __name__=="__main__":main()
