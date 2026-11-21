"""Fondos por capas de la biblioteca ORYNAX (1080×1920, vertical).

Cada fondo produce: `back.svg` (detrás de los personajes), `front.svg` (primer plano, por delante; transparente salvo
las piezas cercanas) y anclajes normalizados para el Actor 2D: `floor` (línea de suelo donde pisan), `surfaces`
(mesas: x, y de la superficie), `containers`, `wall_slots` (huecos de pared para cuadros/rejillas), `door`, `seats`.
El suelo de interiores está en y=1390 (0,724), el mismo que usa el motor para las figuras.
"""
from __future__ import annotations

import math

from .style import BLACK, GOLD, INK, METAL, METAL_D, PAPER, RED, WOOD, WOOD_D, circle, ellipse, line, path, rect, shade, text_bars

W, H, FLOOR = 1080, 1920, 1390
BACKGROUNDS: list[dict] = []


def bg(bid, sub, title, periods=("any",), usable=(), keywords=(), anchors=None, mood="neutral"):
    def deco(fn):
        an = dict(anchors or {"floor": FLOOR / H})
        an.update(geometry(fn))                    # geometría medida del propio dibujo (nunca escrita a mano)
        BACKGROUNDS.append({"asset_id": bid, "category": "background", "subcategory": sub, "title": title, "period_fit": list(periods),
                            "usable_for": list(usable), "keywords": list(keywords), "anchors": an, "mood": mood,
                            "draw": fn})
        return fn
    return deco


# ---------------------------------------------------------------- geometría real del dibujo
# Las piezas comunes (ventana, puerta, mesa) se registran al dibujarse; los bloques sólidos del primer término se
# leen del SVG de la capa «front». Así los anclajes que usa el motor (ventanas, puertas, superficies, oclusores)
# coinciden siempre con lo que se ve: si el dibujo cambia, cambian con él.
_REC: list | None = None


def _rec(kind, x, y, w, h):
    if _REC is not None:
        _REC.append((kind, round(x / W, 4), round(y / H, 4), round(w / W, 4), round(h / H, 4)))


def geometry(fn) -> dict:
    global _REC
    import re as _re
    _REC = []
    try:
        back = fn("back")
        n_back = len(_REC)
        front = fn("front")
    finally:
        rec, _REC = _REC, None
    out = {"windows": [list(r[1:]) for r in rec[:n_back] if r[0] == "window"],
           "doors": [list(r[1:]) for r in rec[:n_back] if r[0] == "door"],
           "tables": [list(r[1:]) for r in rec if r[0] == "table"]}
    def blocks(svg_txt, min_h, below_floor=True):
        res = []
        for m in _re.finditer(r'<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="[\d.]+" fill="([^"]+)"', svg_txt):
            x, y, w, h, fill = float(m[1]), float(m[2]), float(m[3]), float(m[4]), m[5]
            if fill != "none" and w >= 150 and h >= min_h and FLOOR - 500 < y and (below_floor or y < FLOOR):
                res.append([round(max(0, x) / W, 4), round(y / H, 4), round(min(W, x + w) / W, 4), round(min(H, y + h) / H, 4)])
        return res
    # bloques sólidos del primer término [x0, top, x1, bottom]: tapan lo que queda detrás (tableros finos incluidos)
    out["occluders"] = blocks(front, 28)
    # bloques del fondo a la altura de una mesa/encimera: solo para comprobar superficies (no tapan a nadie)
    out["back_blocks"] = blocks(back, 20, below_floor=False)
    return out


# ---------------------------------------------------------------- piezas comunes
def floor_persp(top, color, lines=16, vx=540, hz=6, tone="#000"):
    out = rect(-10, top, W + 20, H - top + 10, color, sw=0)
    for i in range(lines + 1):
        x0 = -600 + i * (W + 1200) / lines
        out += line(vx + (x0 - vx) * 0.25, top, x0, H, sw=3, stroke=tone, extra='opacity="0.18"')
    for k in range(1, hz):
        y = top + (H - top) * (k / hz) ** 1.6
        out += line(0, y, W, y, sw=2, stroke=tone, extra='opacity="0.14"')
    return out


def wall(color, top=0, bottom=FLOOR, panel=None):
    out = rect(-10, top, W + 20, bottom - top, color, sw=0)
    if panel:
        out += rect(-10, bottom - 170, W + 20, 170, panel, sw=4)
    return out


def window(x, y, w, h, night=True, blinds=False, frame=WOOD_D):
    _rec("window", x, y, w, h)
    sky = "#121a2a" if night else "#bcd4e0"
    out = rect(x, y, w, h, sky, sw=10, stroke=frame) + line(x + w / 2, y, x + w / 2, y + h, sw=8, stroke=frame) + line(x, y + h / 2, x + w, y + h / 2, sw=8, stroke=frame)
    if blinds:
        out += "".join(rect(x + 6, y + 10 + i * 26, w - 12, 14, "#c9c2a8", sw=0, extra='opacity="0.85"') for i in range(int(h / 26) - 1))
    return out


def door(x, y_floor, w=220, h=480, color=WOOD, glass=False):
    _rec("door", x, y_floor - h, w, h)
    out = rect(x, y_floor - h, w, h, color, sw=6) + rect(x + 20, y_floor - h + 24, w - 40, h * 0.38, "none" if not glass else "#c9d3d6", sw=4)
    return out + rect(x + 20, y_floor - h * 0.5, w - 40, h * 0.4, "none", sw=4) + circle(x + w - 30, y_floor - h * 0.5, 9, GOLD, sw=3)


def light_cone(x, y, w_top, w_bot, y_bot, color="#ffe8b0", op=0.10):
    return f'<polygon points="{x - w_top},{y} {x + w_top},{y} {x + w_bot},{y_bot} {x - w_bot},{y_bot}" fill="{color}" opacity="{op}" style="mix-blend-mode:screen"/>'


