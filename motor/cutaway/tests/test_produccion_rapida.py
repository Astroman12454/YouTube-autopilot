"""Producción más rápida sin tocar la calidad (Luis, 20-12-2026: «el render está tardando demasiado»)."""
from pathlib import Path

import pytest
import yaml

WF = Path(__file__).resolve().parents[2] / ".github" / "workflows"
pytestmark = pytest.mark.skipif(not (WF / "auto-produce.yml").exists(), reason="flujos de este canal (en ORYNAX el motor va en motor/)")


def _load(name):
    return yaml.safe_load((WF / name).read_text(encoding="utf-8"))


def test_tests_run_in_parallel_and_still_gate_the_publication():
    ap = _load("auto-produce.yml")
    jobs = ap["jobs"]
    assert jobs["render"]["with"]["tests"] is False                  # el render no espera a las pruebas…
    steps = [s.get("run", "") for s in jobs["pruebas"]["steps"]]
    assert any("pytest cutaway/tests" in r for r in steps)             # …que siguen corriendo enteras, en otra máquina
    assert set(jobs["gate"]["needs"]) == {"check", "render", "pruebas"} and "needs.pruebas.result == 'success'" in jobs["gate"]["if"]   # y sin pruebas verdes no se publica
    rn = _load("cutaway-render.yml")
    step = next(s for s in rn["jobs"]["prep"]["steps"] if s.get("name") == "Pruebas del motor")
    assert step["if"] == "inputs.tests != false"                       # a mano o desde las pruebas automáticas, como siempre


def test_publish_fetches_only_the_video_not_the_whole_renders_branch():
    pub = (WF / "mayday-publish.yml").read_text(encoding="utf-8")
    i = pub.index("name: Traer el render")
    block = pub[i:pub.index("- name:", i + 10)]
    assert 'contents/cutaway_out/$ID/$1?ref=renders' in block
    assert block.index("raw final.mp4") < block.index("git fetch origin renders")   # la rama entera solo si falla la API


def test_parallel_renders_do_not_lose_each_others_commit(tmp_path, monkeypatch):
    """Dos renders a la vez: si la rama renders se movió entre medias (422), se rehace el commit sobre la nueva punta
    sin volver a subir los archivos."""
    import importlib.util
    import urllib.error
    spec = importlib.util.spec_from_file_location("pr", Path(__file__).resolve().parents[2] / "scripts" / "dev" / "push_renders.py")
    pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)
    ep = tmp_path / "ep1"; ep.mkdir(); (ep / "final.mp4").write_bytes(b"x")
    calls, tip = [], {"n": 0}
    def fake(method, path, body=None):
        calls.append((method, path))
        if path == "/git/ref/heads/renders": return {"object": {"sha": f"tip{tip['n']}"}}
        if path.startswith("/git/commits/"): return {"tree": {"sha": "t"}}
        if path.startswith("/git/trees/"): return {"tree": []}
        if path == "/git/blobs": return {"sha": "b"}
        if path == "/git/trees": return {"sha": "nt"}
        if path == "/git/commits": return {"sha": "c" * 7}
        if method == "PATCH" and tip["n"] == 0:
            tip["n"] = 1; raise urllib.error.HTTPError("u", 422, "not fast forward", {}, None)
        return {}
    monkeypatch.setattr(pr, "call", fake); monkeypatch.setattr("time.sleep", lambda s: None)
    pr.main(tmp_path)
    assert sum(1 for c in calls if c == ("POST", "/git/blobs")) == 1      # el vídeo se sube una vez
    assert sum(1 for c in calls if c[0] == "PATCH") == 2                  # y el commit se repite sobre la nueva punta
    rn = (WF / "cutaway-render.yml").read_text(encoding="utf-8")
    assert "group: cutaway-render-${{ inputs.episode" in rn             # un render por episodio, no todos en fila


