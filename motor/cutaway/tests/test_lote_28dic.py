"""El lote del día con las voces dentro (28-12-2026): se graban encima del commit aprobado, aunque main haya cambiado, y no se lanza nada dos veces."""
import json
import subprocess
from datetime import datetime
from pathlib import Path

import pytest

from cutaway.engine import lote

GOOD = "gemini-3.8-flash-tts"


def _g(*a, cwd):
    return subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *a], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def _voice(root: Path, i: str, engine: str):
    d = root / "episodes" / "voz"; d.mkdir(parents=True, exist_ok=True)
    (d / f"{i}.wav").write_bytes(engine.encode()); (d / f"{i}.json").write_text(json.dumps({"key": "k", "engine": engine})); (d / f"{i}.words.json").write_text("{}")


@pytest.fixture(params=["", "motor"])
def canal(request, tmp_path, monkeypatch):
    """Un canal de mentira con su origen: el commit aprobado y, encima, lo que otra sesión subió a main. En ORYNAX todo cuelga de `motor/`."""
    bare, top = tmp_path / "origen.git", tmp_path / "repo"; subprocess.run(["git", "init", "-q", "--bare", str(bare)], check=True); subprocess.run(["git", "init", "-q", "-b", "main", str(top)], check=True); _g("remote", "add", "origin", str(bare), cwd=top)
    root = top / request.param if request.param else top; (root / "episodes").mkdir(parents=True); (root / "video_engine").mkdir(); (root / "video_engine" / "config.yaml").write_text(f"voice:\n  model: {GOOD}   # la buena\n")
    (root / "grafico.txt").write_text("aprobado"); _voice(root, "2026-12-28-a-01-en", GOOD); _voice(root, "2026-12-28-b-01-en", "gemini-lite"); _g("add", "-A", cwd=top); _g("commit", "-qm", "aprobado", cwd=top); sha = _g("rev-parse", "HEAD", cwd=top)
    (root / "grafico.txt").write_text("otra sesión"); L = {"date": "2026-12-28", "launched": "2026-12-27T15:20:00+00:00", "items": [{"episode": f"episodes/2026-12-28-{k}-01-en.json", "slot": s, "sha": sha, "key": q} for k, s, q in (("a", "14:00", "pruebas"), ("b", "18:00", ""), ("c", "13:00", "pruebas"), ("d", "00:00", ""))]}
    (root / "episodes" / "_lote.json").write_text(json.dumps(L)); (root / "episodes" / "_produced.json").write_text(json.dumps({"episodes": [{"id": "2026-12-28-a-01-en", "status": "scheduled"}]})); _g("add", "-A", cwd=top); _g("commit", "-qm", "main", cwd=top); _g("push", "-q", "origin", "main", cwd=top)
    monkeypatch.setattr(lote, "ROOT", root); monkeypatch.setattr(lote, "WORK", tmp_path / "w"); monkeypatch.delenv("LOTE_FECHA", raising=False); monkeypatch.delenv("GITHUB_OUTPUT", raising=False)
    for f in (lote.load, lote.done, lote.good_model, lote.has_good_voice, lote.mute, lote.git):   # sus valores por defecto apuntan al repositorio de verdad
        d = list(f.__defaults__ or ()); monkeypatch.setattr(f, "__defaults__", tuple(root if isinstance(x, Path) else x for x in d)); k = dict(f.__kwdefaults__ or {}); monkeypatch.setattr(f, "__kwdefaults__", {n: (root if isinstance(x, Path) else x) for n, x in k.items()} or None)
    return root, top, sha


def test_solo_espera_si_hay_lote_y_falta_alguna_voz(canal):
    L, at = lote.load(), lambda h, m=0, d=28: datetime(2026, 12, d, h, m, tzinfo=lote.MADRID)
    assert [lote.rid(i)[11] for i in lote.mute(L)] == ["b", "c", "d"]   # la de «a» ya está programada; la de «b», grabada con el modelo de reserva, cuenta como que falta
    assert lote.wait_s(L, at(6), 3) == 3 * 3600 + 60 and lote.wait_s(L, at(9, 30), 3) == 0 and lote.wait_s(L, at(6), 0) == 0
    assert lote.wait_s(L, at(21, d=27), 3) == 12 * 3600 + 60 and lote.wait_s(L, at(21, d=27), 0) is None   # la víspera también espera, si falta alguna voz
    assert lote.wait_s(L, at(6, d=27), 3) is None and lote.wait_s(L, at(9, d=29), 3) is None and lote.wait_s({}, at(9), 0) is None


