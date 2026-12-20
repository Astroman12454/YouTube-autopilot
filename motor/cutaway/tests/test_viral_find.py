import datetime as dt
from cutaway.engine.viral_find import rank, _iso_s


def _it(vid, views, secs, ch="A", days=5):
    pub = (dt.datetime(2026, 12, 20, tzinfo=dt.timezone.utc) - dt.timedelta(days=days)).isoformat().replace("+00:00", "Z")
    return {"id": vid, "snippet": {"title": f"what if you {vid}", "channelTitle": ch, "publishedAt": pub},
            "contentDetails": {"duration": f"PT{secs}S"}, "statistics": {"viewCount": str(views)}}


def test_rank_filters_and_orders():
    now = dt.datetime(2026, 12, 20, tzinfo=dt.timezone.utc)
    items = [_it("a", 5_000_000, 50), _it("b", 9_000_000, 300), _it("c", 500_000, 40), _it("d", 3_000_000, 30, days=1),
             _it("e", 4_000_000, 40), _it("f", 8_000_000, 40, ch="B"), _it("g", 2_000_000, 40, ch="C")]
    r = rank(items, now, 1_000_000, known={"g"})
    ids = [x["id"] for x in r]
    assert "b" not in ids and "c" not in ids and "g" not in ids      # largo, pocas visitas, ya analizado
    assert ids[0] == "d"                                               # más visitas al día
    assert sum(x["channel"] == "A" for x in r) == 2                    # como mucho 2 por canal
    assert _iso_s("PT1M5S") == 65


def test_only_english_and_no_protected_ip():
    from cutaway.engine.viral_find import english
    now = dt.datetime(2026, 12, 20, tzinfo=dt.timezone.utc)
    a = _it("en", 5_000_000, 40); a["snippet"]["title"] = "What if you never paid rent"
    b = _it("hi", 5_000_000, 40); b["snippet"]["title"] = "sheru bhai ki biwi ne diya dhoka"
    c = _it("ip", 9_000_000, 40); c["snippet"]["title"] = "POV: TADC Sideshow Animations"
    d = _it("id", 5_000_000, 40); d["snippet"]["defaultAudioLanguage"] = "id"; d["snippet"]["title"] = "When you go to school"
    assert [x["id"] for x in rank([a, b, c, d], now, 1_000_000, set())] == ["en"]
    assert english({"title": "When your mom finds out"})
