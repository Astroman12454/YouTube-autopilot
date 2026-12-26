"""19-12-2026 (Luis: «haz las 10»): las 10 mejoras de viralidad."""
import datetime as dt
import json
from pathlib import Path

from cutaway.engine import best_hours, experiments, packaging, retention, timeline, trends

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _scene(i, start, frames, **beat):
    beat.setdefault("graphic", {"type": "mascot", "who": "earl", "pose": "point"})
    return {"id": f"s{i}", "start": start, "frames": frames, "visual": {"kind": "info", "bg": "toon_office", "beats": [{"at": 0, **beat}]}}


def test_teaser_picks_the_wildest_shot_and_waits_for_the_voice():
    sc = [_scene(0, 0, 90), _scene(1, 90, 90, drop="boxes"), _scene(2, 180, 90)]
    tz = timeline.teaser(sc, 30)
    assert tz["scene"] == 1 and 90 <= tz["frame"] < 180 and tz["frames"] == 24
    ep = {"exp": {"opening": "teaser"}, "scenes": [{}, {}]}
    assert timeline.teaser_on(ep) and not timeline.teaser_on({"exp": {"opening": "pov"}, "scenes": [{}, {}]})
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    assert "<TeaserOpen" in ep and "⏪ REWIND" in ep and "<Freeze frame={teaserLocal(tz.frame - s.start, f, s.frames)}>" in ep   # 20-12-2026: ya no foto fija, cámara lenta


def test_nudges_fill_long_beats_and_egg_goes_everywhere():
    sc = [_scene(0, 0, 210)]   # un beat de 7 s
    timeline.nudges(sc, 30)
    assert sc[0]["visual"]["nudges"] == [2.33, 4.67]
    timeline.egg({"easter_egg": "duck", "episode_id": "x"}, sc)
    assert sc[0]["visual"]["egg"]["kind"] == "duck"
    assert "eggObj" in (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def test_title_score_and_cover():
    assert packaging.score_title("POV: You Got Cooked On Zaza") >= 80
    assert packaging.score_title("FUNNY VIDEO MUST WATCH CRAZY EPIC!!") < packaging.TITLE_MIN
    assert packaging.title_tips("FUNNY VIDEO MUST WATCH CRAZY EPIC!!")
    tl = {"scenes": [_scene(0, 0, 90), _scene(1, 90, 90, graphic={"type": "mascot", "pose": "fall", "mood": "shock"})], "total_frames": 180,
          "teaser": {"frames": 24}}
    assert packaging.cover_time(tl) == 3.5


def test_best_hours():
    vids = [{"id": f"v{i}", "published_at": f"2026-12-{10 + i % 9:02d}T{h}:00", "stats": {"tiktok": {"views": v}}}
            for i, (h, v) in enumerate([("17", 100)] * 6 + [("22", 300)] * 6)]   # UTC: 18 h y 23 h de Madrid
    tab = best_hours.table({"videos": vids})
    rec = best_hours.recommend(tab, current_hour=19)
    assert rec["tiktok"][0] == (21, 24) and rec["tiktok"][2] == 180
    ch = {"humor": {"network_offsets": {"tiktok": 180}}}
    assert best_hours.offset_due("tiktok", "2026-12-20T18:00:00Z", ch) == "2026-12-20T21:00:00Z"
    assert best_hours.offset_due("youtube", "2026-12-20T18:00:00Z", ch) == "2026-12-20T18:00:00Z"
    # 26-12-2026: el TikTok de Rocco sale 3 h antes; si esa hora ya ha pasado, sale a la del hueco (Buffer rechazaba el vídeo)
    ant = {"humor": {"network_offsets": {"tiktok": -180}}}; ahora = dt.datetime(2026, 12, 26, 10, 30, tzinfo=dt.timezone.utc)
    assert best_hours.offset_due("tiktok", "2026-12-26T12:00:00Z", ant, now=ahora) == "2026-12-26T12:00:00Z"
    assert best_hours.offset_due("tiktok", "2026-12-26T16:00:00Z", ant, now=ahora) == "2026-12-26T13:00:00Z"


def test_trends_filter_and_parse(monkeypatch):
    items = [{"topic": "pumpkin spice ban", "news": ["Cafe bans pumpkin spice"]}, {"topic": "singer dies", "news": []},
             {"topic": "mall santa", "news": ["Santa hit by car in accident"]}]
    assert [x["topic"] for x in trends.safe(items)] == ["pumpkin spice ban"]
    xml = b"""<rss xmlns:ht="https://trends.google.com/trending/rss"><channel><item><title>costco hot dog</title>
      <ht:approx_traffic>200,000+</ht:approx_traffic><ht:news_item><ht:news_item_title>Costco keeps $1.50 hot dog</ht:news_item_title></ht:news_item>
      </item></channel></rss>"""
    class R:
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def read(self): return xml
    monkeypatch.setattr(trends.urllib.request, "urlopen", lambda *a, **k: R())
    got = trends.fetch()
    assert got == [{"topic": "costco hot dog", "news": ["Costco keeps $1.50 hot dog"], "traffic": 200000}]
    tl = (Path(__file__).resolve().parents[1] / "engine" / "testlane.py").read_text(encoding="utf-8")
    assert "for f in recent(ROOT):" in tl


def test_retention_drops_map_to_the_line():
    curve = [(0.0, 1.0), (0.1, 0.9), (0.2, 0.85), (0.3, 0.5), (0.4, 0.48)]
    d = retention.drops(curve, 20.0)
    assert d[0]["t"] == 6.0 and d[0]["loss"] == 0.35
    ep = {"scenes": [{"id": "s1", "narration": "one two three four"}, {"id": "s2", "narration": "five six seven eight"}]}
    assert retention.where(ep, 6.0, 20.0)["scene"] == "s1" and retention.where(ep, 15.0, 20.0)["scene"] == "s2"
    assert retention.video_id("https://youtube.com/shorts/Z0QYrkGzx6k") == "Z0QYrkGzx6k"


def test_new_experiment_options():
    B = experiments.bank()
    assert B["opening"]["options"]["teaser"]["boost"] and B["ending"]["options"]["spot_it"]["boost"] and B["cast"]["options"]["recurring"]["boost"]
    ep = {"easter_egg": "duck", "scenes": [{"narration": "a."}, {"narration": "Did you spot the duck?"}]}
    assert not [e for e in experiments.check({**ep, "format": "humor", "exp": {**experiments.plan()["exp"], "ending": "spot_it"}}) if "spot_it" in e]
    bad = {"scenes": [{"narration": "a."}, {"narration": "The end."}]}
    assert len([e for e in experiments.check({**bad, "format": "humor", "exp": {**experiments.plan()["exp"], "ending": "spot_it"}}) if "spot_it" in e]) == 2
    if experiments.catchphrases().get("grandma"):
        ok = {"scenes": [{"id": "s1", "speaker": "grandma", "narration": "Back in my day, we had nothing, and we liked it.",
                          "visual": {"beats": [{"graphic": [{"type": "mascot", "who": "grandma"}]}]}}]}
        assert experiments._recurring_errors(ok) == []
        assert experiments._recurring_errors({"scenes": [{"id": "s1", "narration": "hi"}]})


def test_loop_is_the_default_ending():
    ch = json.loads((Path(__file__).resolve().parents[2] / "channel.json").read_text(encoding="utf-8"))
    assert ch["humor"]["focus_exp"]["ending"] == "loop"
