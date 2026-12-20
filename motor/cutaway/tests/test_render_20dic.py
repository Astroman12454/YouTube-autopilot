"""Tanda del 20-12-2026 (revisión completa del motor): coste del render 3D y tinta de dibujos."""
from pathlib import Path

from cutaway.engine import validate

TOON = (Path(__file__).parents[1] / "render/src/Toon3D.tsx").read_text(encoding="utf-8")


def test_glow_is_computed_once_at_quarter_resolution():
    # el pase final ya no toma 12 muestras por píxel: lee el resplandor calculado antes en 1/16 de los píxeles
    assert "rtG = new THREE.WebGLRenderTarget(Math.round(w / 4), Math.round(h / 4)" in TOON
    assert "vec3 glow(){ return texture2D(tG, vUv).rgb; }" in TOON
    assert "p.quad.material = p.gmat; r.setRenderTarget(p.rtG); r.render(p.scene, p.cam); p.quad.material = p.mat;" in TOON
    final = TOON.split("const mat = new THREE.ShaderMaterial")[1].split("depthTest: false")[0]
    assert "2.39996" not in final.split("LOOK_GLSL_DEPTH")[1]   # la espiral de 12 muestras solo queda en gmat (y en el desenfoque)


def test_ink_line_varies_and_inner_lines_are_coloured():
    ink = TOON.split("const INK_GLSL = `")[1].split("`;")[0]
    assert "float w = mix(2.5, 1.15, smoothstep(5., 26., d0))" in ink          # gruesa cerca, fina lejos
    assert "smoothstep(0.08, 0.6, lum)" in ink                                 # más peso en el lado en sombra
    assert "return vec2(de, nn * (1. - de))" in ink                            # silueta y pliegue interior por separado
    assert "c * vec3(0.24, 0.2, 0.3)" in ink                                   # pliegue: el color de la pieza oscurecido, no negro
    assert "vec3(0.9, 0.92, 1.12)" in ink                                      # sombras de color
    assert "smoothstep(0.05, 0.22, y0)" in ink                                 # (se conserva) nada de contorno en las matas del suelo
    assert "(1. - sky)" in ink                                                 # (se conserva) el cielo no se parte en bandas


def test_30_fps_covers_videos_up_to_110_words():
    assert validate.SMOOTH_MAX_WORDS == 110   # ×1,10 medido en GitHub; subirlo más = medir antes
    ep = {"format": "humor", "style": "toon3d", "scenes": [{"narration": "word " * 110, "visual": {"bg": "toon_office"}}]}
    if validate.clay_on(ep):
        assert validate.smooth_on(ep)
        ep["scenes"][0]["narration"] += "word"
        assert not validate.smooth_on(ep)


def test_teaser_moves_in_slow_motion_and_stays_inside_its_scene():
    ep = (Path(__file__).parents[1] / "render/src/Episode.tsx").read_text(encoding="utf-8")
    assert "Math.max(0, Math.min(sceneFrames - 1, at - 4 + Math.round(f * 0.5)))" in ep
    local = lambda at, f, n: max(0, min(n - 1, at - 4 + round(f * 0.5)))   # misma cuenta que teaserLocal
    assert local(14, 0, 200) == 10 and local(14, 23, 200) > local(14, 0, 200)   # avanza: no es una foto
    assert local(2, 0, 200) == 0 and local(198, 23, 200) == 199                  # nunca fuera de la escena


def test_fine_detail_is_restored_before_the_background_blur():
    # el 3D se dibuja al 75 % y se amplía: se devuelve el detalle fino, acotado (sin halos) y antes del desenfoque de fondo
    assert "vec4 c = dof(crisp(fxaa()));" in TOON
    assert "clamp(C(vec2(0.)).rgb - m, -0.09, 0.09) * 0.65" in TOON


def test_tight_frame_is_only_behind_its_name_until_luis_approves():
    import json
    root = Path(__file__).parents[1]
    assert 'c.fov = d.fov * (has("tight_frame") ? 0.84 : 1)' in TOON
    assert "tight_frame" in json.loads((root / "spec.json").read_text())["upgrades"]
    opt = json.loads((root / "experiments.json").read_text())["dims"]["upgrade"]["options"]["tight_frame"]
    assert opt["ready"] is False                                   # cambia la norma de tamaño: decide Luis
    ep = {"format": "humor", "upgrades": [], "scenes": [{"narration": "word " * 30, "visual": {"bg": "toon_office"}}]}
    assert "tight_frame" not in validate.hook_upgrades(ep)          # el motor nunca lo pone solo
