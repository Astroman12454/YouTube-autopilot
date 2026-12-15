from cutaway.engine import shots, timeline


def test_toon_shots_follow_words_without_duplicating_beats():
    visual = {"bg": "toon_club", "kind": "info",
              "beats": [{"head": "HELP"}, {"head": "EXIT", "on": "six", "cam": "whip"}]}
    line = "one two three four five six seven eight nine ten"
    sc = {"id": "test", "narration": line, "visual": visual}
    times = [(i * .5, i * .5 + .4, w) for i, w in enumerate(line.split())]
    for fmt in ("spiral", "pov_paranoia"):
        tl = timeline.build({"format": "humor", "exp": {"format": fmt}, "scenes": [sc]}, times)
        v = tl["scenes"][0]["visual"]
        plan = v["shots"]
        assert not shots.check_props(tl)
        assert len(v["beats"]) == 2
        assert [x["beat"] for x in plan if not x["extra"]] == [0, 1]
        assert shots.longest(plan, tl["duration_s"]) <= (1.66 if fmt == "pov_paranoia" else 2.2)
        assert any(x["extra"] and x["at"] * 30 in (32, 47) for x in plan)
        v["shots"] = plan[:1]
        assert shots.check_props(tl)


def test_pov_near_one_and_a_third_seconds_even_during_a_pause():
    for length in range(60, 350):
        v = {"bg": "toon_club", "beats": [{"at": 0}]}
        p = shots.toon_plan(v, [], 0, length, 30, True)
        assert shots.longest(p, length / 30) <= 1.67
        assert all(b["at"] - a["at"] >= 0.59 for a, b in zip(p, p[1:]))
