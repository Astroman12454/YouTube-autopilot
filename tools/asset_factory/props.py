"""Objetos (props) de la biblioteca ORYNAX. Cada entrada: dibujo SVG + metadatos de uso.

Convenciones (las usa el motor): tamaño en px a escala 1 (un adulto mide ~600 px); `anchor` "bottom" = se apoya en
suelo/mesa por el centro inferior; "center" = objeto de mano. `grips`: puntos de agarre normalizados (0–1).
Armas: solo como objeto narrativo (sin disparos, sangre ni heridas). Documentos: texto como barras, nunca legible.
"""
from __future__ import annotations

from .style import (BLACK, GOLD, GREEN_CASH, INK, METAL, METAL_D, PAPER, PAPER_D, RED, WOOD, WOOD_D, circle, ellipse,
                    line, path, rect, shade, text_bars)

PROPS: list[dict] = []


def prop(pid, cat, sub, title, w, h, anchor="center", grips=((0.5, 0.5),), grab=True, weapon=False, periods=("any",),
         usable=(), desc=""):
    def deco(fn):
        PROPS.append({"asset_id": pid, "category": "prop", "subcategory": f"{cat}/{sub}", "group": cat, "title": title,
                      "description": desc or title, "w": w, "h": h, "anchor": anchor, "grips": [list(g) for g in grips],
                      "can_grab": grab, "is_weapon": weapon, "period_fit": list(periods), "usable_for": list(usable),
                      "draw": fn})
        return fn
    return deco


# ============================================================== ARMAS (objeto narrativo, sin violencia explícita)
@prop("pistol_semi", "weapons", "firearm", "Semi-automatic pistol (generic)", 170, 110, grips=((0.22, 0.75),), weapon=True,
      periods=("1910-", ), usable=("robbery", "murder", "police"))
def _():
    return (path("M 10 20 L 160 20 L 160 50 L 70 50 L 62 100 L 22 100 L 30 50 L 10 50 Z", BLACK) +
            rect(14, 24, 140, 8, "#3a3a3a", sw=0) + path("M 66 52 Q 76 72 60 74", sw=4) + shade(22, 52, 40, 48, 0.25))


@prop("revolver", "weapons", "firearm", "Revolver", 190, 120, grips=((0.18, 0.78),), weapon=True, periods=("1870-",),
      usable=("robbery", "murder", "western", "police"))
def _():
    return (rect(70, 22, 115, 16, BLACK) + ellipse(78, 44, 30, 22, "#3a3a3a") + path("M 50 30 L 100 30 L 96 62 L 50 62 Z", BLACK) +
            path("M 50 56 Q 30 70 18 112 L 48 112 Q 58 80 70 62 Z", WOOD) + path("M 76 62 Q 86 82 70 84", sw=4))


@prop("shotgun", "weapons", "firearm", "Shotgun", 420, 80, grips=((0.18, 0.7), (0.62, 0.45)), weapon=True, periods=("1880-",),
      usable=("robbery", "rural", "murder"))
def _():
    return (rect(150, 20, 265, 14, BLACK) + rect(150, 36, 230, 10, "#3a3a3a") + rect(240, 40, 70, 18, WOOD, rx=6) +
            path("M 150 18 L 150 52 L 110 60 L 10 76 L 4 50 L 100 26 Z", WOOD) + shade(10, 56, 100, 18, 0.2))


@prop("rifle", "weapons", "firearm", "Hunting / military rifle", 460, 90, grips=((0.2, 0.7), (0.55, 0.45)), weapon=True,
      periods=("1890-",), usable=("war", "sniper", "rural"))
def _():
    return (rect(160, 28, 295, 10, BLACK) + rect(230, 14, 60, 14, "#3a3a3a", rx=4) + path("M 160 24 L 360 24 L 360 48 L 160 50 Z", WOOD) +
            path("M 160 26 L 110 30 L 6 74 L 14 86 L 120 60 L 170 50 Z", WOOD) + path("M 200 50 Q 210 66 196 70", sw=4))


@prop("knife_kitchen", "weapons", "blade", "Kitchen knife", 220, 50, grips=((0.18, 0.5),), weapon=True, usable=("murder", "domestic"))
def _():
    return path("M 80 14 L 210 20 Q 190 38 80 36 Z", "#c9ced4") + rect(8, 14, 76, 22, BLACK, rx=6) + circle(28, 25, 3, GOLD, sw=0) + circle(56, 25, 3, GOLD, sw=0)


@prop("switchblade", "weapons", "blade", "Folding knife", 180, 40, grips=((0.25, 0.5),), weapon=True, periods=("1920-",), usable=("street", "gang"))
def _():
    return path("M 90 12 L 172 18 Q 160 28 90 26 Z", "#c9ced4") + rect(8, 10, 86, 20, "#5a3a2a", rx=8) + circle(86, 20, 4, METAL, sw=2)


@prop("baseball_bat", "weapons", "blunt", "Wooden bat", 360, 50, grips=((0.12, 0.5),), weapon=True, periods=("1900-",), usable=("assault", "gang"))
def _():
    return path("M 10 20 L 120 18 Q 300 8 352 18 Q 356 32 352 36 Q 300 42 120 32 L 10 30 Z", "#c8a26b") + rect(4, 16, 16, 18, "#8a6a3a", rx=4)


@prop("rope_coil", "weapons", "restraint", "Coiled rope", 160, 110, anchor="bottom", usable=("kidnapping", "escape", "murder"))
def _():
    return "".join(ellipse(80, 60 + i * 3, 70 - i * 9, 36 - i * 5, "#b59a62" if i % 2 else "#a68a52", sw=4) for i in range(5)) + path("M 140 70 Q 160 90 150 108", sw=8, stroke="#a68a52")


@prop("syringe", "weapons", "medical", "Syringe", 200, 40, grips=((0.3, 0.5),), weapon=True, periods=("1880-",), usable=("poisoning", "medical", "forensic"))
def _():
    return rect(30, 10, 110, 20, "#dfe8ec", rx=4) + rect(36, 14, 70, 12, "#9ccfd8", sw=0) + rect(4, 12, 28, 16, METAL) + line(140, 20, 196, 20, sw=3, stroke="#7a8288")


