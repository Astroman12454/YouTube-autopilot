import copy
import json
import os
from pathlib import Path

import pytest

from video_engine.budget import Budget, BudgetExceeded
from video_engine.config import ENGINE_DIR, load_config
from video_engine.planner import build_plan
from video_engine.providers import get_provider
from video_engine.state import RunState
from video_engine.validate import StoryboardError, validate_storyboard

EXAMPLE = ENGINE_DIR / "schema" / "examples" / "storyboard.example.json"


@pytest.fixture
def sb():
    return json.loads(EXAMPLE.read_text(encoding="utf-8"))


def test_example_is_valid(sb):
    assert validate_storyboard(sb) == []


def test_rejects_bad_duration_sum(sb):
    bad = copy.deepcopy(sb)
    bad["scenes"][0]["duration_s"] = 15
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_rejects_music_without_license(sb):
    bad = copy.deepcopy(sb)
    bad["audio"]["music"] = {"enabled": True, "track_id": "x", "license_ref": None}
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_rejects_segment_for_unknown_scene(sb):
    bad = copy.deepcopy(sb)
    bad["narration"]["segments"].append({"scene_id": "zzz", "text": "hola"})
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_veo_plan_snaps_and_estimates(sb, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-not-used")
    cfg = load_config()
    sb["scenes"][0]["duration_s"] = 7
    plan = build_plan(sb, get_provider("veo-3.1-lite", cfg), cfg)
    assert plan.scenes[0].duration_s == 8
    assert plan.est_video_usd == pytest.approx(40 * 0.05)
    assert plan.est_total_with_retries_usd > plan.est_total_usd
    assert any("ajustada" in w for w in plan.warnings)


def test_plan_respects_lowest_limit(sb, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-not-used")
    cfg = load_config()
    plan = build_plan(sb, get_provider("veo-3.1-lite", cfg), cfg, max_budget_override=1.0)
    assert plan.limit_usd == 1.0
    assert not plan.within_budget


def test_budget_blocks_overspend():
    b = Budget(1.0)
    b.reserve(0.6, "a")
    with pytest.raises(BudgetExceeded):
        b.reserve(0.5, "b")


def test_state_persists(tmp_path):
    st = RunState(tmp_path)
    st.update_scene("s01", status="passed", clip="x.mp4")
    st.add_spend("s01", 0.4)
    again = RunState(tmp_path)
    assert again.scene("s01")["status"] == "passed"
    assert again.spent == 0.4


@pytest.mark.slow
def test_mock_run_regenerates_only_failed_scene(tmp_path, monkeypatch):
    from video_engine.generator import run

    monkeypatch.setenv("MOCK_FAIL_SCENES", "s03:1")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    m = run(str(EXAMPLE), "mock", str(tmp_path), None, use_whisper=False, allow_voice_fallback=True, plan_only=False)
    attempts = {s["scene_id"]: s["attempts"] for s in m["scenes"]}
    assert m["status"] == "succeeded"
    assert attempts["s03"] == 2
    assert all(v == 1 for k, v in attempts.items() if k != "s03")
    assert m["video"]["width"] == 1080 and m["video"]["height"] == 1920
    assert m["ready_for_publish"] is False  # mock nunca es publicable
    assert Path(m["video"]["path"]).exists()


def test_align_handles_extra_recognized_words():
    from video_engine.subtitles import align

    script = "El aire no se siente húmedo".split()
    rec = [(0.0, 0.2, "El"), (0.2, 0.4, "aire"), (0.4, 0.5, "eh"), (0.5, 0.6, "no"),
           (0.6, 0.7, "se"), (0.7, 0.9, "siente"), (0.9, 1.2, "humedo")]
    out = align(script, rec)
    assert [w for _, _, w in out] == script
    assert out[0][0] == 0.0 and out[2][0] == 0.5
    assert all(out[i][0] <= out[i + 1][0] for i in range(len(out) - 1))


def test_extra_speech_detects_read_instructions():
    from video_engine.subtitles import extra_speech

    script = "Antes de verlo el bosque ya anuncia su presencia".split()
    rec = [(0, 0, w) for w in ("Narrador de documental de naturaleza en español " + " ".join(script)).split()]
    out = extra_speech(script, rec)
    assert out["leading_words"] == 7
    clean = extra_speech(script, [(0, 0, w) for w in script])
    assert clean["leading_words"] == 0 and clean["trailing_words"] == 0


def test_place_segments_never_overlaps():
    from video_engine.narration import MIN_GAP_S, place_segments

    starts, warnings, overflow = place_segments([7.9, 7.0, 3.0], [0.25, 8.25, 16.25], 24.0)
    assert starts[1] >= 0.25 + 7.9 + MIN_GAP_S - 1e-9
    assert any("retrasado" in w for w in warnings)
    assert not overflow
    _, _, overflow2 = place_segments([10.0, 10.0], [0.0, 12.0], 20.0)
    assert overflow2


def test_v110_fields(sb):
    sb = copy.deepcopy(sb)
    sb["schema_version"] = "1.1.0"
    sb["scenes"][0]["generation_duration_s"] = 8
    sb["scenes"][0]["timeline_duration_s"] = 6
    sb["target_duration_s"] = 38
    sb["narration"]["segments"][0]["start_s"] = 0.3
    assert validate_storyboard(sb) == []
    bad = copy.deepcopy(sb)
    bad["scenes"][0]["timeline_duration_s"] = 9
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)
    bad2 = copy.deepcopy(sb)
    bad2["narration"]["segments"][1]["start_s"] = 0.1
    with pytest.raises(StoryboardError):
        validate_storyboard(bad2)


def test_v110_plan_uses_timeline(sb, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-not-used")
    cfg = load_config()
    sb["scenes"][0]["timeline_duration_s"] = 6
    plan = build_plan(sb, get_provider("veo-3.1-lite", cfg), cfg)
    assert plan.scenes[0].duration_s == 8 and plan.scenes[0].timeline_s == 6


def test_fit_tempo_resolves_small_overflow():
    from video_engine.narration import fit_tempo

    durs, wanted = [7.88, 9.24, 7.52, 8.0, 6.76, 8.64], [0.25, 8.25, 16.25, 24.25, 32.25, 40.25]
    f = fit_tempo(durs, wanted, 48.0)
    assert 1.0 < f <= 1.10
    assert fit_tempo([5, 5], [0.25, 8.25], 16) == 1.0


def test_segment_bounds_no_overlap():
    from video_engine.narration import segment_bounds

    timed = [(i * 0.5, i * 0.5 + 0.4, f"w{i}") for i in range(10)]
    b = segment_bounds([4, 3, 3], timed, 5.0)
    assert len(b) == 3
    assert all(b[k][1] <= b[k + 1][0] + 1e-9 for k in range(2))
    assert b[0][0] == 0.0 and b[-1][1] <= 5.0


def test_queue_skips_invalid_and_other_languages(tmp_path, monkeypatch):
    from video_engine import production_queue as q

    monkeypatch.setattr(q, "_render_info", lambda eid: {"attempts": 0})
    path, eid, notes = q.pick("en", None)
    assert path is None or json.loads(path.read_text())["language"].startswith("en")


def test_preflight_fallbacks():
    from video_engine.scene_catalog import preflight
    sb = {"cast": [{"cast_id": "a"}], "scenes": [
        {"scene_id": "s1", "staging": {"setting": "courthouse_1935", "props": ["gavel", "ladder"],
                                       "figures": [{"cast_id": "a"}, {"cast_id": "zz"}]}},
        {"scene_id": "s2", "shot_type": "map", "board": {"title": "Route"}},
        {"scene_id": "s3", "staging": {"setting": "insert", "props": ["unicorn"]}},
        {"scene_id": "s4", "staging": {"setting": "gas_station_1934"}},
    ]}
    out, notes, warns = preflight(sb)
    s1, s2, s3, s4 = out["scenes"]
    assert s1["staging"]["setting"] == "courtroom"
    assert s1["staging"]["props"] == ["ladder"] and len(s1["staging"]["figures"]) == 1
    # un plano informativo sin datos ya no se convierte en tarjeta negra: pasa a reconstrucción y bloquea la publicación
    assert s2["shot_type"] == "reconstruction_3d" and "board" not in s2
    assert any(w.startswith("BLOCKING s2") for w in warns)
    assert s3["staging"]["props"] == [] and any("s3" in w for w in warns)
    assert s4["staging"]["setting"] == "gas_station_1934"
    assert sb["scenes"][0]["staging"]["setting"] == "courthouse_1935"  # no muta el original


def test_music_catalog_and_mood():
    from video_engine.music import MOODS, STYLES, pick_mood
    assert len(MOODS) >= 10 and all(m in STYLES for m in MOODS)
    assert pick_mood({"case": {"title": "The bank robbery", "event_date": "1985"}, "narration": {"full_text": "the vault was robbed"}}) == "heist"
    assert pick_mood({"style": {"music": "courtroom"}}) == "courtroom"


def test_director_catalog_matches_composer():
    import re
    from pathlib import Path
    from video_engine import scene_director as sd
    src = (Path(__file__).resolve().parents[1] / "render3d" / "src" / "Composer.tsx").read_text()

    def keys(block):
        body = src.split(f"const {block}: Record<string")[1].split("\n};")[0]
        return set(re.findall(r"^  ([a-z_]+): \(", body, re.M))
    assert set(sd.FLOOR_TYPES) == keys("FLOOR")
    assert set(sd.TOP_TYPES) == keys("TOP")
    assert set(sd.WALL_TYPES) == keys("WALL")


def test_director_sanitizes_and_falls_back(monkeypatch):
    import json
    from video_engine import scene_director as sd
    sb = {"case": {"title": "T"}, "cast": [{"cast_id": "a"}],
          "narration": {"segments": [{"scene_id": "s1", "text": "He waited in the diner."}]},
          "scenes": [{"scene_id": "s1", "staging": {"setting": "shop_day"}},
                     {"scene_id": "s2", "staging": {"setting": "street_night"}},
                     {"scene_id": "s3", "shot_type": "title_card", "board": {"text": "x"}}]}
    reply = {"scenes": [
        {"scene_id": "s1", "camera": "close_up", "spec": {"kind": "interior", "time": "day",
         "wall": {"style": "tiles", "color": "#d9d2bf"}, "light": {"type": "window", "x": 2},
         "items": [{"type": "counter", "layer": "mid", "x": 0.7}, {"type": "unicorn", "layer": "mid", "x": 0.1},
                   {"type": "clock", "layer": "wall", "x": 0.5, "y": 9}, {"type": "phone", "layer": "back", "x": 0.7}]},
         "figures": [{"cast_id": "a", "x": 9, "z": 0, "pose": "sit"}, {"cast_id": "ghost", "x": 0}]},
        {"scene_id": "s2", "spec": {"kind": "exterior", "items": []}}]}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setattr(sd, "_call", lambda m, p, k: json.dumps(reply))
    out, notes = sd.direct(sb, models=["fake-flash"])
    s1, s2 = out["scenes"][0]["staging"], out["scenes"][1]["staging"]
    assert s1["setting"] == "generated" and s1["base_setting"] == "shop_day" and s1["camera"] == "close_up"
    types = [i["type"] for i in s1["spec"]["items"]]
    assert "unicorn" not in types and s1["spec"]["light"]["x"] == 1
    assert next(i for i in s1["spec"]["items"] if i["type"] == "clock")["y"] == 1
    assert next(i for i in s1["spec"]["items"] if i["type"] == "phone")["layer"] == "mid"
    assert s1["figures"] == [{"cast_id": "a", "start": [1.6, 0.0], "pose": "sit"}]
    assert s2["setting"] == "street_night"  # escena vacía → se queda con el escenario base
    assert any("1/2" in n for n in notes)


def test_director_without_key(monkeypatch):
    from video_engine import scene_director as sd
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    sb = {"scenes": [{"scene_id": "s1", "staging": {"setting": "shop_day"}}]}
    out, notes = sd.direct(sb)
    assert out["scenes"][0]["staging"]["setting"] == "shop_day" and notes


def test_image_scenes_budget(monkeypatch, tmp_path):
    from video_engine import image_scenes as im
    sb = {"case": {"title": "T"}, "cast": [], "narration": {"segments": [{"scene_id": "s1", "text": "a"}, {"scene_id": "s2", "text": "b"}]},
          "scenes": [{"scene_id": "s1", "visual_prompt": "cell"}, {"scene_id": "s2", "visual_prompt": "roof"},
                     {"scene_id": "s3", "shot_type": "title_card"}]}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    calls = []
    monkeypatch.setattr(im, "_call", lambda m, k, p, ref: calls.append(ref) or b"PNG")
    imgs, info = im.generate(sb, tmp_path, 0)            # sin presupuesto → nada
    assert imgs == {} and not calls
    imgs, info = im.generate(sb, tmp_path, 0.1)          # alcanza para 1 imagen
    assert list(imgs) == ["s1"] and info["spent_usd"] == 0.07
    calls.clear()
    imgs, info = im.generate(sb, tmp_path, 1)
    assert list(imgs) == ["s1", "s2"] and calls == [None, b"PNG"]   # la 1.ª imagen es referencia de estilo


def test_image_scenes_cloudflare_first(monkeypatch, tmp_path):
    from video_engine import image_scenes as im
    sb = {"case": {}, "cast": [], "narration": {"segments": []},
          "scenes": [{"scene_id": "s1"}, {"scene_id": "s2"}, {"scene_id": "s3", "shot_type": "document"}]}
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "a")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "t")
    refs = []
    monkeypatch.setattr(im, "_call_cf", lambda a, t, p, ref: refs.append(ref) or b"IMG")
    monkeypatch.setattr(im, "_call", lambda *a: (_ for _ in ()).throw(AssertionError("no debe usar Gemini")))
    imgs, info = im.generate(sb, tmp_path, 0)
    assert list(imgs) == ["s1", "s2"] and info["provider"] == "cloudflare" and info["spent_usd"] == 0.0
    assert refs == [None, None]   # sin referencia: arrastraba el contenido de la escena anterior


