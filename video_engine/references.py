"""Imágenes de referencia: ficha canónica del personaje y fotograma inicial por escena.

- Modo prueba (mock): genera imágenes de relleno con FFmpeg, coste 0 $.
- Modo real: usa un modelo de imagen de Gemini (generateContent con salida IMAGE).
  ESTADO del modo real: escrito, NO probado (requiere facturación y confirmar el modelo en config.yaml).
"""
from __future__ import annotations

import base64
import json
import mimetypes
import subprocess
import urllib.error
import urllib.request
from pathlib import Path

from .config import ENGINE_DIR, REPO_ROOT, secret

BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
CACHE_DIR = ENGINE_DIR / "assets" / "refs"


def _placeholder(dest: Path, label: str) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    safe = "".join(c for c in label if c.isalnum() or c in " -_")[:30]
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=0x6b5b2a:s=720x1280:d=1",
        "-vf", f"drawtext=text='{safe}':fontcolor=white:fontsize=48:x=(w-tw)/2:y=(h-th)/2",
        "-frames:v", "1", str(dest),
    ], check=True, timeout=600)
    return dest


def extract_last_frame(clip: Path, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-sseof", "-0.1", "-i", str(clip),
                    "-frames:v", "1", "-update", "1", str(dest)], check=True, timeout=600)
    return dest


class ReferenceBuilder:
    def __init__(self, cfg: dict, run_dir: Path, mock: bool):
        self.cfg = cfg
        self.run_dir = Path(run_dir) / "refs"
        self.mock = mock
        self.model = cfg["images"]["model"]

    def _gemini_image(self, prompt: str, inputs: list[Path], dest: Path) -> Path:
        parts: list[dict] = [{"text": prompt}]
        for p in inputs:
            mime = mimetypes.guess_type(str(p))[0] or "image/png"
            parts.append({"inline_data": {"mime_type": mime, "data": base64.b64encode(p.read_bytes()).decode()}})
        body = {
            "contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}},
        }
        req = urllib.request.Request(
            f"{BASE_URL}/models/{self.model}:generateContent", data=json.dumps(body).encode(), method="POST",
            headers={"x-goog-api-key": secret("GEMINI_API_KEY"), "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                result = json.load(resp)
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"imagen HTTP {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")
        for cand in result.get("candidates", []):
            for part in cand.get("content", {}).get("parts", []):
                data = (part.get("inlineData") or part.get("inline_data") or {}).get("data")
                if data:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(base64.b64decode(data))
                    return dest
        raise RuntimeError(f"el modelo de imagen no devolvió imagen: {json.dumps(result)[:300]}")

    def canonical(self, sb: dict) -> Path:
        ch = sb["character"]
        for ref in ch.get("reference_images", []):
            if ref.get("role") == "identity" and ref.get("uri"):
                return REPO_ROOT / ref["uri"]
        cached = CACHE_DIR / f"{ch['id']}.png"
        if cached.exists():
            return cached
        dest = self.run_dir / f"{ch['id']}_canonical.png"
        if dest.exists():
            return dest
        if self.mock:
            return _placeholder(dest, ch["id"])
        prompt = (
            f"Photorealistic wildlife reference photo, full body, neutral natural background, vertical 9:16. "
            f"Subject: {ch['visual_description']} Locked design traits: {', '.join(ch.get('design_lock', []))}. "
            f"Avoid: {', '.join(ch.get('avoid', []))}."
        )
        return self._gemini_image(prompt, [], dest)

    def first_frame(self, sb: dict, scene: dict, canonical: Path) -> Path:
        dest = self.run_dir / f"{scene['scene_id']}_first.png"
        if dest.exists():
            return dest
        if self.mock:
            return _placeholder(dest, scene["scene_id"])
        ch = sb["character"]
        prompt = (
            f"Create the opening frame of a cinematic wildlife documentary shot, photorealistic, vertical 9:16. "
            f"Use the attached image as the exact identity reference of the creature; keep these traits identical: "
            f"{', '.join(ch.get('design_lock', []))}. Shot: {scene['camera']['shot']}. "
            f"Scene: {scene['visual_prompt']}. No text, no logos."
        )
        return self._gemini_image(prompt, [canonical], dest)
