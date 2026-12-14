"""Estilo infografía: validación de beats y tiempos resueltos desde la narración."""
import copy
import json
from pathlib import Path

from cutaway.engine import timeline
from cutaway.engine.validate import beat_word_indices, validate, words
from cutaway.tests.refdata import ref  # episodios de referencia (motor común)
from cutaway.tests.refdata import mayday_only  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
EP = json.loads(ref("2026-11-26-united-232-01-en.json").read_text())


def test_example_episode_is_valid():
    assert EP["style"] == "infographic"
    assert validate(EP) == []


def test_beat_indices_are_sequential():
    beats = [{}, {"on": "fan"}, {"on": "fan disk"}]
    assert beat_word_indices("the fan stops and the fan disk breaks", beats) == [0, 1, 5]
    assert beat_word_indices("nothing here", [{}, {"on": "missing"}]) == [0, None]


def test_bad_on_and_slow_pacing_are_rejected():
    ep = copy.deepcopy(EP)
    ep["scenes"][0]["visual"]["beats"][1]["on"] = "zebra"
    assert any("no aparece" in e for e in validate(ep))
    ep = copy.deepcopy(EP)
    ep["scenes"][0]["visual"]["beats"] = ep["scenes"][0]["visual"]["beats"][:1]
    assert any("sin cambiar de titular" in e for e in validate(ep))
    ep = copy.deepcopy(EP)
    ep["scenes"][0]["visual"]["beats"][0]["graphic"] = {"type": "hologram"}
    assert any("hologram" in e for e in validate(ep))


def test_timeline_sets_beat_times_in_order():
    ws = words(" ".join(s["narration"] for s in EP["scenes"]))
    tl = timeline.build(EP, timeline.proportional(ws, len(ws) / 3.0), 30)
    for s in tl["scenes"]:
        ats = [b["at"] for b in s["visual"]["beats"]]
        assert ats[0] == 0 and ats == sorted(ats) and ats[-1] < s["frames"] / 30
    assert "at" not in EP["scenes"][0]["visual"]["beats"][1]   # el episodio original no se modifica


def test_info_graphics_known_to_renderer():
    spec = json.loads((ROOT / "cutaway" / "spec.json").read_text())
    src = (ROOT / "cutaway" / "render" / "src" / "InfoScene.tsx").read_text()
    for g in spec["info_graphics"]:
        assert f'case "{g}"' in src, g
    for i in spec["info_icons"]:
        assert f"  {i}: (c)" in src, i
    kit = {f"toon_{x['name']}" for x in json.loads((ROOT / "cutaway" / "render" / "src" / "kit_places.json").read_text())["places"]}
    assert 'bg.startsWith("toon_")' in src   # los sitios del kit de escenarios usan el degradado común de los 3D
    for b in spec["info_backgrounds"]:
        assert b in kit or f"{b}: [" in src, b


def test_demo_fixture_uses_every_new_graphic_and_is_valid():
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "info_demo.json").read_text())
    assert validate(demo) == []
    used = {g["type"] for s in demo["scenes"] for b in s["visual"]["beats"] if isinstance(b.get("graphic"), dict) for g in [b["graphic"]]}
    assert {"chapter", "radar", "bars", "clock", "calendar", "cards", "vehicle"} <= used
    bad = copy.deepcopy(demo); bad["header"] = {"text": "x" * 60}
    assert any("header" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][2]["visual"]["beats"][1]["graphic"]["items"] = [{"label": "a", "value": "big"}]
    assert any("bars" in e or "barras" in e for e in validate(bad))