@prop("poison_bottle", "weapons", "poison", "Suspicious bottle (poison)", 70, 120, anchor="bottom", periods=("1850-",), usable=("poisoning", "murder"))
def _():
    return (path("M 22 34 L 22 18 L 48 18 L 48 34 Q 66 44 64 70 L 64 112 L 6 112 L 6 70 Q 4 44 22 34 Z", "#3d5a3a") + rect(18, 4, 34, 16, "#5a3a2a", rx=3) +
            rect(14, 64, 42, 30, PAPER, sw=3) + path("M 26 74 l 18 12 M 44 74 l -18 12", sw=3, stroke=RED))


@prop("police_baton", "weapons", "blunt", "Police baton", 260, 40, grips=((0.15, 0.5),), weapon=True, periods=("1880-",), usable=("police", "riot"))
def _():
    return rect(8, 12, 246, 16, BLACK, rx=8) + rect(40, 8, 10, 24, "#3a3a3a", rx=3)


@prop("handcuffs", "weapons", "restraint", "Handcuffs", 160, 80, usable=("arrest", "police", "prison"))
def _():
    return circle(40, 44, 28, "none", sw=9, stroke=METAL) + circle(120, 44, 28, "none", sw=9, stroke=METAL) + rect(64, 38, 32, 10, METAL_D, rx=4) + circle(40, 44, 28, "none", sw=3) + circle(120, 44, 28, "none", sw=3)


@prop("weapon_wrapped", "weapons", "concealed", "Weapon wrapped in cloth", 220, 70, weapon=True, usable=("concealment", "evidence"))
def _():
    return path("M 10 30 Q 60 4 200 18 Q 216 36 200 54 Q 60 66 10 46 Z", "#cfc6b4") + path("M 60 12 Q 70 36 60 60 M 130 14 Q 140 36 130 58", sw=3, stroke="#a39a86")


# ============================================================== POLICÍA / INVESTIGACIÓN
@prop("police_badge", "evidence", "police", "Police badge (generic star)", 90, 100, usable=("police", "detective"))
def _():
    return path("M 45 4 L 56 32 L 86 34 L 62 54 L 70 86 L 45 68 L 20 86 L 28 54 L 4 34 L 34 32 Z", GOLD) + circle(45, 46, 14, "#e2c06c", sw=3)


@prop("walkie_talkie", "evidence", "police", "Walkie-talkie", 70, 170, periods=("1940-",), usable=("police", "security"))
def _():
    return rect(8, 40, 54, 124, BLACK, rx=10) + rect(46, 4, 10, 40, "#3a3a3a", rx=4) + rect(16, 54, 38, 30, "#2f3b33", sw=3) + text_bars(18, 100, 34, 4, gap=12, h=6, fill="#4a4a4a")


@prop("flashlight", "evidence", "police", "Flashlight", 180, 50, grips=((0.3, 0.5),), periods=("1900-",), usable=("search", "night", "police"))
def _():
    return rect(4, 14, 120, 22, BLACK, rx=6) + path("M 124 8 L 170 2 L 170 48 L 124 42 Z", "#3a3a3a") + ellipse(170, 25, 6, 22, "#fff4c8", sw=3)


@prop("magnifier", "evidence", "investigation", "Magnifying glass", 170, 90, grips=((0.12, 0.5),), usable=("investigation", "detective"))
def _():
    return rect(4, 38, 80, 16, WOOD_D, rx=8) + circle(120, 46, 40, "#cfe2ea", sw=9, stroke=GOLD) + circle(120, 46, 40, "none", sw=3) + path("M 100 30 Q 110 22 124 24", sw=4, stroke="#fff")


@prop("camera_press", "evidence", "investigation", "Press / police camera (vintage)", 150, 130, periods=("1920-1970",), usable=("press", "crime_scene"))
def _():
    return rect(10, 40, 130, 80, BLACK, rx=8) + circle(75, 82, 30, "#3a3a3a", sw=6) + circle(75, 82, 14, "#6a8aa0", sw=3) + rect(20, 18, 40, 24, "#3a3a3a") + circle(120, 26, 18, "#e8e8e0", sw=4)


@prop("cctv_camera", "evidence", "surveillance", "CCTV camera", 200, 110, anchor="center", periods=("1970-",), grab=False, usable=("surveillance", "robbery", "bank"))
def _():
    return rect(20, 20, 130, 50, "#d8d8d0", rx=8) + path("M 150 30 L 190 22 L 190 68 L 150 60 Z", "#3a3a3a") + circle(186, 45, 8, "#6a8aa0", sw=3) + rect(70, 70, 16, 34, METAL_D) + circle(40, 34, 4, RED, sw=0)


@prop("police_tape", "evidence", "crime_scene", "Police tape strip", 600, 60, grab=False, periods=("1970-",), usable=("crime_scene",))
def _():
    return path("M 0 18 L 600 6 L 600 46 L 0 58 Z", "#f2cc2e") + "".join(path(f"M {40 + i * 110} 20 l 50 0 M {40 + i * 110} 38 l 50 0", sw=8) for i in range(5))


@prop("evidence_marker", "evidence", "crime_scene", "Numbered evidence marker", 70, 80, anchor="bottom", periods=("1970-",), usable=("crime_scene", "forensic"))
def _():
    return path("M 6 76 L 35 6 L 64 76 Z", "#f2cc2e") + rect(24, 40, 22, 26, BLACK, sw=0)


@prop("forensic_gloves", "evidence", "forensic", "Latex gloves", 140, 90, usable=("forensic", "crime_scene"))
def _():
    return path("M 20 80 L 20 40 Q 20 10 40 14 L 44 40 L 52 8 L 62 40 L 70 10 L 78 42 L 88 22 L 92 50 Q 96 80 80 84 Z", "#e8f0f4") + path("M 60 84 L 66 46 L 120 30 L 130 60 L 100 86 Z", "#dbe6ec")


@prop("forensic_kit", "evidence", "forensic", "Forensic kit case", 220, 140, anchor="bottom", periods=("1960-",), usable=("forensic", "crime_scene"))
def _():
    return rect(10, 30, 200, 104, METAL, rx=8) + rect(80, 12, 60, 22, "none", sw=8) + rect(90, 70, 40, 24, "#f2f2f2", sw=3) + path("M 104 74 l 12 0 l 0 16 M 110 74 l 0 16", sw=3, stroke=RED)


