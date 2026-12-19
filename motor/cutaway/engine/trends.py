"""Temas del día (Luis, 19-12-2026, mejora 8 de 10: «un bot que lea lo que es tendencia hoy en EE. UU. y proponga sátira sobre eso»).

Cada mañana (trends-daily.yml, sin Claude): lee las búsquedas en tendencia de EE. UU. (RSS público de Google Trends), descarta lo
trágico o delicado (muertes, accidentes, tiroteos, guerras, víctimas, enfermedades, niños) y pide a las IAs gratuitas (free_ai) premisas
de sátira de la vida en EE. UU. con el formato de ideas de la nave. Se guardan en ideas/tendencias/AAAA-MM-DD.json del canal; las
pruebas automáticas (testlane.pick_idea) usan primero las de hoy y ayer. Nunca la cara ni la voz de un famoso real (personaje inventado
parecido), nunca burla de víctimas, cada bando caricaturizado por igual.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

RSS = "https://trends.google.com/trending/rss?geo=US"
OUT = Path("ideas") / "tendencias"
BLOCK = re.compile(r"\b(dies|died|dead|death|killed|kill|shooting|shot|murder|crash|accident|victim|war|attack|terror|bomb|hostage|"
                   r"abuse|assault|rape|child|kid|teen|cancer|disease|outbreak|hospitali[sz]ed|funeral|obituary|suicide|overdose|"
                   r"missing|amber alert|earthquake|hurricane|tornado|wildfire|flood|storm warning|evacuat|lawsuit over death)\b", re.I)


def fetch(url: str = RSS, timeout: int = 20) -> list[dict]:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (trends bot of a comedy channel)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        root = ET.fromstring(r.read())
    ns = {"ht": "https://trends.google.com/trending/rss"}
    out = []
    for it in root.iter("item"):
        title = (it.findtext("title") or "").strip()
        news = [(n.findtext("ht:news_item_title", default="", namespaces=ns) or "").strip() for n in it.findall("ht:news_item", ns)]
        traffic = (it.findtext("ht:approx_traffic", default="", namespaces=ns) or "").replace("+", "").replace(",", "")
        out.append({"topic": title, "news": [x for x in news if x][:3], "traffic": int(re.sub(r"\D", "", traffic) or 0)})
    return out


def safe(items: list[dict]) -> list[dict]:
    """Solo lo que admite humor: fuera tragedias, víctimas, salud, niños y sucesos."""
    return [x for x in items if not BLOCK.search(x["topic"] + " " + " ".join(x["news"]))]


PROMPT = """You write premises for a US-life satire YouTube Short channel (cartoon 3D, the host is {host}, who always makes a fool of himself).
Today's US trending searches (topic + headlines): {topics}
Pick the {n} trends that make the funniest EVERYDAY-LIFE satire for Americans. Rules: never mock victims or tragedies; never show or voice
a real famous person (if a celebrity is involved, use an invented look-alike type, e.g. "a pop star"); politics only if every side is
caricatured equally; no drugs except the channel's "zaza" slang, no drunk driving, no minors. Premise = an absurd "What if…" or "POV:"
situation that spirals in 4–5 escalating twists to an ending unrelated to the start.
Answer ONLY JSON: {{"ideas": [{{"title": "POV: … / What if …", "premise": "one sentence", "cold_open": "first spoken line (4–8 words)",
"beats": ["twist 1", "twist 2", "twist 3", "twist 4", "ending"], "trend": "the trend it uses"}}]}}"""


def premises(items: list[dict], host: str, n: int = 4) -> list[dict]:
    from . import free_ai
    topics = json.dumps([{"topic": x["topic"], "news": x["news"]} for x in items[:15]], ensure_ascii=False)
    txt, model, _ = free_ai.preguntar(PROMPT.format(host=host, topics=topics, n=n), timeout=200)
    m = re.search(r"\{.*\}", txt, re.S)
    ideas = json.loads(m.group(0)).get("ideas", []) if m else []
    out = []
    for i in ideas:
        if not isinstance(i, dict) or not i.get("title") or BLOCK.search(json.dumps(i)):
            continue
        out.append({**{k: i.get(k) for k in ("title", "premise", "cold_open", "beats", "trend")}, "source": f"google-trends-us · {model}"})
    return out


def recent(root: Path = Path("."), days: int = 2) -> list[Path]:
    """Archivos de tendencias de hoy y de los días anteriores (los más nuevos primero)."""
    d = root / OUT
    today = dt.date.today()
    keep = {(today - dt.timedelta(days=k)).isoformat() for k in range(days)}
    return sorted([f for f in d.glob("*.json") if f.stem in keep], reverse=True) if d.exists() else []


def main(argv: list[str] | None = None) -> int:
    root = Path(".")
    try:
        host = str(json.loads((root / "channel.json").read_text(encoding="utf-8")).get("humor", {}).get("narrator") or "earl").title()
    except (OSError, ValueError):
        host = "Earl"
    items = safe(fetch())
    if not items:
        print("tendencias: nada apto hoy")
        return 0
    ideas = premises(items, host)
    out = root / OUT / f"{dt.date.today().isoformat()}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"date": dt.date.today().isoformat(), "trends": [x["topic"] for x in items[:15]], "ideas": ideas}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(out, len(ideas), "ideas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