def lamp_hanging(x, y, color="#ffe8b0"):
    return line(x, 0, x, y, sw=4) + path(f"M {x - 50} {y + 30} L {x - 20} {y} L {x + 20} {y} L {x + 50} {y + 30} Z", "#2a2e33") + ellipse(x, y + 32, 46, 8, color, sw=2) + light_cone(x, y + 34, 50, 420, FLOOR + 160, color, 0.12)


def table(x, top, w=420, color=WOOD, legs=True):
    _rec("table", x - w / 2, top, w, 28)
    out = rect(x - w / 2, top, w, 28, color, sw=6)
    if legs:
        out += rect(x - w / 2 + 16, top + 28, 22, FLOOR + 40 - top - 28, WOOD_D, sw=4) + rect(x + w / 2 - 38, top + 28, 22, FLOOR + 40 - top - 28, WOOD_D, sw=4)
    return out


def bars_wall(x0, x1, top, bottom, n=9):
    step = (x1 - x0) / n
    return "".join(rect(x0 + i * step, top, 16, bottom - top, "#4a5058", sw=3) for i in range(n + 1)) + rect(x0, top, x1 - x0 + 16, 22, "#3a3e44", sw=4) + rect(x0, bottom - 22, x1 - x0 + 16, 22, "#3a3e44", sw=4)


def vignette():
    return ('<defs><radialGradient id="vg" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/>'
            '<stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#vg)"/>')


# ================================================================ INTERIORES POLICIALES
@bg("interrogation_room", "interiors/police", "Interrogation room with one-way mirror", ("1930-",), ("interrogation", "confession", "police"),
    ("interrogat", "question", "confess", "interview room"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.5, "y": 0.6}], "seats": [0.3, 0.7]}, "tense")
def _(layer):
    if layer == "front":
        return table(540, 1150, 560, "#5a5a5e") + rect(260, 1180, 560, 30, "#3a3a3e", sw=0, extra='opacity="0.5"')
    return (wall("#5a6266", panel="#4a5054") + rect(140, 380, 800, 420, "#1a2228", sw=12, stroke="#2a2e33") + path("M 200 420 L 360 400 M 220 480 L 500 420", sw=4, stroke="#4a5a66") +
            lamp_hanging(540, 330) + floor_persp(FLOOR, "#3e4246") + rect(900, 260, 70, 40, BLACK, sw=3) + circle(950, 280, 5, RED, sw=0) + vignette())


@bg("police_office_classic", "interiors/police", "Police squad room (1930–1970)", ("1925-1975",), ("police", "investigation", "detective"),
    ("police station", "precinct", "squad", "headquarters", "bureau"), {"floor": 0.724, "surfaces": [{"type": "desk", "x": 0.3, "y": 0.62}, {"type": "desk", "x": 0.78, "y": 0.62}]})