def test_maps_demo_fixture_is_valid_and_rejects_bad_fields():
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "info_demo_maps.json").read_text())
    assert validate(demo) == []
    m = demo["scenes"][0]["visual"]["beats"][1]["graphic"]
    assert m["fills"] and m["arrows"] and m["tokens"]
    bad = copy.deepcopy(demo); bad["scenes"][0]["visual"]["beats"][1]["graphic"]["arrows"][0]["to"] = [500, 0]
    assert any("arrows" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][0]["visual"]["beats"][1]["graphic"]["fills"][0]["tone"] = "pink"
    assert any("fills" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["captions_style"] = "bogus"
    assert any("captions_style" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][3]["visual"]["actors"][0]["say"][0]["text"] = "x" * 60
    assert any("say" in e for e in validate(bad))


def test_mine_demo_fixture_is_valid():
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "info_demo_mine.json").read_text())
    assert validate(demo) == []
    used = {b["graphic"]["type"] for s in demo["scenes"] for b in s["visual"]["beats"] if isinstance(b.get("graphic"), dict)}
    assert {"descent", "scale_stack", "thermo", "burst", "flow", "lens"} <= used
    bad = copy.deepcopy(demo); bad["scenes"][1]["visual"]["beats"][0]["graphic"]["ref"]["value"] = 1
    assert any("scale_stack" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["captions_position"] = "middle"
    assert any("captions_position" in e for e in validate(bad))


def test_cockpit_demo_hook_loop_and_emotes():
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "info_demo_cockpit.json").read_text())
    assert validate(demo) == []
    bad = copy.deepcopy(demo); bad["hook"] = {"type": "question"}
    assert any("question" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["hook"] = {"type": "boring"}
    assert any("hook.type" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["episode_id"] = "2026-11-28-x-01-en"; bad.pop("hook")
    assert any("hook obligatorio" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][3]["visual"]["actors"][0]["emote"][0]["type"] = "dance"
    assert any("emote" in e for e in validate(bad))


@mayday_only
def test_learn_groups_by_feature():
    from cutaway.engine import learn
    perf = {"videos": [{"id": "2026-11-26-united-232-01-en", "stats": {"youtube": {"avg_view_pct": 71.0}}}]}
    rep = learn.report(perf)
    assert rep["videos"] == 1 and rep["by"]["style"]["youtube.avg_view_pct"][0]["value"] == "infographic"


@mayday_only
def test_learn_never_mixes_units_or_young_videos():
    """5-12-2026: antes un vídeo sin retención puntuaba con la suma de visitas (744) y se promediaba con porcentajes."""
    from cutaway.engine import learn
    old = {"id": "2026-11-26-united-232-01-en",
           "stats": {"instagram": {"views": 363, "measured_at": "2026-12-04"}, "tiktok": {"views": 273, "measured_at": "2026-12-04"}}}
    assert learn.score(old) is None
    pct = {"id": "2026-11-26-united-232-01-en", "stats": {"instagram": {"avg_view_pct": 31.6, "measured_at": "2026-12-04"}}}
    young = {"id": "2026-11-26-united-232-01-en", "stats": {"instagram": {"avg_view_pct": 90.0, "measured_at": "2026-11-27"}}}
    assert learn.score(pct) == 31.6 and learn.score(young) is None
    rep = learn.report({"videos": [old, pct]})
    ig = rep["by"]["style"]["instagram.avg_view_pct"]
    assert ig == [{"value": "infographic", "n": 1, "median": 31.6}]
    assert rep["by"]["style"]["instagram.views"][0]["median"] == 363.0


def test_globe_photo_acting_and_tools():
    import datetime as dt
    from cutaway.engine import acting, anniversary, review
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "info_demo_globe.json").read_text())
    assert validate(demo) == []
    assert acting.needed(demo)
    bad = copy.deepcopy(demo); bad["scenes"][1]["visual"]["beats"][0]["graphic"]["url"] = "https://example.com/a.jpg"
    assert any("url" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][1]["visual"]["beats"][0]["graphic"]["license"] = "all rights reserved"
    assert any("license" in e for e in validate(bad))
    bad = copy.deepcopy(demo); bad["scenes"][0]["pace"] = "turbo"
    assert any("pace" in e for e in validate(bad))
    assert {296, 1989, 232, 37000, 184} <= review.spoken_numbers("two hundred ninety-six, nineteen eighty-nine, two thirty-two, "
                                                                  "thirty-seven thousand, one hundred eighty-four")
    assert review.shown_numbers({"head": "DC-10", "hi": "4,000 M"}) == {4000}
    up = anniversary.upcoming([{"case": "X", "status": "pending", "date": "1990-11-27"}], dt.date(2026, 11, 26), 5)
    assert up and up[0]["in_days"] == 1 and up[0]["years"] == 36 and up[0]["priority"]


