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
    for lufs in ("VOICE_LUFS", "MUSIC_LUFS", "SFX_LUFS"):
        seg = src[src.index("{" + lufs + "}"):]
        assert seg.index("aresample=48000") < seg.index("]"), lufs
    assert "apad=whole_dur" in src
