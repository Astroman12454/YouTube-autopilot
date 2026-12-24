"""Mejora impact_particles (18-12-2026): ráfagas 3D pegadas al protagonista, detrás de un nombre."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_registered_everywhere():
    assert "impact_particles" in json.loads((ROOT / "spec.json").read_text())["upgrades"]
    assert "impact_particles" in (ROOT / "render/src/upgrades.ts").read_text()
    opt = json.loads((ROOT / "experiments.json").read_text())["dims"]["upgrade"]["options"]["impact_particles"]
    assert opt.get("how") and opt.get("boost")


def test_only_with_upgrade_and_never_on_cover():
    info = (ROOT / "render/src/InfoScene.tsx").read_text()
    assert 'has("impact_particles") && in3d && hero && !open0' in info
    toon = (ROOT / "render/src/Toon3D.tsx").read_text()
    assert "fx.update(sb && w1 && !insert" in toon and "!stF ?" in toon     # nunca en los planos de detalle (ni en los de la acción)
    p = (ROOT / "render/src/Particles.ts").read_text()
    assert "nunca delante de la cara" in p and "BURST_S = 0.7 + FALL_AT" in p
    # 24-12-2026: nubes con forma de dibujo en los pies; nada al llevarse la mano a la frente, y sin estrellas ni chispas
    assert "cloudShape(i)" in p and "SphereGeometry" not in p and '"facepalm"' not in p and "starGeo" not in p and '"sparks"' not in p
