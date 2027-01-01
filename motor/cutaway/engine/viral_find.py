"""Buscador semanal de virales (Luis, 20-12-2026, mejora 2 de 10): GitHub busca Shorts de animación y humor que están
reventando en YouTube, se queda con los mejores y deja su ficha plano a plano (cutaway.engine.viral) en ideas/virales/.
Así cada producción que quiera recrear un viral tiene referencias frescas sin gastar Claude.

Uso: python -m cutaway.engine.viral_find [--n 6] [--days 21] [--min-views 1000000] [--dry]
Necesita la API de YouTube (YT_OAUTH_*) para buscar y GEMINI_API_KEY para ver los vídeos.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "ideas" / "virales"
QUERIES = ["what if animation shorts", "funny 3d animation story", "pov animation funny", "animated story shorts funny",
           "cartoon story shorts america", "storytime animation shorts"]
MAX_S = 75   # 20-12-2026: los de 90–120 s no salían analizados (ficha demasiado larga) y nuestros vídeos duran 30–60 s
# Personajes y series protegidos: su estructura se podría copiar, pero un Short de fan arrastra su dibujo y su gancho (20-12-2026: «TADC»)
IP_WORDS = ("tadc", "digital circus", "mario", "sonic", "pokemon", "pokémon", "minecraft", "fnaf", "skibidi", "spongebob", "disney",
            "marvel", "pixar", "naruto", "anime", "bluey", "peppa", "sprunki", "poppy playtime")


def english(sn: dict) -> bool:
    """Para público de EE. UU.: audio o idioma en inglés; si el vídeo no lo dice, el título casi todo en letras latinas sin acentos
    raros y con palabras inglesas comunes (20-12-2026: salían vídeos en hindi e indonesio)."""
    lang = (sn.get("defaultAudioLanguage") or sn.get("defaultLanguage") or "").lower()
    # 20-12-2026: un Short en hindi venía marcado «en»: palabras típicas de hindi/urdu e indonesio lo descartan igual
    foreign = {"ki", "ka", "ke", "ne", "hai", "bhai", "aur", "nahi", "kya", "yang", "dan", "nya", "kok", "udah", "juga", "begitu", "kalo", "sih"}
    if foreign & set(re.sub(r"[^\w\s']", " ", sn.get("title", "").lower()).split()):
        return False
    if lang:
        return lang.startswith("en")
    t = re.sub(r"#\w+|[^\w\s']", " ", sn.get("title", "")).lower()
    words = t.split()
    common = {"the", "you", "a", "if", "what", "when", "my", "your", "i", "to", "of", "in", "is", "and", "pov", "how", "this", "for", "with", "his", "her"}
    return bool(words) and all(w.isascii() for w in words) and sum(w in common for w in words) >= 1


def _iso_s(d: str) -> int:
    m = re.fullmatch(r"P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return 10 ** 6
    h, mi, s = (int(x or 0) for x in m.groups())
    return h * 3600 + mi * 60 + s


def _known_urls() -> set[str]:
    ids = set()
    for j in OUT.glob("*.json"):
        try:
            url = json.loads(j.read_text(encoding="utf-8")).get("url") or ""
        except (OSError, ValueError):
            continue
        m = re.search(r"(?:shorts/|v=|youtu\.be/)([\w-]{11})", url)
        if m:
            ids.add(m.group(1))
    return ids


def _api(path: str, params: dict, tok: str) -> dict:
    sys.path.insert(0, str(ROOT / "publisher"))
    import youtube_upload as yu
    st, _, b = yu._req(f"https://www.googleapis.com/youtube/v3/{path}?{urllib.parse.urlencode(params)}",
                       headers={"Authorization": f"Bearer {tok}"}, timeout=30)
    if st != 200:
        raise RuntimeError(f"{path}: {st} {b[:200]!r}")
    return json.loads(b)


def rank(items: list[dict], now: dt.datetime, min_views: int, known: set[str], max_s: int = MAX_S) -> list[dict]:
    """Shorts (≤ 3 min) con ≥ min_views, nunca analizados, ordenados por visitas al día."""
    out = []
    for it in items:
        vid = it["id"]
        if vid in known:
            continue
        secs = _iso_s((it.get("contentDetails") or {}).get("duration", ""))
        views = int((it.get("statistics") or {}).get("viewCount", 0))
        pub = dt.datetime.fromisoformat(it["snippet"]["publishedAt"].replace("Z", "+00:00"))
        days = max(1.0, (now - pub).total_seconds() / 86400)
        title = it["snippet"]["title"].lower()
        if secs > max_s or views < min_views or not english(it["snippet"]) or any(w in title for w in IP_WORDS):
            continue
        out.append({"id": vid, "title": it["snippet"]["title"], "channel": it["snippet"].get("channelTitle", ""), "views": views,
                    "per_day": round(views / days), "seconds": secs, "url": f"https://www.youtube.com/shorts/{vid}"})
    out.sort(key=lambda x: -x["per_day"])
    per: dict[str, int] = {}
    best = []
    for x in out:   # como mucho 2 del mismo canal, para que no salga todo de uno
        if per.get(x["channel"], 0) >= 2:
            continue
        per[x["channel"]] = per.get(x["channel"], 0) + 1
        best.append(x)
    return best


def find(n: int, days: int, min_views: int, queries: list[str] | None = None, max_s: int = MAX_S) -> list[dict]:
    sys.path.insert(0, str(ROOT / "publisher"))
    import youtube_upload as yu
    tok = yu.access_token()
    now = dt.datetime.now(dt.timezone.utc)
    after = (now - dt.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids: list[str] = []
    for q in queries or QUERIES:   # search.list cuesta 100 unidades de las 10.000 diarias: 6 búsquedas a la semana
        r = _api("search", {"part": "id", "type": "video", "videoDuration": "short", "order": "viewCount", "q": q,
                            "publishedAfter": after, "maxResults": 25, "regionCode": "US", "relevanceLanguage": "en"}, tok)
        ids += [x["id"]["videoId"] for x in r.get("items", []) if x.get("id", {}).get("videoId")]
    ids = list(dict.fromkeys(ids))
    items = []
    for i in range(0, len(ids), 50):
        items += _api("videos", {"part": "snippet,contentDetails,statistics", "id": ",".join(ids[i:i + 50])}, tok).get("items", [])
    return rank(items, now, min_views, _known_urls(), max_s)[:n]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=6)
    ap.add_argument("--days", type=int, default=21)
    ap.add_argument("--min-views", type=int, default=1_000_000)
    ap.add_argument("--queries", default="", help="búsquedas propias separadas por | (25-12-2026: buscar referencias de un tema del día)")
    ap.add_argument("--dry", action="store_true", help="solo listar, sin analizar")
    ap.add_argument("--max-s", type=int, default=MAX_S, help="duración máxima en segundos")
    a = ap.parse_args(argv)
    picks = find(a.n, a.days, a.min_views, [q.strip() for q in a.queries.split("|") if q.strip()], a.max_s)
    today = dt.date.today().isoformat()
    lines = [f"# Virales de la semana · {today}", "",
             "_Buscados por GitHub (API de YouTube) y analizados plano a plano por Gemini. Para recrear uno: `\"viral_ref\"` con su ficha._", "",
             "| Vídeo | Canal | Visitas | Al día | Duración | Ficha |", "|---|---|---|---|---|---|"]
    from . import viral
    for i, x in enumerate(picks, 1):
        ficha = ""
        if not a.dry:
            try:
                ficha = viral.analizar(x["url"], f"semana-{i}", today).name
            except Exception as ex:   # noqa: BLE001 — uno que falle no para los demás
                ficha = f"(no se pudo analizar: {str(ex)[:120]})"
        lines.append(f"| [{x['title'][:60]}]({x['url']}) | {x['channel'][:30]} | {x['views']:,} | {x['per_day']:,} | {x['seconds']} s | {ficha} |")
        print(x["url"], x["views"], x["per_day"], f"{x['seconds']}s", x["channel"][:24], "|", x["title"][:90], "|", ficha)
    if not a.dry:
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"semana-{today}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return 0 if picks else 1


if __name__ == "__main__":
    raise SystemExit(main())
