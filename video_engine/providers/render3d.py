"""Proveedor procedural: renderiza cada escena con Remotion (Three.js para 3D, React/SVG para planos 2D).

- shot_type "reconstruction_3d" (por defecto) → composición Scene3D con scenes[].staging + rasgos del cast.
- shot_type "evidence_board" | "title_card" → composición Board2D con scenes[].board.
Coste 0 $. Requiere Node y `npm ci` en video_engine/render3d.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from ..config import ENGINE_DIR
from .base import Capabilities, PollResult, ProviderError, VideoJob, VideoProvider

RENDER_DIR = ENGINE_DIR / "render3d"
BOARD_TYPES = ("evidence_board", "title_card", "document", "calendar", "map", "timeline")


def build_props(job: VideoJob) -> tuple[str, dict]:
    scene = job.extra.get("scene", {})
    cast = {c["cast_id"]: c for c in job.extra.get("cast", [])}
    shot = scene.get("shot_type", "reconstruction_3d")
    if shot in BOARD_TYPES:
        board = dict(scene.get("board") or {})
        board.update({"duration_s": job.duration_s, "shot_type": shot,
                      "lower_third": scene.get("lower_third"), "hook": bool(scene.get("_hook")),
                      "mood": job.extra.get("mood", "dread"), "hook_text": scene.get("_hook_text")})
        return "Board2D", board
    st = scene.get("staging") or {}
    img = scene.get("_image")
    if img and Path(img).exists():
        # ilustración IA: se copia a public/ (Remotion solo sirve archivos de ahí) y se anima con Still2D
        dest = RENDER_DIR / "public" / "gen" / f"{job.scene_id}_{Path(img).stem}_{abs(hash(img)) % 10**8}.png"
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(img, dest)
        return "Still2D", {"duration_s": job.duration_s, "image": f"gen/{dest.name}", "camera": st.get("camera", "dolly_in"),
                           "mood": job.extra.get("mood", "dread"), "hook": bool(scene.get("_hook")),
                           "hook_text": scene.get("_hook_text"), "lower_third": scene.get("lower_third"),
                           "animation": scene.get("animation")}
    figures = []
    for f in st.get("figures", []):
        c = cast.get(f.get("cast_id"), {})
        rep = c.get("representation", "generic_figure")
        if rep == "figure_with_traits":
            traits = c.get("traits", {})
        else:
            # figuras genéricas: solo vestuario de época no identificativo
            traits = {k: v for k, v in (c.get("traits") or {}).items() if k in ("hat", "build", "presentation")}
        silhouette = rep == "silhouette"
        if silhouette:
            traits = {"skin": "dark", "hair_style": "bald"}
        start = f.get("start", [0, 0])
        fig = {"id": f.get("cast_id", "x"), "x": start[0], "z": start[1],
               "color": c.get("clothing_color", "#3b4250"), "traits": traits, "silhouette": silhouette}
        if f.get("path"):
            fig["walk_to"] = f["path"][-1]
        if f.get("pose"):
            fig["pose"] = f["pose"]
        figures.append(fig)
    props = {
        "duration_s": job.duration_s,
        "setting": st.get("setting", "interior_night"),
        "camera": st.get("camera", "dolly_in"),
        "lighting": st.get("lighting", "lamp"),
        "figures": figures,
        "label": None,  # sin rótulo superior (decisión de Luis, 18/11/2026); la divulgación va en la descripción
        "lower_third": scene.get("lower_third"),
        "props": st.get("props", []),
        "hook": bool(scene.get("_hook")),
        "spec": st.get("spec"),
        "mood": job.extra.get("mood", "dread"),
        "hook_text": scene.get("_hook_text"),
        "animation": scene.get("animation"),
    }
    comp = "Scene2D" if job.extra.get("render_style") == "illustrated_2d" else "Scene3D"
    return comp, props


class Render3DProvider(VideoProvider):
    name = "render3d"

    def __init__(self, cfg: dict):
        pcfg = cfg["providers"][self.name]
        self.capabilities = Capabilities(durations=pcfg["durations"], native_audio=False, flexible_durations=True)
        self.timeout = pcfg.get("timeout_s", 1200)
        self.workdir = Path(tempfile.mkdtemp(prefix="render3d_"))
        self._jobs: dict[str, VideoJob] = {}
        if not (RENDER_DIR / "node_modules").exists():
            raise ProviderError("faltan dependencias de render3d: ejecuta `npm ci` en video_engine/render3d")

    def estimate_cost(self, duration_s: float, resolution: str) -> float:
        return 0.0

    def submit(self, job: VideoJob) -> str:
        op = f"r3d-{job.scene_id}-{job.attempt}"
        self._jobs[op] = job
        return op

    def poll(self, operation: str) -> PollResult:
        job = self._jobs[operation]
        comp, props = build_props(job)
        props_path = self.workdir / f"{operation}.json"
        props_path.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        out = self.workdir / f"{operation}.mp4"
        cmd = ["npx", "remotion", "render", "src/index.ts", comp, str(out), f"--props={props_path}",
               "--log=error", "--concurrency=2"]
        if comp == "Scene3D" or (props.get("animation") or {}).get("atmos"):  # 3D y atmósfera AV3 usan WebGL (CPU)
            cmd.append("--gl=swangle")
        browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
        if browser:
            cmd.append(f"--browser-executable={browser}")
        try:
            proc = subprocess.run(cmd, cwd=RENDER_DIR, capture_output=True, text=True, timeout=self.timeout)
        except subprocess.TimeoutExpired:
            return PollResult(done=True, error=f"render3d: tiempo agotado ({self.timeout}s)")
        if proc.returncode != 0 or not out.exists():
            return PollResult(done=True, error=f"render3d falló: {(proc.stderr or proc.stdout)[-600:]}")
        return PollResult(done=True, video_uri=str(out))

    def download(self, result: PollResult, dest: Path) -> Path:
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(result.video_uri, dest)
        return dest


def _snap(self, wanted: float) -> float:
    return round(max(2.0, min(float(wanted), 15.0)), 2)


Render3DProvider.snap_duration = _snap  # duraciones libres: no se ajustan a una lista
