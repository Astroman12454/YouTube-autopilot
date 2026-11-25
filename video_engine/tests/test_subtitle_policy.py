"""Current owner policy: embedded captions by default."""
from pathlib import Path
import pytest
import yaml
from video_engine.editor import final_mix
from video_engine.subtitles import placed_caption_lines

def test_default_embeds_captions():
    cfg=yaml.safe_load((Path(__file__).resolve().parents[1]/"config.yaml").read_text())
    assert cfg["output"]["burn_subtitles"] is True

def test_editor_requires_track(tmp_path):
    with pytest.raises(ValueError,match="without an ASS track"):
        final_mix(tmp_path/"missing.mp4",tmp_path/"missing.wav",
                  tmp_path/"subs.ass",tmp_path/"result.mp4",0,.6,-14,burn_subs=True)

def test_caption_clock_respects_actual_placement_and_fit():
    rows=[{"scene_id":"s1","words":[[0,"What"],[.3,"if"],[.6,"you"],[.9,"heard"],[1.2,"something?"]]}]
    placements=[{"scene_id":"s1","start_s":2.0,"end_s":3.5,"duration_s":1.5}]
    lines=placed_caption_lines(rows,placements,5,1.2)
    assert lines[0][0]==2.0
    assert lines[-1][1]<=3.5
    assert all(len(t.split())<=4 for _,_,t in lines)
    assert all(a<b for a,b,_ in lines)
