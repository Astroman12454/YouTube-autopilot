"""ORYNAX captions must be viewer-controlled, never hard-burned into an MP4."""
from pathlib import Path

import pytest
import yaml

from video_engine.editor import final_mix


def test_orynax_default_is_already_clean():
    path=Path(__file__).resolve().parents[1]/"config.yaml"
    cfg=yaml.safe_load(path.read_text(encoding="utf-8"))
    assert cfg["output"]["burn_subtitles"] is False


def test_editor_rejects_burned_subtitles_before_any_ffmpeg_call(tmp_path):
    # Nothing at these paths should be needed: safety check is before IO.
    with pytest.raises(ValueError, match="burned subtitles are forbidden"):
        final_mix(tmp_path/"missing.mp4",tmp_path/"missing.wav",
                  tmp_path/"subs.ass",tmp_path/"result.mp4",
                  0, .6, -14, burn_subs=True)


def test_generator_has_fail_closed_preproduction_and_clean_output_call():
    source=(Path(__file__).resolve().parents[1]/"generator.py").read_text(encoding="utf-8")
    assert 'cfg.get("output", {}).get("burn_subtitles") is not False' in source
    assert 'burn_subs=False' in source
    assert '"delivery": "platform_closed_captions"' in source
    assert "write_ass(" not in source
    assert '"video_overlay": "forbidden"' in source
