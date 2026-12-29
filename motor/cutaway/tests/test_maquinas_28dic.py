"""Las máquinas de GitHub se reparten entre los vídeos que haya en marcha (28-12-2026)."""
from pathlib import Path

import yaml

from cutaway.engine import machines as M

WF = Path(__file__).resolve().parents[2] / ".github" / "workflows"


def test_un_video_solo_coge_casi_todas_y_varios_se_las_reparten():
    assert [M.share(n) for n in (1, 2, 3, 6, 12)] == [16, 8, 5, 3, 3]
    for n in (1, 2, 3, 4):
        assert n * (M.share(n) + 1) + M.SPARE <= M.AT_ONCE


def test_si_no_se_puede_preguntar_el_video_sale_igual(monkeypatch, capsys):
    monkeypatch.delenv("GITHUB_REPOSITORY", raising=False)
    M.main()
    assert capsys.readouterr().out.strip() == str(M.SAFE)


def test_cuenta_solo_los_videos(monkeypatch):
    import io
    import json
    runs = [{"id": 1, "path": ".github/workflows/auto-produce.yml"}, {"id": 2, "path": ".github/workflows/motor-auto-produce.yml@main"}, {"id": 3, "path": ".github/workflows/auto-confirm.yml"}]
    monkeypatch.setattr(M.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(json.dumps({"workflow_runs": runs}).encode()))
    assert M.running("a/b", "") == 2


def test_el_flujo_pregunta_y_tiene_permiso():
    f = WF / "cutaway-render.yml"
    if not f.exists():
        import pytest
        pytest.skip("en ORYNAX los flujos se llaman motor-*.yml")
    t = f.read_text(encoding="utf-8")
    assert "python -m cutaway.engine.machines" in t and 'CUTAWAY_MACHINES: "4"' not in t
    assert yaml.safe_load(t)["permissions"]["actions"] == "read"
    assert yaml.safe_load((WF / "auto-produce.yml").read_text(encoding="utf-8"))["permissions"]["actions"] in ("read", "write")   # quien llama tiene que dar el permiso, o el flujo no arranca
