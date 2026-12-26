"""Normas de viralidad (análisis de 19 vídeos, 3-12-2026): guion (validate._viral_rules) y ficha de publicación (release_rules)."""
import copy
import json
from pathlib import Path

import pytest

from cutaway.engine import release_rules as rr
from cutaway.engine.validate import _viral_rules, MAX_WORDS
from cutaway.tests.refdata import mayday_only  # noqa: E402

# conjuntos de hashtags del canal donde corre el motor (Mayday Atlas u otro canal con el motor común)
_SETS = rr.hashtag_sets()
HA, HB = " ".join(_SETS["A"]), " ".join(_SETS["B"])


ROOT = Path(__file__).resolve().parents[2]


def ep(first="Geese slam into both engines.", last="Would you have turned back for the airport?", extra=0):
    return {"episode_id": "2026-12-05-test-case-01-en", "hook": {"type": "stakes"},
            "scenes": [{"id": "s1", "narration": first + " The plane drops."},
                       {"id": "s2", "narration": "word " * extra + "They land on the river."},
                       {"id": "s3", "narration": "Everyone lives. " + last}]}


def errs(e):
    out = []
    _viral_rules(e, out)
    return out


def test_good_script_passes():
    assert errs(ep()) == []


def test_long_or_question_opening_blocked():
    assert any("viral a" in x for x in errs(ep(first="On a cold January afternoon in New York a plane takes off normally.")))
    assert any("viral a" in x for x in errs(ep(first="What would you do?")))


def test_spoken_question_at_end_required():
    assert any("viral b" in x for x in errs(ep(last="Everyone was fine.")))


def test_length_capped():
    assert any("viral c" in x for x in errs(ep(extra=MAX_WORDS)))


def test_old_episodes_untouched():
    e = ep(first="What would you do?")
    e["episode_id"] = "2026-12-02-old-case-01-en"
    assert errs(e) == []


def rel(**kw):
    r = {"question": "Would you have turned back for the airport?", "hashtag_set": "B",
         "yt_hook": {"event": "Plane Lands on a River", "people": "155 People"},
         "youtube": {"title": "155 People, One Plane Lands on a River #shorts", "text": f"x {HB}"},
         "instagram": {"text": f"x {HB} #Sully"}, "tiktok": {"text": f"x {HB}"}}
    r.update(kw)
    return r


@pytest.fixture
def prev_is_a(monkeypatch):
    monkeypatch.setattr(rr, "previous_set", lambda rid, lane=None: "A")


def test_good_release_passes(prev_is_a):
    assert rr.check("2026-12-05-test-case-01-en", rel(), ep()) == []


def test_title_must_name_event_and_people(prev_is_a):
    r = rel(youtube={"title": "The Tiny Crack Nobody Saw #shorts", "text": f"x {HB}"})
    e = rr.check("2026-12-05-test-case-01-en", r, ep())
    assert any("yt_hook.event" in x for x in e) and any("tiny" in x for x in e)


def test_question_must_match_spoken_ending(prev_is_a):
    e = rr.check("2026-12-05-test-case-01-en", rel(question="Who is to blame?"), ep())
    assert any("misma pregunta" in x for x in e)


def test_hashtag_sets_alternate_and_dont_mix(prev_is_a):
    assert any("toca el otro" in x for x in rr.check("2026-12-05-test-case-01-en", rel(hashtag_set="A",
               youtube={"title": "155 People, One Plane Lands on a River #shorts", "text": f"x {HA}"},
               instagram={"text": f"{HA}"}, tiktok={"text": f"{HA}"}), ep()))
    mixed = rel(tiktok={"text": f"x {HB} {_SETS['A'][0]}"})
    assert any("otro conjunto" in x for x in rr.check("2026-12-05-test-case-01-en", mixed, ep()))


def test_publisher_refuses_bad_release(tmp_path, monkeypatch, prev_is_a):
    import sys
    sys.path.insert(0, str(ROOT / "publisher"))
    import mayday_publish
    f = tmp_path / "2026-12-05-test-case-01-en.json"
    f.write_text(json.dumps(rel(question="Who is to blame?", yt_hook={})))
    with pytest.raises(ValueError, match="normas de publicación"):
        mayday_publish.load_release(str(f))