def _(layer):
    if layer == "front":
        return table(310, 1190, 380, "#5b4630") + table(840, 1190, 360, "#5b4630")
    return (wall("#7a8a7a", panel="#5a6a5a") + window(90, 360, 300, 380, night=False, blinds=True) + window(690, 360, 300, 380, night=False, blinds=True) +
            rect(420, 380, 240, 300, "#c6955c", sw=8) + "".join(rect(440 + (i % 3) * 72, 400 + (i // 3) * 90, 60, 70, PAPER, sw=3) for i in range(9)) +
            rect(980, 820, 90, 560, "#6a7a72", sw=4) + lamp_hanging(300, 300) + lamp_hanging(800, 300) + floor_persp(FLOOR, "#6a5a48") + vignette())


@bg("police_office_modern", "interiors/police", "Police office (1980–2010) with computers", ("1980-",), ("police", "investigation", "detective", "fbi"),
    ("police", "fbi", "agents", "task force", "office"), {"floor": 0.724, "surfaces": [{"type": "desk", "x": 0.3, "y": 0.62}, {"type": "desk", "x": 0.78, "y": 0.62}]})
def _(layer):
    if layer == "front":
        return (table(310, 1190, 380, "#8a8a8e") + table(840, 1190, 360, "#8a8a8e") + rect(220, 1060, 160, 120, "#d8d4c4", rx=8) + rect(236, 1074, 128, 90, "#1f3a2f", sw=3) +
                rect(760, 1060, 160, 120, "#d8d4c4", rx=8) + rect(776, 1074, 128, 90, "#1f3a2f", sw=3))
    return (wall("#b8bcb4", panel="#8a8e86") + "".join(rect(60 + i * 200, 360, 160, 40, "#e8f2ee", rx=8, sw=3) for i in range(5)) +
            rect(380, 480, 320, 240, "#f2f2ee", sw=8) + path("M 400 680 L 460 600 L 520 640 L 600 540 L 680 560", sw=5, stroke="#2a5a8a") +
            window(60, 480, 260, 320, night=False, blinds=True) + floor_persp(FLOOR, "#7a7a76", tone="#222") + vignette())


@bg("detective_office", "interiors/police", "Private detective's office (noir)", ("1920-1965",), ("detective", "noir", "investigation"),
    ("detective", "private eye", "investigator's office"), {"floor": 0.724, "surfaces": [{"type": "desk", "x": 0.55, "y": 0.6}], "seats": [0.55]}, "noir")
def _(layer):
    if layer == "front":
        return table(600, 1150, 520, "#4a3020") + rect(380, 1110, 120, 40, PAPER, sw=3) + rect(720, 1090, 40, 60, "#2a2a2a", sw=3)
    blinds = "".join(f'<polygon points="{80 + 0},{420 + i * 46} {420},{420 + i * 46} {860},{900 + i * 46} {520},{900 + i * 46}" fill="#f6dca8" opacity="0.10"/>' for i in range(10))
    return (wall("#3a2e26", panel="#2a201a") + window(80, 380, 340, 460, night=True, blinds=True) + blinds + door(820, FLOOR, 200, 520, "#4a3020", glass=True) +
            rect(520, 360, 220, 160, "#1a1410", sw=6) + floor_persp(FLOOR, "#3a2a1e") + vignette())


# ================================================================ PRISIÓN
@bg("prison_cell", "interiors/prison", "Prison cell (concrete, bunk, bars in front)", ("1900-",), ("prison", "escape", "inmate"),
    ("cell", "prison", "jail", "inmate", "penitentiary"), {"floor": 0.724, "wall_slots": [{"type": "vent", "x": 0.3, "y": 0.6}], "surfaces": [{"type": "shelf", "x": 0.806, "y": 0.5}]}, "tense")
def _(layer):
    if layer == "front":
        return bars_wall(-20, 1080, 0, 1920, 9).replace('fill="#4a5058"', 'fill="#3a3e44" opacity="0.9"')
    return (wall("#6a6e70") + rect(240, 1050, 200, 150, "#55595e", sw=8) + "".join(rect(256, 1066 + i * 20, 168, 9, "#2d3033", sw=0) for i in range(6)) +
            rect(620, 1160, 400, 50, "#7a8088", sw=5) + rect(630, 1130, 380, 40, "#c8c4b8", sw=4) + rect(760, 960, 220, 20, WOOD, sw=4) +
            light_cone(800, 0, 40, 380, FLOOR, "#d6dde6", 0.12) + floor_persp(FLOOR, "#4a4a48") + vignette())


@bg("prison_corridor_tiers", "interiors/prison", "Cell block corridor with tiers", ("1900-",), ("prison", "guard", "escape"),
    ("cell block", "corridor", "tier", "prison corridor"), {"floor": 0.75})
def _(layer):
    if layer == "front":
        return rect(-10, 1600, 1100, 40, "#3a3e44", sw=4) + "".join(rect(i * 120, 1520, 12, 80, "#3a3e44", sw=2) for i in range(10))
    out = wall("#55595e", bottom=1440)
    for tier in range(3):
        y = 300 + tier * 380
        out += rect(-10, y + 300, W + 20, 26, "#3a3e44", sw=4)
        out += "".join(rect(40 + i * 210, y, 160, 300, "#1a1d20", sw=4) + "".join(rect(52 + i * 210 + k * 30, y, 8, 300, "#5a6068", sw=0) for k in range(5)) for i in range(5))
    return out + floor_persp(1440, "#6a6a66") + light_cone(540, 0, 60, 500, 1440, "#e6ecf0", 0.08) + vignette()


@bg("prison_yard", "exteriors/prison", "Prison yard with walls and watchtower", ("1900-",), ("prison", "escape", "riot"),
    ("yard", "prison yard", "recreation"), {"floor": 0.78}, "cold")
def _(layer):
    if layer == "front":
        return path("M -10 1920 L -10 1500 L 120 1480 L 140 1920 Z", "#3a3e44") + "".join(line(-10, 1500 + i * 30, 130, 1484 + i * 30, sw=3, stroke="#8a9098") for i in range(14))
    return (rect(-10, 0, W + 20, 900, "#9aa8b4", sw=0) + rect(-10, 600, W + 20, 500, "#b0aaa0", sw=6) + "".join(line(i * 60, 600, i * 60, 1100, sw=2, stroke="#8a8478") for i in range(19)) +
            path("M 760 1100 L 790 360 L 830 360 L 860 1100", sw=10) + rect(720, 270, 180, 100, "#3a3e44", sw=5) + path("M 700 270 L 810 200 L 920 270 Z", "#2a2e33") +
            "".join(path(f"M {i * 60} 600 l 15 -30 l 15 30", sw=3, stroke="#3a3a3a") for i in range(19)) + floor_persp(1100, "#8a8478", lines=10))


# ================================================================ VIVIENDA
@bg("living_room", "interiors/home", "Living room (mid-century)", ("1940-1980",), ("domestic", "family", "murder", "disappearance"),
    ("living room", "home", "house", "family", "apartment"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.68, "y": 0.66}], "seats": [0.3], "door": 0.88})
def _(layer):
    if layer == "front":
        return table(720, 1270, 300, "#6b4a2e") + rect(80, 1500, 360, 160, "#6a3a3a", rx=30) + rect(60, 1460, 70, 200, "#5a2a2a", rx=20)
    return (wall("#8a7a5a", panel="#6a5a40") + "".join(path(f"M {i * 90} 0 L {i * 90} {FLOOR - 170}", sw=14, stroke="#7a6a4c", extra='opacity="0.5"') for i in range(13)) +
            window(380, 420, 320, 380, night=True) + rect(70, 980, 420, 220, "#6a3a3a", rx=30) + rect(60, 920, 440, 90, "#7a4444", rx=20) +
            door(850, FLOOR, 200, 480) + rect(560, 1020, 30, 270, METAL_D, sw=3) + path("M 520 1020 L 630 1020 L 600 940 L 550 940 Z", "#d9c79a") +
            rect(120, 520, 160, 120, "#8a6a2e", sw=6) + floor_persp(FLOOR, "#5b4632") + vignette())


@bg("kitchen", "interiors/home", "Kitchen", ("1930-",), ("domestic", "poisoning", "family"),
    ("kitchen", "dinner", "poison"), {"floor": 0.724, "surfaces": [{"type": "counter", "x": 0.333, "y": 0.589}, {"type": "table", "x": 0.75, "y": 0.66}]})
def _(layer):
    if layer == "front":
        return table(780, 1270, 320, "#c8b89a")
    return (wall("#c8c0a0") + "".join(rect(i * 60, 600, 60, 60, "#e8e2cc" if (i + j) % 2 else "#d8d2bc", sw=1) for i in range(18) for j in range(5)) +
            rect(40, 1150, 640, 240, "#7a8a9a", sw=6) + rect(30, 1130, 660, 30, "#e8e4d8", sw=5) + rect(60, 300, 600, 220, "#8a9aaa", sw=6) +
            window(720, 380, 280, 320, night=False) + rect(500, 1050, 60, 80, METAL, rx=10) + floor_persp(FLOOR, "#a8a090") + vignette())


@bg("bedroom_motel", "interiors/home", "Motel / hotel room", ("1950-",), ("hideout", "affair", "murder", "fugitive"),
    ("motel", "hotel", "room", "bedroom", "hideout"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.861, "y": 0.64}]}, "noir")
