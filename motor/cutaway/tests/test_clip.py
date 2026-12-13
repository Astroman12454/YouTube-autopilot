from cutaway.engine.clip import main, words_in


def test_clip_refuses_a_preview_without_voice_timings(tmp_path):
    """Demo sin tiempos de voz = Earl sin hablar (Luis, 11-12-2026): el comando se niega antes de renderizar."""
    import json
    p = tmp_path / "props.json"
    p.write_text(json.dumps({"fps": 30, "scenes": [{"id": "d1", "start": 0, "frames": 90, "visual": {"kind": "info"}}]}))
    assert words_in(json.loads(p.read_text()), 0, 90) == 0
    assert main([str(p), "x.wav", str(tmp_path / "o.mp4"), "--frames", "0-90"]) == 2
