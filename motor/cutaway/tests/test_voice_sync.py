import numpy as np
from cutaway.engine import lips, pauses, run, timeline


def test_voice_level_matches_actual_audio_and_caption_frames(tmp_path):
    sr = 24000
    tone = np.sin(np.arange(sr // 2) * 2 * np.pi * 230 / sr)
    path = tmp_path / "voice.wav"
    pauses.write(path, np.concatenate([tone * 0.2, tone * 0, tone * 0.8]), sr)
    ep = {"format": "humor", "scenes": [{"id": "a", "narration": "You ran.", "visual": {}}]}
    tl = timeline.build(ep, [(0, .5, "You"), (1, 1.5, "ran")])
    v = lips.envelope(path, 30, tl["total_frames"], tl["lead_s"])
    assert len(v) == tl["total_frames"] and max(v) <= 1
    assert 0 < v[8] < v[37] and v[0] == v[24] == v[52] == 0
    assert tl["scenes"][0]["words"][0]["s"] == 2
    ep["scenes"][0]["pause_before"] = 0.6
    assert timeline.build(ep, [(0, .5, "You"), (1, 1.5, "ran")])["lead_s"] == 0.6


def test_voice_delivery_respects_overrides_and_genre():
    ep = {"format": "humor", "exp": {"format": "spiral"}}
    assert "consequence" in run.delivery(ep)
    ep["exp"]["format"] = "pov_paranoia"
    assert "clues" in run.delivery(ep)
    ep["voice"] = {"style": "calma"}
    assert run.delivery(ep) == "calma"