def _(layer):
    if layer == "front":
        return rect(820, 1230, 220, 160, WOOD_D, sw=5) + rect(860, 1150, 50, 80, "#d9c79a", sw=3)
    neon = '<rect x="560" y="420" width="300" height="360" fill="#ff4f8a" opacity="0.10"/>'
    return (wall("#5a6a6a", panel="#4a5656") + window(560, 420, 300, 360, night=True, blinds=True) + neon + rect(140, 1080, 520, 160, "#c8c0b0", sw=6) +
            rect(120, 900, 40, 340, WOOD_D, sw=4) + rect(130, 1060, 540, 30, "#8a3a3a", sw=0) + rect(180, 1040, 140, 50, "#ece4d4", rx=20, sw=4) +
            floor_persp(FLOOR, "#4a4a5a") + vignette())


@bg("basement", "interiors/home", "Basement / cellar", ("any",), ("hideout", "kidnapping", "murder", "storage"),
    ("basement", "cellar", "crawl space"), {"floor": 0.724, "containers": [{"type": "crate", "x": 0.7}]}, "dread")
def _(layer):
    if layer == "front":
        return "".join(rect(-10 + i * 60, 1600 + (i % 2) * 20, 70, 330, "#3a2e24", sw=4) for i in range(3))
    return (wall("#4a443c") + "".join(rect((j % 2) * 60 + i * 120 - 60, 300 + j * 70, 116, 66, "none", sw=3, stroke="#3a342c") for i in range(10) for j in range(15)) +
            path("M 60 1390 L 260 600 L 360 600 L 160 1390 Z", WOOD, sw=6) + "".join(rect(100 + k * 34, 1300 - k * 100, 140, 20, WOOD_D, sw=3) for k in range(7)) +
            line(0, 380, W, 400, sw=16, stroke="#5a5048") + lamp_hanging(700, 260, "#ffd890") + rect(640, 1150, 260, 240, "#7a6248", sw=5) + floor_persp(FLOOR, "#3a352e") + vignette())


# ================================================================ INSTITUCIONES
@bg("bank_lobby", "interiors/institutions", "Bank lobby with teller windows and vault door", ("1900-",), ("robbery", "fraud", "heist"),
    ("bank", "teller", "vault", "lobby"), {"floor": 0.724, "surfaces": [{"type": "counter", "x": 0.5, "y": 0.6}]})
def _(layer):
    if layer == "front":
        return rect(-10, 1150, 1100, 60, "#7a5a3a", sw=6) + rect(-10, 1210, 1100, 240, "#5a3a24", sw=6) + "".join(rect(40 + i * 260, 1240, 200, 180, "none", sw=4, stroke="#7a5a3a") for i in range(4))
    return (wall("#c8bc9c") + "".join(rect(60 + i * 250, 300, 60, FLOOR - 300, "#d8ccac", sw=5) for i in range(5)) +
            "".join(rect(40 + i * 260, 820, 200, 330, "#2a3a3a", sw=6) + "".join(rect(52 + i * 260 + k * 30, 820, 6, 330, GOLD, sw=0) for k in range(6)) for i in range(4)) +
            circle(900, 560, 150, METAL, sw=10) + circle(900, 560, 40, METAL_D, sw=6) + "".join(line(900, 560, 900 + 120 * math.cos(a), 560 + 120 * math.sin(a), sw=6) for a in (0, 2.1, 4.2)) +
            rect(-10, 230, W + 20, 40, GOLD, sw=5) + floor_persp(FLOOR, "#d8d0bc", tone="#5a5040") + vignette())


@bg("museum_hall", "interiors/institutions", "Museum hall with paintings and display cases", ("1850-",), ("art_theft", "heist", "museum"),
    ("museum", "gallery", "exhibit", "art"), {"floor": 0.724, "wall_slots": [{"type": "frame", "x": 0.25, "y": 0.42}, {"type": "frame", "x": 0.72, "y": 0.42}]})
def _(layer):
    if layer == "front":
        return rect(780, 1400, 280, 520, "rgba(200,225,235,.25)", sw=6) + rect(780, 1650, 280, 270, WOOD_D, sw=6) + rect(-10, 1500, 60, 420, "#d8ccac", sw=5)
    frames = "".join(rect(x - 140, 600, 280, 220, "#8a6a2e", sw=8) + rect(x - 120, 620, 240, 180, c, sw=3) for x, c in ((270, "#6f7d63"), (780, "#7a6a8a")))
    return (wall("#6a2c26") + rect(-10, 200, W + 20, 60, GOLD, sw=5) + frames + rect(-10, 1220, W + 20, 170, "#3a2418", sw=4) +
            light_cone(270, 260, 40, 200, 900, "#fff0c8", 0.12) + light_cone(780, 260, 40, 200, 900, "#fff0c8", 0.12) + floor_persp(FLOOR, "#6b4428") + vignette())


@bg("courtroom_hall", "interiors/institutions", "Courtroom (judge's bench, flags, gallery)", ("1880-",), ("trial", "verdict", "testimony"),
    ("court", "trial", "judge", "jury", "verdict", "sentenced", "testified"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.5, "y": 0.66}]})
