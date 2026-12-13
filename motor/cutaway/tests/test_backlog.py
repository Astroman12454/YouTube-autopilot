import json
from pathlib import Path
from cutaway.tests.refdata import mayday_only  # noqa: E402

PILLARS = {"air", "sea", "land", "survival", "coldwar"}


@mayday_only
def test_backlog_is_consistent():
    d = json.loads(Path("episodes/_backlog.json").read_text())
    names = [c["case"] for c in d["cases"]]
    assert len(names) == len(set(names)), "casos repetidos en el backlog"
    for c in d["cases"]:
        assert c["pillar"] in PILLARS, c
        assert c["status"] in {"pending", "drafted", "used", "skipped"}, c
        assert c.get("style", "cutaway") in {"cutaway", "infographic"}, c
        assert c["official_source"].strip() and c["angle"].strip(), c
        assert 1 <= c["parts"] <= 3, c
