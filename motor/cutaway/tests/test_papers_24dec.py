"""24-12-2026, Santa en el sofá visto entero en movimiento: la nota era un tablero de 1,75 × 2 m, la farola le salía del gorro, se veía medio reno sin
cabeza y, a mitad de un trozo, el vídeo se quedó en blanco y luego sin suelo."""
import re
from pathlib import Path

from cutaway.engine import catalogo, validate as V

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
src = lambda n: (SRC / n).read_text(encoding="utf-8")


def test_a_note_is_a_paper_in_his_hands():
    p, k, t = src("Papers.ts"), src("KitSets.ts"), src("Toon3D.tsx")
    kinds = set(re.findall(r"(\w+): \{ w: [\d.]+, h: [\d.]+, bg:", p))
    assert kinds == set(V.PAPER_IS) == {"note", "receipt", "letter", "fine", "list"}
    assert all(float(w) <= 0.5 and float(h) <= 0.72 for w, h in re.findall(r"\{ w: ([\d.]+), h: ([\d.]+), bg:", p))   # tamaño de papel, no de cartel
<<<<<<< HEAD
    assert "heldPaper(" in k and "g.visible = BEAT.insert" in k and "BEAT.insert = !!insert; b.ups.forEach" in t      # en la mano solo en el plano de detalle
=======
    assert "heldPaper(" in k and "g.visible = BEAT.insert" in k and "BEAT.insert = !!insert; BEAT.bt = bt; b.ups.forEach" in t      # en la mano solo en el plano de detalle
>>>>>>> e5e7471 (Vídeos del 25-12 de Rocco: guiones, motor nuevo, hojas de planos revisadas y lanzador del lote)
    assert k.count("gift_note(A, k, x, z, ry, o) { PROPS.paper(") == 1                                                # el tablero viejo ya es un papel
    assert "insert: false }" in src("Beat.ts") and "insert: false });" in k                                           # cada sitio se monta sin el plano anterior


def test_scripts_find_the_paper():
    for w in ("note", "receipt", "bill", "letter", "ticket", "fine", "list"):
        assert any('["paper"' in how for _, _, how in catalogo.find(w, sites=False)), w
    for f in (ROOT / "NORMAS.md", ROOT / "cutaway" / "EPISODE_FORMAT.md"):
        assert not f.exists() or '["paper", 0, 1, 0,' in f.read_text(encoding="utf-8"), f.name   # NORMAS.md no viaja con la copia de Rocco


def test_a_paper_counts_as_what_it_is(monkeypatch):
    monkeypatch.setattr(V, "_PLACE_WORDS", {"toon_prueba": V._toks("room")})
    ep = {"episode_id": "2026-12-26-x", "scenes": [{"id": "s1", "narration": "He leaves a note on the couch.", "visual": {"beats": [{"bg": "toon_prueba", "graphic": [{"type": "mascot", "pose": "stand"}]}]}}]}
    if V.narrated_objects(ep["scenes"][0]["narration"]):
        assert any("note" in m and "paper" in m for m in V._unseen_objects(ep))   # y el aviso dice qué pieza hay
    monkeypatch.setattr(V, "_PLACE_WORDS", {"toon_prueba": V._toks("room") | V._toks(V.PAPER_IS["note"])})
    assert not V._unseen_objects(ep)


def test_no_pole_out_of_his_head_and_no_headless_animals():
    t = src("Toon3D.tsx")
    assert "polesOf(o).some((q) => mains.some((p) => poleBehind(cam, p, q)))" in t
    assert 'backPole(top) || top.userData.kind === "animal") ? top : null' in t      # pieza propia: si se funde con el fondo, ocultarla no quita nada
    assert "const q = headsIn(b.s, SIGHT_CAM, mains, punch ?" in t and "turned?.forEach((o) => { o.rotation.y -= Math.PI; })" in t
    assert "${punch ? 1 : 0}|` +" in t                                               # en el corte de relleno se vuelve a mirar


def test_a_lost_3d_is_painted_again():
    g = src("GlGuard.ts")
    assert "delayRender(" in g and "retries: RETRIES" in g and "readPixels" in g and "forceContextLoss()" in g
    for f in ("Toon3D.tsx", "Inv3D.tsx"):
        s = src(f)
        assert s.count("guardGl(new THREE.WebGLRenderer(") == 1 and "checkGl(" in s and "dropGl(rRef.current)" in s and "new THREE.WebGLRenderer(" not in s.replace("guardGl(new THREE.WebGLRenderer(", ""), f