def test_director_brief_density_and_mood_light(monkeypatch):
    """Spec visual ORYNAX v1.0: ficha por escena, densidad con tope, luz por tónica, objetos prohibidos y ritmo."""
    import json
    from video_engine import scene_director as sd
    sb = {"case": {"title": "T", "event_date": "1931"}, "style": {"music": "noir"}, "cast": [],
          "narration": {"segments": []},
          "scenes": [{"scene_id": f"s{i}", "staging": {"setting": "interior_night"}} for i in range(1, 4)]}
    many = [{"type": "papers", "layer": "mid", "x": 0.5}] * 3 + [{"type": "desk", "layer": "mid", "x": 0.3}] + \
           [{"type": "plant", "layer": "back", "x": 0.8}] + [{"type": "cabinet", "layer": "back", "x": 0.2}] * 10
    reply = {"episode": {"palette_bias": "#3a2c1e", "recurring_props": ["ledger"], "continuity_anchors": ["warm lamp"]},
             "scenes": [
        {"scene_id": "s1", "brief": {"era": "1931", "density": "high", "forbidden_props": ["plant"],
                                     "historical_cues": ["candlestick phone", "fedora", "typewriter", "x", "y", "z", "w"]},
         "spec": {"kind": "interior", "items": many, "light": {"type": "blinds", "x": 0.2, "color": "#ffd9a0"}}},
        {"scene_id": "s2", "spec": {"kind": "interior", "density": "high", "items": many}},
        {"scene_id": "s3", "spec": {"kind": "interior", "density": "low", "items": many,
                                    "light": {"type": "spot", "shadow": "soft", "haze": True, "color": "bad"}}}]}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setattr(sd, "_call", lambda m, p, k: json.dumps(reply))
    out, notes = sd.direct(sb, models=["fake-flash"])
    st = [s["staging"] for s in out["scenes"]]
    s1, s2, s3 = (x["spec"] for x in st)
    assert st[0]["brief"]["era"] == "1931" and len(st[0]["brief"]["historical_cues"]) == 6
    assert s1["density"] == "high" and "plant" not in [i["type"] for i in s1["items"]]
    assert s1["light"] == {"type": "blinds", "x": 0.2, "color": "#ffd9a0", "shadow": "hard", "haze": True}  # completa con noir
    assert s1["tint"] == sd.MOOD_LIGHT["noir"]["tint"]
    assert s2["density"] == "medium" and len(s2["items"]) <= sd.DENSITY_ITEMS["medium"] + 3   # ritmo: no dos densas seguidas
    assert s3["density"] == "low" and s3["light"]["shadow"] == "soft" and s3["light"]["haze"] is True and "color" in s3["light"]
    assert s3["light"]["color"] == sd.MOOD_LIGHT["noir"]["color"]          # color no válido → el de la tónica
    assert out["style"]["episode_anchors"]["palette_bias"] == "#3a2c1e"
    assert any("tónica noir" in n for n in notes) and any("ritmo" in n for n in notes)
    assert "noir" in sd.build_prompt(sb) and "{mood" not in sd.build_prompt(sb)