def test_alternan_por_la_hora_en_que_salen(tmp_path, monkeypatch):
    """26-12-2026: los vídeos de un día se hacen a la vez y se apuntan según acaban; la alternancia va por la hora en que salen, contando los que aún se están haciendo."""
    monkeypatch.setattr(rr, "REL_DIR", tmp_path / "releases")
    ep = lambda n, at=None: {"id": f"2026-12-{n}-01-en", **({"scheduled_at": at} if at else {})}
    (tmp_path / "_produced.json").write_text(json.dumps({"episodes": [ep("24-viejo"), ep("25-otro", "2026-12-25T10:00+0100"), ep("26-noche", "2026-12-27T00:00+0100"), ep("26-tarde", "2026-12-26T18:00+0100"), ep("26-fallido")]}), encoding="utf-8")
    (tmp_path / "_lote.json").write_text(json.dumps({"date": "2026-12-26", "items": [{"episode": "episodes/2026-12-26-tarde-01-en.json", "slot": "18:00"}, {"episode": "episodes/2026-12-26-medias-01-en.json", "slot": "20:30"}, {"episode": "episodes/2026-12-26-ultimo-01-en.json", "slot": "00:00"}]}), encoding="utf-8")
    assert [r[11:-6] for r in rr._order()] == ["viejo", "otro", "tarde", "medias", "noche", "fallido", "ultimo"]


def test_all_releases_pass():
    for f in sorted((ROOT / "episodes" / "releases").glob("*.json")):
        assert rr.check_file(f) == [], f.name


def test_channel_sets_distinct():
    s = rr.hashtag_sets()
    assert set(s) == {"A", "B"} and not set(s["A"]) & set(s["B"])


@mayday_only
def test_previous_set_follows_production_order():
    """Dos casos del mismo día: la melaza (B) se produjo antes que los Andes, aunque «andes» va antes por orden alfabético."""
    from cutaway.engine.release_rules import previous_set
    assert previous_set("2026-12-04-andes-flight-571-01-en") == "B"


def test_first_frame_is_readable():
    """Fotograma 0 (14-12-2026): sin latigazo ni destello en el primer beat del vídeo y con el titular ya entero (portada en TikTok/Reels)."""
    from pathlib import Path
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    info = (src / "InfoScene.tsx").read_text(encoding="utf-8")
    assert 'open0 && beatCam === "whip" ? undefined : beatCam' in info
    assert "bt={open0 ? bt + 1 :" in info
    assert "cur.b.flash && !open0" in info
    assert "uid={s.id} tagBefore={tagBefore(p, s)} opener={first}" in next(x for x in (src / "Episode.tsx").read_text(encoding="utf-8").splitlines() if "<InfoScene" in x)


def test_humor_channel_is_not_tagged_as_disaster_or_true_story():
    """23-12-2026: los conjuntos fijos seguían siendo los del canal de desastres y cada vídeo de humor salía como #TrueStory o
    #Documentary. Los actuales dicen lo que es el vídeo; las fichas ya publicadas se comprueban con los antiguos."""
    import json
    ch = json.loads((rr.ROOT / "channel.json").read_text(encoding="utf-8"))
    if not ch.get("hashtag_sets_legacy"):
        return   # otro canal
    now = {t.lower() for v in ch["hashtag_sets"].values() for t in v}
    assert not now & {"#truestory", "#disasterstory", "#documentary", "#maydayatlas", "#disaster", "#survival"}
    old = {"tiktok": {"text": "x #TrueStory #MaydayAtlas"}}
    assert rr.sets_for("2026-12-22-x-01-en", old) == ch["hashtag_sets_legacy"]["sets"]
    assert rr.sets_for("2026-12-24-x-01-en", old) == ch["hashtag_sets"]
    assert rr.sets_for("2026-12-23-x-01-en", {"tiktok": {"text": "x #Cartoon #WhatIfEarl"}}) == ch["hashtag_sets"]