def test_un_render_ya_hecho_se_programa_sin_repetirlo():
    """25-12-2026: la clave de Buffer caducó de madrugada. Al renovarla, la pasada siguiente del lote solo programa: ni voz ni render otra vez."""
    w = yaml.safe_load((WF / "auto-produce.yml").read_text(encoding="utf-8")); jobs = w["jobs"]
    assert all("solo_publicar != 'si'" in jobs[j]["if"] for j in ("render", "pruebas"))
    txt = (WF / "auto-produce.yml").read_text(encoding="utf-8")
    assert '.commit // ""' in txt and 'manifest["commit"] = _commit()' in (WF.parents[1] / "cutaway/engine/run.py").read_text(encoding="utf-8")   # solo si es de ese mismo commit
    lote = WF / "lanzar-lote.yml"
    if lote.exists():
        q = lote.read_text(encoding="utf-8"); assert "solo_publicar" in q and "buffer_check.py" in q


def test_el_video_se_dibuja_en_varias_maquinas_a_la_vez():
    """26-12-2026: con guiones de 50 s, cinco renders seguidos se quedaron a medias al cumplirse la hora (según la máquina, 1,4 o 2,8 s por fotograma)."""
    rn = _load("cutaway-render.yml")["jobs"]
    assert set(rn) == {"prep", "part", "render"} and rn["part"]["needs"] == "prep" and rn["render"]["needs"] == ["prep", "part"]
    assert rn["part"]["continue-on-error"] is True and rn["part"]["strategy"]["fail-fast"] is False   # un tramo que falla no tumba el vídeo…
    assert "!cancelled()" in rn["render"]["if"] and "part" not in rn["render"]["if"].replace("needs.prep", "")   # …lo dibuja el último trabajo
    assert "GEMINI_API_KEY" in rn["prep"]["env"] and "GEMINI_API_KEY" not in rn["part"]["env"]          # la voz se pide una sola vez
    last = "\n".join(s.get("run", "") for s in rn["render"]["steps"])
    assert "--stage finish" in last and "state.pkl" in last and last.index("rm -rf") < last.index("push_renders.py")   # lo de paso no acaba en `renders`


def test_tramos_enteros_sin_huecos_y_cortados_en_un_cambio_de_escena():
    from cutaway.engine.run import cut_parts
    starts = [0, 146, 343, 488, 637, 790, 1055, 1200]
    props = {"total_frames": 1382, "scenes": [{"start": s} for s in starts]}
    parts = cut_parts(props, 4)
    assert parts[0][0] == 0 and parts[-1][1] == 1381 and all(b + 1 == c for (_, b), (c, _) in zip(parts, parts[1:]))
    assert all(a in starts for a, _ in parts) and max(b - a for a, b in parts) < 1382 * 0.36
    assert cut_parts({"total_frames": 200, "scenes": [{"start": 0}]}, 4) == [[0, 199]]                    # una sola escena: un tramo


def test_el_que_falta_se_dibuja_y_se_unen_todos(tmp_path, monkeypatch):
    import json
    import pickle
    from cutaway.engine import run
    (tmp_path / "parts").mkdir(); (tmp_path / "parts.json").write_text("[[0, 9], [10, 19]]"); (tmp_path / "props.json").write_text(json.dumps({"total_frames": 20}))
    (tmp_path / "state.pkl").write_bytes(pickle.dumps({"ep": {"scenes": []}}))
    size = {}
    def draw(props, out, log, frames=None):
        a, b = map(int, frames.split("-")); out.write_bytes(b"v"); size[out.name] = b - a + 1
    (tmp_path / "parts" / "p0.mp4").write_bytes(b"v"); size["p0.mp4"] = 10
    monkeypatch.setattr(run, "render", draw); monkeypatch.setattr(run, "n_frames", lambda p: size.get(p.name, sum(size.values()) if p.exists() else 0))
    def concat(cmd, **k):
        Path(cmd[-1]).write_bytes(b"v"); return type("R", (), {"returncode": 0})()
    monkeypatch.setattr(run.subprocess, "run", concat)
    seen = []
    class Log:
        def log(self, ev, **d): seen.append((ev, d))
    assert run.join_parts(tmp_path, tmp_path / "silent.mp4", Log()) and seen[-1][1]["redone"] == [1]
    size["p1.mp4"] = 4   # llegó cortado: no cuadra con lo que tenía que durar y se repite
    assert run.join_parts(tmp_path, tmp_path / "silent.mp4", Log()) and seen[-1][1]["redone"] == [1]
