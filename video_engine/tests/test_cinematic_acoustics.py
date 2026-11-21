"""Control de acústica 2D: sonido espacial sin anticipos ni transiciones inventadas."""
import wave

import numpy as np

from video_engine import sfx
from video_engine.sound_design import (
    SR, ACOUSTIC_SPACES, _spatial_event, acoustic_space, render_scene,
)


def test_acoustic_material_maps_to_the_existing_set():
    assert acoustic_space({"setting": "gallery_interior"}) == "hall"
    assert acoustic_space({"setting": "service_corridor"}) == "corridor"
    assert acoustic_space({"setting": "period_room"}) == "wood"
    assert acoustic_space({"setting": "lib:prison_cell"}) == "stone"
    assert acoustic_space({"setting": "lib:street_night"}) == "dry"
    assert acoustic_space({"acoustic_space": "dry", "setting": "period_room"}) == "dry"


def test_room_reflections_do_not_arrive_before_event_or_obscure_transient():
    impulse = np.zeros(400)
    impulse[0] = 1
    n = round(.35 * SR)
    l, r = _spatial_event(impulse, None, .2, "hall", n)
    assert len(l) == n == len(r)
    assert l[0] == r[0] == .2
    delay = round(ACOUSTIC_SPACES["hall"][0][0] * SR)
    assert np.max(np.abs(l[1:delay])) == 0
    assert np.max(np.abs(r[1:delay])) == 0
    assert abs(l[delay]) > 0
    assert abs(r[delay]) > 0
    assert max(np.max(np.abs(l)), np.max(np.abs(r))) <= .2


def test_outdoor_impulse_stays_dry():
    impulse = np.zeros(400)
    impulse[0] = 1
    l, r = _spatial_event(impulse, None, .1, "dry", 20000)
    assert np.count_nonzero(l) == np.count_nonzero(r) == 1


def test_stereo_location_survives_room_reflections():
    impulse = np.zeros(200)
    impulse[0] = 1
    pan = np.full(200, .85)
    l, r = _spatial_event(impulse, pan, .2, "room", 16000)
    assert abs(r[0]) > 4 * abs(l[0])
    assert np.max(np.abs(r)) > np.max(np.abs(l))


def test_event_onset_remains_at_exact_sample_after_room_effects():
    start = .33
    l, r = render_scene({"setting": "gallery_interior", "sfx": [
        {"sound": "lid_latch", "at": start, "gain_db": -8}]}, 1)
    start_sample = round(start * SR)
    assert np.max(np.abs(l[:start_sample])) == 0
    assert np.max(np.abs(r[:start_sample])) == 0
    assert np.max(np.abs(l[start_sample:start_sample + 1200])) > 0.001


def _wav(path):
    with wave.open(str(path), "rb") as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
        return data.reshape((-1, w.getnchannels())).copy()


def test_cut_without_requested_whoosh_remains_quiet(tmp_path):
    scenes = [
        ({"shot_type": "title_card", "sfx": []}, 0, 1),
        ({"shot_type": "title_card", "sfx": []}, 1, 1),
    ]
    output = _wav(sfx.build_sfx_track(scenes, 2, tmp_path / "dry.wav"))
    # Comparar con el mismo gancho inicial, sin cortes. El golpe introductorio
    # dura 1,6 s, por lo que exigir silencio a los 0,75 s era incorrecto.
    baseline = _wav(sfx.build_sfx_track(
        [({"shot_type": "title_card", "sfx": []}, 0, 2)],
        2, tmp_path / "baseline.wav"))
    assert np.array_equal(output, baseline)


def test_explicit_transition_adds_the_effect(tmp_path):
    scenes = [
        ({"shot_type": "title_card", "sfx": []}, 0, 1),
        ({"shot_type": "title_card", "sfx": [], "audio_transition": "whoosh"}, 1, 1),
    ]
    output = _wav(sfx.build_sfx_track(scenes, 2, tmp_path / "whoosh.wav"))
    assert np.max(np.abs(output[int(.75 * SR):int(1.1 * SR)])) > 0


def test_scene_acoustic_spatialization_stays_within_scene_duration():
    l, r = render_scene({"setting": "gallery_interior", "sfx": [
        {"sound": "lid_latch", "at": .92, "gain_db": -8}]}, 1)
    assert len(l) == len(r) == SR
    assert np.all(np.isfinite(l)) and np.all(np.isfinite(r))
