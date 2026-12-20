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
    assert "cwHidden.current = { key: ck, objs: stackedBehind(b.s, mains) }" in toon
    assert "cwHidden.current.objs.forEach((o) => { o.visible = true; })" in toon   # al cambiar de escenario vuelven