def test_composer_draws_every_director_light():
    from pathlib import Path
    from video_engine import scene_director as sd
    src = (Path(__file__).resolve().parents[1] / "render3d" / "src" / "Composer.tsx").read_text()
    for light in ("blinds", "spot", "overhead", "window", "police", "neon", "tv", "moon"):
        assert f'"{light}"' in src, light
    for part in ("ShadowFalloff", "Haze", "DepthVeil", "Tint"):
        assert f"<{part} " in src
    assert set(sd.MOOD_LIGHT) >= {"dread", "pursuit", "mystery", "noir", "dark_trap", "heist", "courtroom", "cold_case", "psycho", "conspiracy"}


def test_image_prompt_uses_director_brief():
    from video_engine.image_scenes import scene_prompt
    sb = {"case": {"title": "T"}, "cast": [], "style": {"episode_anchors": {"continuity_anchors": ["green banker's lamp"]}}}
    sc = {"visual_prompt": "office", "staging": {"brief": {"era": "1931", "location_type": "federal office",
          "historical_cues": ["candlestick phone"], "forbidden_props": ["computer"], "density": "low", "lighting_setup": "single lamp"}}}
    p = scene_prompt(sb, sc, "He waited.")
    assert "federal office (1931)" in p and "candlestick phone" in p and "Do not show: computer" in p
    assert "green banker's lamp" in p and "Sparse" in p and "single lamp" in p


