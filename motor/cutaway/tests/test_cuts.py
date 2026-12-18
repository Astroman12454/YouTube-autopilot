"""La lupa compara los dos lados de cada corte sin exportar el guion."""
import json
from pathlib import Path

import pytest

from cutaway.engine import cuts


def sample():
    return dict(fps=30, total_frames=125, upgrades=["clay_depth"], scenes=[
        dict(start=0, frames=60, visual=dict(kind="info", bg="toon_a",
            beats=[{},dict(cam="whip",at=1.267)],
            shots=[dict(beat=0,at=0),dict(beat=1,at=1.266667)])),
        dict(start=60, frames=65, visual=dict(kind="info", bg="toon_b",
            beats=[dict(hiFrame=15),dict(at=1,insert="sign")]))])


def test_fotogramas_consecutivos_y_sin_guion(tmp_path, monkeypatch):
    props = sample()
    props["header"] = "DATO INTERNO"
    path = tmp_path / "props.json"
    path.write_text(json.dumps(props))
    assert cuts.points(props) == {38:"Barrido",60:"Cambio de lugar",75:"Cifra",90:"Detalle"}
    def stills(cmd, **kwargs):
        assert cmd[4] == "37,38,59,60,74,75,89,90"
        for frame in cmd[4].split(","):
            (Path(cmd[3]) / f"f{int(frame):05}.jpg").write_bytes(b"foto")
    monkeypatch.setattr(cuts.subprocess, "run", stills)
    cuts.main([str(path)])
    text = (tmp_path / "cortes.html").read_text()
    assert "37 → 38" in text and "74 → 75" in text and "DATO INTERNO" not in text
    assert text.count("data:image/jpeg;base64,") == 8
    with pytest.raises(SystemExit):
        cuts.main([str(path), "--out", str(path)])
    assert json.loads(path.read_text()) == props


def test_seis_parejas_con_prioridad_a_la_cifra():
    p = sample()
    p["scenes"][0]["visual"]["shots"][1:1] = [dict(beat=0, at=i/30, extra=True) for i in range(1,20)]
    assert len(cuts.points(p)) == 6 and 75 in cuts.points(p) and 38 in cuts.points(p)
    p["upgrades"] = []
    assert 75 not in cuts.points(p)
    with pytest.raises(ValueError):
        cuts.points(dict(p,scenes=[]))