@prop("fingerprint_card", "evidence", "forensic", "Fingerprint card", 200, 140, periods=("1900-",), usable=("forensic", "arrest", "identification"))
def _():
    return rect(4, 4, 192, 132, PAPER) + "".join(ellipse(30 + i * 36, 70, 13, 18, "#3a3a4a", sw=2) + path(f"M {22 + i * 36} 66 q 8 -10 16 0 M {22 + i * 36} 74 q 8 -10 16 0", sw=1.5, stroke="#efe8d6") for i in range(5)) + text_bars(14, 14, 120, 2, gap=12)


@prop("evidence_bag", "evidence", "forensic", "Sealed evidence bag", 150, 190, periods=("1960-",), usable=("forensic", "evidence", "court"))
def _():
    return rect(6, 6, 138, 178, "rgba(220,235,240,.65)", rx=6) + rect(6, 6, 138, 26, RED, sw=3) + rect(20, 130, 110, 40, PAPER, sw=3) + text_bars(28, 138, 90, 3, gap=9, h=4) + path("M 40 60 L 110 50 L 104 100 L 46 108 Z", "#7a6a5a", sw=3)


@prop("case_folder", "documents", "police", "Case folder", 200, 150, usable=("police", "investigation", "court"))
def _():
    return path("M 6 30 L 70 30 L 84 14 L 194 14 L 194 144 L 6 144 Z", "#c49a5a") + rect(30, 60, 140, 60, PAPER, sw=3) + text_bars(42, 72, 110, 3, gap=12)


@prop("corkboard", "evidence", "investigation", "Investigation board with photos and string", 420, 300, anchor="center", grab=False, usable=("investigation", "detective", "police"))
def _():
    pins = [(70, 70), (300, 60), (180, 160), (90, 230), (330, 220)]
    body = rect(6, 6, 408, 288, "#a87a4a", sw=8) + rect(20, 20, 380, 260, "#c6955c", sw=0)
    body += "".join(rect(x - 34, y - 26, 68, 52, "#ece6da" if i % 2 else "#b9b6a6", sw=3) for i, (x, y) in enumerate(pins))
    body += "".join(line(a[0], a[1], b[0], b[1], sw=3, stroke=RED) for a, b in zip(pins, pins[2:] + pins[:2]))
    return body + "".join(circle(x, y - 26, 6, RED, sw=2) for x, y in pins)


@prop("map_pinned", "evidence", "investigation", "Wall map with pins", 360, 260, grab=False, usable=("investigation", "chase", "spy"))
def _():
    return (rect(6, 6, 348, 248, "#e6dcc0", sw=6) + path("M 30 120 Q 100 40 190 90 T 330 70", sw=4, stroke="#8aa0a8") +
            path("M 40 200 L 120 180 L 200 210 L 320 170", sw=3, stroke="#a8a090") + "".join(circle(x, y, 9, RED, sw=3) for x, y in ((90, 100), (200, 140), (290, 80))) +
            path("M 90 100 L 200 140 L 290 80", sw=3, stroke=RED, extra='stroke-dasharray="10 8"'))


@prop("file_cabinet", "evidence", "office", "Filing cabinet", 170, 320, anchor="bottom", grab=False, periods=("1900-",), usable=("office", "archive", "police"))
def _():
    return rect(6, 6, 158, 310, "#6a7a72") + "".join(rect(20, 22 + i * 98, 130, 84, "#7d8d85", sw=4) + rect(66, 50 + i * 98, 40, 12, METAL, sw=3) for i in range(3))


@prop("tape_recorder", "evidence", "audio", "Reel-to-reel / tape recorder", 220, 120, anchor="bottom", periods=("1950-1990",), usable=("interrogation", "spy", "evidence"))
def _():
    return rect(6, 30, 208, 86, "#4a4a4e", rx=8) + circle(60, 62, 26, "#2a2a2a", sw=4) + circle(160, 62, 26, "#2a2a2a", sw=4) + circle(60, 62, 6, METAL, sw=2) + circle(160, 62, 6, METAL, sw=2) + text_bars(40, 96, 140, 1, h=8, fill="#2a2a2a")


@prop("police_computer", "tech", "computer", "Station desktop computer (90s)", 220, 220, anchor="bottom", periods=("1985-2005",), grab=False, usable=("police", "office", "hacking"))
def _():
    return rect(30, 10, 160, 130, "#d8d4c4", rx=8) + rect(46, 24, 128, 96, "#1f3a2f", sw=4) + text_bars(56, 36, 100, 5, gap=14, h=5, fill="#7ad08a") + rect(10, 160, 200, 50, "#d8d4c4", rx=6)


# ============================================================== DOCUMENTOS
def _doc(w, h, n, color=PAPER, bars=True):
    return rect(4, 4, w - 8, h - 8, color, sw=4) + (text_bars(18, 24, w - 40, n, gap=(h - 40) / max(n, 1)) if bars else "")


@prop("letter", "documents", "correspondence", "Handwritten letter", 160, 210, usable=("ransom", "confession", "correspondence"))
def _():
    return rect(4, 4, 152, 202, PAPER, sw=4) + "".join(path(f"M 18 {30 + i * 18} q 30 -6 60 0 t 62 0", sw=3, stroke="#3a3a5a") for i in range(9))


@prop("envelope", "documents", "correspondence", "Envelope", 200, 120, usable=("correspondence", "ransom", "bribe"))
def _():
    return rect(4, 4, 192, 112, "#e4d8b8", sw=4) + path("M 4 4 L 100 70 L 196 4", sw=4) + rect(150, 14, 30, 34, "#b0403a", sw=2) + text_bars(30, 80, 90, 2, gap=12)


@prop("telegram", "documents", "correspondence", "Telegram form", 220, 150, periods=("1880-1960",), usable=("correspondence", "news", "war"))
def _():
    return rect(4, 4, 212, 142, "#efe2b8", sw=4) + rect(14, 14, 192, 22, "#b89a5a", sw=0) + text_bars(20, 50, 170, 5, gap=16, fill="#2a2a2a")


