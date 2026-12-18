"""Revisión local de titulares y voz prevista por plano, sin render ni TTS."""
from copy import deepcopy

from cutaway.engine import reading


def _props():
    return {"fps": 24, "scenes": [{
        "start": 24, "frames": 60,
        "visual": {"kind": "info",
                   "beats": [{"head": "YOUR TOTAL", "hi": "$400"}, {"head": "FREE:", "hi": "Free!"}],
                   "shots": [{"at": 0, "beat": 0}, {"at": .5, "beat": 0, "extra": True}, {"at": 2, "beat": 1}]},
        "words": [{"w": w, "s": s, "e": s+2} for w, s in
                  [("Pay", 24), ("four", 44), ("hundred", 46), ("dollars.", 48), ("Free!", 72)]]
    }]}


def test_cortes_y_titular_continuo():
    props = _props()
    original = deepcopy(props)
    a, b, c = reading.analyse(props)
    assert props == original
    assert (a["start"], b["start"], c["start"], c["end"]) == (24, 36, 72, 84)
    assert (a["voice"], b["voice"], c["voice"]) == ("Pay", "four hundred dollars.", "Free!")
    assert len(a["tips"]) == 1 and "«$400» aparece 0.83 s" in a["tips"][0]
    assert b["held"] and b["tips"] == []
    assert any("iguales" in tip for tip in c["tips"])


def test_distingue_unidades_y_cifras_ya_dichas():
    props = _props()
    s = props["scenes"][0]
    s["visual"]["beats"][0]["hi"] = "400%"
    assert reading.analyse(props)[0]["tips"] == []
    s["words"][-2]["w"] = "percent"
    assert "400%" in reading.analyse(props)[0]["tips"][0]
    s["words"][0]["w"] = "400%"
    assert reading.analyse(props)[0]["tips"] == []


def test_sin_lista_de_planos_y_html_seguro(tmp_path):
    props = _props()
    s = props["scenes"][0]
    s["visual"] = {"kind": "info", "beats": [{"at": 0, "head": "<script>BAD</script>"},
                                              {"at": .25, "head": "FREE"}]}
    s["words"][0]["w"] = "<img>"
    path = reading.report(props, tmp_path)
    page = path.read_text(encoding="utf-8")
    assert path.name == "lectura.html"
    assert "1.00–1.25 s" in page and "Acorta el titular" in page
    assert "<script>" not in page and "<img>" not in page
    assert "&lt;script&gt;" in page and "&lt;img&gt;" in page


def test_senal_real_conserva_guion_camara_y_contexto(tmp_path):
    import json
    from cutaway.engine import timeline
    from cutaway.engine.run import narration_text
    from cutaway.tests.refdata import ref

    ep = json.loads(ref("2026-12-15-free-meatball-01-en.json").read_text(encoding="utf-8"))
    ws = narration_text(ep).split()
    timed = timeline.proportional(ws, len(ws) / 3)
    ep["upgrades"] = []
    base = timeline.build(ep, timed, 30)
    ep["upgrades"] = ["clay_depth"]
    original = deepcopy(ep)
    tl = timeline.build(ep, timed, 30)
    assert ep == original
    props = {"fps": 30, **tl}
    page = reading.report(props, tmp_path).read_text(encoding="utf-8")
    assert "Fotograma 326" in page and "«40%» aparece" not in page
    signals = [(s["start"], b["head"], b["hi"], b.pop("hiFrame"))
               for s in tl["scenes"] for b in s["visual"]["beats"] if "hiFrame" in b]
    assert signals == [(308, "YOUR BLOOD", "40% MARINARA", 18)]
    for s in base["scenes"]:   # 18-12-2026: con el acabado como norma, la sincronía de cifras va siempre en el humor
        for b in s["visual"].get("beats", []):
            b.pop("hiFrame", None)
    assert tl == base


def test_senal_solo_en_el_margen_de_lectura_y_con_una_coincidencia_clara():
    def signal(hi="$400", phrase="four hundred dollars.", delay=6, length=36, lead="Pay", start=80, **changes):
        beat = {"head": "YOUR TOTAL", "hi": hi, **changes}
        visual = {"shots": [{"beat": 0, "at": 0}], "beats": [beat]}
        words = [{"s": start, "w": lead}] + [{"s": start+delay+i, "w": w} for i, w in enumerate(phrase.split())]
        reading.sync_amounts(visual, words, start, length, 30)
        return beat.get("hiFrame")

    assert signal() == 6
    assert signal("#400", "four hundred.") == 6
    assert signal("40%", "forty percent.", delay=21) == 21
    assert signal(delay=5) is None
    assert signal(delay=22) is None
    assert signal(length=20) is None
    assert signal(start=0) is None
    assert signal(lead="Done!") is None
    assert signal(head="") is None
    assert signal(cam="face") is None
    assert signal(phrase="four hundred percent") is None
    assert signal(phrase="$400 and $400") is None
    assert signal("40%", "forty percent", head="40 PEOPLE") is None
    assert signal("$400.99") is None
    assert signal("$400 OR $500") is None
    assert signal("400") is None
