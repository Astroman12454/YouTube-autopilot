"""Parallax 2.5D: selección de planos, vuelta atrás segura y paso de props a Still2D (sin descargar el modelo)."""
from pathlib import Path

import numpy as np
from PIL import Image

from video_engine import depth_parallax as dp

ROOT = Path(__file__).resolve().parents[1]


def _img(tmp_path, name="a.png"):
    p = tmp_path / name
    Image.fromarray((np.random.default_rng(0).random((64, 36, 3)) * 255).astype(np.uint8)).save(p)
    return p


def _fake_depth(rgb):
    h, w = rgb.shape[:2]
    return np.tile(np.linspace(0, 1, h, dtype=np.float32)[:, None], (1, w))


def test_flat_image_is_rejected():
    assert dp.prepare_depth(np.full((40, 20), 0.5, np.float32)) is None
    out = dp.prepare_depth(_fake_depth(np.zeros((40, 20, 3), np.uint8)))
    assert out.dtype == np.uint8 and out.max() > 200


def test_limit_hook_first_and_env_override(tmp_path, monkeypatch):
    monkeypatch.setattr(dp, "estimate_depth", _fake_depth)
    monkeypatch.delenv("ORYNAX_DEPTH", raising=False)
    sb = {"scenes": [{"scene_id": f"s{i}", "_image": str(_img(tmp_path, f"{i}.png"))} for i in range(5)]}
    cfg = {"depth_parallax": {"enabled": True, "max_scenes": 2}}
    info = dp.apply_to_scenes(sb, tmp_path / "d", cfg)
    assert info["scenes"] == ["s0", "s1"]
    assert Path(sb["scenes"][0]["_depth"]).exists() and "_depth" not in sb["scenes"][2]
    monkeypatch.setenv("ORYNAX_DEPTH", "off")
    sb2 = {"scenes": [{"scene_id": "s0", "_image": str(_img(tmp_path))}]}
    assert dp.apply_to_scenes(sb2, tmp_path / "d2", cfg)["scenes"] == []
    assert "_depth" not in sb2["scenes"][0]


def test_any_failure_falls_back_to_flat(tmp_path, monkeypatch):
    def boom(_):
        raise RuntimeError("no network")
    monkeypatch.setattr(dp, "estimate_depth", boom)
    assert dp.build_depth(_img(tmp_path), tmp_path / "x.png") is False


def test_model_is_small_apache_variant_with_checksum():
    assert "vits" in dp.MODEL_URL  # Small = Apache-2.0; Base/Large son no comerciales
    assert len(dp.MODEL_SHA256) == 64


def test_still2d_and_provider_wiring():
    still = (ROOT / "render3d/src/Still2D.tsx").read_text(encoding="utf-8")
    assert "<DepthPlane" in still and "depthOn ?" in still and "<Img src={staticFile(props.image)}" in still
    assert "Math.random" not in still
    prov = (ROOT / "providers/render3d.py").read_text(encoding="utf-8")
    assert '"depth": depth_rel' in prov and 'props.get("depth")' in prov
    plane = (ROOT / "render3d/src/DepthPlane.tsx").read_text(encoding="utf-8")
    assert "delayRender" in plane and "continueRender" in plane
