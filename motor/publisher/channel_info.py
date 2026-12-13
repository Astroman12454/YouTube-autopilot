"""Identidad del canal para el publicador (lee channel.json de la raíz; mismo contenido que video_engine/channel.py)."""
import json
from pathlib import Path

CHANNEL = json.loads((Path(__file__).resolve().parent.parent / "channel.json").read_text(encoding="utf-8"))
BRAND = CHANNEL["brand"]
DISPLAY_NAME = CHANNEL["display_name"]
TAGLINE = CHANNEL.get("tagline", "")
HANDLES = {p: a["handle"] for p, a in CHANNEL["accounts"].items()}
BUFFER_NAMES = {p: {n.lower().lstrip("@") for n in a["buffer_names"]} for p, a in CHANNEL["accounts"].items()}
HASHTAGS = CHANNEL["hashtags"]
STORY_CTA = CHANNEL.get("story_cta", "Full story on " + DISPLAY_NAME)
VISUAL_STYLE = CHANNEL.get("visual_style", "flat ink illustrated documentary")
