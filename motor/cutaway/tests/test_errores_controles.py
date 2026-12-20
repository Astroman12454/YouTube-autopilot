"""Controles automáticos de errores de `docs/errores.md` que solo tenían una instrucción o un arreglo a mano (bloque B9, 20-12-2026)."""
import re
from pathlib import Path

from cutaway.engine import testlane, validate
from cutaway.tests.refdata import is_mayday, render_workflow

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"


def _lista(texto: str, patron: str) -> set[str]:
    m = re.search(patron, texto, re.S)
    assert m, f"no se encuentra la lista: {patron}"
    return set(re.findall(r'"([a-z_]+)"', m.group(1)))


def test_cast_lists_agree_everywhere():
    """19-12-2026 (ORYNAX, `who: cop`): salía además un obrero 2D delante del policía porque la lista de «solo 3D» de Comedy.tsx
    no tenía al reparto nuevo. Las cuatro listas (validador, Toon3D, InfoScene, Comedy) tienen que ser la misma."""
    todos = validate.FAMILY_WHO | {"secondary"}
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    com = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    assert _lista(toon, r"export const FAMILY_WHO = \[(.*?)\]") == validate.FAMILY_WHO
    assert _lista(toon, r"export const CAST_NEW = \[(.*?)\]") == validate.CAST_NEW | validate.MOCKER
    assert _lista(info, r"export const CAST2 = \[(.*?)\]") == todos
    oculto = _lista(com, r'g\.look === "3d" \|\| \[(.*?)\]\.includes\(String\(g\.who\)\)')
    assert oculto == todos, f"Comedy.tsx (MascotG) dibujaría en 2D a: {sorted(todos - oculto)}"


def _ep(bg, cam="dutch", beat_bg=None):
    b = {"head": "HI", "cam": cam}
    if beat_bg:
        b["bg"] = beat_bg
    return {"episode_id": "2026-12-20-x-01-en", "exp": {}, "scenes": [{"narration": "word " * 30, "visual": {"bg": bg, "beats": [b]}}]}


def test_testlane_drops_dutch_in_kit_exteriors(monkeypatch):
    """19-12-2026: pruebas rechazadas por «edificio flotando» (granero con la cámara inclinada). El prompt lo pedía; ahora se arregla solo."""
    monkeypatch.setattr("cutaway.engine.validate._caricatures_ok", lambda: True)
    places = {f"toon_{p['name']}": bool(p.get("indoor")) for p in validate.json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    fuera = next(k for k, v in places.items() if not v)
    dentro = next(k for k, v in places.items() if v)
    ep = _ep(fuera); testlane.autofix(ep, {})
    assert ep["scenes"][0]["visual"]["beats"][0]["cam"] == "orbit"
    ep = _ep(dentro); testlane.autofix(ep, {})   # en interiores la inclinación no hace flotar nada
    assert ep["scenes"][0]["visual"]["beats"][0]["cam"] == "dutch"
    ep = _ep(dentro, beat_bg=fuera); testlane.autofix(ep, {})   # manda el sitio del beat
    assert ep["scenes"][0]["visual"]["beats"][0]["cam"] == "orbit"
    ep = _ep("toon_sitio_hecho_a_mano_x"); testlane.autofix(ep, {})   # sitio que no es del kit: no se toca
    assert ep["scenes"][0]["visual"]["beats"][0]["cam"] == "dutch"
    ep = _ep(fuera, cam="track"); testlane.autofix(ep, {})
    assert ep["scenes"][0]["visual"]["beats"][0]["cam"] == "track"


def test_render_uses_the_reviewed_commit():
    """20-12-2026: producciones caídas en «Hoja de planos aprobada para esta versión» porque main se movía entre la revisión y el
    render. El lanzador guarda el commit revisado en prod/<id> y lo pasa; los flujos tienen que renderizar ESE commit."""
    sh = (ROOT / "scripts" / "dev" / "launch_render.sh").read_text(encoding="utf-8")
    assert 'git push -q -f origin "HEAD:refs/heads/prod/$EPID"' in sh
    assert 'inputs[sha]=$(git rev-parse HEAD)' in sh
    assert sh.index("refs/heads/prod/") < sh.index("/dispatches"), "el commit se guarda ANTES de lanzar"
    # En otro canal (ORYNAX) el motor vive en motor/ y los flujos se llaman motor-*.yml en la raíz de su repo.
    aps = [c for c in (ROOT / ".github/workflows/auto-produce.yml", ROOT.parent / ".github/workflows/motor-auto-produce.yml") if c.exists()]
    for ap in aps:
        assert ap.read_text(encoding="utf-8").count("ref: ${{ inputs.sha }}") >= 2, f"{ap.name} tiene que revisar y renderizar el commit que le pasan"
    rw = render_workflow()
    if rw.exists():
        assert "ref: ${{ inputs.ref }}" in rw.read_text(encoding="utf-8")
    if is_mayday():
        assert aps and rw.exists()
