import json
from pathlib import Path
import pytest
from cutaway.engine import lookbook


def sample():
    return {"fps": 30, "total_frames": 300, "upgrades": ["rim_light", "clay_depth"],
            "scenes": [{"start": i * 60, "frames": 60, "visual": {"bg": "toon_" + place, "beats": [{"at": 0}]}}
                       for i, place in enumerate(["office", "office", "coffee", "clubhall", "streamer"])]}


def test_selects_unique_places_and_validates_frames():
    assert lookbook.frames_for(sample(), None) == [0, 129, 189, 249]
    assert lookbook.frames_for(sample(), "0,0,29") == [0, 29]
    for request in ("-1", "300", "0,b", ",".join(map(str, range(13)))):
        with pytest.raises(ValueError):
            lookbook.frames_for(sample(), request)


def test_changes_only_the_chosen_option_and_exports_no_script(tmp_path, monkeypatch):
    file = tmp_path / "props.json"
    file.write_text(json.dumps({**sample(), "header": "NO EXPORTAR"}))
    calls = []

    def stills(cmd, **kwargs):
        calls.append(json.loads(Path(cmd[2]).read_text()))
        for frame in cmd[4].split(","):
            (Path(cmd[3]) / f"f{int(frame):05}.jpg").write_bytes(b"test")

    monkeypatch.setattr(lookbook.subprocess, "run", stills)
    report = tmp_path / "hoja.html"
    assert lookbook.main([str(file), "--frames", "0,29", "--out", str(report)]) == 0
    assert calls[0]["upgrades"] == ["rim_light"]
    assert calls[1] == json.loads(file.read_text())
    assert calls[0] == {**calls[1], "upgrades": ["rim_light"]}
    assert "NO EXPORTAR" not in report.read_text()
    assert report.read_text().count("data:image/jpeg;base64") == 4


def test_direction_compares_the_opening_and_each_new_background(tmp_path, monkeypatch):
    props = sample()
    # El escenario puede cambiar dentro de una escena.
    props["scenes"][1]["visual"]["beats"].append(dict(at=1, bg="toon_cinema"))
    reviewed = [0, 49, 78, 107, 163, 199, 282]
    plan = lookbook.direction_frames(props, reviewed)
    assert list(plan) == [0, 15, 29, 107, 163, 199, 282]
    assert plan[107] == "toon_cinema"
    for frame in reviewed:
        (tmp_path / f"f{frame:05}.jpg").write_bytes(b"revisado")
    calls = []

    def stills(cmd, **kwargs):
        data = json.loads(Path(cmd[2]).read_text())
        calls.append((data["upgrades"], cmd[4]))
        for frame in cmd[4].split(","):
            (Path(cmd[3]) / f"f{int(frame):05}.jpg").write_bytes(b"nuevo")

    monkeypatch.setattr(lookbook.subprocess, "run", stills)
    report = lookbook.direction(props, reviewed, tmp_path)
    assert calls == [(["rim_light"], "0,15,29,107,163,199,282"), (["rim_light", "clay_depth"], "15,29")]
    assert report.read_text().count("data:image/jpeg;base64,") == 14
    assert props["upgrades"] == ["rim_light", "clay_depth"]
    assert json.loads((tmp_path / "direccion.json").read_text())["planos"][-1]["escenario"] == "toon_streamer"


def test_direction_requires_3d_and_limits_the_number_of_pairs():
    p = sample()
    p["scenes"][0]["visual"]["bg"] = "paper"
    with pytest.raises(ValueError, match="toon_"):
        lookbook.direction_frames(p, [0])
    p["scenes"] = [dict(start=i*10, frames=10, visual=dict(bg=f"toon_{i}")) for i in range(30)]
    assert len(lookbook.direction_frames(p, list(range(5, 300, 10)))) == 12


def test_inspection_is_offline_and_escapes_all_labels():
    report = lookbook.inspect_pairs([("<lugar>", b"izquierda", b"derecha")], ("A", '"<b>"'))
    assert report.count("data:image/jpeg;base64,") == 2
    assert "<lugar>" not in report and "&lt;lugar&gt;" in report and "<b>" not in report
    assert report.count('aria-pressed="false"') == 2
    assert "getBoundingClientRect()" in report and "Escape" in report
    assert "https://" not in report and "http://" not in report
