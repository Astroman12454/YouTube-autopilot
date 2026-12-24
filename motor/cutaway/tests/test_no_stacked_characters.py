"""21-12-2026 (Luis: «cuando el personaje está sentado, de repente aparecen dos personajes uno encima de otro… esas cosas se cargan los
vídeos»). En el vídeo del gimnasio había tres causas distintas; cada una tiene aquí su control."""
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _ep(who, bg="toon_office", eid="2026-12-22-x-01-en"):
    return {"episode_id": eid, "format": "humor", "scenes": [{"id": "s1", "visual": {"bg": bg, "beats": [
        {"graphic": [{"type": "mascot", "who": "earl", "x": 0.3}, {"type": "mascot", "who": who, "x": 0.74}]}]}}]}


def test_unknown_character_name_is_rejected_with_the_fix():
    """`who: "gary"` (en vez de `secondary`) no existía para el render: salía el muñeco plano 2D junto a Earl en plena escena 3D."""
    errs: list[str] = []
    validate._who_rules(_ep("gary"), errs)
    assert len(errs) == 1 and '"who": "secondary"' in errs[0]
    errs = []
    validate._who_rules(_ep("chad"), errs)
    assert len(errs) == 1 and "no existe en 3D" in errs[0]
    for ok in ("secondary", "boss", "mom", "dog", "mocker"):
        errs = []
        validate._who_rules(_ep(ok), errs)
        assert not errs, ok
    errs = []
    validate._who_rules(_ep("gary", eid="2026-12-21-gym-cancel-01-en"), errs)   # los dos ya publicados no se tocan
    validate._who_rules(_ep("mike", bg="kitchen"), errs)                         # el 2D antiguo sigue siendo 2D
    assert not errs


def test_render_never_draws_a_flat_puppet_in_a_3d_set_and_knows_gary():
    com = (SRC / "Comedy.tsx").read_text(encoding="utf-8")
    assert '|| (gd0 && g.look !== "2d")) return null;' in com   # en un escenario 3D solo sale en plano lo que pide look "2d"
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert 'WHO_ALIAS: Record<string, string> = { gary: "secondary", neighbor: "secondary" }' in info
    assert "CAST2.includes(String(x.who))" not in info, "todas las comprobaciones de reparto pasan por isCast (con alias)"
    assert validate.WHO_ALIAS == {"gary": "secondary", "neighbor": "secondary"}


def test_two_main_characters_never_end_on_the_same_spot():
    """Pasillo: los dos andaban (`path`) y los límites de la sala los llevaban al mismo punto: Earl y el jefe fundidos en uno."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "export function keepApart<" in toon
    assert "[w1, w2] = keepApart(w1, w2, person.fx <= person2.fx" in toon
    # se aplica DESPUÉS de los dos recorridos y antes de colocar nada
    assert toon.index("if (person2 && trav2) { w2 = { X: trav2.X") < toon.index("[w1, w2] = keepApart(") < toon.index("if (sitting && w1) { seat.position.set(")


def test_set_extras_right_behind_a_main_character_are_hidden():
    """Sala de juntas: el jefe quedaba justo delante de dos figurantes sentados y en el móvil se leía como personajes encimados."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "export function stackedBehind(" in toon and 'o.userData.kind !== "person" && o.userData.kind !== "seated"' in toon
    assert "cwHidden.current = { key: ck, objs: stackedBehind(b.s, mains, " in toon   # 23-12-2026: además recibe la cámara (línea de visión)
    assert "cwHidden.current.objs.forEach((o) => { o.visible = true; })" in toon   # al cambiar de escenario vuelven


# --- Revisión plano a plano de los 3 vídeos del 20/21-12-2026 (Luis: «mira los fallos… que no se vuelvan a producir») ---
def test_overlays_never_sit_on_the_character():
    """El sello, el cartel VS y el logro caían sobre las piernas y el torso del protagonista en los 3 vídeos. Van en la franja libre
    entre el titular y la cabeza (sello y VS) o arriba del todo (logro), nunca en la zona del cuerpo (y ≈ 900–1600 de 1920)."""
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    import re
    band = int(re.search(r"export const OVER_BAND_Y = (\d+)", info).group(1)); cards = (SRC / "BandCards.tsx").read_text(encoding="utf-8"); top = int(re.search(r"OVER_TOP_Y = (\d+)", cards).group(1))
    assert 700 <= band <= 860 and top <= 300
    assert "translate(${SW / 2},${OVER_BAND_Y - 12}) rotate(-12)" in info          # sello
    assert "translate(0,${OVER_BAND_Y - 110})" in info                             # VS
    assert "translate(${SW / 2 - 56},${OVER_TOP_Y - 240 * (1 - k)})" in cards  # logro: arriba y sin pisar la cuenta atrás
    for old in ("translate(${SW / 2},1370) rotate(-12)", '<g transform="translate(0,1230)">', "${1580 - 200 * k}"):
        assert old not in info, f"rótulo otra vez sobre el personaje: {old}"


def test_impact_frame_adapts_to_dark_scenes():
    """De noche el fotograma de impacto salía negro o blanco LISO (umbral fijo 0,22): parecía un fallo del vídeo."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "float v = step(impThr, dot(rgb" in toon and "step(0.22, dot(rgb" not in toon
    assert 'u.impThr.value = i.tod === "night" ? 0.055' in toon and "impThr: { value: 0.22 }" in toon


def test_furniture_crossing_a_main_character_is_hidden_and_extras_keep_distance():
    """El vecino quedaba metido en la estantería del cubículo; los figurantes a menos de 0,8 m rozaban el hombro del protagonista."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "export const STACK = { side: 0.8," in toon
    assert "bx.max.x - bx.min.x > 6 || bx.max.z - bx.min.z > 6 || bx.max.y < 0.25" in toon   # nunca paredes, tarimas ni alfombras
