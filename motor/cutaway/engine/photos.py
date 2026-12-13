"""Fotos reales al final (26-11-2026): descarga las fotos de dominio público o licencia libre que pide el episodio.

Solo se aceptan fuentes que publican con licencia clara (Wikimedia Commons, agencias del Gobierno de EE. UU. —dominio público—,
NOAA, NASA, NTSB, Library of Congress, DVIDS). El render de GitHub Actions tiene internet; en la vista previa local no hay
salida y el renderizador dibuja un marco de muestra.
"""
from __future__ import annotations

import hashlib
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "cutaway" / "render" / "public" / "photos"
HOSTS = ("upload.wikimedia.org", "commons.wikimedia.org", "nasa.gov", "ntsb.gov", "noaa.gov", "loc.gov", "dvidshub.net",
         "navy.mil", "af.mil", "army.mil", "uscg.mil", "defense.gov", "nps.gov", "usgs.gov", "archives.gov", "faa.gov")
LICENSES = ("public domain", "cc0", "cc by", "cc by-sa")


def host_ok(url: str) -> bool:
    h = (urlparse(url).hostname or "").lower()
    return urlparse(url).scheme == "https" and any(h == d or h.endswith("." + d) for d in HOSTS)


def license_ok(lic: str) -> bool:
    return str(lic or "").lower().startswith(LICENSES)


def _graphics(ep: dict):
    for s in ep.get("scenes", []):
        for b in (s.get("visual") or {}).get("beats") or []:
            g = b.get("graphic")
            for x in (g if isinstance(g, list) else [g] if g else []):
                if x.get("type") == "photo":
                    yield x


def fetch(ep: dict, log=None) -> int:
    """Descarga (si hace falta) y pone `file` en cada gráfico photo. Devuelve cuántas fotos hay disponibles."""
    DEST.mkdir(parents=True, exist_ok=True)
    ok = 0
    for g in _graphics(ep):
        url = str(g.get("url", ""))
        ext = (Path(urlparse(url).path).suffix or ".jpg").lower()[:5]
        name = hashlib.sha1(url.encode()).hexdigest()[:16] + ext
        path = DEST / name
        if not path.exists() and host_ok(url):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "MaydayAtlasBot/1.0 (educational shorts; contact via GitHub)"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    data = r.read(25_000_000)
                if data[:3] == b"\xff\xd8\xff" or data[:8] == b"\x89PNG\r\n\x1a\n":
                    path.write_bytes(data)
            except Exception as err:  # noqa: BLE001 — sin red (vista previa) o la foto ya no está
                if log:
                    log.log("photo_error", url=url, error=str(err)[:200])
        g["file"] = name if path.exists() else None
        ok += path.exists()
    return ok