def test_release_question_and_moods():
    import sys
    sys.path.insert(0, str(ROOT / "publisher"))
    from mayday_publish import with_question
    assert with_question("Hook.\n\n#a #b", "Why?") == "Hook.\n\n👇 Why?\n\n#a #b"
    assert with_question("One line #a", "Why?") == "One line 👇 Why? #a"
    assert with_question("Why? already", "Why?") == "Why? already"
    demo = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "demo_moods.json").read_text())
    assert validate(demo) == []
    bad = copy.deepcopy(demo); bad["scenes"][0]["visual"]["actors"][0]["mood"] = "bored"
    assert any("mood" in e for e in validate(bad))


def test_hook_header_fixed_on_top():
    """5-12-2026: gancho fijo arriba desde el fotograma 0 en el corte transversal (primer fotograma sin contexto, ~4 s vistos en TikTok)."""
    from cutaway.engine.validate import hook_header
    ep = json.loads(ref("2026-12-04-boston-molasses-flood-01-en.json").read_text())
    assert validate(ep) == []                       # los episodios anteriores al 6-12 no lo necesitan
    new = copy.deepcopy(ep); new["episode_id"] = "2026-12-06" + ep["episode_id"][10:]
    assert any("hook.header obligatorio" in e for e in validate(new))
    new["hook"].update(header="A WAVE OF MOLASSES", header_hi="HITS BOSTON"); new["experiment"] = "titular fijo arriba en corte transversal"
    assert validate(new) == [] and hook_header(new) == {"text": "A WAVE OF MOLASSES", "hi": "HITS BOSTON"}
    bad = copy.deepcopy(new); bad["hook"]["header"] = "99-FT WAVE OF MOLASSES"
    assert any("cifra 99" in e for e in validate(bad))
    bad = copy.deepcopy(new); bad["hook"]["header"] = "A VERY LONG HEADLINE THAT DOES NOT FIT"
    assert any("1–24" in e for e in validate(bad))
    bad = copy.deepcopy(new); bad["hook"]["header_hi"] = "WHO SURVIVED?"
    assert any("pregunta" in e for e in validate(bad))
    inv = json.loads(ref("2026-12-04-andes-flight-571-01-en.json").read_text())
    inv["hook"]["header"] = "PLANE HITS THE ANDES"
    assert hook_header(inv) is None                 # el 3D ya lleva titular propio en cada beat


def test_variety_never_three_in_a_row(monkeypatch):
    """Luis, 5-12-2026: nunca 3 vídeos seguidos del mismo pilar ni del mismo estilo; cada vídeo dice qué prueba."""
    from cutaway.engine import validate as V
    ep = json.loads(ref("2026-12-04-boston-molasses-flood-01-en.json").read_text())
    ep["episode_id"] = "2026-12-06-test-case-01-en"; ep["hook"]["header"] = "A WAVE OF MOLASSES"
    ep["experiment"] = "corte transversal con titular fijo"
    monkeypatch.setattr(V, "previous_videos", lambda eid, n=2: [{"id": "a", "style": "cutaway", "pillar": "land"}, {"id": "b", "style": "cutaway", "pillar": "land"}])
    errs = V.validate(ep)
    assert any("3 vídeos seguidos en estilo 'cutaway'" in e for e in errs) and any("pilar 'land'" in e for e in errs)
    monkeypatch.setattr(V, "previous_videos", lambda eid, n=2: [{"id": "a", "style": "cutaway", "pillar": "land"}, {"id": "b", "style": "investigation", "pillar": "air"}])
    assert V.validate(ep) == []
    ep.pop("experiment")
    assert any("experiment" in e for e in V.validate(ep))
