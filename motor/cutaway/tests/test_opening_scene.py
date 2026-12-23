"""El arranque enseña la situación entera (Luis, 23-12-2026: «analiza por qué los vídeos no se están haciendo virales»).
Las 56 aperturas medidas del 12 al 22-12 empezaban con el protagonista solo y una imagen quieta toda la primera frase."""
import copy

from cutaway.engine import experiments, validate

HERO = {"type": "mascot", "who": "earl", "pose": "recoil", "mood": "scared", "x": 0.3}
SANTA = {"type": "mascot", "who": "santa", "pose": "fall", "mood": "shock", "x": 0.68}


def _ep(day="2026-12-24", narration="You tackled a burglar by the fireplace tonight.", beats=None, **kw):
    beats = beats or [{"head": "YOU TACKLED", "hi": "A BURGLAR", "graphic": [HERO, SANTA], "bg": "toon_xmasden"},
                      {"head": "BY THE", "hi": "FIREPLACE", "graphic": [HERO, SANTA], "on": "burglar", "bg": "toon_xmasden"}]
    return {"episode_id": f"{day}-x-01-en", "format": "humor",
            "scenes": [{"id": "s1", "narration": narration, "visual": {"kind": "info", "bg": "toon_xmasden", "beats": beats}, **kw}]}


def _errs(ep):
    out = []
    validate._opening_scene_rules(ep, out)
    return out


def test_full_situation_passes():
    assert _errs(_ep()) == []


def test_hero_alone_fails():
    ep = _ep()
    for b in ep["scenes"][0]["visual"]["beats"]:
        b["graphic"] = [HERO]
    assert any("sale solo" in e for e in _errs(ep))


def test_crowd_stage_or_seen_object_count_as_company():
    for extra in ({"crowd": 12}, {"stage": "boda"}):
        ep = _ep()
        ep["scenes"][0]["visual"]["beats"][0].update(graphic=[HERO], **extra)
        assert not any("sale solo" in e for e in _errs(ep))
    ep = _ep(seen={"fireplace": "fireplace"})
    ep["scenes"][0]["visual"]["beats"][0]["graphic"] = [HERO]
    assert not any("sale solo" in e for e in _errs(ep))


def test_second_image_by_word_six():
    ep = _ep()
    ep["scenes"][0]["visual"]["beats"][1]["on"] = "tonight"   # palabra 7
    assert any("segunda imagen" in e for e in _errs(ep))
    one = _ep()
    one["scenes"][0]["visual"]["beats"].pop()
    assert any("segunda imagen" in e for e in _errs(one))
    short = _ep(narration="You tackled Santa. Oops.")
    short["scenes"][0]["visual"]["beats"].pop()
    assert not any("segunda imagen" in e for e in _errs(short))


def test_first_sentence_is_short():
    ep = _ep(narration="What if you caught a burglar on Christmas Eve right by your tree?")
    assert any("primera frase" in e for e in _errs(ep))


def test_older_episodes_keep_their_validation():
    ep = _ep(day="2026-12-23")
    ep["scenes"][0]["visual"]["beats"] = [{"head": "A", "graphic": [HERO], "bg": "toon_xmasden"}]
    assert _errs(ep) == []


def test_long_scripts_no_longer_planned_and_free_stays():
    opts = experiments.bank()["length"]["options"]
    assert opts["long"].get("retired") and not opts["free"].get("test_only")
    assert copy.deepcopy(opts["free"]["words"]) == [25, 500]   # duración libre (Luis, 19-12-2026) intacta


def test_first_frame_is_already_mid_gesture_for_both_characters():
    """23-12-2026: con el arranque nuevo, en el fotograma 0 salían los dos de pie y el gesto llegaba a los 0,3 s."""
    from pathlib import Path
    src = Path(validate.__file__).resolve().parents[1] / "render" / "src"
    info = (src / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "const lead0 = open0 && (action || ready)" in info and "export const OPEN_LEAD = 0.4" in info
    assert "person3d(cur.gr, worldT - cur.gAt + lead0)" in info
    assert info.count("person3d2(cur.gr, worldT - cur.gAt + lead0)") == 2 and "person3d2(cur.gr, worldT - cur.gAt)" not in info
    assert "hookReady" in (src / "Episode.tsx").read_text(encoding="utf-8")
    assert validate.opening_ready(_ep()) and not validate.opening_ready(_ep(day="2026-12-23"))
    for mod in ("run.py", "preview.py"):
        assert '"hookReady": opening_ready(ep)' in (Path(validate.__file__).parent / mod).read_text(encoding="utf-8")