def test_director_keeps_scenes_readable():
    from video_engine import scene_director as sd
    spec = sd.sanitize_spec({"kind": "interior", "wall": {"style": "plain", "color": "#0a0a0a"},
                             "light": {"type": "spot", "x": 0.05, "shadow": "hard"},
                             "items": [{"type": "desk", "layer": "mid", "x": 0.5}, {"type": "cash", "layer": "mid", "x": 0.5}]}, "noir")
    assert sd._lum(spec["wall"]["color"]) >= 0.12
    assert spec["light"]["x"] == 0.3 and spec["light"]["shadow"] == "soft"


def test_visual_kits_era_category_and_meaning(monkeypatch):
    """Spec visual §12, §15–17, §19.10: kit de época, tipo de caso, protección del sentido, sustituciones y QA."""
    import json
    from video_engine import scene_director as sd, visual_kits as vk
    sb = {"case": {"title": "The Alcatraz escape", "event_date": "1962-06-11"}, "style": {"music": "mystery"}, "cast": [],
          "narration": {"full_text": "Three inmates escaped from the prison on a raft.", "segments": []},
          "scenes": [{"scene_id": f"s{i}", "staging": {"setting": "prison_corridor"}} for i in range(1, 6)]}
    assert vk.case_category(sb) == "prison_escape" and vk.era_of(sb)[0] == "1960s-70s"
    p = sd.build_prompt(sb)
    assert "ERA KIT (1960s-70s)" in p and "CASE CATEGORY (prison_escape)" in p and "sailboat" in p
    base = [{"type": "bed", "layer": "mid", "x": 0.2}, {"type": "bookshelf", "layer": "back", "x": 0.8},
            {"type": "cabinet", "layer": "back", "x": 0.4}, {"type": "crate", "layer": "mid", "x": 0.6},
            {"type": "barrel", "layer": "back", "x": 0.7}]
    reply = {"scenes": [
        {"scene_id": "s1", "brief": {"key_props": ["stitched raincoat raft", "vent grate"]},
         "spec": {"kind": "interior", "items": base + [{"type": "computer_crt", "layer": "mid", "x": 0.5},
                                                       {"type": "hovercraft", "layer": "mid", "x": 0.5}]}},
        {"scene_id": "s2", "brief": {"key_props": ["ventilation grille"]}, "spec": {"kind": "interior", "items": base}},
        {"scene_id": "s3", "spec": {"kind": "interior", "items": base}},
        {"scene_id": "s4", "spec": {"kind": "interior", "items": base}},
        {"scene_id": "s5", "spec": {"kind": "exterior", "backdrop": "water",
                                    "items": [{"type": "boat", "layer": "mid", "x": 0.5}, {"type": "rock", "layer": "back", "x": 0.2}]}}]}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setattr(sd, "_call", lambda m, p, k: json.dumps(reply))
    out, notes = sd.direct(sb, models=["fake-flash"])
    rep = out["director_report"]
    s1 = [i["type"] for i in out["scenes"][0]["staging"]["spec"]["items"]]
    assert "raft" in s1 and "computer_crt" not in s1                       # objeto clave añadido, anacronismo quitado
    assert any(f.get("removed") == "computer_crt" for f in rep["fallbacks"])
    assert any(f["missing"] == "hovercraft" for f in rep["fallbacks"])
    assert any(f["missing"] == "ventilation grille" and f["severity"] == "high" for f in rep["fallbacks"])
    assert any("⚠ s2" in n for n in notes)
    assert any(q["check"] == "generic_filler" for q in rep["qa"])         # la misma estantería en todas las escenas
    assert sum("bookshelf" in [i["type"] for i in s["staging"]["spec"]["items"]] for s in out["scenes"]) == 1
    assert any(q["check"] == "repeated_template" for q in rep["qa"])
    s5 = [i["type"] for i in out["scenes"][4]["staging"]["spec"]["items"]]
    assert "raft" in s5 and "boat" not in s5                                # §15.2: balsa, no velero


