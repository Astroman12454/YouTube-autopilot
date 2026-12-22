"""Los objetos que se narran se ven y la portada enseña el chiste (Luis, 22-12-2026)."""
from cutaway.engine import validate as V


def _ep(narr, beats, eid="2026-12-23-x-01-en", **sc):
    return {"episode_id": eid, "format": "humor",
            "scenes": [{"id": "s1", "narration": narr, "visual": {"kind": "info", "bg": "toon_tvroom", "beats": beats}, **sc}]}


def _m(who="earl", **k):
    return {"type": "mascot", "who": who, "pose": "stand", **k}


def test_narrated_objects_are_found():
    got = [o for _, o in V.narrated_objects("He rolls in a generator and a hot tub. You hide the remote.")]
    assert got == ["generator", "hot tub", "remote"]


def test_object_not_on_screen_blocks():
    ep = _ep("He brings his own recliner.", [{"on": "He", "graphic": [_m(), _m("brother")]}])
    errs = []
    V._object_rules(ep, errs)
    assert len(errs) == 1 and "recliner" in errs[0]


def test_object_in_place_or_hand_passes():
    ep = _ep("He brings his own sofa. You hide the phone.", [{"on": "He", "graphic": [_m(prop="phone")]}])
    errs = []
    V._object_rules(ep, errs)
    assert errs == []


def test_seen_mapping_must_be_real():
    beats = [{"on": "He", "graphic": [_m()]}]
    ok = _ep("He brings his own recliner.", beats, seen={"recliner": "armchair"})
    bad = _ep("He brings his own recliner.", beats, seen={"recliner": "jacuzzi"})
    e1, e2 = [], []
    V._object_rules(ok, e1); V._object_rules(bad, e2)
    assert e1 == [] and len(e2) == 1 and "seen" in e2[0]


def test_figurative_and_abstract_pass():
    ep = _ep("He steals the show. He brings the energy. You carry the grudge every Tuesday.", [{"on": "He", "graphic": [_m()]}] * 3)
    errs = []
    V._object_rules(ep, errs)
    assert errs == []


def test_cover_needs_the_person_of_the_hook():
    alone = _ep("What if your brother took your seat?", [{"on": "What", "graphic": [_m()]}])
    both = _ep("What if your brother took your seat?", [{"on": "What", "graphic": [_m(), _m("brother")]}])
    e1, e2 = [], []
    V._object_rules(alone, e1); V._object_rules(both, e2)
    assert len(e1) == 1 and "portada" in e1[0] and e2 == []


def test_old_episodes_do_not_change():
    ep = _ep("He brings his own recliner.", [{"on": "He", "graphic": [_m()]}], eid="2026-12-22-x-01-en")
    errs = []
    V._object_rules(ep, errs)
    assert errs == []


def test_face_closeup_allowed_in_youtube_with_limits():
    b = lambda cam=None: {"on": "x", "bg": "toon_tvroom", "graphic": [_m()], **({"cam": cam} if cam else {})}
    ep = _ep("A. B. C. D.", [b(), b("face"), b(), b("face")])
    errs = []
    V._cam_rules(ep, errs); V._face_rules(ep, errs)
    assert errs == []
    ep2 = _ep("A. B.", [b("face"), b("face")])
    errs = []
    V._face_rules(ep2, errs)
    assert any("seguidos" in e for e in errs)