def test_se_releva_si_falta_mucho(canal, monkeypatch, capsys):
    slept = []; monkeypatch.setattr(lote.time, "sleep", slept.append)
    monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 27, 21, 0, tzinfo=lote.MADRID)); lote.main(["espera"]); out = capsys.readouterr().out
    assert slept == [lote.MAX_WAIT] and "relevo=si" in out and "hoy=no" in out
    monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 28, 8, 1, tzinfo=lote.MADRID)); lote.main(["espera"]); out = capsys.readouterr().out
    assert slept[1:] == [3600] and "relevo=no" in out and "hoy=si" in out and "voces=3" in out


def test_las_voces_van_encima_del_commit_aprobado(canal, monkeypatch):
    root, top, sha = canal; real, calls = subprocess.run, []

    def run(cmd, *a, **k):
        if "cutaway.engine.voz" in cmd:
            calls.append([Path(x).stem[11] for x in cmd[3:]])
            for x in cmd[3:]:
                if Path(x).stem[11] in "bc":   # «d» se queda sin cupo
                    _voice(Path(k["cwd"]), Path(x).stem, GOOD)
            return subprocess.CompletedProcess(cmd, 1)
        return real(cmd, *a, **k)
    monkeypatch.setattr(lote.subprocess, "run", run); lote.record("pruebas"); lote.record(""); lote.keep()
    assert calls == [["c"], ["b", "d"]]   # cada uno con su clave, en el orden en que salen
    L = lote.load(); new = {i["sha"] for i in L["items"] if lote.rid(i)[11] != "a"}; assert len(new) == 1 and sha not in new and L["items"][0]["sha"] == sha   # el que ya estaba programado no se toca
    s = new.pop(); assert _g("rev-parse", f"{s}^", cwd=top) == sha; pre = "motor/" if root != top else ""
    assert _g("show", f"{s}:{pre}grafico.txt", cwd=top) == "aprobado" and (root / "grafico.txt").read_text() == "otra sesión"   # los gráficos aprobados, no los de main
    assert _g("show", f"{s}:{pre}episodes/voz/2026-12-28-b-01-en.wav", cwd=top) == GOOD and (root / "episodes" / "voz" / "2026-12-28-c-01-en.wav").exists()
    assert "lote/2026-12-28-" in _g("branch", "-r", cwd=top) or _g("ls-remote", "origin", cwd=top).count("refs/heads/lote/2026-12-28-") == 1


def test_sin_cupo_vuelve_la_voz_de_reserva(canal, monkeypatch):
    root, top, sha = canal; real = subprocess.run
    monkeypatch.setattr(lote.subprocess, "run", lambda cmd, *a, **k: subprocess.CompletedProcess(cmd, 1) if "cutaway.engine.voz" in cmd else real(cmd, *a, **k))
    lote.record(""); lote.keep(); w = lote.tree(sha)
    assert (w / "episodes" / "voz" / "2026-12-28-b-01-en.wav").read_bytes() == b"gemini-lite" and {i["sha"] for i in lote.load()["items"]} == {sha}


@pytest.mark.parametrize("titles, want", [([], "cbd"), (["episodes/2026-12-28-c-01-en.json · 13:00"], "bd"), (["Producción automática"], "")])
def test_que_se_lanza(canal, monkeypatch, titles, want):
    """Lo que ya está programado o en marcha no se repite; una ejecución sin nombre (de antes del 28-12) para la pasada entera."""
    root, top, sha = canal; monkeypatch.setenv("REPO", "x/y"); monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 28, 9, 20, tzinfo=lote.MADRID)); real = subprocess.run; Path("/tmp/todo.json").unlink(missing_ok=True)

    def run(cmd, *a, **k):
        if cmd[0] != "gh":
            return real(cmd, *a, **k)
        if "runs?" in cmd[2]:
            assert "2026-12-27T15:20:00Z" in cmd[2] and ("motor-auto-produce.yml" in cmd[2]) == (root != top)
            return subprocess.CompletedProcess(cmd, 0, json.dumps({"workflow_runs": [{"status": "completed", "display_title": "x"}, *({"status": "in_progress", "display_title": t} for t in titles)]}), "")
        return subprocess.CompletedProcess(cmd, 1, "", "404")
    monkeypatch.setattr(lote.subprocess, "run", run); lote.plan(); todo = json.loads(Path("/tmp/todo.json").read_text()) if want else []
    assert "".join(lote.rid(i)[11] for i in todo) == want and all(i["veces"] == 1 for i in todo) and (want or not Path("/tmp/todo.json").exists())   # por orden de salida; las 00:00, al final


