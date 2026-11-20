"""Gráficos narrativos de la biblioteca ORYNAX: paneles, marcadores, flechas, mapas y plantillas de cronología.

Plantillas sin texto legible incrustado: el motor (Board2D/Living) escribe encima el texto real del guion, que es
el único respaldado por fuentes. Los títulos de panel ("MISSING", "EVIDENCE"…) son rótulos de categoría, no datos.
"""
from __future__ import annotations

from .style import BLACK, GOLD, INK, PAPER, RED, circle, line, path, rect, text_bars

UI: list[dict] = []


def ui(uid, sub, title, w, h, usable=()):
    def deco(fn):
        UI.append({"asset_id": uid, "category": "ui", "subcategory": sub, "title": title, "w": w, "h": h, "usable_for": list(usable), "draw": fn})
        return fn
    return deco


def _label(x, y, txt, size=44, fill=RED, anchor="middle", weight=900, rot=0):
    return (f'<text x="{x}" y="{y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}" letter-spacing="6" transform="rotate({rot} {x} {y})">{txt}</text>')


def _panel(w, h, head, color):
    return rect(6, 6, w - 12, h - 12, PAPER, sw=6) + rect(6, 6, w - 12, 90, color, sw=6) + _label(w / 2, 68, head, 52, "#f6f1e4")


@ui("panel_missing", "panels", "MISSING poster template (photo slot + text area)", 600, 820, ("disappearance", "missing_person"))
def _():
    return _panel(600, 820, "MISSING", RED) + rect(150, 130, 300, 360, "#9aa0a6", sw=5) + circle(300, 260, 70, "#3a3f45", sw=0) + path("M 170 490 Q 300 320 430 490 Z", "#3a3f45", sw=0) + text_bars(60, 540, 480, 7, gap=36, h=12)


@ui("panel_evidence", "panels", "EVIDENCE card template", 640, 480, ("evidence", "forensic", "court"))
def _():
    return _panel(640, 480, "EVIDENCE", "#2a4a6a") + rect(40, 130, 240, 300, "#d8d2c0", sw=4, extra='stroke-dasharray="14 10"') + text_bars(310, 150, 290, 7, gap=38, h=12)


@ui("panel_court", "panels", "COURT / verdict card template", 640, 480, ("trial", "verdict"))
def _():
    return _panel(640, 480, "COURT", "#4a2e1c") + path("M 200 300 L 300 200 L 330 230 L 230 330 Z", "#7a5232", sw=5) + rect(250, 330, 160, 30, "#4c341f", sw=5) + text_bars(380, 160, 220, 6, gap=40, h=12)


@ui("panel_classified", "panels", "CLASSIFIED stamp sheet template", 600, 800, ("spy", "government", "leak"))
def _():
    return rect(6, 6, 588, 788, PAPER, sw=6) + text_bars(50, 160, 500, 14, gap=40, h=12) + "".join(rect(50, 240 + i * 120, 500, 18, BLACK, sw=0) for i in range(4)) + rect(110, 50, 380, 90, "none", sw=8, stroke=RED, extra='transform="rotate(-8 300 95)"') + _label(300, 115, "CLASSIFIED", 56, RED, rot=-8)


@ui("panel_wanted", "panels", "WANTED poster template", 600, 820, ("fugitive", "manhunt", "western"))
def _():
    return _panel(600, 820, "WANTED", "#5a3a1a") + rect(150, 130, 300, 360, "#9aa0a6", sw=5) + circle(300, 260, 70, "#3a3f45", sw=0) + path("M 170 490 Q 300 320 430 490 Z", "#3a3f45", sw=0) + text_bars(60, 540, 480, 6, gap=40, h=14)


@ui("panel_case_file", "panels", "Case file header template", 700, 400, ("investigation", "cold_case"))
def _():
    return path("M 6 60 L 200 60 L 230 20 L 694 20 L 694 394 L 6 394 Z", "#c49a5a", sw=6) + rect(60, 120, 580, 220, PAPER, sw=4) + text_bars(90, 150, 500, 5, gap=36, h=12) + rect(470, 280, 150, 50, "none", sw=6, stroke=RED)


@ui("stamp_round", "markers", "Round official stamp (no text)", 260, 260, ("documents", "court"))
def _():
    return circle(130, 130, 116, "none", sw=10, stroke=RED) + circle(130, 130, 86, "none", sw=4, stroke=RED) + path("M 70 130 L 190 130 M 130 70 L 130 190", sw=6, stroke=RED)


@ui("evidence_highlight_ring", "markers", "Highlight ring", 300, 300, ("evidence", "focus"))
def _():
    return circle(150, 150, 130, "none", sw=12, stroke=RED) + circle(150, 150, 130, "none", sw=3, stroke="#f6f1e4", extra='stroke-dasharray="12 18"')


