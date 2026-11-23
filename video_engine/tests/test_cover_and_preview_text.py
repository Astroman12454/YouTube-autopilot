"""Portada sin cuadritos de salto de línea y hoja de vista previa con documentos completos."""
import shutil
import subprocess
from pathlib import Path

import pytest

from video_engine.editor import make_cover
from video_engine.preview import preview_frame


def test_document_preview_frame_after_typing_finishes():
    assert preview_frame({"shot_type": "document"}) > 0.72 * 90
    assert preview_frame({"shot_type": "reconstruction_3d"}) == 60


def test_cover_draws_one_line_per_filter_without_newlines(tmp_path, monkeypatch):
    calls = []
    def fake_run(cmd, **kw):
        calls.append(cmd)
        vf = cmd[cmd.index("-vf") + 1]
        texts = [Path(p.split(":")[0]) for p in vf.split("textfile=")[1:]]
        assert len(texts) == 3
        for t in texts:
            assert "\n" not in t.read_text(encoding="utf-8")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(subprocess, "run", fake_run)
    out = make_cover(tmp_path / "v.mp4", "The ransom bill that solved a kidnapping", 1.0, tmp_path / "cover.jpg")
    assert out == tmp_path / "cover.jpg" and calls
    assert not list(tmp_path.glob("cover_l*.txt"))  # temporales borrados


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")
def test_cover_renders_real_frame(tmp_path):
    vid = tmp_path / "v.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=1080x1920:d=1",
                    "-pix_fmt", "yuv420p", str(vid)], check=True)
    assert make_cover(vid, "They escaped Alcatraz, then vanished", 0.2, tmp_path / "c.jpg")
    assert (tmp_path / "c.jpg").stat().st_size > 10_000