def test_prop_synonyms_map_to_catalog():
    from video_engine import scene_director as sd, visual_kits as vk
    cat = set(sd.FLOOR_TYPES) | set(sd.TOP_TYPES) | set(sd.WALL_TYPES)
    assert {v for v in vk.PROP_SYNONYMS.values()} <= cat
    assert {i for p in vk.CATEGORY_PACKS.values() for i in p["items"]} <= cat
    assert {b for k in vk.ERA_KITS for b in k[4]} <= cat
    assert vk.to_block("a 1929 police car", cat) == "car_police" and vk.to_block("ransom note", cat) == "ransom_note"


def test_title_card_never_flat_range():
    """Tarjeta con title/lines y sin text tumbaba el render (inputRange [6,6]); ahora usa el título y el rango nunca es plano."""
    from pathlib import Path
    src = (Path(__file__).resolve().parents[1] / "render3d" / "src" / "Board2D.tsx").read_text()
    assert 'props.text ?? props.title ?? ""' in src
    card = src.split('if (props.shot_type === "title_card")')[1].split("const items =")[0]
    assert "#000" not in card.split("return")[1].split("\n")[1]      # ya no es un fondo negro
    assert "|</span>" not in card                                      # sin cursor parpadeante (se leía "CASE FILE 08|")