@ui("arrow_curved", "markers", "Hand-drawn curved arrow", 400, 220, ("connection", "route", "focus"))
def _():
    return path("M 20 190 Q 120 20 360 60", sw=14, stroke=RED) + path("M 330 20 L 380 62 L 320 96", sw=14, stroke=RED)


@ui("underline_marker", "markers", "Marker underline", 500, 60, ("documents", "focus"))
def _():
    return path("M 10 40 Q 120 20 250 36 T 490 28", sw=16, stroke="#f2cc2e", extra='opacity="0.85"')


@ui("connection_string", "markers", "Red string with two pins", 500, 300, ("investigation", "board"))
def _():
    return line(40, 40, 460, 260, sw=5, stroke=RED) + circle(40, 40, 14, RED, sw=4) + circle(460, 260, 14, RED, sw=4)


@ui("timeline_strip", "timelines", "Timeline strip with 5 nodes (dates written by the engine)", 900, 200, ("timeline", "chronology"))
def _():
    return line(40, 100, 860, 100, sw=10) + "".join(circle(40 + i * 205, 100, 24, PAPER if i % 2 else GOLD, sw=6) + line(40 + i * 205, 124, 40 + i * 205, 170, sw=4) for i in range(5))


@ui("map_city_grid", "maps", "Generic city street map (no real geography)", 900, 1200, ("route", "chase", "location"))
def _():
    streets = "".join(line(0, 80 + i * 140, 900, 60 + i * 150, sw=12, stroke="#d8d0b8") for i in range(9)) + "".join(line(70 + i * 160, 0, 110 + i * 150, 1200, sw=12, stroke="#d8d0b8") for i in range(6))
    return rect(0, 0, 900, 1200, "#e8e2c8", sw=8) + rect(520, 700, 300, 260, "#b8c8a0", sw=0) + path("M 0 1000 Q 300 900 900 1050 L 900 1200 L 0 1200 Z", "#a8c0cc", sw=0) + streets


@ui("map_route_template", "maps", "Route with start and end pins (draw-on path)", 900, 1200, ("route", "escape", "travel"))
def _():
    return path("M 150 1000 Q 300 700 500 760 T 760 220", sw=10, stroke=RED, extra='stroke-dasharray="26 16"') + circle(150, 1000, 22, "#2a4a6a", sw=6) + path("M 760 220 C 730 170 726 140 760 110 C 794 140 790 170 760 220 Z", RED, sw=5)


@ui("map_region_coast", "maps", "Generic coastline region map", 900, 1200, ("smuggling", "escape", "harbor"))
def _():
    return rect(0, 0, 900, 1200, "#a8c0cc", sw=8) + path("M 0 0 L 600 0 Q 520 200 620 380 Q 760 560 580 760 Q 440 920 520 1200 L 0 1200 Z", "#e8e2c8", sw=6) + "".join(circle(700 + i * 40, 300 + i * 120, 14 + i * 4, "#e8e2c8", sw=4) for i in range(4))


# ---------------------------------------------------------------- efectos superpuestos (complementan los de código)
@ui("fx_police_lights", "fx", "Red/blue police light wash overlay", 1080, 1920, ("police", "crime_scene", "arrest"))
def _():
    return ('<defs><radialGradient id="pr" cx="0.2" cy="0.4" r="0.6"><stop offset="0" stop-color="#ff2828" stop-opacity="0.35"/><stop offset="1" stop-color="#ff2828" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="pb" cx="0.8" cy="0.4" r="0.6"><stop offset="0" stop-color="#3c6eff" stop-opacity="0.35"/><stop offset="1" stop-color="#3c6eff" stop-opacity="0"/></radialGradient></defs>'
            '<rect width="1080" height="1920" fill="url(#pr)"/><rect width="1080" height="1920" fill="url(#pb)"/>')


@ui("fx_window_light", "fx", "Window light shafts overlay", 1080, 1920, ("interior", "noir"))
def _():
    return "".join(f'<polygon points="{60 + i * 0},{300 + i * 60} {360},{300 + i * 60} {900},{1100 + i * 60} {600},{1100 + i * 60}" fill="#fff0c8" opacity="0.08"/>' for i in range(8))


@ui("fx_archive_dust", "fx", "Archive dust particles overlay", 1080, 1920, ("archive", "cold_case"))
def _():
    import math
    return "".join(circle(int((math.sin(i * 91.3) * 43758) % 1 * 1080) % 1080, int((math.sin(i * 37.1) * 9137) % 1 * 1920) % 1920, 2 + i % 3, "#fff4dc", sw=0, extra='opacity="0.35"') for i in range(120))


@ui("fx_vignette_red", "fx", "Red alarm vignette", 1080, 1920, ("alarm", "danger"))
def _():
    return ('<defs><radialGradient id="rv" cx="0.5" cy="0.5" r="0.7"><stop offset="0.5" stop-color="#a8261c" stop-opacity="0"/><stop offset="1" stop-color="#a8261c" stop-opacity="0.55"/></radialGradient></defs>'
            '<rect width="1080" height="1920" fill="url(#rv)"/>')
