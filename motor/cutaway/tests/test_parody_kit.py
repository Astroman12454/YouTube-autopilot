"""Equipación de parodia (backlog S4, 18-12-2026)."""
from pathlib import Path

from cutaway.engine import validate


def _ep(o, who="earl"):
    return {"scenes": [{"id": "s1", "visual": {"beats": [{"graphic": {"type": "mascot", "who": who, "outfit": o}}]}}]}


def _errs(ep):
    e = []
    validate._outfit_rules(ep, e)
    return e


def test_outfit_rules():
    assert _errs(_ep({"kind": "jersey", "c1": "#2e8b3a", "c2": "#ffffff", "num": "33"})) == []
    assert _errs(_ep({"kind": "jersey", "c1": "green", "num": "33"}))
    assert _errs(_ep({"kind": "jersey", "num": "333"}))
    assert _errs(_ep({"kind": "jersey", "logo": "celtics"}))   # nada de escudos ni nombres
    assert _errs(_ep({"kind": "jersey"}, who="mom"))


def test_render_wiring():
    src = Path(__file__).resolve().parents[1] / "render/src"
    toon = (src / "Toon3D.tsx").read_text()
    assert toon.count("kit(p.outfit, t);") == 2 and "function teamKit(" in toon
    assert "outfit: g.outfit as Outfit" in (src / "InfoScene.tsx").read_text()


def test_retro_game_kit():
    """Vídeo de las setas (19-12-2026): héroe de videojuego INVENTADO, sin nada de juegos reales."""
    import json
    assert _errs(_ep({"kind": "hero", "c1": "#8a2ad6", "c2": "#ffd23a"})) == []
    assert _errs(_ep({"kind": "hero", "logo": "m"}))
    src = Path(__file__).resolve().parents[1] / "render/src"
    places = {p["name"] for p in json.loads((src / "kit_places.json").read_text())["places"]}
    assert {"mushroomwoods", "pixelworld", "bosslair"} <= places
    stages = json.loads((src / "stages.json").read_text())["stages"]
    assert {"powerup", "boss_fight"} <= set(stages)
    kit = (src / "KitSets.ts").read_text()
    for k in ("glow_mushroom", "giant_mushroom", "float_platform", "gem", "spring_pad", "block_tree", "exit_portal", "toaster_bot", "hp_sign", "pixel_hill"):
        assert f"  {k}(A, k, x, z, ry, o)" in kit
    com = (src / "Comedy.tsx").read_text()
    assert "arcade: ArcadeG" in com
    low = (kit + com + json.dumps(stages)).lower()
    for bad in ("mario", "luigi", "nintendo", "bowser", "peach", "koopa", "goomba"):
        assert bad not in low
    from cutaway.engine import sfx2
    assert len(sfx2.chiptune("level_up")) > 0 and len(sfx2.chiptune("boss")) > 0
