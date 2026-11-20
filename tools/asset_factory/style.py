"""Estilo común de la biblioteca ORYNAX: tinta, sombreado plano y paleta, idéntico al del motor (Actor/Composer)."""
from __future__ import annotations

INK = "#231c18"
SW = 5                         # grosor de tinta por defecto (px a escala 1)
WOOD, WOOD_D, METAL, METAL_D, PAPER, PAPER_D = "#7a5232", "#4c341f", "#8a9098", "#4a5058", "#efe8d6", "#c9c0ad"
BLACK, GOLD, RED, GREEN_CASH = "#1d1a17", "#c9a24f", "#a8261c", "#9fb48a"


def svg(w: int, h: int, body: str, title: str = "") -> str:
    """Documento SVG autónomo (sin fuentes ni recursos externos)."""
    t = f"<title>{title}</title>" if title else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{t}'
            f'<g stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>\n')


def rect(x, y, w, h, fill, rx=0, sw=SW, stroke=INK, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def circle(cx, cy, r, fill, sw=SW, stroke=INK, extra=""):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def ellipse(cx, cy, rx, ry, fill, sw=SW, stroke=INK, extra=""):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def path(d, fill="none", sw=SW, stroke=INK, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def line(x1, y1, x2, y2, sw=SW, stroke=INK, extra=""):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def shade(x, y, w, h, op=0.18, rx=0):
    """Sombra plana del lado contrario a la luz (la luz viene de arriba a la izquierda)."""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="#000" opacity="{op}" stroke="none"/>'


def text_bars(x, y, w, n, gap=14, h=5, fill="#8d877a", short_every=3):
    """Texto ilegible como barras (regla editorial: nunca documentos falsos legibles)."""
    return "".join(f'<rect x="{x}" y="{y + i * gap}" width="{w * (0.6 if (i % short_every) == short_every - 1 else 1):.0f}" height="{h}" fill="{fill}" stroke="none"/>'
                   for i in range(n))