@prop("police_report", "documents", "police", "Typed police report", 170, 230, usable=("police", "investigation", "court"))
def _():
    return rect(4, 4, 162, 222, PAPER, sw=4) + rect(18, 16, 90, 14, "#2a2a2a", sw=0) + rect(126, 14, 30, 30, "none", sw=3) + text_bars(18, 54, 134, 10, gap=16, fill="#4a4a4a")


@prop("mugshot_card", "documents", "police", "Arrest record card with silhouette photo", 230, 150, usable=("arrest", "police", "identification"))
def _():
    return rect(4, 4, 222, 142, PAPER, sw=4) + rect(16, 16, 86, 110, "#9aa0a6", sw=3) + circle(59, 56, 20, "#3a3f45", sw=0) + path("M 24 126 Q 59 70 94 126 Z", "#3a3f45", sw=0) + text_bars(114, 22, 96, 7, gap=15)


@prop("passport", "documents", "identity", "Passport (generic)", 140, 190, periods=("1920-",), usable=("spy", "escape", "identity"))
def _():
    return rect(4, 4, 132, 182, "#3a2a5a", rx=8, sw=4) + circle(70, 80, 26, "none", sw=3, stroke=GOLD) + text_bars(30, 130, 80, 2, gap=14, fill=GOLD)


@prop("id_card", "documents", "identity", "ID card / licence", 200, 130, periods=("1930-",), usable=("identity", "fraud"))
def _():
    return rect(4, 4, 192, 122, "#d8e2e6", rx=10, sw=4) + rect(14, 24, 60, 80, "#9aa0a6", sw=3) + circle(44, 54, 14, "#3a3f45", sw=0) + text_bars(86, 30, 96, 5, gap=14)


@prop("receipt", "documents", "finance", "Receipt", 90, 200, usable=("fraud", "alibi", "robbery"))
def _():
    return path("M 4 4 L 86 4 L 86 186 l -10 10 l -10 -10 l -10 10 l -10 -10 l -10 10 l -10 -10 l -10 10 l -12 -10 Z", "#f6f3ea", sw=3) + text_bars(14, 20, 62, 10, gap=15, h=4)


@prop("cheque", "documents", "finance", "Bank cheque", 280, 120, periods=("1900-",), usable=("fraud", "bribe", "ransom"))
def _():
    return rect(4, 4, 272, 112, "#dfe8d8", sw=4) + text_bars(18, 20, 120, 2, gap=14) + line(18, 80, 180, 80, sw=2) + rect(196, 60, 66, 26, "none", sw=3) + path("M 200 100 q 20 -16 40 0 t 30 -6", sw=2, stroke="#2a2a5a")


@prop("contract", "documents", "legal", "Contract with seal", 170, 230, usable=("fraud", "business", "court"))
def _():
    return rect(4, 4, 162, 222, PAPER, sw=4) + text_bars(18, 20, 134, 9, gap=16) + circle(130, 190, 18, RED, sw=3) + path("M 20 196 q 20 -14 40 0 t 40 -4", sw=2, stroke="#2a2a5a")


@prop("newspaper", "documents", "press", "Newspaper front page", 240, 300, usable=("news", "scandal", "public"))
def _():
    return (rect(4, 4, 232, 292, "#ecead8", sw=4) + rect(16, 16, 208, 30, "#2b2b2b", sw=0) + rect(16, 54, 208, 16, "#5a5a55", sw=0) +
            rect(16, 80, 110, 90, "#b9b6a6", sw=3) + text_bars(134, 82, 90, 6, gap=15) + text_bars(16, 186, 98, 7, gap=14) + text_bars(126, 186, 98, 7, gap=14))


@prop("press_clipping", "documents", "press", "Press clipping", 170, 200, usable=("news", "investigation", "board"))
def _():
    return path("M 6 8 L 160 4 L 166 196 L 10 192 Z", "#ece4c8", sw=4) + rect(18, 20, 134, 16, "#2b2b2b", sw=0) + text_bars(18, 50, 134, 9, gap=15)


@prop("photo_polaroid", "documents", "photo", "Instant photo", 150, 180, periods=("1960-",), usable=("evidence", "board", "victim"))
def _():
    return rect(4, 4, 142, 172, "#f6f3ea", sw=4) + rect(16, 16, 118, 118, "#5a6a74", sw=3) + circle(75, 64, 22, "#2e3a40", sw=0) + path("M 30 134 Q 75 80 120 134 Z", "#2e3a40", sw=0)


@prop("photo_bw", "documents", "photo", "Black and white print", 200, 150, periods=("1880-",), usable=("evidence", "board", "archive"))
def _():
    return rect(4, 4, 192, 142, "#ece8de", sw=4) + rect(14, 14, 172, 122, "#7a7a76", sw=2) + path("M 14 100 L 70 60 L 110 90 L 150 50 L 186 80 L 186 136 L 14 136 Z", "#4a4a48", sw=0)


@prop("classified_doc", "documents", "intelligence", "Classified document", 170, 230, periods=("1930-",), usable=("spy", "government", "leak"))
def _():
    return rect(4, 4, 162, 222, PAPER, sw=4) + text_bars(18, 50, 134, 9, gap=16) + "".join(rect(18, 70 + i * 32, 134, 10, BLACK, sw=0) for i in range(3)) + rect(30, 12, 110, 28, "none", sw=4, stroke=RED, extra='transform="rotate(-6 85 26)"')


@prop("typed_sheet", "documents", "office", "Typewritten sheet", 170, 230, periods=("1880-1990",), usable=("office", "confession", "report"))
def _():
    return _doc(170, 230, 12)


@prop("diary", "documents", "personal", "Personal diary", 220, 160, usable=("victim", "mystery", "confession"))
def _():
    return rect(4, 4, 212, 152, "#6a3a2a", rx=8, sw=4) + rect(16, 12, 92, 136, PAPER, sw=3) + rect(112, 12, 92, 136, PAPER, sw=3) + "".join(path(f"M 24 {30 + i * 14} q 20 -4 40 0 t 34 0 M 120 {30 + i * 14} q 20 -4 40 0 t 34 0", sw=2, stroke="#3a3a5a") for i in range(8))