def test_cloudflare_no_reference_and_compact_retry(monkeypatch, tmp_path):
    """Sin imagen de referencia (arrastraba contenido) y, si el prompt completo da HTTP 400, reintento compacto."""
    import io
    import urllib.error
    from video_engine import image_scenes as im
    sb = {"case": {"title": "Tax Records Brought Down Al Capone"}, "cast": [],
          "narration": {"segments": [{"scene_id": "s1", "text": "Chicago gangster Al Capone seemed untouchable."},
                                     {"scene_id": "s2", "text": "b"}]},
          "scenes": [{"scene_id": "s1", "visual_prompt": "x" * 3000}, {"scene_id": "s2", "visual_prompt": "office"}]}
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "a")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "t")
    calls = []

    def fake(a, t, prompt, ref):
        calls.append((prompt, ref))
        assert ref is None and len(prompt) <= im.CF_MAX_PROMPT
        if len(calls) == 1:
            raise urllib.error.HTTPError("u", 400, "bad", {}, io.BytesIO(b'{"errors":[{"message":"flagged"}]}'))
        return b"IMG"
    monkeypatch.setattr(im, "_call_cf", fake)
    imgs, info = im.generate(sb, tmp_path, 0)
    assert list(imgs) == ["s1", "s2"]
    assert "Capone" not in calls[1][0] and "gangster" not in calls[1][0]      # el reintento no lleva nombres
    assert any("HTTP 400" in n and "flagged" in n for n in info["notes"])
    assert any("compacto" in n for n in info["notes"])


def test_image_prompt_has_no_case_title():
    """El título del caso aparecía escrito en las ilustraciones: no se manda al modelo."""
    from video_engine.image_scenes import scene_prompt, compact_prompt, NO_TEXT
    sb = {"case": {"title": "Tax Records Brought Down Al Capone", "jurisdiction": "Chicago", "event_date": "1931"}, "cast": []}
    sc = {"visual_prompt": "courthouse"}
    p = scene_prompt(sb, sc, "x")
    assert "Tax Records" not in p and "Chicago, 1931" in p and NO_TEXT in p and NO_TEXT in compact_prompt(sb, sc)


# ---------------------------------------------------------------- puerta visual (auditoría ORYNAX 19/11/2026)
def _sb_min(**over):
    sb = {"case": {"title": "Gardner Museum Heist"}, "style": {"render_style": "illustrated_2d", "hook_text": "13 masterpieces, *never found*"},
          "claims": [{"claim_id": "c1", "text": "The intruders tied up security guards in the museum basement."}],
          "narration": {"full_text": "The intruders tied up security guards in the museum basement.",
                        "segments": [{"scene_id": "s1", "text": "The intruders tied up security guards in the museum basement."}]},
          "scenes": [{"scene_id": "s1", "shot_type": "reconstruction_3d", "staging": {"setting": "museum_gallery_night"}},
                     {"scene_id": "s2", "shot_type": "reconstruction_3d", "staging": {"setting": "security_desk_night"}},
                     {"scene_id": "s3", "shot_type": "evidence_board", "board": {"title": "EVIDENCE", "items": [{"type": "note", "text": "13 artworks"}]}},
                     {"scene_id": "s4", "shot_type": "title_card", "board": {"text": "Case unsolved"}}]}
    sb.update(over)
    return sb


def test_visual_lint_passes_clean_storyboard():
    from video_engine.visual_gate import blocking, lint_storyboard
    assert blocking(lint_storyboard(_sb_min())) == []


def test_visual_lint_blocks_audit_defects():
    """Los defectos exactos del informe: texto cortado, tarjeta negra inicial, estilo IA realista, boards vacíos."""
    from video_engine.visual_gate import blocking, lint_storyboard
    sb = _sb_min()
    sb["scenes"][2]["board"]["items"][0]["text"] = "The intruders tied up securi"
    sb["scenes"].insert(0, {"scene_id": "s0", "shot_type": "title_card", "board": {"text": "CASE FILE 01"}})
    sb["scenes"].append({"scene_id": "s9", "shot_type": "timeline", "board": {"title": "x"}})
    sb["style"]["render_style"] = "watercolor_9000"   # estilo sin renderizador: sigue bloqueando (ai_illustrated ya no)
    codes = {f["code"] for f in blocking(lint_storyboard(sb))}
    assert {"V01", "V04", "V08", "V09", "V11"} <= codes


