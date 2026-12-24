"""El catálogo de lo que sabe hacer el motor se lee del propio motor (24-12-2026)."""
from cutaway.engine import catalogo as C, validate as V


def test_everything_the_validator_knows_is_in_the_catalogue():
    rows = C.entries()
    names = {(sec.split(" (")[0], n) for sec, n, _ in rows}
    for r in V.RIDES:
        assert ("Metido o subido", r) in names and C.RIDE_IS.get(r), r      # y dicho en cristiano
    for t in V.TAKES:
        assert C.TAKE_IS.get(t), t
    assert {n for _, n, _ in rows} >= set(V.POSES_3D) | set(V.FX) | set(V.CROWD_ACTS) | set(V.HATS) | set(V.STAGES)
    assert len(C.pieces()) > 300 and {"heap", "tv_camera", "santa_couch"} <= set(C.pieces()) and "of" not in C.pieces()["tv_camera"]
    assert {k for k, _ in V._HEAP_OF} <= {n for sec, n, _ in rows if sec.startswith("Montañas")}


def test_search_by_what_the_line_says():
    how = lambda q: [h for _, _, h in C.find(q, sites=False)]          # noqa: E731
    assert any('"ride": "chimney"' in h for h in how("stuck in the chimney"))
    assert any('"ride": "trashcan"' in h for h in how("he hides in the dumpster"))
    assert any('"of": "cookies"' in h for h in how("six thousand cookies"))
    assert any('"hat": "crown"' in h for h in how("they crown you king"))
    assert how("zxqv") == [] and any(n == "toon_moon" for _, n, _ in C.find("moon"))


def test_missing_object_message_names_what_exists():
    ep = {"scenes": [{"id": "s1", "narration": "He brings his own jet ski and a crown.", "visual": {"bg": "toon_living", "beats": [{"at": 0}]}}]}
    out = V._unseen_objects(ep)
    assert len(out) == 2 and '"ride": "jetski"' in out[0] and '"hat": "crown"' in out[1]


def test_stuck_in_a_chimney_needs_the_chimney():
    def ep(ride):
        return {"episode_id": "2026-12-26-x-01-en", "scenes": [{"id": "s1", "narration": "You get stuck in the chimney.", "visual": {"bg": "toon_naproof", "beats": [
            {"at": 0, "graphic": [{"type": "mascot", "who": "earl", "pose": "panic", **({"ride": ride} if ride else {})}]}]}}]}
    assert V._unseen_actions(ep("chimney")) == [] and "chimney" in V._unseen_actions(ep(None))[0]
