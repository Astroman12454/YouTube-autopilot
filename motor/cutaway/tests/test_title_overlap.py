"""19-12-2026: «dos titulares encimados» (rechazos de la revisión visual en los dos canales)."""
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_loop_has_never_two_titles_at_once():
    """25-12-2026: el final ya no se funde con el principio (medio segundo de dos imágenes fantasma): la primera escena entra barriendo, quieta en su primer fotograma y con su titular, mientras la última sale."""
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    loop = ep[ep.index("const LoopIn"):]; loop = loop[:loop.index("\n")]
    assert "<TrWrap id=\"loop\" inKind={LOOP_TR}" in loop and "<Freeze frame={0}><SceneBody s={s} p={p} first /></Freeze>" in loop and "opacity" not in loop
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "{noTitles ? null : in3d && has(\"clay_depth\") ?" in info


def test_dark_plate_behind_3d_titles():
    ct = (SRC / "ClayTitles.tsx").read_text(encoding="utf-8")
    assert "feGaussianBlur" in ct and "-plate" in ct      # los carteles del escenario no se leen a través del titular
