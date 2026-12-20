"""19-12-2026: la prueba de las 14:00 perdió su ronda porque dos flujos tocaron `episodes/_testlane.json` a la vez; el bucle de
«git pull --rebase» se quedó con el rebase a medias y los 5 reintentos fallaron. `git_save.sh` + `json_merge.py` lo guardan igual."""
import importlib.util
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
DEV = ROOT / "scripts" / "dev"
spec = importlib.util.spec_from_file_location("json_merge", DEV / "json_merge.py")
jm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(jm)


def test_keys_changed_on_each_side_are_both_kept():
    o = {"rounds": {"14:00": 1}, "fails": {}}
    a = {"rounds": {"14:00": 1, "16:00": 1}, "fails": {}}          # lo que subió el otro flujo
    b = {"rounds": {"14:00": 2}, "fails": {"14:00": [{"why": "x"}]}}   # lo nuestro
    assert jm.merge(o, a, b) == {"rounds": {"14:00": 2, "16:00": 1}, "fails": {"14:00": [{"why": "x"}]}}


def test_records_are_merged_by_id_and_logs_are_appended():
    o = {"episodes": [{"id": "a", "status": "scheduled"}]}
    a = {"episodes": [{"id": "a", "status": "published", "links": {"youtube": "u"}}, {"id": "c", "status": "scheduled"}]}
    b = {"episodes": [{"id": "a", "status": "scheduled", "slot": "19:00"}, {"id": "b", "status": "scheduled"}]}
    out = jm.merge(o, a, b)["episodes"]
    assert [e["id"] for e in out] == ["a", "c", "b"]
    assert out[0] == {"id": "a", "status": "published", "links": {"youtube": "u"}, "slot": "19:00"}
    assert jm.merge([1], [1, 2], [1, 3]) == [1, 2, 3]            # historial: lo que añade cada lado, sin duplicar
    assert jm.merge([1, 2], [1, 2, 4], [2]) == [2, 4]            # y lo que un lado quitó no vuelve
    assert jm.merge({"n": 1}, {"n": 2}, {"n": 3}) == {"n": 3}    # empate real: gana el cambio que se guarda
    assert jm.merge({"k": 1, "z": 0}, {"z": 0}, {"k": 1, "z": 5}) == {"z": 5}   # una clave borrada no resucita


def test_driver_keeps_format_and_refuses_broken_json(tmp_path):
    o, a, b = (tmp_path / n for n in "oab")
    o.write_text('{\n "x": 1\n}\n'); a.write_text('{\n "x": 1,\n "y": "ñ"\n}\n'); b.write_text('{\n "x": 2\n}\n')
    assert jm.main([str(o), str(a), str(b)]) == 0
    assert a.read_text(encoding="utf-8") == '{\n "x": 2,\n "y": "ñ"\n}\n'
    b.write_text("<<<<<<< roto")
    assert jm.main([str(o), str(a), str(b)]) == 1
    assert json.loads(a.read_text(encoding="utf-8")) == {"x": 2, "y": "ñ"}   # no se toca si algo no es JSON


def _git(cwd, *args):
    return subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout


