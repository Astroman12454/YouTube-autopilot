"""Latigazos: como mucho uno por vídeo (los Shorts de dibujos virales casi no los usan); el resto pasa a travelling."""
from cutaway.engine import timeline


def _ep(cams):
    return {"format": "humor", "scenes": [{"visual": {"beats": [{"cam": c} for c in cs]}} for cs in cams]}


def test_only_one_whip_survives():
    ep = _ep([["whip", "orbit"], ["whip", "whip"], ["crane", "whip"]])
    assert timeline.whip_budget(ep) == {(1, 1), (2, 1)}   # el del fotograma 0 no cuenta; se queda el de la escena 2


def test_no_whips_no_changes():
    assert timeline.whip_budget(_ep([["orbit"], ["track", "crane"]])) == set()