@prop("sketch_plan", "documents", "plan", "Hand-drawn floor plan", 240, 180, usable=("heist", "escape", "investigation"))
def _():
    return rect(4, 4, 232, 172, "#e8e2c8", sw=4) + path("M 30 30 L 210 30 L 210 150 L 30 150 Z M 120 30 L 120 100 L 210 100 M 30 90 L 80 90", sw=3, stroke="#3a3a5a") + path("M 60 130 L 160 60", sw=3, stroke=RED, extra='stroke-dasharray="8 6"') + circle(160, 60, 8, "none", sw=3, stroke=RED)


@prop("blueprint", "documents", "plan", "Blueprint", 260, 190, usable=("heist", "bank", "prison", "escape"))
def _():
    return rect(4, 4, 252, 182, "#2a4a7a", sw=4) + "".join(line(4, 30 + i * 30, 256, 30 + i * 30, sw=1, stroke="#4a6a9a") for i in range(5)) + path("M 30 40 L 230 40 L 230 160 L 30 160 Z M 120 40 L 120 110 L 230 110 M 80 160 L 80 120", sw=3, stroke="#d8e6f2")


@prop("ticket", "documents", "travel", "Train / plane ticket", 220, 90, periods=("1880-",), usable=("travel", "escape", "alibi"))
def _():
    return rect(4, 4, 212, 82, "#e8d8a8", sw=4) + line(150, 4, 150, 86, sw=3, extra='stroke-dasharray="6 6"') + text_bars(16, 20, 120, 4, gap=15) + rect(164, 24, 38, 40, "none", sw=3)


# ============================================================== CRIMEN / ROBO / ESCENA
@prop("safe_small", "crime", "robbery", "Small safe", 200, 220, anchor="bottom", grab=False, usable=("robbery", "bank", "office"))
def _():
    return rect(6, 6, 188, 208, "#4a5058", rx=8) + rect(22, 22, 156, 176, "#5a6068", sw=4) + circle(100, 100, 30, METAL, sw=5) + line(100, 100, 120, 84, sw=5) + rect(150, 120, 14, 40, GOLD, sw=3)


@prop("jewels", "crime", "robbery", "Jewellery (necklace and rings)", 170, 90, usable=("robbery", "heist", "fraud"))
def _():
    return path("M 10 20 Q 85 110 160 20", sw=6, stroke=GOLD) + "".join(circle(10 + i * 21, 20 + 60 * (1 - ((i - 3.5) / 3.5) ** 2) * 0.9, 7, ["#c8372d", "#3a7ad8", "#e8e8f0"][i % 3], sw=2) for i in range(8))


@prop("stolen_painting", "crime", "art", "Framed painting (generic)", 240, 190, grips=((0.05, 0.6), (0.95, 0.6)), usable=("art_theft", "museum"))
def _():
    return rect(4, 4, 232, 182, "#8a6a2e", sw=6) + rect(20, 20, 200, 150, "#6f7d63", sw=3) + path("M 20 120 Q 90 80 220 110 L 220 170 L 20 170 Z", "#4a4230", sw=0) + circle(170, 60, 18, "#e1c68a", sw=0)


@prop("display_case", "crime", "museum", "Glass display case", 260, 300, anchor="bottom", grab=False, usable=("museum", "jewellery", "heist"))
def _():
    return rect(10, 180, 240, 114, WOOD_D) + rect(20, 20, 220, 160, "rgba(200,225,235,.35)", sw=5) + path("M 40 40 L 90 30 M 50 70 L 120 40", sw=3, stroke="#fff") + ellipse(130, 160, 40, 10, GOLD, sw=3)


@prop("door_lock", "crime", "break_in", "Door lock and handle", 90, 160, grab=False, usable=("break_in", "burglary"))
def _():
    return rect(10, 10, 70, 140, GOLD, rx=10) + circle(45, 50, 16, "#8a6a2e", sw=4) + rect(39, 90, 12, 30, BLACK, rx=4)


@prop("lockpick_set", "crime", "break_in", "Lock picks", 160, 60, usable=("burglary", "heist", "escape"))
def _():
    return "".join(path(f"M 10 {14 + i * 10} L 130 {14 + i * 10} l {10 + i * 4} -6", sw=4, stroke=METAL) for i in range(4)) + rect(4, 8, 40, 44, "#4a2e1c", rx=6, sw=3)


@prop("crowbar", "crime", "break_in", "Crowbar", 300, 60, grips=((0.2, 0.5),), weapon=True, usable=("burglary", "break_in", "escape"))
def _():
    return path("M 10 40 L 260 26 Q 290 24 292 8", sw=14, stroke="#3a3a3a") + path("M 10 40 L 260 26 Q 290 24 292 8", sw=8, stroke=RED) + path("M 10 40 Q 0 52 8 58", sw=10, stroke="#3a3a3a")


@prop("broken_window", "crime", "break_in", "Broken window pane", 260, 300, grab=False, usable=("burglary", "break_in", "crime_scene"))
def _():
    return rect(6, 6, 248, 288, "#3a2a1c", sw=8) + rect(24, 24, 212, 252, "#1a2638", sw=3) + path("M 130 120 L 60 40 M 130 120 L 220 60 M 130 120 L 200 250 M 130 120 L 40 200 M 130 120 L 140 30", sw=3, stroke="#cfe2ea") + path("M 110 100 L 150 110 L 140 140 L 112 136 Z", "#3a4a5a", sw=3, stroke="#cfe2ea")


@prop("shoe_prints", "crime", "crime_scene", "Shoe prints on the floor", 300, 120, grab=False, usable=("crime_scene", "forensic", "chase"))
def _():
    return "".join(path(f"M {20 + i * 70} {70 - (i % 2) * 40} q 10 -18 26 -4 q 10 16 -4 30 q -18 10 -22 -26 Z", "rgba(40,30,20,.55)", sw=0) for i in range(4))


@prop("glass_tumbler", "crime", "domestic", "Drinking glass", 60, 80, anchor="bottom", usable=("poisoning", "bar", "domestic"))
def _():
    return path("M 6 6 L 54 6 L 48 74 L 12 74 Z", "rgba(210,230,240,.6)", sw=4) + path("M 12 44 L 48 44 L 47 70 L 13 70 Z", "#c88a3a", sw=0)


