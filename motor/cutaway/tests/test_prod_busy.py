import datetime as dt
import importlib.util
import json
from pathlib import Path

_p = Path(__file__).resolve().parents[2] / "scripts" / "dev" / "prod_busy.py"
_s = importlib.util.spec_from_file_location("prod_busy", _p); pb = importlib.util.module_from_spec(_s); _s.loader.exec_module(pb)


def test_busy_only_today_and_real_productions(tmp_path):
    f = tmp_path / "_produced.json"
    f.write_text(json.dumps([{"id": "2026-12-20-a-01-en", "status": "queued"}, {"id": "2026-12-20-b-01-en", "status": "published"},
                             {"id": "2026-12-20-c-01-en", "status": "queued", "prueba": True}, {"id": "2026-12-10-d-01-en", "status": "queued"}]))
    now = dt.datetime(2026, 12, 20, 20, 0)
    assert pb.busy(f, now) == ["2026-12-20-a-01-en"]
    assert pb.busy(tmp_path / "no.json", now) == []
    f.write_text(json.dumps([{"id": "2026-12-22-e-01-en", "status": "rendering"}])); assert pb.busy(f, now) == ["2026-12-22-e-01-en"], "los que se hacen con dos días de adelanto también cuentan"



def test_export_includes_prod_busy():
    # 20-12-2026: sin este archivo en motor/scripts/dev, esta misma prueba tumbaba la sincronización de ORYNAX
    exp = (Path(__file__).resolve().parents[2] / "scripts/dev/export_motor.py").read_text(encoding="utf-8")
    assert '"scripts/dev/prod_busy.py"' in exp