def test_truncation_heuristic_keeps_real_words():
    from video_engine.visual_gate import truncated_token
    vocab = {"frames", "sentenced", "fraud", "joined", "october", "security"}
    assert truncated_token("Empty gold frame", vocab) is None          # plural en el vocabulario
    assert truncated_token("SENTENCE", vocab) is None                  # sentence → sentenced
    assert truncated_token("NOV. 27, 1934", vocab) is None             # termina en cifra
    assert truncated_token("A MASSIVE FRAU", vocab) == "FRAU"
    assert truncated_token("The FBI joi", vocab) == "joi"
    assert truncated_token("SENTENCE: Octob", vocab) == "Octob"


def test_frame_qa_flags_black_video_and_passes_drawn_video(tmp_path):
    import shutil
    import subprocess
    import pytest
    if not shutil.which("ffmpeg"):
        pytest.skip("sin ffmpeg")
    from video_engine.visual_gate import frame_qa
    black = tmp_path / "black.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=108x192:d=3", "-pix_fmt", "yuv420p", str(black)], check=True)
    q = frame_qa(black, {"s1": 0.0})
    assert not q["passed"] and {b["code"] for b in q["blocking"]} >= {"F01", "F02", "F03"}
    drawn = tmp_path / "drawn.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=108x192:d=3", "-pix_fmt", "yuv420p", str(drawn)], check=True)
    assert frame_qa(drawn, {"s1": 0.0})["passed"]


def test_director_respects_locked_specs(monkeypatch):
    from video_engine import scene_director as sd
    sb = {"case": {"title": "x"}, "cast": [], "narration": {"segments": []},
          "scenes": [{"scene_id": "s1", "shot_type": "reconstruction_3d", "staging": {"setting": "generated", "spec_locked": True,
                                                                                     "spec": {"kind": "interior", "items": [{"type": "raincoat_raft"}]}}}]}
    out, notes = sd.direct(sb)
    assert out["scenes"][0]["staging"]["spec"]["items"][0]["type"] == "raincoat_raft"   # sin llamada al modelo


def test_v2_backlog_storyboards_pass_gate():
    import json
    from pathlib import Path
    from video_engine.validate import validate_storyboard
    from video_engine.visual_gate import blocking, lint_storyboard
    root = Path(__file__).resolve().parents[2] / "storyboards"
    eps = ["2026-11-18-gardner-museum-1990-01-en", "2026-11-19-duquesne-spy-ring-1941-01-en", "2026-11-19-baby-face-nelson-1934-01-en",
           "2026-11-19-john-dillinger-1934-01-en", "2026-11-19-enron-2001-01-en", "2026-11-18-lindbergh-ransom-1932-02-en",
           "2026-11-19-al-capone-1931-01-en", "2026-11-19-alcatraz-escape-1962-03-en", "2026-11-18-jarabo-drycleaner-04-en"]
    for ep in eps:
        sb = json.loads((root / f"{ep}.json").read_text())
        validate_storyboard(sb)
        assert blocking(lint_storyboard(sb)) == [], ep
        assert sb["style"]["render_style"] == "illustrated_2d"


def test_director_keeps_inserts_and_prop_scenes():
    from video_engine.scene_director import keeps_own_set
    assert keeps_own_set({"staging": {"setting": "insert", "props": ["folded_suit"]}})
    assert keeps_own_set({"staging": {"setting": "nursery_exterior_1932", "props": ["ladder"]}})
    assert keeps_own_set({"staging": {"setting": "generated", "spec_locked": True}})
    assert not keeps_own_set({"staging": {"setting": "street_night", "props": []}})


def test_animation_catalog_matches_living():
    import re
    from pathlib import Path
    from video_engine import animation_director as ad
    src = (Path(__file__).resolve().parents[1] / "render3d" / "src" / "Living.tsx").read_text()

    def keys(block):
        body = src.split(f"const {block}: Record<string")[1].split("\n};")[0]
        return set(re.findall(r"^  ([a-z_]+): \(", body, re.M))
    more = (Path(__file__).resolve().parents[1] / "render3d" / "src" / "ActorMore.tsx").read_text().split("export const ACTOR_MORE")[1]
    world = keys("WORLD") | (set(re.findall(r"^  ([a-z_]+): \(", more, re.M)) if "...ACTOR_MORE" in src else set())
    # The ring is a separate verified evidence overlay, not a WORLD sprite.
    # Requiring it inside WORLD mistakenly treats a deliberate safety guard
    # as a missing renderer action.
    assert set(ad.WORLD_ACTIONS) - {"evidence_highlight"} == world
    assert 'a.type !== "evidence_highlight"' in src
    assert 'a.evidence_verified !== true' in src
    assert set(ad.SCREEN_ACTIONS) == keys("SCREEN")
    assert set(ad.AMBIENTS) == keys("AMBIENT")


