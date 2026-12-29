"""El render de Actions solo se lanza tras el chequeo previo local (norma de Luis, 2-12-2026)."""
from pathlib import Path
from cutaway.tests.refdata import render_workflow  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


def test_launch_runs_tests_and_preflight_before_dispatch():
    s = (ROOT / "scripts" / "dev" / "launch_render.sh").read_text(encoding="utf-8")
    i_test, i_sheet, i_pre, i_go = s.index("pytest"), s.index("cutaway.engine.shotsheet"), s.index("cutaway.engine.preflight"), s.index("dispatches")
    assert i_test < i_sheet < i_pre < i_go


def test_preflight_blocks_the_same_things_as_final_qa():
    from cutaway.engine import preflight, motion_qa
    names = [n for _, n, _, _ in motion_qa.TARGETS]
    blocked = [n for n in names if any(b in n for b in preflight.BLOCK)]
    assert "pantalla en movimiento %" not in blocked
    assert set(blocked) == set(names) - {"pantalla en movimiento %"}


def test_final_video_fits_github():
    """Koepcke (3-12-2026): final.mp4 de 108 MB rechazado por GitHub (>100 MB). Tope de bitrate en la mezcla y QA que bloquea."""
    from cutaway.engine import qa, run
    import inspect
    assert "-maxrate" in inspect.getsource(run.mix)
    assert int(run.MAX_VIDEO_RATE.rstrip("M")) * 70 / 8 < qa.MAX_FILE_MB < 100   # 70 s al tope caben
    assert run.FIT_MB < qa.MAX_FILE_MB   # el que se pasa se ajusta antes del control
    root = Path(__file__).resolve().parents[2]; import re as _re
    n = _re.search(r"^MAX_BYTES = (\d+) \* 1000 \* 1000", (root / "publisher" / "cloudinary_upload.py").read_text(encoding="utf-8"), _re.M); assert n and qa.MAX_FILE_MB < int(n.group(1)) < 100   # lo que pasa el control se puede subir


def test_a_long_video_is_fitted_instead_of_rejected(tmp_path):
    """28-12-2026: 107 s a 95 MB, rechazado con el render perfecto. Se vuelve a codificar desde lo dibujado; el sonido y la duración, iguales."""
    import subprocess
    from cutaway.engine import run
    v, d = tmp_path / "v.mp4", tmp_path / "final.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=360x640:r=30:d=4", "-c:v", "libx264", "-crf", "8", "-pix_fmt", "yuv420p", str(v)], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(v), "-f", "lavfi", "-i", "sine=d=4", "-c:v", "copy", "-c:a", "aac", "-shortest", str(d)], check=True)
    before = d.stat().st_size; run.fit(v, d, 4.0, target_mb=before / 1e6 * 0.6)
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type:format=duration", "-of", "csv=p=0", str(d)], capture_output=True, text=True).stdout
    assert d.stat().st_size < before * 0.75 and "video" in r and "audio" in r and 3.9 < float(r.strip().split()[-1]) < 4.2
    assert not list(tmp_path.glob("*.2pass*")) and not list(tmp_path.glob("*.fit.mp4"))


def test_preflight_keeps_safety_margin():
    """Apolo 13 (3-12-2026): el proxy pasó justo (2,04 s, 4,4 %) y el render real suspendió (2,29 s, 4,6 %)."""
    src = (Path(__file__).resolve().parents[1] / "engine" / "preflight.py").read_text(encoding="utf-8")
    assert "MARGIN" in src and "tgt * 0.9" in src


def test_render_workflow_pins_runner():
    """10-12-2026: ubuntu-latest pasó a 26.04 y el render murió instalando ffmpeg (Indianapolis). El render va fijado a 24.04."""
    from pathlib import Path
    wf = render_workflow().read_text(encoding="utf-8")
    assert "runs-on: ubuntu-24.04" in wf and "runs-on: ubuntu-latest" not in wf


def test_mix_resamples_after_loudnorm():
    """10-12-2026: con ffmpeg 6.1 el mezclado se colgaba (loudnorm a 192 kHz + sidechaincompress). Cada loudnorm de entrada va seguido de aresample."""
    import inspect
    from cutaway.engine import run
    src = inspect.getsource(run.mix)
    for lufs in ("VOICE_LUFS", "music_lufs", "SFX_LUFS"):
        seg = src[src.index("{" + lufs + "}"):]
        assert seg.index("aresample=48000") < seg.index("]"), lufs
    assert "apad=whole_dur" in src
