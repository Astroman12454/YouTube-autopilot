"""Catálogo de estilos de Lemo-Opuscar para Mayday Atlas (Luis, 12-12-2026).

Lemo-Opuscar (https://github.com/lemomo-ai/lemo-opuscar, LemoLab) trae 99 estilos de película: para cada uno, una guía de estilo
(STYLE.md), el código de un corto de muestra hecho por Claude y guías de dirección (DIRECTOR.md, TECHNIQUE.md).

LICENCIA — por qué la librería NO está dentro de este repo:
- El código es MIT, pero las guías (*.md y prompts) son CC BY-NC 4.0 con un permiso extra: podemos leerlas, seguirlas y adaptarlas
  para hacer NUESTROS vídeos (también comerciales), pero no compartirlas fuera de quienes hacen el vídeo. Este repo es público:
  subirlas aquí sería compartirlas. Por eso se descargan aparte con `scripts/dev/fetch_opuscar.sh` a `vendor/lemo-opuscar/`
  (en .gitignore) y lo que se sube son solo nuestras notas, con nuestras palabras.
- Los vídeos que hagamos con ella son nuestros y no necesitan crédito.
- Nunca usar a Clawd (el personaje naranja de Anthropic; estilo «Mascot Screencast»), marcas de terceros ni las voces de sus demos.

Uso:
    scripts/dev/fetch_opuscar.sh                         # una vez: descarga la librería (versión fijada)
    python -m cutaway.engine.opuscar list [desastre|humor|estudio]
    python -m cutaway.engine.opuscar show <slug>          # nuestra nota + ruta a su STYLE.md / DEMO.md local
"""
from __future__ import annotations

import sys
from pathlib import Path

PIN = "439b98af08b04400f8fd8a8dd19cd773c0c96532"   # versión revisada el 12-12-2026 (licencia leída)
VENDOR = Path(__file__).resolve().parents[2] / "vendor" / "lemo-opuscar"
FITS = {"desastre", "humor", "estudio"}   # estudio = no para producir tal cual, sí para robar técnicas
NEVER = {"living-screencast": "sale Clawd, el personaje de Anthropic (sin licencia)",
         "news-package": "voces de la demo sin licencia y marcas de terceros"}

# Selección para el canal: qué estilo, para qué tipo de vídeo y por qué (notas nuestras).
SHORTLIST: list[dict] = [
    {"slug": "visual-investigation", "fits": "desastre", "why": "reconstrucción del suceso paso a paso; encaja con el 3D de investigación"},
    {"slug": "caption-news", "fits": "desastre", "why": "noticia que se entiende sin sonido: ideal para el primer segundo de TikTok"},
    {"slug": "satellite-briefing", "fits": "desastre", "why": "zoom desde satélite al lugar; refuerza el plano `globe`"},
    {"slug": "map-explainer", "fits": "desastre", "why": "mapa 3D con rutas: rumbo de un avión o un barco hasta el accidente"},
    {"slug": "dark-documentary", "fits": "desastre", "why": "barrido de radar y reconstrucción: misterios, desaparecidos, Guerra Fría"},
    {"slug": "flow-field", "fits": "desastre", "why": "viento, tormentas, corrientes e inundaciones contra un umbral (presas, huracanes)"},
    {"slug": "blueprint", "fits": "desastre", "why": "el fallo técnico explicado en plano: puentes, pasarelas, estructuras"},
    {"slug": "hardcore-info", "fits": "desastre", "why": "corte transversal en línea: primo directo de nuestro estilo cutaway"},
    {"slug": "thermal-camera", "fits": "desastre", "why": "visión térmica para incendios, minas y rescates de noche"},
    {"slug": "newsreel", "fits": "desastre", "why": "noticiario antiguo para casos de antes de 1960 (Titanic, melaza de Boston)"},
    {"slug": "text-flash-cuts", "fits": "desastre", "why": "titulares en ráfaga: gancho de suspense de 2–3 s"},
    {"slug": "scifi-toon", "fits": "humor", "why": "sitcom de dibujos: ritmo de chiste y personajes exagerados para Earl"},
    {"slug": "rubber-hose", "fits": "humor", "why": "dibujo de los años 30: estirar y aplastar, ojos que saltan"},
    {"slug": "halftone-dossier", "fits": "humor", "why": "humor corto de redes con trama de cómic"},
    {"slug": "crayon-world", "fits": "humor", "why": "3D de aspecto infantil: otra textura para escenarios de Earl (estilo de 2nd1st, citarlo si se usa)"},
    {"slug": "microgame", "fits": "humor", "why": "frenesí de minijuegos: gag que irrumpe cada pocos segundos"},
    {"slug": "lowpoly-island", "fits": "estudio", "why": "iluminación y paleta del low-poly para mejorar nuestros escenarios 3D"},
    {"slug": "tilt-shift", "fits": "estudio", "why": "efecto maqueta: escala de un desastre visto desde arriba"},
    {"slug": "backrooms", "fits": "estudio", "why": "found footage inquietante: técnicas de miedo (útil también para ORYNAX)"},
]


def _paths(slug: str) -> dict:
    d = VENDOR / "styles" / slug
    return {"style": d / "STYLE.md", "demo": d / "DEMO.md", "code": d / "demo", "poster": d / "poster.jpg"}


def main(argv: list[str] | None = None) -> int:
    a = sys.argv[1:] if argv is None else argv
    if not a or a[0] not in {"list", "show"}:
        print(__doc__.split("Uso:")[1]); return 2
    if a[0] == "list":
        want = a[1] if len(a) > 1 else None
        for s in SHORTLIST:
            if want in (None, s["fits"]):
                print(f"{s['slug']:22} [{s['fits']}] {s['why']}")
        return 0
    slug = a[1] if len(a) > 1 else ""
    if slug in NEVER:
        print(f"{slug}: NO usar — {NEVER[slug]}"); return 1
    s = next((x for x in SHORTLIST if x["slug"] == slug), None)
    print(f"{slug}: {s['why'] if s else '(fuera de la selección del canal)'}")
    if not VENDOR.exists():
        print("librería sin descargar: scripts/dev/fetch_opuscar.sh"); return 1
    for k, p in _paths(slug).items():
        print(f"  {k:6} {p if p.exists() else '(no existe)'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