@prop("bottle", "crime", "domestic", "Liquor bottle", 70, 180, anchor="bottom", usable=("bar", "domestic", "prohibition"))
def _():
    return path("M 24 40 L 24 6 L 46 6 L 46 40 Q 66 52 64 80 L 64 172 L 6 172 L 6 80 Q 4 52 24 40 Z", "#5a3a1a") + rect(10, 100, 50, 40, PAPER, sw=3)


@prop("suitcase", "crime", "travel", "Suitcase", 280, 200, anchor="bottom", grips=((0.5, 0.05),), usable=("escape", "travel", "ransom"))
def _():
    return rect(6, 40, 268, 154, "#6b4a2e", rx=12) + path("M 110 40 L 110 14 L 170 14 L 170 40", sw=10) + rect(40, 40, 18, 154, "#4a321e", sw=3) + rect(222, 40, 18, 154, "#4a321e", sw=3) + rect(124, 70, 32, 18, GOLD, sw=3)


@prop("duffel_bag", "crime", "robbery", "Duffel bag", 280, 150, anchor="bottom", grips=((0.5, 0.1),), usable=("robbery", "heist", "drugs"))
def _():
    return path("M 20 140 Q 6 50 60 40 L 220 40 Q 274 50 260 140 Z", "#2f3a2f") + path("M 80 40 Q 140 -10 200 40", sw=10) + line(40, 70, 240, 70, sw=4, stroke=GOLD)


@prop("cash_stack", "crime", "money", "Stacked banknotes", 180, 90, anchor="bottom", usable=("robbery", "ransom", "bribe", "fraud"))
def _():
    return "".join(rect(10 + i * 4, 60 - i * 12, 150, 26, GREEN_CASH, sw=3) + rect(70 + i * 4, 60 - i * 12, 24, 26, "#d8c88a", sw=2) for i in range(4))