@pytest.mark.skipif(not shutil.which("git") or not shutil.which("bash"), reason="necesita git y bash")
def test_two_workflows_touching_the_state_file_both_get_saved(tmp_path):
    origin, one, two = tmp_path / "origin.git", tmp_path / "one", tmp_path / "two"
    _git(tmp_path, "init", "-q", "--bare", "-b", "main", str(origin))
    _git(tmp_path, "clone", "-q", str(origin), str(one))
    (one / "episodes").mkdir()
    st = one / "episodes" / "_testlane.json"
    dump = lambda d: json.dumps(d, indent=1, ensure_ascii=False) + "\n"
    st.write_text(dump({"rounds": {"13:00": 1}, "fails": {}}))
    _git(one, "add", "-A"); _git(one, "commit", "-qm", "base"); _git(one, "push", "-q", "origin", "HEAD:main")
    _git(tmp_path, "clone", "-q", str(origin), str(two))
    # El otro flujo sube primero un cambio en las mismas líneas…
    st.write_text(dump({"rounds": {"13:00": 1, "16:00": 1}, "fails": {}}))
    _git(one, "commit", "-qam", "otra ronda"); _git(one, "push", "-q", "origin", "HEAD:main")
    # …y el nuestro (ya hecho el commit) tiene que entrar igual.
    st2 = two / "episodes" / "_testlane.json"
    st2.write_text(dump({"rounds": {"13:00": 1, "14:00": 2}, "fails": {"14:00": [{"why": "guion"}]}}))
    _git(two, "commit", "-qam", "prueba 14:00: ronda de guion fallida")
    plain = subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", "pull", "-q", "--rebase", "origin", "main"], cwd=two, capture_output=True)
    assert plain.returncode != 0, "sin la mezcla por estructura git da conflicto (el fallo del 19-12)"
    # el rebase queda a medias, como en el flujo: git_save.sh tiene que salir de ahí solo
    r = subprocess.run(["bash", str(DEV / "git_save.sh"), "no se guardó", "2"], cwd=two, capture_output=True, text=True,
                       env={**__import__("os").environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"})
    assert r.returncode == 0, r.stdout + r.stderr
    _git(one, "pull", "-q", "origin", "main")
    assert json.loads(st.read_text()) == {"rounds": {"13:00": 1, "16:00": 1, "14:00": 2}, "fails": {"14:00": [{"why": "guion"}]}}
    assert st.read_text() == dump(json.loads(st.read_text()))


def test_every_workflow_that_saves_to_main_cannot_get_stuck_or_fail_silently():
    """Luis (20-12-2026): «quiero que se aplique en todo». Ningún flujo guarda en main con un bucle de «commit → pull --rebase → push»
    hecho a mano (se atasca con un conflicto y, con 3 intentos sin `exit 1`, perdía el cambio en silencio), y los bucles de
    «pull → cambiar → push» fallan en voz alta al quinto intento."""
    assert "git rebase --abort" in (DEV / "git_save.sh").read_text(encoding="utf-8")
    exp = (DEV / "export_motor.py").read_text(encoding="utf-8")
    assert '"scripts/dev/git_save.sh"' in exp and '"scripts/dev/json_merge.py"' in exp   # sin ellos, los flujos de ORYNAX no podrían guardar
    if (DEV / "install_motor.py").exists():   # el instalador no viaja a ORYNAX (sin esto, motor-sync se tumbaba a sí misma, 20-12-2026)
        inst = (DEV / "install_motor.py").read_text(encoding="utf-8")
        assert "bash motor/scripts/dev/git_save.sh" in inst and "pull -q --rebase origin main ||" not in inst   # motor-sync de ORYNAX
    wf = ROOT / ".github" / "workflows"
    if not (wf / "pruebas-auto.yml").exists():   # en otro canal los flujos viven fuera de motor/
        return
    savers = 0
    for f in sorted(wf.glob("*.yml")):
        t = f.read_text(encoding="utf-8")
        assert "--rebase origin main && git push" not in t, f"{f.name}: usa scripts/dev/git_save.sh"
        loops = t.count("git push -q origin HEAD:main && break")
        assert t.count('if [ "$i" = 5 ]; then echo "::error::') >= loops, f"{f.name}: un guardado puede fallar sin avisar"
        pushes_main = [ln for ln in t.splitlines() if "git push" in ln and "main" in ln]
        assert len(pushes_main) == loops, f"{f.name}: push a main fuera de git_save.sh o de un bucle con aviso: {pushes_main}"
        savers += loops + t.count("scripts/dev/git_save.sh")
    for name in ("pruebas-auto.yml", "metrics-daily.yml", "trends-daily.yml", "viral-analyze.yml", "viral-weekly.yml"):
        assert "scripts/dev/git_save.sh" in (wf / name).read_text(encoding="utf-8"), name
    assert savers >= 8