def test_animation_director_syncs_to_spoken_word():
    from video_engine import animation_director as ad
    sc = {"scene_id": "s03", "shot_type": "reconstruction_3d", "visual_prompt": "1962 prison cell with a ventilation grille",
          "staging": {"setting": "prison_corridor"}}
    words = [[0.0, "Over"], [0.3, "months,"], [0.7, "they"], [0.9, "widened"], [1.4, "the"], [1.6, "vent"], [1.9, "openings"]]
    used = {}
    a = ad.sanitize(ad.plan_scene(sc, words, 4.0, 0.12, "mystery", 2, used, [], None), 4.0)
    types = [x["type"] for x in a["actions"]]
    assert types[0] == "grate_open"
    assert abs(a["actions"][0]["at"] - (0.12 + 0.9 - 0.08)) < 0.01      # cae cuando dice "widened"
    assert a["pattern"] == "reveal" and len(a["camera"]) >= 3
    assert a["sfx"][0]["sound"] == "metal_scrape"
    assert a["bed"] == "prison_tone" and "flicker" in a["ambient"]


def test_animation_director_avoids_repetition_and_respects_storyboard():
    from video_engine import animation_director as ad
    sb = {"scenes": [{"scene_id": f"s{i}", "shot_type": "reconstruction_3d", "staging": {"setting": "street_night"}} for i in range(6)]
          + [{"scene_id": "s9", "shot_type": "document", "board": {}},
             {"scene_id": "s10", "shot_type": "reconstruction_3d", "animation": {"version": 1, "actions": [{"type": "nope", "at": 1}, {"type": "door_open", "at": 99}]}}]}
    words = {f"s{i}": [[0.2, "The"], [0.5, "car"], [0.9, "drove"], [1.2, "away"]] for i in range(6)}
    out, rep = ad.direct(sb, {f"s{i}": 4 for i in range(6)} | {"s9": 3, "s10": 3}, words, "heist")
    n = sum(1 for sc in out["scenes"] for a in (sc.get("animation") or {}).get("actions", []) if a["type"] == "vehicle_pass")
    assert n <= ad.MAX_PER_VIDEO
    pats = [sc["animation"]["pattern"] for sc in out["scenes"][:6]]
    assert all(a != b for a, b in zip(pats, pats[1:]))                   # la cámara no repite patrón seguido
    assert out["scenes"][6]["animation"]["actions"] == []                  # los paneles no reciben acciones
    s10 = out["scenes"][7]["animation"]["actions"]
    assert [a["type"] for a in s10] == ["door_open"] and s10[0]["at"] <= 2.7  # el storyboard manda, saneado


def test_sound_design_levels():
    import numpy as np
    from video_engine import sound_design as sd
    for name, fn in sd.EVENTS.items():
        out = fn()
        x = out[0] if isinstance(out, tuple) else out
        assert np.isfinite(x).all() and 0 < np.max(np.abs(x)) <= sd.REF_PEAK + 1e-6, name
    L, R = sd.render_scene({"bed": "prison_tone", "sfx": [{"sound": "metal_scrape", "at": 1.0, "gain_db": -4},
                                                          {"sound": "car_pass", "at": 0.2, "gain_db": -6}]}, 4.0)
    assert len(L) == 4 * sd.SR and np.max(np.abs(L)) < 0.5 and np.max(np.abs(R)) < 0.5


def test_motion_qa_detects_static(tmp_path):
    import subprocess
    from video_engine.motion_qa import motion_report
    v = tmp_path / "v.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "color=gray:s=216x384:d=4,format=yuv420p",
                    "-f", "lavfi", "-i", "testsrc=s=216x384:d=4", "-filter_complex", "[0][1]concat=n=2:v=1", str(v)], check=True)
    r = motion_report(v, [("a", 0, 4), ("b", 4, 4)])
    assert "a" in r["static_scenes"] and "b" not in r["static_scenes"]


def test_animation_switch(monkeypatch):
    from video_engine import animation_director as ad
    monkeypatch.delenv("ORYNAX_ANIMATION", raising=False)
    assert ad.enabled({"animation": {"enabled": False}}) is False
    assert ad.enabled({"animation": {"enabled": True}}) is True
    monkeypatch.setenv("ORYNAX_ANIMATION", "on")
    assert ad.enabled({"animation": {"enabled": False}}) is True
    monkeypatch.setenv("ORYNAX_ANIMATION", "off")
    assert ad.enabled({"animation": {"enabled": True}}) is False