def _(layer):
    if layer == "front":
        return table(540, 1270, 640, WOOD) + rect(-10, 1560, 1100, 40, WOOD_D, sw=6) + "".join(rect(i * 120, 1600, 20, 320, WOOD, sw=3) for i in range(10))
    return (wall("#7a5a3a", panel="#5a3a24") + rect(240, 620, 600, 300, "#4a2e1c", sw=8) + rect(200, 900, 680, 60, "#3a2418", sw=6) + circle(540, 520, 70, "#c8b07a", sw=6) +
            rect(80, 420, 12, 560, "#2a2a2a", sw=0) + path("M 92 420 L 220 440 L 92 500 Z", "#3a4a7a") + rect(988, 420, 12, 560, "#2a2a2a", sw=0) +
            "".join(rect(240 + i * 120, 960, 100, 300, WOOD, sw=4) for i in range(5)) + floor_persp(FLOOR, "#5a3a24") + vignette())


@bg("archive_room", "interiors/institutions", "Archive / records room", ("1900-",), ("investigation", "cold_case", "documents"),
    ("archive", "records", "files", "cold case", "evidence room"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.5, "y": 0.64}]})
def _(layer):
    if layer == "front":
        return table(540, 1240, 460, "#5a4a3a") + "".join(rect(360 + i * 70, 1180, 60, 60, "#c49a5a", sw=3) for i in range(4))
    shelves = "".join(rect(40 + c * 340, 300 + r * 200, 320, 16, WOOD_D, sw=3) + "".join(rect(50 + c * 340 + k * 50, 230 + r * 200, 44, 70, ["#c49a5a", "#a87a4a", "#d8c8a0"][(k + r) % 3], sw=3) for k in range(6)) for c in range(3) for r in range(5))
    return wall("#5a5448") + shelves + lamp_hanging(540, 260, "#ffe0a0") + floor_persp(FLOOR, "#4a443a") + vignette()


@bg("forensic_lab", "interiors/institutions", "Forensic lab / morgue", ("1950-",), ("forensic", "autopsy", "evidence"),
    ("lab", "forensic", "morgue", "autopsy", "coroner", "medical examiner"), {"floor": 0.724, "surfaces": [{"type": "table", "x": 0.5, "y": 0.66}]}, "cold")
def _(layer):
    if layer == "front":
        return rect(260, 1270, 560, 30, METAL, sw=6) + rect(300, 1300, 40, 120, METAL_D, sw=4) + rect(740, 1300, 40, 120, METAL_D, sw=4) + rect(300, 1236, 480, 36, "#e8f0f2", rx=12, sw=4)
    return (wall("#c8d4d8") + "".join(rect(i * 80, 0, 80, 80, "none", sw=2, stroke="#a8b4b8") for i in range(14)) + "".join(rect(40 + i * 200, 700, 170, 300, "#a8b4b8", sw=5) + rect(90 + i * 200, 830, 70, 14, METAL_D, sw=0) for i in range(5)) +
            "".join(rect(i * 200 + 30, 320, 160, 30, "#e8f4f8", rx=10, sw=3) for i in range(5)) + rect(60, 1100, 300, 290, "#b8c4c8", sw=5) + floor_persp(FLOOR, "#9aa6aa", tone="#2a3a3a") + vignette())


@bg("newsroom_office", "interiors/institutions", "Newspaper newsroom", ("1920-1990",), ("press", "scandal", "headline"),
    ("newsroom", "newspaper", "editor", "reporter", "press"), {"floor": 0.724, "surfaces": [{"type": "desk", "x": 0.3, "y": 0.62}, {"type": "desk", "x": 0.75, "y": 0.62}]})
def _(layer):
    if layer == "front":
        return table(310, 1190, 380, "#6b5a40") + table(820, 1190, 360, "#6b5a40") + rect(240, 1110, 120, 80, "#3a3a3a", rx=8) + rect(760, 1110, 120, 80, "#3a3a3a", rx=8)
    return (wall("#a8a08a") + "".join(rect(60 + i * 330, 340, 290, 360, "#bcd4e0", sw=8) for i in range(3)) + rect(-10, 760, W + 20, 30, WOOD_D, sw=4) +
            "".join(rect(50 + i * 120, 800, 90, 120, "#ece8d8", sw=3) for i in range(9)) + circle(940, 280, 50, "#efe7d2", sw=6) + floor_persp(FLOOR, "#8a8068") + vignette())


@bg("executive_office", "interiors/business", "Executive / corporate office", ("1960-",), ("fraud", "ponzi", "corporate"),
    ("executive", "ceo", "corporate", "boardroom", "firm", "office", "headquarters"), {"floor": 0.724, "surfaces": [{"type": "desk", "x": 0.55, "y": 0.62}], "containers": [{"type": "safe", "x": 0.12}]})
def _(layer):
    if layer == "front":
        return rect(260, 1190, 620, 40, "#3a2418", sw=6) + rect(280, 1230, 580, 160, "#4a2e1c", sw=6)
    skyline = "".join(rect(60 + i * 110, 300 + (i * 97 % 5) * 60, 90, 700, "#3a4a5a", sw=0) for i in range(9))
    return (wall("#2e3440") + rect(40, 260, 1000, 760, "#7a9ab8", sw=10) + skyline + "".join(line(40 + i * 250, 260, 40 + i * 250, 1020, sw=8) for i in range(5)) +
            rect(40, 1100, 160, 290, "#4a5058", sw=6) + floor_persp(FLOOR, "#3a3a44") + vignette())


# ================================================================ EXTERIORES
@bg("street_rain_night", "exteriors/street", "Rainy city street at night (wet reflections)", ("1920-",), ("noir", "chase", "murder", "stakeout"),
    ("street", "rain", "night", "city", "sidewalk", "downtown"), {"floor": 0.76}, "noir")
