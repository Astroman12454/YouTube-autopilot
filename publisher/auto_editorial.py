#!/usr/bin/env python3
"""Generate three platform-specific English metadata drafts from a validated storyboard.

No AI calls or unsourced additions; summary comes from sourced verified claims.
This is a DRAFT, not independent approval.
"""
import json,re
from pathlib import Path
from urllib.parse import urlsplit

def hashtag(name):
    words=re.findall(r"[A-Za-z0-9]+",name)
    return "#"+("".join(words[:3])[:26] or "CaseHistory")

def build(sb):
    ep=sb.get("episode_id","")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{4,100}-en",ep) or not sb.get("language","").startswith("en"):
        raise ValueError("English storyboard only")
    if sb.get("content_profile")!="true_crime":
        raise ValueError("Only source-backed true crime supported")
    case=sb.get("case") or {}
    title=str(case.get("title") or "").strip()
    if not 3<=len(title)<=110:raise ValueError("No case title")
    sources=sb.get("sources") or []
    source_by_id={s.get("source_id"):s for s in sources}
    claims=sb.get("claims") or []
    if len(claims)<3:raise ValueError("Insufficient verified facts")
    verified=[]
    for claim in claims:
        if claim.get("status")!="verified_fact":continue
        ids=claim.get("source_ids") or []
        supporting=[source_by_id[x] for x in ids if x in source_by_id]
        if not supporting or len(supporting)!=len(ids):
            raise ValueError("Verified claim without valid sources")
        if claim.get("impact")=="high" and not (any(x.get("primary") is True for x in supporting) or len({x.get("independence_group") for x in supporting})>=2):
            raise ValueError("High-impact claim has weak sources")
        fact=str(claim.get("text") or "").strip().rstrip(".")
        if fact:verified.append(fact)
    if len(verified)<3:raise ValueError("Insufficient verified claims")
    source_urls=sorted(set(s.get("url","") for s in sources))
    if not all(urlsplit(u).scheme=="https" and urlsplit(u).hostname for u in source_urls):
        raise ValueError("Invalid source URLs")
    sentence_list=[]
    for fact in verified:
        candidate=fact+"."
        if len(" ".join(sentence_list+[candidate]))>520:break
        sentence_list.append(candidate)
    summary=" ".join(sentence_list)
    if len(summary)<20:raise ValueError("Summary incomplete")
    tag=hashtag(title)
    suffix=title.split("(")[0].strip(" .—-:")
    # Three network-specific titles chosen only from verified historical
    # claims. Never repeat generic "The Documented Case" filler, manufacture
    # a mystery, append unsourced superlatives or slice a historical sentence
    # halfway through a word.
    distinct=[]
    for fact in verified:
        value=fact.rstrip(" .!?")
        if 16<=len(value)<=94 and value.lower() not in {x.lower() for x in distinct}:
            distinct.append(value)
    if len(distinct)<3:
        raise ValueError("Need at least three distinct concise source-backed facts for platform titles")
    selected=distinct[:3]
    yt=selected[0] + (" — "+suffix if len(selected[0])+len(suffix)+3<=98 else "")
    tt=selected[1]
    ig=selected[2]
    hooks={"youtube":yt,"tiktok":tt,"instagram":ig}
    if len(set(hooks.values()))!=3:
        raise ValueError("Source-backed platform headlines are not distinct")
    return {
        "episode_id":ep,"brand":"ORYNAX","language":"en","editorial_approved":False,
        "case_name":title,"verified_summary":summary,"sources":source_urls,
        "hooks":hooks,
        "hashtags":{
            "youtube":[tag,"#TrueCrime","#Shorts"],
            "tiktok":[tag,"#TrueCrimeTok","#CaseFiles","#Orynax"],
            "instagram":[tag,"#CrimeHistory","#IllustratedDocumentary","#Orynax"]},
        "editorial_notes":[
            "Auto-generated from sourced storyboard claims only; fact/visual review and editorial approval outstanding.",
            "No automatic claim corroboration against the live text of each source was performed."]}

def main():
 import argparse
 p=argparse.ArgumentParser()
 p.add_argument("--storyboard",required=True)
 p.add_argument("--output",required=True)
 a=p.parse_args()
 sb=json.loads(Path(a.storyboard).read_text(encoding="utf-8"))
 from video_engine.validate import validate_storyboard
 validate_storyboard(sb)
 result=build(sb)
 Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print("Generated 3-platform editorial DRAFT; never approved.")
if __name__=="__main__":main()
