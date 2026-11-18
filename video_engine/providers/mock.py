"""Proveedor de prueba: crea clips sintéticos con FFmpeg. Coste 0 $.

Permite simular fallos con la variable MOCK_FAIL_SCENES, por ejemplo "s03:1,s05:2"
(la escena s03 falla en su 1.er intento; la s05 en sus 2 primeros).
"""
from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from .base import Capabilities, PollResult, ProviderError, VideoJob, VideoProvider


def _fail_plan() -> dict[str, int]:
    plan = {}
    for item in filter(None, os.environ.get("MOCK_FAIL_SCENES", "").split(",")):
        sid, _, n = item.partition(":")
        plan[sid.strip()] = int(n or 1)
    return plan


class MockProvider(VideoProvider):
    name = "mock"
    capabilities = Capabilities(durations=[4, 6, 8], supports_first_frame=True, last_frame_durations=[8], native_audio=True)

    def __init__(self, cfg: dict | None = None):
        self.workdir = Path(tempfile.mkdtemp(prefix="mock_clips_"))
        self._jobs: dict[str, VideoJob] = {}

    def estimate_cost(self, duration_s: float, resolution: str) -> float:
        return 0.0

    def submit(self, job: VideoJob) -> str:
        if job.attempt <= _fail_plan().get(job.scene_id, 0):
            raise ProviderError(f"fallo simulado en {job.scene_id} (intento {job.attempt})")
        op = f"mock-{job.scene_id}-{job.attempt}"
        self._jobs[op] = job
        return op

    def poll(self, operation: str) -> PollResult:
        job = self._jobs[operation]
        out = self.workdir / f"{operation}.mp4"
        freq = 220 + (abs(hash(job.scene_id)) % 400)
        cmd = [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "lavfi", "-i", f"testsrc2=size=720x1280:rate=24:duration={job.duration_s}",
            "-f", "lavfi", "-i", f"sine=frequency={freq}:duration={job.duration_s}:sample_rate=48000",
            "-filter:a", "volume=0.05",
            "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-shortest", str(out),
        ]
        subprocess.run(cmd, check=True, timeout=600)
        return PollResult(done=True, video_uri=str(out))

    def download(self, result: PollResult, dest: Path) -> Path:
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(result.video_uri, dest)
        return dest
