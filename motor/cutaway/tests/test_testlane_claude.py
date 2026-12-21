"""Guiones de las pruebas escritos por Claude (Luis, 21-12-2026: «a partir de ahora los guiones los generas tú»): cada hueco coge de
episodes/cola/ el guion más antiguo, las IAs gratuitas no escriben nada, un vídeo rechazado se sustituye por el siguiente guion de la
cola y sin guion no hay prueba (se avisa una vez)."""
import json
from datetime import datetime
from pathlib import Path

import pytest

from cutaway.engine import testlane as T

MAD = T.MADRID
CH = {"humor": {"slots": ["19:00", "21:30", "00:00"]}}


def _now(h, m=0, d=15):
    return datetime(2026, 12, d, h, m, tzinfo=MAD)


def _script(slug, ok=True):
    return {"episode": {"episode_id": f"2026-12-14-{slug}-01-en", "format": "humor", "exp": {"length": "short"},
                        "scenes": [{"narration": "What if Earl ran the elevator."}], "valid": ok},
            "release": {"instagram": {"text": "x"}}}


@pytest.fixture
def lane(monkeypatch, tmp_path):
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    monkeypatch.setattr(T, "STATE", tmp_path / "_testlane.json")
    monkeypatch.setattr(T, "channel", lambda: CH)
    monkeypatch.setattr(T, "TEST_WRITER", "claude")
    monkeypatch.setattr(T, "autofix", lambda ep, rel: None)
    monkeypatch.setattr(T, "check", lambda ep, rel: [] if ep.get("valid") else ["no pasa el validador"])
    monkeypatch.setattr(T, "ask", lambda *a, **k: (_ for _ in ()).throw(AssertionError("las IAs gratuitas ya no escriben guiones")))
    (tmp_path / "cola").mkdir()
    (tmp_path / "releases").mkdir()
    return tmp_path


def _queue(lane, name, script):
    (lane / "cola" / name).write_text(json.dumps(script))


def test_claude_is_the_default_writer():
    assert T.TEST_WRITER == "claude" and T.writer({"humor": {}}) == "claude" and T.writer({"humor": {"test_writer": "free"}}) == "free"


def test_slot_takes_the_oldest_script_from_the_queue(lane):
    _queue(lane, "2026-12-14-b.json", _script("second"))
    _queue(lane, "2026-12-13-a.json", _script("first"))
    p = T.write(_now(13))
    ep = json.loads(p.read_text())
    assert p.name == "2026-12-15-first-01-en.json"                      # el id lleva el día en que sale
    assert ep["lane"] == "test" and ep["prueba"] is True and ep["test_slot"] == _now(13).isoformat()
    assert ep["written_by"] == "claude" and ep["exp"] == {"length": "short"}   # el experimento es el que eligió Claude
    assert (lane / "releases" / "2026-12-15-first-01-en.json").exists()
    assert [f.name for f in T.queue()] == ["2026-12-14-b.json"]         # sale de la cola: no se usa dos veces


def test_invalid_script_is_set_aside_and_the_next_one_is_used(lane):
    _queue(lane, "2026-12-13-a.json", _script("broken", ok=False))
    _queue(lane, "2026-12-14-b.json", _script("good"))
    assert T.write(_now(13)).name == "2026-12-15-good-01-en.json"
    assert (lane / "cola" / "rechazados" / "2026-12-13-a.json").exists()
    assert "validador" in (lane / "cola" / "rechazados" / "2026-12-13-a.errores.txt").read_text()
    assert not T.queue()


def test_without_a_script_there_is_no_test_and_it_warns_once(lane, monkeypatch, capsys):
    monkeypatch.delenv("GITHUB_OUTPUT", raising=False)
    assert T.main(["write", _now(13).isoformat()]) == 0
    out = capsys.readouterr().out
    assert "giveup=true" in out and "episode=\n" in out and "Claude" in out
    assert json.loads((lane / "_testlane.json").read_text())["rounds"][_now(13).isoformat()] == T.MAX_ROUNDS
    assert not list(lane.glob("20*.json"))


def test_due_waits_for_claude_until_the_last_call(lane):
    assert T.due(_now(10, 30)) is None                       # 2 h 30 min antes y sin guion: se espera a Claude, no se quema el hueco
    assert T.due(_now(11, 50)) == _now(13)                   # a 70 min sigue sin guion: ahora sí (y avisará)
    _queue(lane, "2026-12-15-a.json", _script("a"))
    assert T.due(_now(10, 30)) == _now(13)                   # con guion en la cola se empieza con el margen de siempre


def test_rejected_video_is_replaced_by_the_next_script(lane):
    _queue(lane, "2026-12-14-a.json", _script("one"))
    _queue(lane, "2026-12-14-b.json", _script("two"))
    first = T.write(_now(13))
    assert T.fail(_now(13), first.stem, "revisión visual: texts overlap", now=_now(11)) == {"action": "rewrite", "giveup": False}
    second = T.write(_now(13))
    assert second.name == "2026-12-15-two-01-en.json" and json.loads(second.read_text())["replaces"] == first.stem
    assert T.fail(_now(13), second.stem, "QA NO superado", now=_now(11, 30)) == {"action": "none", "giveup": True}   # cola vacía


def test_same_slug_twice_gets_a_new_id(lane):
    _queue(lane, "2026-12-14-a.json", _script("same"))
    _queue(lane, "2026-12-14-b.json", _script("same"))
    assert T.write(_now(13)).name == "2026-12-15-same-01-en.json"
    assert T.write(_now(15)).name == "2026-12-15-same-2-01-en.json"


def test_same_slot_asked_twice_does_not_spend_another_script(lane, monkeypatch, capsys):
    monkeypatch.delenv("GITHUB_OUTPUT", raising=False)
    _queue(lane, "2026-12-14-a.json", _script("one"))
    _queue(lane, "2026-12-14-b.json", _script("two"))
    T.write(_now(13))
    assert T.main(["write", _now(13).isoformat()]) == 0      # la tarea y el reloj de GitHub piden el mismo hueco
    out = capsys.readouterr().out
    assert len(T.queue()) == 1 and "giveup=false" in out and "episode=\n" in out
    assert not (lane / "_testlane.json").exists()            # no cuenta como ronda fallida ni avisa


def test_chain_gives_the_next_slot_of_today_while_there_are_scripts(lane, monkeypatch):
    assert T.next_slot(_now(9, 30)) is None                 # sin guiones no hay cadena
    for n in "abc":
        _queue(lane, f"2026-12-15-{n}.json", _script(n))
    assert T.next_slot(_now(9, 30)) == _now(13)             # por la mañana, sin esperar a la ventana de 2 h 50 min
    T.write(_now(13))
    assert T.next_slot(_now(9, 45)) == _now(15)
    T.write(_now(15)); T.write(_now(17))
    assert T.next_slot(_now(10, 15)) is None                # los tres huecos de hoy ya tienen episodio (y la cola quedó vacía)
    _queue(lane, "2026-12-15-d.json", _script("d"))
    assert T.next_slot(_now(10, 15)) is None                # el guion de reserva no abre un cuarto hueco


def test_chain_step_in_the_workflow_does_not_race_a_retry():
    src = (T.ROOT / ".github/workflows/pruebas-auto.yml")
    if not src.exists():
        pytest.skip("flujo del canal de Earl")
    y = src.read_text()
    assert "testlane next" in y and "steps.rec.outputs.act != 'rewrite'" in y and "steps.rec.outputs.act != 'republish'" in y