def _(layer):
    if layer == "front":
        return rect(880, 600, 30, 1320, "#2a2a2e", sw=4) + circle(895, 590, 26, "#ffe8a8", sw=4) + light_cone(895, 610, 24, 260, 1600, "#ffe0a0", 0.12)
    bld = "".join(rect(i * 220 - 20, 200 + (i % 3) * 120, 230, 1300, ["#1b1d24", "#23252d", "#1f2228"][i % 3], sw=5) +
                  "".join(rect(i * 220 + 10 + (k % 3) * 66, 260 + (i % 3) * 120 + (k // 3) * 110, 44, 64, "#e7b85a" if (i * 7 + k) % 5 == 0 else "#2e3240", sw=3) for k in range(24)) for i in range(5))
    refl = "".join(rect(i * 220 + 30, 1500, 60, 380, "#e7b85a", sw=0, extra='opacity="0.06"') for i in range(5))
    return rect(-10, 0, W + 20, 1500, "#0e121a", sw=0) + bld + rect(-10, 1460, W + 20, 460, "#1a1d24", sw=0) + refl + rect(-10, 1460, W + 20, 30, "#3a3a3e", sw=4)


@bg("alley_night", "exteriors/street", "Back alley at night (fire escape, dumpster)", ("1920-",), ("murder", "deal", "chase", "gang"),
    ("alley", "backstreet", "behind the"), {"floor": 0.76, "containers": [{"type": "crate", "x": 0.72}]}, "dread")
def _(layer):
    if layer == "front":
        return rect(-10, 0, 140, 1920, "#2a201c", sw=6) + "".join(rect(-10, i * 60, 150, 56, "none", sw=3, stroke="#1a1410") for i in range(32))
    fire = "".join(rect(620, 400 + i * 260, 400, 16, "#2a2a2e", sw=3) + "".join(line(620 + k * 40, 400 + i * 260, 620 + k * 40, 340 + i * 260, sw=3) for k in range(11)) for i in range(4))
    return (rect(-10, 0, W + 20, 1500, "#3a2e28", sw=0) + "".join(rect((j % 2) * 50 + i * 100 - 50, j * 50, 96, 46, "none", sw=2, stroke="#2a201c") for i in range(12) for j in range(30)) +
            fire + rect(620, 1240, 360, 230, "#2f4a3a", sw=6) + path("M 600 1240 L 1000 1240 L 980 1190 L 620 1190 Z", "#3a5a4a") + circle(300, 700, 14, "#ffe8a8", sw=3) +
            light_cone(300, 710, 14, 300, 1500, "#ffd890", 0.10) + floor_persp(1470, "#2a2622", lines=8))


@bg("train_station", "exteriors/transport", "Train station platform", ("1890-",), ("escape", "travel", "meeting", "spy"),
    ("train", "station", "platform", "railway", "depot"), {"floor": 0.78})
def _(layer):
    if layer == "front":
        return rect(60, 400, 40, 1520, "#3a3e44", sw=5) + rect(30, 400, 100, 30, "#3a3e44", sw=4) + circle(80, 700, 50, "#efe7d2", sw=6)
    return (rect(-10, 0, W + 20, H, "#6a7278", sw=0) + path("M -10 300 Q 540 0 1090 300 L 1090 340 L -10 340 Z", "#4a5058") +
            "".join(line(-10 + i * 110, 340, 540, 120, sw=3, stroke="#3a3e44") for i in range(11)) + rect(-10, 900, W + 20, 380, "#2f4a3a", sw=6) +
            "".join(rect(40 + i * 200, 960, 140, 120, "#c9d3d6", sw=5) for i in range(5)) + "".join(circle(120 + i * 220, 1290, 40, BLACK, sw=6) for i in range(5)) +
            floor_persp(1500, "#8a8478", lines=10))


@bg("harbor_dock", "exteriors/transport", "Harbor dock at dusk", ("1880-",), ("smuggling", "escape", "body_found"),
    ("harbor", "dock", "port", "pier", "wharf", "ship"), {"floor": 0.78, "containers": [{"type": "crate", "x": 0.2}]}, "cold")
def _(layer):
    if layer == "front":
        return rect(-10, 1500, 260, 40, WOOD_D, sw=5) + circle(900, 1560, 50, "none", sw=14, stroke="#c8b07a")
    return (rect(-10, 0, W + 20, 1000, "#d99a5f", sw=0) + rect(-10, 600, W + 20, 400, "#7a6a8a", sw=0, extra='opacity="0.4"') +
            path("M 520 980 L 560 700 L 900 700 L 960 980 Z", "#3a3e44") + rect(640, 560, 160, 140, "#4a5058", sw=5) + rect(-10, 980, W + 20, 520, "#2a3a4a", sw=0) +
            "".join(path(f"M {i * 120} {1100 + (i % 3) * 80} q 30 -10 60 0", sw=3, stroke="#8aa0b8") for i in range(10)) + floor_persp(1500, "#6a5038", lines=12))


@bg("forest_clearing", "exteriors/nature", "Forest clearing (search area)", ("any",), ("disappearance", "search", "body_found", "burial"),
    ("forest", "woods", "clearing", "search party", "trail"), {"floor": 0.78}, "mystery")
def _(layer):
    if layer == "front":
        return "".join(path(f"M {x} 1920 L {x} 900 Q {x + 40} 860 {x + 80} 900 L {x + 80} 1920 Z", "#2a2218", sw=4) for x in (-30, 960))
    trees = "".join(path(f"M {x} 1500 L {x + 30} 500 L {x + 60} 1500 Z", "#1f3326", sw=4) + path(f"M {x - 80} 900 L {x + 30} 300 L {x + 140} 900 Z", "#2a4a34", sw=4) for x in (120, 380, 640, 860))
    return rect(-10, 0, W + 20, 1500, "#6a7a6a", sw=0) + trees + rect(-10, 1480, W + 20, 440, "#3a4a32", sw=0) + floor_persp(1500, "#4a5a3a", lines=8, tone="#1a2a1a")


@bg("highway_night", "exteriors/road", "Two-lane highway at night", ("1930-",), ("chase", "getaway", "accident", "hitchhiking"),
    ("highway", "road", "route", "interstate", "drove"), {"floor": 0.8}, "tense")
def _(layer):
    if layer == "front":
        return rect(940, 900, 20, 700, "#5a5a5e", sw=3) + rect(900, 880, 100, 70, "#2a6a3a", sw=4)
    return (rect(-10, 0, W + 20, 1100, "#0e1422", sw=0) + "".join(circle(i * 97 % 1080, i * 53 % 800, 2, "#fff", sw=0) for i in range(60)) +
            path("M 0 1100 L 480 900 L 600 900 L 1080 1100 Z", "#1a1d24") + path("M 480 900 L 0 1920 L 1080 1920 L 600 900 Z", "#2a2c30", sw=0) +
            "".join(rect(530 - k * 6, 940 + k ** 2 * 18, 12 + k * 4, 30 + k * 12, "#e8d870", sw=0) for k in range(8)) + rect(-10, 1080, W + 20, 30, "#1a2a1a", sw=0))


@bg("rooftop_night", "exteriors/urban", "City rooftop at night", ("1920-",), ("escape", "chase", "surveillance", "sniper"),
    ("roof", "rooftop", "climbed"), {"floor": 0.76}, "tense")
def _(layer):
    if layer == "front":
        return rect(-10, 1460, W + 20, 60, "#4a4440", sw=6) + rect(820, 1260, 120, 200, "#5a524a", sw=5)
    return (rect(-10, 0, W + 20, 1460, "#141a28", sw=0) + circle(860, 260, 60, "#dfe3ea", sw=0) +
            "".join(rect(i * 140 - 40, 700 + (i * 61 % 4) * 80, 130, 800, "#1d2230", sw=4) + "".join(rect(i * 140 - 30 + (k % 2) * 60, 740 + (i * 61 % 4) * 80 + (k // 2) * 90, 34, 50, "#e7b85a" if (i + k) % 4 == 0 else "#2a3040", sw=2) for k in range(10)) for i in range(9)) +
            rect(-10, 1460, W + 20, 460, "#3a3530", sw=0) + rect(120, 1200, 180, 260, "#4a4440", sw=5) + rect(140, 1160, 140, 40, "#3a3430", sw=4))


@bg("warehouse", "interiors/industrial", "Warehouse with crates", ("1900-",), ("smuggling", "hideout", "deal", "heist"),
    ("warehouse", "storage", "depot", "garage", "hangar"), {"floor": 0.724, "containers": [{"type": "crate", "x": 0.25}, {"type": "crate", "x": 0.75}]}, "dread")
def _(layer):
    if layer == "front":
        return "".join(rect(x, 1500, 240, 240, "#9a7a4e", sw=6) + path(f"M {x} 1500 L {x + 240} 1740 M {x + 240} 1500 L {x} 1740", sw=8, stroke="#6e5236") for x in (-40, 880))
    return (wall("#5a5448") + "".join(line(i * 135, 0, i * 135, FLOOR, sw=10, stroke="#3a342c") for i in range(9)) + path("M -10 200 L 540 40 L 1090 200", sw=12, stroke="#3a342c") +
            "".join(rect(x, 1150 - k * 200, 200, 200, "#9a7a4e", sw=5) for x, n in ((60, 2), (300, 1), (720, 3)) for k in range(n)) +
            rect(440, 600, 200, 300, "#9ab0b8", sw=8) + light_cone(540, 600, 100, 380, FLOOR + 200, "#e8f0f2", 0.10) + floor_persp(FLOOR, "#5a5650") + vignette())


# ================================================================ CIENCIA, TÉCNICA Y TRANSPORTE (tanda 2)
def _stars(n=70, top=0, bottom=900, seed=7):
    return "".join(circle((i * 97 + seed * 31) % 1080, top + (i * 53 + seed * 17) % (bottom - top), 1.5 + (i % 3), "#f4f1e6", sw=0,
                          extra=f'opacity="{0.35 + 0.5 * ((i * 37) % 10) / 10:.2f}"') for i in range(n))


@bg("control_room_1970s", "interiors/science", "Computer / control room (1960–1990): consoles, tape drives, line printer", ("1960-1995",),
    ("observatory", "radio", "nasa", "computer", "signal", "broadcast"), ("control room", "computer room", "console", "printout", "mainframe", "observatory", "radio telescope", "signal"),
    {"floor": 0.724, "surfaces": [{"type": "console", "x": 0.42, "y": 0.6}], "seats": [0.36], "window": [0.78, 0.36]}, "tense")
def _(layer):
    if layer == "front":
        return (rect(120, 1150, 600, 70, "#9aa0a0", sw=6) + rect(120, 1220, 600, 160, "#7a8080", sw=6) +
                "".join(rect(150 + i * 56, 1168, 40, 28, ["#c0392b", "#e0b040", "#3a8a5a", "#d8d4c4"][i % 4], rx=4, sw=3) for i in range(10)) +
                rect(760, 1180, 260, 200, "#c9c5b4", sw=6) + rect(780, 1150, 220, 34, "#eef0e4", sw=4) + path("M 790 1150 Q 830 1110 880 1150 Q 930 1110 990 1150", "#eef0e4", sw=3))
    reels = "".join(rect(40 + i * 170, 420, 150, 520, "#b8bcb8", sw=6) + circle(115 + i * 170, 540, 46, "#2a2e33", sw=5) + circle(115 + i * 170, 680, 46, "#2a2e33", sw=5) +
                    circle(115 + i * 170, 540, 12, "#8a9098", sw=3) + circle(115 + i * 170, 680, 12, "#8a9098", sw=3) +
                    "".join(circle(70 + i * 170 + k * 22, 820, 6, ["#c0392b", "#e0b040", "#3a8a5a"][(i + k) % 3], sw=2) for k in range(5)) for i in range(4))
    return (wall("#6c7470", panel="#565e5a") + reels + window(720, 420, 300, 420, night=True) + _stars(18, 430, 820, 3) +
            rect(-10, 280, W + 20, 40, "#4a5250", sw=0) + "".join(rect(60 + i * 200, 300, 160, 18, "#e8f2ee", rx=6, sw=2) for i in range(5)) +
            floor_persp(FLOOR, "#4a4e4c", tone="#111") + vignette())


@bg("radio_observatory_night", "exteriors/science", "Radio telescope field at night (large reflector, ground plane, control hut)", ("1950-",),
    ("signal", "space", "seti", "astronomy", "radio"), ("radio telescope", "telescope", "observatory", "big ear", "antenna", "sky", "space", "signal"),
    {"floor": 0.8, "sky": [0.75, 0.16]}, "dread")
def _(layer):
    if layer == "front":
        return rect(-10, 1700, W + 20, 230, "#1a2218", sw=0) + "".join(path(f"M {x} 1720 L {x + 12} 1650 L {x + 24} 1720", "#24301f", sw=0) for x in range(0, 1080, 36))
    sky = rect(-10, 0, W + 20, 1240, "#0a1020", sw=0) + path("M -10 900 Q 400 500 1090 160", stroke="#8b96c0", sw=140, extra='opacity="0.08"') + _stars(90, 0, 1100, 5)
    # reflector parabólico fijo (pared curva) a la derecha, reflector plano inclinable a la izquierda y plano de tierra metálico
    para = path("M 600 1240 L 610 760 Q 840 700 1090 760 L 1090 1240 Z", "#5a6470") + "".join(line(620 + i * 60, 770 - (i % 2) * 6, 620 + i * 60, 1240, sw=3, stroke="#3a424c") for i in range(8))
    flat = path("M -10 1060 L 420 900 L 430 980 L -10 1150 Z", "#6a7480") + "".join(line(40 + i * 70, 1040 - i * 26, 40 + i * 70, 1240, sw=6, stroke="#2a3038") for i in range(6))
    ground = path("M -10 1240 L 1090 1240 L 1090 1420 L -10 1420 Z", "#7c8794", sw=0) + "".join(line(0, 1250 + k * 30, W, 1250 + k * 30, sw=2, stroke="#5a6470") for k in range(6))
    hut = rect(450, 1150, 150, 100, "#3a3e44", sw=5) + rect(480, 1175, 40, 30, "#e7c46a", sw=3)
    return sky + para + flat + ground + hut + rect(-10, 1420, W + 20, 500, "#1e2a1c", sw=0) + vignette()


@bg("airplane_cabin", "interiors/transport", "Airliner cabin (rows of seats, overhead bins, windows)", ("1960-",),
    ("hijacking", "flight", "plane", "skyjacking"), ("plane", "flight", "airliner", "cabin", "passenger", "aboard", "seat", "airplane", "jet"),
    {"floor": 0.76, "seats": [0.25, 0.75]}, "tense")
def _(layer):
    if layer == "front":
        return "".join(rect(x, 1400, 200, 330, "#3a4a6a", rx=24, sw=6) + rect(x + 10, 1330, 180, 90, "#46587c", rx=20, sw=5) for x in (-60, 900))
    rows = "".join(rect(540 - w / 2 - off, y, w * 0.32, h, "#3a4a6a", rx=14, sw=4) + rect(540 + w / 2 - w * 0.32 + off, y, w * 0.32, h, "#3a4a6a", rx=14, sw=4)
                   for (y, w, h, off) in ((860, 360, 120, 0), (900, 520, 170, 20), (960, 720, 240, 40), (1040, 980, 320, 60)))
    bins = path("M -10 200 L 360 560 L 720 560 L 1090 200 L 1090 0 L -10 0 Z", "#d8d4c8") + path("M -10 380 L 360 640 L 720 640 L 1090 380", stroke="#a8a498", sw=6)
    wins = "".join(rect(40 + i * 18, 700 - i * 60, 70 - i * 10, 110 - i * 14, "#0e1626", rx=20, sw=4) + rect(1080 - 110 - i * 18 + i * 10, 700 - i * 60, 70 - i * 10, 110 - i * 14, "#0e1626", rx=20, sw=4) for i in range(3))
    return wall("#c8c2b2") + bins + wins + rows + path("M 360 640 L 720 640 L 1090 1920 L -10 1920 Z", "#5a4a40", sw=0) + path("M 470 640 L 610 640 L 760 1920 L 320 1920 Z", "#7a2a2a", sw=0) + vignette()


@bg("science_lab", "interiors/science", "Research laboratory (benches, instruments, chalkboard)", ("1940-",),
    ("experiment", "research", "scientist", "discovery"), ("laboratory", "lab", "scientist", "researchers", "experiment", "study", "university"),
    {"floor": 0.724, "surfaces": [{"type": "bench", "x": 0.5, "y": 0.62}]}, "neutral")
def _(layer):
    if layer == "front":
        return rect(160, 1180, 760, 40, "#2a2e33", sw=6) + rect(180, 1220, 720, 170, "#5a5e62", sw=6) + rect(260, 1110, 60, 70, "#9fd8e8", rx=8, sw=4) + rect(700, 1080, 120, 100, "#3a3e44", sw=4) + circle(760, 1130, 26, "#e0b040", sw=3)
    board = rect(120, 380, 840, 420, "#1f3a2f", sw=10, stroke="#6b4a2e") + "".join(path(f"M {180 + i * 160} {460 + (i % 2) * 140} q 40 -40 80 0 t 60 0", stroke="#d8dcd0", sw=3) for i in range(5))
    return wall("#a8b0a6", panel="#88908a") + board + "".join(rect(60 + i * 330, 860, 280, 60, "#7a5232", sw=4) + "".join(rect(80 + i * 330 + k * 60, 800, 30, 60, "#b8e0e8", rx=6, sw=3) for k in range(4)) for i in range(3)) + floor_persp(FLOOR, "#8a8a84", tone="#222") + vignette()