@prop("cash_briefcase", "crime", "money", "Open briefcase full of cash", 300, 220, anchor="bottom", grab=False, usable=("ransom", "bribe", "deal"))
def _():
    return (path("M 10 100 L 290 100 L 280 30 L 20 30 Z", "#4a2e1c") + rect(10, 100, 280, 110, "#4a2e1c", rx=6) +
            "".join(rect(28 + (i % 4) * 64, 112 + (i // 4) * 30, 56, 26, GREEN_CASH, sw=3) for i in range(12)))


@prop("gold_bars", "crime", "money", "Gold bars", 220, 100, anchor="bottom", usable=("heist", "bank", "smuggling"))
def _():
    bar = lambda x, y: path(f"M {x} {y + 30} L {x + 16} {y} L {x + 76} {y} L {x + 92} {y + 30} Z", GOLD, sw=4) + path(f"M {x + 22} {y + 6} L {x + 70} {y + 6}", sw=3, stroke="#f2dc8a")
    return bar(10, 60) + bar(110, 60) + bar(60, 26)


@prop("cash_register", "crime", "robbery", "Cash register", 220, 200, anchor="bottom", grab=False, periods=("1890-1990",), usable=("robbery", "shop"))
def _():
    return path("M 20 190 L 30 80 L 190 80 L 200 190 Z", "#8a8278") + rect(50, 20, 120, 60, "#6a645a") + rect(70, 32, 80, 28, "#1f2a24", sw=3) + "".join(rect(46 + (i % 5) * 26, 100 + (i // 5) * 26, 20, 18, "#e8e2d0", sw=2) for i in range(10)) + rect(20, 170, 180, 20, "#5a544a")


@prop("phone_rotary", "tech", "phone", "Rotary telephone", 200, 130, anchor="bottom", periods=("1930-1990",), usable=("call", "ransom", "office"))
def _():
    return path("M 20 124 L 40 60 L 160 60 L 180 124 Z", BLACK) + path("M 10 50 Q 100 0 190 50 L 170 64 Q 100 30 30 64 Z", BLACK) + circle(100, 92, 26, "#3a3a3a", sw=4) + "".join(circle(100 + 18 * __import__("math").cos(i * 0.6), 92 + 18 * __import__("math").sin(i * 0.6), 4, "#e8e8e0", sw=0) for i in range(9))


@prop("phone_candlestick", "tech", "phone", "Candlestick telephone", 110, 260, anchor="bottom", periods=("1900-1935",), usable=("call", "ransom"))
def _():
    return ellipse(55, 248, 46, 10, BLACK) + rect(48, 60, 14, 188, BLACK) + path("M 30 40 L 80 40 L 70 70 L 40 70 Z", BLACK) + path("M 72 120 L 100 120 L 100 180 L 84 180", sw=6) + rect(86, 170, 20, 40, BLACK, rx=6)


@prop("shovel", "crime", "tool", "Shovel", 120, 400, anchor="bottom", grips=((0.5, 0.1), (0.5, 0.45)), usable=("burial", "escape", "rural"))
def _():
    return rect(54, 10, 12, 290, WOOD) + rect(40, 4, 40, 14, BLACK, rx=4) + path("M 24 300 L 96 300 L 90 380 Q 60 398 30 380 Z", METAL)


@prop("ski_mask", "crime", "disguise", "Balaclava", 120, 140, periods=("1960-",), usable=("robbery", "heist", "kidnapping"))
def _():
    return path("M 20 130 Q 4 20 60 8 Q 116 20 100 130 Z", BLACK) + ellipse(42, 60, 13, 8, "#c99a76", sw=3) + ellipse(78, 60, 13, 8, "#c99a76", sw=3) + ellipse(60, 98, 14, 8, "#c99a76", sw=3)


@prop("lighter", "crime", "misc", "Lighter", 60, 90, periods=("1930-",), usable=("arson", "noir", "smoking"))
def _():
    return rect(8, 30, 44, 56, METAL, rx=6) + rect(8, 14, 30, 18, METAL_D, rx=4) + path("M 42 14 Q 52 0 46 -6 Q 60 6 50 16 Z", "#ffb84a", sw=2)


@prop("car_sedan_side", "vehicles", "car", "Sedan (side view, era-neutral 1950s)", 760, 260, anchor="bottom", grab=False, periods=("1945-1975",), usable=("getaway", "chase", "street"))
def _():
    return (path("M 20 200 L 20 150 Q 30 110 120 100 L 220 40 L 480 40 L 580 100 Q 720 110 740 160 L 740 200 Z", "#3a4a5a", sw=6) +
            path("M 240 54 L 350 54 L 350 100 L 200 100 Z M 370 54 L 470 54 L 550 100 L 370 100 Z", "#9ab0c0", sw=4) + rect(20, 160, 720, 14, "#d8d8d0", sw=3) +
            circle(170, 205, 52, BLACK, sw=6) + circle(590, 205, 52, BLACK, sw=6) + circle(170, 205, 22, METAL, sw=3) + circle(590, 205, 22, METAL, sw=3) + rect(722, 130, 18, 18, "#ffe7a8", sw=3))


@prop("van_side", "vehicles", "van", "Panel van (side view)", 760, 330, anchor="bottom", grab=False, periods=("1950-",), usable=("kidnapping", "heist", "surveillance"))
def _():
    return (path("M 20 270 L 20 40 L 560 40 L 660 120 L 740 150 L 740 270 Z", "#d8d4c4", sw=6) + path("M 570 60 L 650 125 L 570 125 Z", "#9ab0c0", sw=4) +
            line(400, 40, 400, 270, sw=4) + circle(150, 275, 50, BLACK, sw=6) + circle(600, 275, 50, BLACK, sw=6) + circle(150, 275, 20, METAL, sw=3) + circle(600, 275, 20, METAL, sw=3))


@prop("motorcycle_side", "vehicles", "motorcycle", "Motorcycle (side view)", 420, 240, anchor="bottom", grab=False, periods=("1940-",), usable=("chase", "getaway", "gang"))
def _():
    return (circle(80, 180, 54, BLACK, sw=8) + circle(340, 180, 54, BLACK, sw=8) + path("M 80 180 L 170 110 L 290 110 L 340 180 M 170 110 L 200 170 L 270 170", sw=10) +
            path("M 160 100 L 260 92 L 270 120 L 170 124 Z", "#7a2a22") + path("M 290 110 L 310 60 L 340 56", sw=8))


@prop("police_siren", "vehicles", "police", "Rotating police light", 140, 90, anchor="bottom", grab=False, periods=("1950-",), usable=("police", "chase", "crime_scene"))
def _():
    return rect(10, 60, 120, 24, BLACK) + path("M 30 60 Q 30 10 70 10 Q 110 10 110 60 Z", "#d8372d") + path("M 50 26 Q 60 18 70 20", sw=4, stroke="#ffb0a8")


# ============================================================== PRISIÓN / FUGA
@prop("cell_door", "prison", "cell", "Barred cell door", 300, 520, anchor="bottom", grab=False, periods=("1880-",), usable=("prison", "escape"))
def _():
    return rect(10, 10, 280, 500, "none", sw=12, stroke="#3a3e44") + "".join(rect(30 + i * 40, 10, 14, 500, "#4a5058", sw=3) for i in range(7)) + rect(10, 200, 280, 18, "#4a5058", sw=4) + rect(230, 230, 40, 50, "#3a3e44", sw=3)


@prop("prison_bunk", "prison", "cell", "Prison bunk", 400, 220, anchor="bottom", grab=False, periods=("1900-",), usable=("prison",))
def _():
    return rect(10, 80, 380, 40, "#7a8088") + rect(20, 60, 360, 30, "#c8c4b8") + rect(30, 50, 80, 26, "#e8e4d8", rx=10) + rect(10, 120, 16, 96, "#4a5058") + rect(374, 120, 16, 96, "#4a5058")


@prop("tunnel_hole", "prison", "escape", "Hole dug in a wall", 240, 220, grab=False, usable=("escape", "heist"))
def _():
    return path("M 20 200 Q 10 60 120 30 Q 230 60 220 200 Z", "#1a140f") + path("M 20 200 Q 10 60 120 30 Q 230 60 220 200", sw=10, stroke="#6a5a48") + "".join(circle(30 + i * 30, 205, 8 + (i % 3) * 3, "#7a6a58", sw=3) for i in range(7))


@prop("improvised_tools", "prison", "escape", "Improvised tools (sharpened spoons, drill)", 200, 80, usable=("escape", "prison"))
def _():
    return path("M 10 20 L 120 30", sw=8, stroke=METAL) + ellipse(140, 32, 22, 12, METAL, sw=3) + path("M 20 60 L 150 56", sw=6, stroke="#8a6a3a") + path("M 150 56 L 190 52", sw=4, stroke=METAL)


@prop("rope_ladder", "prison", "escape", "Knotted sheet rope", 100, 400, grab=False, usable=("escape",))
def _():
    return path("M 50 4 Q 30 100 54 200 Q 76 300 48 396", sw=18, stroke="#e8e2d0") + "".join(ellipse(50 + (10 if i % 2 else -10), 60 + i * 80, 20, 12, "#d8d2c0", sw=3) for i in range(5))


@prop("watchtower", "prison", "exterior", "Guard watchtower", 300, 700, anchor="bottom", grab=False, periods=("1900-",), usable=("prison", "escape", "camp"))
def _():
    return (path("M 100 690 L 130 200 L 170 200 L 200 690", sw=10) + path("M 60 690 L 120 200 M 240 690 L 180 200", sw=8) +
            rect(60, 110, 180, 100, "#3a3e44") + path("M 40 110 L 150 40 L 260 110 Z", "#2a2e33") + rect(90, 130, 120, 50, "#e8e2c8", sw=4) + circle(150, 155, 14, "#fff4c8", sw=3))


# ============================================================== JUICIO
@prop("gavel", "court", "judge", "Judge's gavel and block", 200, 110, anchor="bottom", usable=("court", "verdict"))
def _():
    return ellipse(100, 96, 60, 12, WOOD_D) + rect(30, 20, 90, 40, WOOD, rx=10) + rect(110, 34, 86, 12, WOOD_D, rx=6)


@prop("witness_stand", "court", "room", "Witness stand", 300, 360, anchor="bottom", grab=False, usable=("court", "testimony"))
def _():
    return rect(10, 160, 280, 194, WOOD) + rect(0, 140, 300, 26, WOOD_D) + "".join(rect(30 + i * 60, 190, 40, 140, "#8a6040", sw=3) for i in range(4)) + rect(130, 90, 12, 60, BLACK) + circle(136, 86, 12, "#3a3a3a", sw=3)


@prop("court_table", "court", "room", "Counsel table", 420, 200, anchor="bottom", grab=False, usable=("court", "trial"))
def _():
    return rect(10, 40, 400, 26, WOOD) + rect(30, 66, 360, 128, WOOD_D) + rect(60, 20, 90, 24, PAPER, sw=3) + rect(260, 14, 100, 30, "#4a2e1c", rx=4)


# ============================================================== TECNOLOGÍA / ESPIONAJE / FRAUDE
@prop("laptop", "tech", "computer", "Laptop", 260, 180, anchor="bottom", periods=("1995-",), usable=("hacking", "fraud", "office"))
def _():
    return path("M 40 10 L 220 10 L 220 130 L 40 130 Z", "#2a2e33") + rect(54, 22, 152, 96, "#1f2f44", sw=3) + text_bars(64, 34, 120, 5, gap=15, h=5, fill="#6ab0e8") + path("M 10 170 L 40 130 L 220 130 L 250 170 Z", "#8a9098")


@prop("pc_retro", "tech", "computer", "Retro PC with CRT", 260, 260, anchor="bottom", periods=("1980-1998",), usable=("hacking", "office", "worm"))
def _():
    return rect(40, 10, 180, 150, "#d8d4c4", rx=10) + rect(58, 26, 144, 108, "#1f2a24", sw=4) + text_bars(68, 40, 110, 5, gap=16, h=6, fill="#7ad08a") + rect(10, 170, 240, 50, "#d8d4c4", rx=6) + rect(30, 230, 200, 24, "#c8c4b4", rx=6)


@prop("crt_monitor", "tech", "computer", "CRT monitor", 220, 200, anchor="bottom", periods=("1975-2005",), usable=("surveillance", "hacking", "office"))
def _():
    return rect(10, 10, 200, 160, "#c8c4b4", rx=12) + rect(28, 26, 164, 122, "#1a2228", sw=4) + path("M 60 170 L 160 170 L 150 194 L 70 194 Z", "#b8b4a4")


@prop("server_rack", "tech", "computer", "Server rack", 220, 460, anchor="bottom", grab=False, periods=("1995-",), usable=("hacking", "fraud", "corporate"))
def _():
    return rect(10, 10, 200, 440, "#2a2e33") + "".join(rect(26, 26 + i * 52, 168, 40, "#3a3e44", sw=3) + circle(170, 46 + i * 52, 4, "#5ad06a" if i % 3 else "#d0a03a", sw=0) for i in range(8))


@prop("tape_reel", "tech", "storage", "Magnetic tape reel", 140, 140, periods=("1950-1990",), usable=("spy", "evidence", "computer"))
def _():
    return circle(70, 70, 64, "#3a3a3a", sw=5) + circle(70, 70, 40, "#6a4a2a", sw=3) + circle(70, 70, 14, METAL, sw=3) + "".join(circle(70 + 26 * __import__("math").cos(i * 2.09), 70 + 26 * __import__("math").sin(i * 2.09), 8, BLACK, sw=0) for i in range(3))


@prop("floppy_disk", "tech", "storage", "Floppy disk", 110, 110, periods=("1980-2000",), usable=("hacking", "worm", "evidence"))
def _():
    return rect(4, 4, 102, 102, "#2a3a5a", rx=4) + rect(26, 4, 56, 34, METAL, sw=3) + rect(18, 56, 74, 44, PAPER, sw=3)


@prop("usb_drive", "tech", "storage", "USB drive", 120, 44, periods=("2000-",), usable=("hacking", "leak", "evidence"))
def _():
    return rect(4, 6, 80, 32, "#3a3a3a", rx=8) + rect(84, 12, 32, 20, METAL, sw=3)


@prop("smartphone", "tech", "phone", "Smartphone", 80, 150, periods=("2008-",), usable=("call", "evidence", "modern"))
def _():
    return rect(4, 4, 72, 142, BLACK, rx=12) + rect(10, 16, 60, 116, "#1f2f44", sw=0)


@prop("spy_camera", "tech", "spy", "Miniature spy camera", 120, 50, periods=("1935-1990",), usable=("spy",))
def _():
    return rect(4, 6, 112, 38, METAL, rx=6) + circle(24, 25, 9, BLACK, sw=3) + rect(60, 14, 40, 6, BLACK, sw=0)


@prop("headset", "tech", "audio", "Headphones / headset", 160, 150, periods=("1930-",), usable=("spy", "radio", "surveillance"))
def _():
    return path("M 20 110 Q 10 20 80 14 Q 150 20 140 110", sw=12, stroke="#2a2a2a") + rect(6, 90, 34, 54, BLACK, rx=12) + rect(120, 90, 34, 54, BLACK, rx=12)


@prop("financial_chart", "tech", "finance", "Financial chart sheet", 240, 180, usable=("fraud", "ponzi", "stocks"))
def _():
    return rect(4, 4, 232, 172, PAPER, sw=4) + line(30, 150, 220, 150, sw=3) + line(30, 150, 30, 20, sw=3) + path("M 30 140 L 70 110 L 100 120 L 140 70 L 170 80 L 210 30", sw=5, stroke="#2a7a3a") + path("M 210 30 L 220 120", sw=5, stroke=RED, extra='stroke-dasharray="10 6"')


@prop("bank_statement", "documents", "finance", "Bank statement", 170, 230, periods=("1900-",), usable=("fraud", "embezzlement", "court"))
def _():
    return rect(4, 4, 162, 222, PAPER, sw=4) + rect(18, 16, 70, 16, "#2a3a5a", sw=0) + "".join(text_bars(18, 50 + i * 20, 90, 1, h=5) + text_bars(124, 50 + i * 20, 28, 1, h=5) for i in range(8)) + rect(110, 200, 46, 14, RED, sw=0)


@prop("desk_phone_modern", "tech", "phone", "Office desk phone", 200, 110, anchor="bottom", periods=("1985-",), usable=("office", "call"))
def _():
    return path("M 20 104 L 30 40 L 170 40 L 180 104 Z", "#3a3a3e") + rect(30, 20, 140, 26, "#2a2a2e", rx=10) + "".join(rect(70 + (i % 3) * 22, 52 + (i // 3) * 14, 16, 10, "#d8d8d0", sw=1) for i in range(9))
