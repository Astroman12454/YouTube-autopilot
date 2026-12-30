"""RETOCAR (29-12-2026, Luis: «que el sistema sea más fácil»): con el nombre del vídeo se ve qué ha cambiado, se lanza y se sigue."""
import copy
import json
import subprocess

import pytest

from cutaway.engine import retouch as R
from cutaway.engine import takes as T


def episode():
    return {"title": "x", "music": "comedy", "scenes": [{"id": f"s{i}", "narration": f"frase {i}", "visual": {"bg": f"toon_q{i}", "beats": [{"bg": f"toon_q{i}"}]}} for i in range(1, 4)]}


PLACES = [{"name": f"q{i}", "wall": f"w{i}", "props": [["sofa", 0, 0]]} for i in range(1, 4)]


def test_dice_que_escenas_han_cambiado_y_por_que():
    a, b = episode(), episode(); assert R.compare(a, b, PLACES, PLACES) == {"scenes": {}, "near": [], "video": [], "gone": []}
    a["scenes"][0]["narration"] = "otra"; a["scenes"][1]["visual"]["beats"][0]["pose"] = "sit"; a["title"] = "otro"; M = copy.deepcopy(PLACES); M[2]["props"][0][1] = 2; d = R.compare(a, b, M, PLACES)
    assert d["scenes"] == {"s1": "la voz", "s2": "lo que se ve", "s3": "el sitio q3"} and d["video"] == []   # el título no se dibuja
    a["music"] = "club"; a["scenes"].pop(); a["scenes"].append({"id": "s9", "visual": {}}); d = R.compare(a, b, M, PLACES); assert d["video"] == ["music"] and d["gone"] == ["s3"] and d["scenes"]["s9"] == "nueva"
    s = {**d, "takes": True, "form": True, "engine": True}; assert "s1: ha cambiado la voz" in R.tell(s) and "se aprovecha el resto" in R.tell(s) and "se mira plano a plano" in R.tell({**s, "engine": False}) and "se dibuja entero" in R.tell({**s, "takes": False})


def test_de_la_misma_casa_solo_nombra_el_sitio_que_ha_cambiado():
    """30-12-2026: una silla nueva en un sitio de «The wrong chair» y decía que habían cambiado los treinta y cinco; los demás solo se miran."""
    P = [{"name": n, "wall": "w", "props": [["sofa", 0, 0]]} for n in ("wcone", "wctwo")]; e = {"scenes": [{"id": f"s{k}", "visual": {"bg": f"toon_{q['name']}"}} for k, q in enumerate(P, 1)]}; M = copy.deepcopy(P); M[1]["props"].append(["chair", 1, 0])
    d = R.compare(e, e, M, P); assert d["scenes"] == {"s2": "el sitio wctwo"} and d["near"] == ["s1"]
    assert "s2: ha cambiado el sitio wctwo" in R.tell({**d, "takes": True, "form": True, "engine": True}) and "comparten cosas con esos sitios: s1" in R.tell({**d, "takes": True, "form": True, "engine": True})


def test_se_llama_por_su_nombre(tmp_path):
    for n in ("2026-12-29-everybody-runs-01-en", "2026-12-24-drunk-run-01-en", "2026-12-20-lunch-01-en", "2026-12-28-lunch-01-en"):
        (tmp_path / f"{n}.json").write_text("{}")
    assert R.find("everybody", tmp_path).stem == "2026-12-29-everybody-runs-01-en" and R.find("lunch", tmp_path).stem == "2026-12-28-lunch-01-en" and R.find("Everybody runs", tmp_path).stem.endswith("runs-01-en")
    with pytest.raises(SystemExit, match="varios"):
        R.find("run", tmp_path)
    with pytest.raises(SystemExit, match="ningún"):
        R.find("nada", tmp_path)


def test_no_se_lanza_a_medias_ni_se_cambia_lo_programado_sin_pedirlo(tmp_path, monkeypatch):
    ep = tmp_path / "2026-12-29-x-01-en.json"; ep.write_text("{}"); seen = []; dirty = [" M cutaway/x.py\n"]
    monkeypatch.setattr(R, "OUT", tmp_path / "out"); monkeypatch.setattr(R, "repo", lambda: "a/b"); monkeypatch.setattr(R, "_run", lambda c, **k: seen.append(c) or (dirty[0] if c[1] == "status" else "https://github.com/a/b/actions/runs/77\n" if c[:2] == ["gh", "workflow"] else "abc\n"))
    with pytest.raises(SystemExit, match="sin guardar"):
        R.launch(ep, "", False)
    dirty[0] = "?? cutaway/render/node_modules"; i = R.launch(ep, "s7", False); run = [c for c in seen if c[:2] == ["gh", "workflow"]][-1]; assert i["run"] == "77" and "solo=s7" in run and not any("programado" in x for x in run) and "prod/2026-12-29-x-01-en" in run and any(c[:2] == ["git", "push"] and c[-1].endswith("prod/2026-12-29-x-01-en") for c in seen)
    R.launch(ep, "", True); assert "programado=cambiar" in [c for c in seen if c[:2] == ["gh", "workflow"]][-1]
    with pytest.raises(SystemExit, match="Luis"):
        R.main([str(ep), "--cambiar"])


def test_el_antes_y_ahora_sale_solo(tmp_path):
    """De lo que se ha dibujado otra vez, una hoja con el momento en que más cambia; si se ve igual, no hay hoja."""
    old, new = tmp_path / "antes", tmp_path / "tomas"; old.mkdir(); new.mkdir()
    def film(p, x):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"color=c=0x3060a0:s=324x576:r=30:d=1,drawbox=x={x}:y=200:w=60:h=80:c=white:t=fill", *T.ENC, str(p)], check=True)
    film(old / "s1.1.mp4", 40); film(new / "s1.1.mp4", 40); film(old / "s2.1.mp4", 40); film(new / "s2.1.mp4", 180); P = [{"key": k, "shot": k, "a": a, "b": a + 29, "how": h} for k, a, h in (("s1.1", 0, "draw"), ("s2.1", 30, "keep"))]
    assert not T.then_and_now(P, old, new, tmp_path / "c.jpg") and not (tmp_path / "c.jpg").exists()   # el que se ha aprovechado no cuenta
    P[1]["how"] = "draw"; assert T.then_and_now(P, old, new, tmp_path / "c.jpg") and (tmp_path / "c.jpg").exists()
