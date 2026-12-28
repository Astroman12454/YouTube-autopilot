"""El arranque enseña la situación entera (Luis, 23-12-2026: «analiza por qué los vídeos no se están haciendo virales»).
Las 56 aperturas medidas del 12 al 22-12 empezaban con el protagonista solo y una imagen quieta toda la primera frase."""
import copy

from cutaway.engine import experiments, validate

HERO = {"type": "mascot", "who": "earl", "pose": "recoil", "mood": "scared", "x": 0.3}
SANTA = {"type": "mascot", "who": "santa", "pose": "fall", "mood": "shock", "x": 0.68}


def _ep(day="2026-12-23", narration="You tackled a burglar by the fireplace tonight.", beats=None, **kw):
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


def test_no_rule_on_when_the_second_image_enters():
    """Medido el 23-12 en los 57 vídeos: que la imagen cambie antes o después de 1 s no mueve la retención. No se bloquea por eso."""
    one = _ep()
    one["scenes"][0]["visual"]["beats"].pop()
    assert _errs(one) == []


def test_first_sentence_is_short():
    ep = _ep(narration="What if you caught a burglar on Christmas Eve right by your tree?")
    assert any("primera frase" in e for e in _errs(ep))


def test_older_episodes_keep_their_validation():
    ep = _ep(day="2026-12-22")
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
    assert "person3d(cur.gr, worldT - cur.gAt + l)" in info and "?? lead0 : cutLead)" in info   # cutLead: cada escena nueva entra con el gesto en marcha (24-12-2026)
    assert "person3d2(cur.gr, worldT - cur.gAt + leadIn(cur.gr, true))" in info and "person3d2(cur.gr, worldT - cur.gAt + lead0)" in info and "person3d2(cur.gr, worldT - cur.gAt)" not in info
    assert "hookReady" in (src / "Episode.tsx").read_text(encoding="utf-8")
    assert validate.opening_ready(_ep()) and not validate.opening_ready(_ep(day="2026-12-22"))
    for mod in ("run.py", "preview.py"):
        assert '"hookReady": opening_ready(ep)' in (Path(validate.__file__).parent / mod).read_text(encoding="utf-8")


def test_object_in_hand_counts_and_rule_applies_today():
    """Luis, 23-12 09:15: «que los cambios se produzcan al instante». Lo que lleva en la mano o en lo que va metido es la situación."""
    assert validate.OPEN_FROM == "2026-12-23"
    for extra in ({"prop": "cookies"}, {"ride": "chimney"}):
        ep = _ep()
        ep["scenes"][0]["visual"]["beats"][0]["graphic"] = [{**HERO, **extra}]
        assert not any("sale solo" in e for e in _errs(ep))
    done = _ep()
    done["episode_id"] = "2026-12-23-doorbell-dance-01-en"
    done["scenes"][0]["visual"]["beats"][0]["graphic"] = [HERO]
    assert _errs(done) == [] and not validate.opening_ready(done)
