"""Parallax 2.5D para ilustraciones IA (Depth Anything V2 Small, ONNX, CPU).

Se estima un mapa de profundidad de cada ilustración plana. Still2D la proyecta sobre una malla 3D desplazada por
esa profundidad y mueve una cámara en perspectiva: lo cercano se desplaza más que el fondo, así que la cámara
"entra" en la escena en lugar de hacer zoom sobre una foto plana. La malla es continua (sin costuras en suelos).

- Modelo: Depth-Anything-V2-Small (Apache-2.0; las variantes Base/Large son no comerciales y NO se usan),
  exportado a ONNX por fabio-sim/Depth-Anything-ONNX (Apache-2.0). ~99 MB, se descarga una vez y se verifica
  con SHA-256. Sin servicios de pago, sin clave.
- Activación: `config.yaml` → `depth_parallax.enabled` (por defecto true) o `ORYNAX_DEPTH=off|on` (manda).
- Fallos (sin red, modelo corrupto, imagen sin profundidad útil, reconstrucción infiel): se devuelve None y el
  plano se renderiza como siempre (Ken Burns plano). Nunca rompe un render.
"""
from __future__ import annotations

import hashlib
import json
import logging
import os
import urllib.request
from pathlib import Path

import numpy as np

log = logging.getLogger(__name__)

MODEL_URL = ("https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/"
             "depth_anything_v2_vits.onnx")
MODEL_SHA256 = "d2b11a11c1d4a12b47608fa65a17ee9a4c605b55ee1730c8e3b526304f2562be"
INPUT = 518
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
MIN_DEPTH_SPREAD = 0.08  # por debajo, la imagen es casi plana: no compensa separar capas

_session = None


def enabled(cfg: dict | None = None) -> bool:
    env = os.environ.get("ORYNAX_DEPTH", "").strip().lower()
    if env in ("off", "0", "false", "no"):
        return False
    if env in ("on", "1", "true", "yes"):
        return True
    return bool(((cfg or {}).get("depth_parallax") or {}).get("enabled", False))


def model_path() -> Path:
    base = Path(os.environ.get("ORYNAX_MODEL_DIR", Path.home() / ".cache" / "orynax" / "models"))
    return base / "depth_anything_v2_vits.onnx"


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_model(timeout_s: float = 120.0) -> Path:
    path = model_path()
    if path.exists() and _sha256(path) == MODEL_SHA256:
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".part")
    with urllib.request.urlopen(MODEL_URL, timeout=timeout_s) as resp, open(tmp, "wb") as out:
        while chunk := resp.read(1 << 20):
            out.write(chunk)
    if _sha256(tmp) != MODEL_SHA256:
        tmp.unlink(missing_ok=True)
        raise RuntimeError("depth model checksum mismatch")
    tmp.replace(path)
    return path


def _get_session():
    global _session
    if _session is None:
        import onnxruntime as ort  # dependencia de faster-whisper, ya instalada
        opts = ort.SessionOptions()
        opts.log_severity_level = 3
        _session = ort.InferenceSession(str(ensure_model()), opts, providers=["CPUExecutionProvider"])
    return _session


def estimate_depth(rgb: np.ndarray) -> np.ndarray:
    """Profundidad relativa normalizada 0..1 (1 = cerca) con la misma resolución que `rgb` (HxWx3 uint8)."""
    import cv2
    h, w = rgb.shape[:2]
    x = cv2.resize(rgb, (INPUT, INPUT), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None]
    sess = _get_session()
    out = sess.run(None, {sess.get_inputs()[0].name: x})[0][0]
    out = cv2.resize(out.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(out, 2), np.percentile(out, 98)
    if hi - lo < 1e-6:
        return np.zeros((h, w), np.float32)
    return np.clip((out - lo) / (hi - lo), 0.0, 1.0)


def prepare_depth(depth: np.ndarray) -> np.ndarray | None:
    """Mapa listo para desplazar la malla (uint8, 255 = cerca) o None si la imagen es casi plana.

    Se dilata ligeramente lo cercano para que, al mover la cámara, el estiramiento de los bordes caiga en el
    fondo y no sobre la silueta del personaje, y se suaviza para evitar escalones en la malla."""
    import cv2
    if float(np.std(depth)) < MIN_DEPTH_SPREAD:
        return None
    d = cv2.dilate(depth, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    d = cv2.GaussianBlur(d, (0, 0), 2.5)
    return (np.clip(d, 0, 1) * 255).astype(np.uint8)


def build_depth(image_path: str | Path, out_path: str | Path) -> bool:
    """Escribe el mapa de profundidad (PNG gris, mismo tamaño que la imagen). False → usar Ken Burns plano."""
    try:
        from PIL import Image
        rgb = np.asarray(Image.open(image_path).convert("RGB"))
        d = prepare_depth(estimate_depth(rgb))
        if d is None:
            log.info("depth_parallax: %s casi plana; Ken Burns plano", image_path)
            return False
        Path(out_path).parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(d, "L").save(out_path)
        return True
    except Exception as exc:  # cualquier fallo → plano normal, nunca un render roto
        log.warning("depth_parallax desactivado para %s: %s", image_path, exc)
        return False


def apply_to_scenes(sb: dict, out_dir: str | Path, cfg: dict | None = None) -> dict:
    """Añade `_depth` a las primeras escenas con ilustración IA (el gancho primero).

    Cuesta ~2,5× de render por plano en CPU (WebGL por software), así que se limita a
    `depth_parallax.max_scenes` planos por vídeo. Devuelve un resumen para el manifest."""
    info = {"enabled": enabled(cfg), "scenes": [], "skipped": []}
    if not info["enabled"]:
        return info
    limit = int(((cfg or {}).get("depth_parallax") or {}).get("max_scenes", 3))
    for sc in sb.get("scenes", []):
        img = sc.get("_image")
        if not img or len(info["scenes"]) >= limit:
            continue
        out = Path(out_dir) / f"{sc['scene_id']}_depth.png"
        if build_depth(img, out):
            sc["_depth"] = str(out)
            info["scenes"].append(sc["scene_id"])
        else:
            info["skipped"].append(sc["scene_id"])
    return info


if __name__ == "__main__":  # uso: python -m video_engine.depth_parallax img.png depth.png
    import sys
    logging.basicConfig(level=logging.INFO)
    print(json.dumps({"ok": build_depth(sys.argv[1], sys.argv[2])}))
