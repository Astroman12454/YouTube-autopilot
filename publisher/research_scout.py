#!/usr/bin/env python3
"""Discover only historically documented FBI cases as source-first research leads.

This scout NEVER marks cases fact checked or authorizes a storyboard, video, or
publication. Its output is an automatically updated research inbox.
"""
import argparse,datetime,json,re,urllib.request
from html.parser import HTMLParser
from pathlib import Path
import sys

# Allow direct execution via python publisher/research_scout.py as well as unittest.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from video_engine.production_contract import research_inventory

# Public government source URLs verified before inclusion.
SOURCE_REGISTRY=[
 {"case_id":"gardner-museum-1990","title":"Isabella Stewart Gardner Museum Heist",
  "url":"https://www.fbi.gov/history/cases-and-criminals/isabella-stewart-gardner-museum-heist","jurisdiction":"Massachusetts, USA"},
 {"case_id":"alcatraz-escape-1962","title":"The 1962 Alcatraz Escape",
  "url":"https://www.fbi.gov/history/cases-and-criminals/alcatraz-escape","jurisdiction":"California, USA"},
 {"case_id":"bernie-madoff-2008","title":"Bernie Madoff Investment Fraud",
  "url":"https://www.fbi.gov/history/cases-and-criminals/bernie-madoff","jurisdiction":"New York, USA"},
 {"case_id":"brinks-robbery-1950","title":"The 1950 Brink's Robbery",
  "url":"https://www.fbi.gov/history/cases-and-criminals/brinks-robbery","jurisdiction":"Massachusetts, USA"},
 {"case_id":"morris-worm-1988","title":"The Morris Worm Cybercrime Investigation",
  "url":"https://www.fbi.gov/history/cases-and-criminals/morris-worm","jurisdiction":"United States"},
 {"case_id":"unabomber-1996","title":"Unabomber Investigation",
  "url":"https://www.fbi.gov/history/cases-and-criminals/unabomber","jurisdiction":"United States"},
 {"case_id":"al-capone-1931","title":"Al Capone Tax Evasion Conviction",
  "url":"https://www.fbi.gov/history/cases-and-criminals/al-capone","jurisdiction":"Illinois, USA"},
 {"case_id":"duquesne-spy-ring-1941","title":"The Duquesne Spy Ring",
  "url":"https://www.fbi.gov/history/cases-and-criminals/duquesne-spy-ring","jurisdiction":"New York, USA"},
 {"case_id":"sinatra-kidnapping-1963","title":"Frank Sinatra Jr. Kidnapping",
  "url":"https://www.fbi.gov/history/cases-and-criminals/frank-sinatra-jr-kidnapping","jurisdiction":"California, USA"},
 {"case_id":"melissa-virus-1999","title":"The Melissa Virus Cybercrime Case",
  "url":"https://www.fbi.gov/history/cases-and-criminals/melissa-virus","jurisdiction":"New Jersey, USA"},
 {"case_id":"rumrich-spy-case-1938","title":"The Rumrich Nazi Spy Case",
  "url":"https://www.fbi.gov/history/cases-and-criminals/rumrich-nazi-spy-case","jurisdiction":"United States"},
 {"case_id":"black-dahlia-1947","title":"Black Dahlia",
  "url":"https://www.fbi.gov/history/cases-and-criminals/black-dahlia","jurisdiction":"California, USA"}
]

class Extract(HTMLParser):
 def __init__(self):
  super().__init__();self.fragments=[];self.skip=0
 def handle_starttag(self,tag,attrs):
  if tag in ("script","style","nav","footer"):self.skip+=1
 def handle_endtag(self,tag):
  if tag in ("script","style","nav","footer") and self.skip:self.skip-=1
 def handle_data(self,data):
  if not self.skip:
   t=" ".join(data.split())
   if len(t)>25:self.fragments.append(t)

def fetch_primary(url):
 if not url.startswith("https://www.fbi.gov/history/cases-and-criminals/"):
  raise ValueError("Only approved FBI archive source pages allowed")
 req=urllib.request.Request(url,headers={"User-Agent":"ORYNAX-scout/1.0","Accept":"text/html"})
 with urllib.request.urlopen(req,timeout=25) as resp:
  if not resp.headers.get("Content-Type","").startswith("text/html"):
   raise ValueError("Official source not HTML")
  data=resp.read(500_000).decode("utf-8",errors="replace")
 ex=Extract();ex.feed(data)
 text=" ".join(ex.fragments)
 if len(text)<500:raise ValueError("Too little verifiable source text")
 return text[:12000]

def create_research_inbox(outdir,fetch=fetch_primary):
 out=Path(outdir);out.mkdir(parents=True,exist_ok=True)
 report={"checked_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),
         "candidates":[],"failed":[],"status":"RESEARCH_ONLY_NOT_FACT_CHECKED"}
 for case in SOURCE_REGISTRY:
  try:
   excerpt=fetch(case["url"])
   path=out/(case["case_id"]+".json")
   packet={**case,"source_type":"US federal law enforcement historical archive",
           "retrieved_at":report["checked_at"],"source_excerpt":excerpt[:12000],
           "fact_check_status":"NOT_REVIEWED",
           "visual_preproduction":research_inventory(case["case_id"]),
           "video_generation_allowed":False,
           "publication_allowed":False}
   path.write_text(json.dumps(packet,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
   report["candidates"].append(case["case_id"])
  except Exception as exc:report["failed"].append({"case_id":case["case_id"],"error":exc.__class__.__name__})
 (out/"scout-report.json").write_text(json.dumps(report,indent=2)+"\n")
 return report
def main():
 p=argparse.ArgumentParser();p.add_argument("--output-dir",required=True);args=p.parse_args()
 result=create_research_inbox(args.output_dir)
 print("Research leads:",len(result["candidates"]),"source fetch failures:",len(result["failed"]))
if __name__=="__main__":main()