def test_lo_que_espera_el_si_de_luis_no_se_lanza(canal, monkeypatch):
    """27-12-2026 (Luis: «no los mandes a render hasta que yo vea las previews»): con `"espera": true` la voz se graba, pero el vídeo no se lanza."""
    root, top, sha = canal; L = lote.load(); [i.update(espera=True) for i in L["items"] if lote.rid(i)[11] in "bc"]; (root / "episodes" / "_lote.json").write_text(json.dumps(L))
    assert "b" in [lote.rid(i)[11] for i in lote.mute(L)]   # su voz sigue en la lista de las que se graban
    monkeypatch.setenv("REPO", "x/y"); monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 28, 9, 20, tzinfo=lote.MADRID)); real = subprocess.run; Path("/tmp/todo.json").unlink(missing_ok=True)
    monkeypatch.setattr(lote.subprocess, "run", lambda cmd, *a, **k: real(cmd, *a, **k) if cmd[0] != "gh" else subprocess.CompletedProcess(cmd, *((0, '{"workflow_runs": []}') if "runs?" in cmd[2] else (1, "")), ""))
    lote.plan(); assert "".join(lote.rid(i)[11] for i in json.loads(Path("/tmp/todo.json").read_text())) == "d"


def test_un_lanzado_a_mano_no_rompe_la_pasada():
    assert lote.since({"launched": "2026-12-27T12:28 a mano", "date": "2026-12-27"}) == "2026-12-27T12:28:00Z"   # el 27-12 tumbó las dos pasadas del día
    assert lote.since({"launched": "2026-12-27T15:20:00+00:00"}) == "2026-12-27T15:20:00Z" and lote.since({"launched": "a mano", "date": "2026-12-28"}) == "2026-12-28T00:00:00Z"


def test_el_flujo_usa_todos_los_pasos():
    root = Path(__file__).resolve().parents[2]; wf = next((f for f in (root / ".github/workflows/lanzar-lote.yml", root.parent / ".github/workflows/motor-lanzar-lote.yml") if f.exists()), None)
    if wf is None:
        pytest.skip("sin flujos")
    s = wf.read_text(encoding="utf-8"); assert all(f"cutaway.engine.lote {c}" in s for c in ("espera", "voces pruebas", "guarda", "plan")) and s.index("lote voces pruebas") < s.index("lote guarda") < s.index("lote plan")
    assert "GEMINI_API_KEY_PRUEBAS" in s and 'cron: "13 0 * * *"' in s and "relevo == 'si'" in s and "GITHUB_WORKFLOW_REF" in s and "if: failure()" in s.split("Aviso si el lote falla")[1]
    p = wf.with_name(wf.name.replace("lanzar-lote", "auto-produce")).read_text(encoding="utf-8"); assert 'run-name: "${{ inputs.episode }}' in p   # así se sabe de qué vídeo es cada ejecución


def test_al_pasar_el_dia_sube_el_lote_siguiente(canal, monkeypatch):
    """1-1-2027: los vídeos de dos días no caben en el cupo de voz de una mañana; se dejan los dos lotes puestos y cada uno sale en su día."""
    root, _, sha = canal; f = root / "episodes" / "_lote.json"; L = json.loads(f.read_text()); two = {"date": "2026-12-29", "launched": None, "items": [{"episode": "episodes/2026-12-30-e-01-en.json", "slot": "13:00", "sha": sha, "key": ""}]}
    f.write_text(json.dumps({**L, "despues": [two]}))
    monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 28, 9, 30, tzinfo=lote.MADRID)); assert lote.load()["date"] == "2026-12-28" and len(lote.load()["despues"]) == 1
    monkeypatch.setattr(lote, "now_", lambda: datetime(2026, 12, 29, 0, 13, tzinfo=lote.MADRID)); got = lote.load(); assert got["date"] == "2026-12-29" and got["despues"] == [] and [lote.rid(i) for i in got["items"]] == ["2026-12-30-e-01-en"]
    assert lote.wait_s(got, lote.now_(), 1) == (8 * 60 + 48) * 60


def test_la_hora_de_salida_es_la_del_dia_del_video():
    """Hecho hoy para mañana a las 13:00: a las 15:00 de hoy aún llega de sobra (antes, «no se relanza»)."""
    it = {"episode": "episodes/2027-01-03-geeked-01-en.json", "slot": "13:00"}; at = lambda d, h: datetime(2027, 1, d, h, 0, tzinfo=lote.MADRID)
    assert lote.due(it, "2027-01-02") == at(3, 13) and lote.due(it, "2027-01-03") == at(3, 13) and lote.due(it, "2027-01-05") == at(5, 13)
    assert lote.due({**it, "slot": "00:00"}, "2027-01-02") == at(4, 0)
