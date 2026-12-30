"""TOMAS (29-12-2026, Luis: «no tener que volver a renderizar un vídeo entero solo por 5 segundos… aumentando incluso la calidad»): cada plano, dibujado una vez y guardado; al rehacer un vídeo, solo lo que cambia."""
import copy
import json
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

from cutaway.engine import takes as T

ROOT = Path(__file__).resolve().parents[2]
WF = ROOT / ".github" / "workflows" if (ROOT / ".github").exists() else ROOT.parent / ".github" / "workflows"


def video(n=4, frames=150):
    """Cuatro escenas de cinco segundos con tres planos cada una (0, 1,5 y 3,6 s)."""
    S = [{"id": f"s{i + 1}", "start": i * frames, "frames": frames, "words": [{"w": "hey", "s": i * frames + 40, "e": i * frames + 50}], "visual": {"kind": "info", "bg": f"toon_a{i}", "transition": "cut", "beats": [{"at": 0, "bg": f"toon_a{i}"}, {"at": 1.5, "bg": f"toon_b{i}"}, {"at": 3.6, "bg": f"toon_c{i}"}]}} for i in range(n)]
    return {"fps": 30, "width": 1080, "height": 1920, "total_frames": n * frames, "scenes": S, "mouth": "." * (n * frames), "voiceLevel": [0.1] * (n * frames), "accents": [[i * frames / 30 + 1.0, 0.7] for i in range(n)], "narrator": "earl"}


def before(p, engine="E1", form=None):
    return {"props": copy.deepcopy(p), "takes": {"form": form or T.FORM, "engine": engine, "run": "1", "artifact": "tomas-x", "commit": "abc", "pieces": [{"key": q["key"], "a": q["a"], "b": q["b"], "spf": 4} for q in T.pieces(p)]}}


def how(P, h):
    return [q["key"] for q in P if q["how"] == h]


def longer(p, k, d):
    """La escena k dura `d` fotogramas más: lo de detrás se corre."""
    n = copy.deepcopy(p); e = n["scenes"][k]["start"] + n["scenes"][k]["frames"]; n["scenes"][k]["frames"] += d; n["total_frames"] += d
    for s in n["scenes"][k + 1:]:
        s["start"] += d
        for w in s["words"]:
            w["s"] += d; w["e"] += d
    n["mouth"] = p["mouth"][:e] + "." * d + p["mouth"][e:]; n["voiceLevel"] = p["voiceLevel"][:e] + [0.1] * d + p["voiceLevel"][e:]; n["accents"] = [[t + (d / 30 if t * 30 >= e else 0), v] for t, v in p["accents"]]; return n


def test_las_tomas_cubren_el_video_sin_huecos_y_son_cortas():
    p = video(); S, P = T.shots(p), T.pieces(p)
    assert [q["key"] for q in S[:4]] == ["s1.1", "s1.2", "s1.3", "s2.1"] and [q["a"] for q in S[:4]] == [0, 45, 108, 150]
    assert P[0]["a"] == 0 and P[-1]["b"] == p["total_frames"] - 1 and all(x["b"] + 1 == y["a"] for x, y in zip(P, P[1:])) and len({q["key"] for q in P}) == len(P)
    assert max(q["b"] - q["a"] + 1 for q in P) <= T.PIECE and [q["key"] for q in P if q["shot"] == "s1.2"] == ["s1.2-1", "s1.2-2"] and {q["seed"] for q in P if q["shot"] == "s1.2"} == {45}   # partida, pero sabe dónde empieza su plano
    q = copy.deepcopy(p); q["scenes"][0]["visual"]["beats"].insert(1, {"at": 0.2, "bg": "toon_z"}); assert [x["a"] for x in T.shots(q)[:3]] == [0, 45, 108]   # un plano de 6 fotogramas no es una toma


def test_sin_cambios_no_se_dibuja_nada_y_con_otro_motor_se_mira():
    p = video(); old = before(p)
    assert len(how(T.plan(p, old, "E1"), "keep")) == len(T.pieces(p)) and len(how(T.plan(p, old, "E2"), "look")) == len(T.pieces(p))
    assert how(T.plan(p, None, "E1"), "draw") == how(T.plan(p, old, "E1", "todo"), "draw") == how(T.plan(p, before(p, form="otra"), "E1"), "draw") == [q["key"] for q in T.pieces(p)]   # la primera vez, si se pide o si se guardaron de otra forma
    old["takes"]["lock"] = "otras"; assert len(how(T.plan(p, old, "E1"), "draw")) == len(T.pieces(p))   # con otras librerías no vale ni mirar


def test_cinco_segundos_son_cinco_segundos():
    """Se pide una escena, un plano o unos segundos: solo eso, aunque el motor sea otro."""
    p = video(); old = before(p); draw = lambda only: {q.split("-")[0] for q in how(T.plan(p, old, "E2", only), "draw")}
    assert draw("s3") == {"s3.1", "s3.2", "s3.3"} and draw("s3.2") == {"s3.2"} and draw("10-11.4") == {"s3.1"} and draw("s1.1, s4") == {"s1.1", "s4.1", "s4.2", "s4.3"}
    assert not how(T.plan(p, old, "E2", "s3"), "look")


def test_un_gesto_distinto_se_mira_solo_en_su_escena(monkeypatch):
    monkeypatch.setattr(T, "LITTLE", 0); p = video(); n = copy.deepcopy(p); n["scenes"][0]["visual"]["beats"][1]["graphic"] = [{"type": "mascot", "mood": "angry"}]; P = T.plan(n, before(p), "E1")
    assert {q.split(".")[0] for q in how(P, "look")} == {"s1"} and not how(P, "draw") and {q.split(".")[0] for q in how(P, "keep")} == {"s2", "s3", "s4"}
    # si entra con una transición, asoma al final de la de antes; y la etiqueta con la que acabó la de antes decide si esta la repite
    for what, touched in (({"transition": "whippan"}, {"s2", "s3"}), ({"tag": "DAY 5"}, {"s3", "s4"})):
        o = copy.deepcopy(p); o["scenes"][2]["visual"].update(what); n = copy.deepcopy(o); n["scenes"][2]["visual"]["beats"][0]["graphic"] = [{"type": "mascot"}]; n["scenes"][2]["visual"].update({"tag": "DAY 6"} if "tag" in what else {})
        assert {q.split(".")[0] for q in how(T.plan(n, before(o), "E1"), "look")} == touched
    o = {**copy.deepcopy(p), "teaser": {"scene": 2, "frame": 320, "frames": 20}}; n = copy.deepcopy(o); n["scenes"][2]["visual"]["beats"][1]["pose"] = "jump"; assert {q.split(".")[0] for q in how(T.plan(n, before(o), "E1"), "look")} == {"s1", "s3"}   # el avance enseña esa escena al principio


def test_poco_se_dibuja_y_mucho_se_mira():
    """Mirar es una máquina más y un par de minutos de espera: diez segundos se dibujan directamente; medio minuto, no."""
    p = video(); n = copy.deepcopy(p); n["scenes"][0]["visual"]["beats"][1]["graphic"] = [{"type": "mascot"}]; P = T.plan(n, before(p), "E1")
    assert {q.split(".")[0] for q in how(P, "draw")} == {"s1"} and not how(P, "look") and all("from" not in q for q in P if q["how"] == "draw") and len(how(T.plan(p, before(p), "E2"), "look")) == len(T.pieces(p))


def test_los_sitios_de_otro_video_no_obligan_a_mirar_este(monkeypatch):
    """`kit_places.json` lleva los sitios de todos los vídeos y crece cada día: solo cuentan los de este y, de sus hermanos, lo que comparten."""
    monkeypatch.setattr(T, "LITTLE", 0); L = [{"name": n, "desc": n, "wall": "w", "props": [["sofa", 0, 0]]} for n in ("a0", "b0", "c0", "a1", "b1", "c1", "a2", "b2", "c2", "a3", "b3", "c3")]; p = video(); S = T.sites(p, L); old = before(p); old["takes"]["sites"] = S
    assert len(S) == 13 and T.sites(p, [*L, {"name": "zz", "wall": "w", "props": []}]) == S and len(how(T.plan(p, old, "E1", place=S), "keep")) == len(T.pieces(p))
    M = copy.deepcopy(L); M[7]["props"][0][1] = 1.5; N = T.sites(p, M); assert [k for k in S if S[k] != N[k]] == ["toon_b2"] and {q.split(".")[0] for q in how(T.plan(p, old, "E1", place=N), "look")} == {"s3"}   # el sofá de un sitio, movido
    assert [k for k, v in T.sites(p, [*L, {"name": "a0bis", "wall": "w", "props": []}]).items() if v != S[k]] == ["toon_a0"]   # un hermano (la misma habitación en otro plano) sí cuenta
    n = copy.deepcopy(p); n["scenes"][3]["visual"]["beats"][2]["bg"] = "toon_a3"; assert {q.split(".")[0] for q in how(T.plan(n, old, "E1", place=T.sites(n, L)), "look")} == {"s4"}   # cambiar un sitio en una escena no pone en duda las demás
    M = copy.deepcopy(L); M[10]["props"].append(["big_moon", 0, 0]); assert len(how(T.plan(p, old, "E1", place=T.sites(p, M)), "look")) == len(T.pieces(p))   # la luna es la misma en todo el vídeo: si un sitio trae la suya, en los demás no sale


def test_si_una_escena_se_alarga_las_de_detras_se_aprovechan_corridas(monkeypatch):
    monkeypatch.setattr(T, "LITTLE", 0); p = video(); P = T.plan(longer(p, 0, 10), before(p), "E1"); assert {q["shot"] for q in P if q["how"] == "draw"} == {"s1.3"}
    last = P[-1]; assert last["how"] == "keep" and last["was"] == last["a"] - 10 and last["from"] == last["key"]


def test_si_las_tomas_se_cortaron_de_otra_manera_no_se_dan_por_buenas(monkeypatch):
    """30-12-2026: al pasar de dos segundos a 1,2 por toma, doce guardadas «servían» con otro largo; al unir no cuadraban y las dibujaba todas una sola máquina, después que las demás."""
    p = video(); monkeypatch.setattr(T, "PIECE", 60); old = before(p); monkeypatch.undo(); P = T.plan(p, old, "E1"); files = {q["key"]: (q["a"], q["b"]) for q in old["takes"]["pieces"]}
    assert how(P, "draw") and all(files[q["from"]][1] - files[q["from"]][0] == q["b"] - q["a"] for q in P if q["how"] == "keep")


def test_si_dice_otra_cosa_se_dibuja_sin_mirar(monkeypatch):
    monkeypatch.setattr(T, "LITTLE", 0); p = video(); n = copy.deepcopy(p); n["mouth"] = p["mouth"][:320] + "a" + p["mouth"][321:]; P = T.plan(n, before(p), "E1")
    assert how(P, "draw") == ["s3.1-1"]   # solo la toma donde cambia la boca
    n = copy.deepcopy(p); n["scenes"][2]["words"][0]["w"] = "yo"; assert how(T.plan(n, before(p), "E2"), "draw") == ["s3.1-2", "s3.2-1"]   # la palabra está en pantalla durante los dos


def test_el_reparto_no_deja_a_una_maquina_con_todo_ni_enciende_de_mas():
    p = video(12); P = T.plan(p, None, "E"); G = T.share(P, 8); L = [sum(P_["b"] - P_["a"] + 1 for P_ in P if P_["key"] in g) for g in G]
    assert len(G) == 8 and sorted(k for g in G for k in g) == sorted(q["key"] for q in P) and max(L) < 1.25 * min(L)
    assert 2 <= len(T.share(T.plan(p, before(p), "E1", "s3"), 16)) <= 6 and T.share(T.plan(p, before(p), "E1"), 16) == []   # cinco segundos: unas pocas máquinas; nada: ninguna
    slow = {q["key"]: (12.0 if q["key"].startswith("s1.") else 2.0) for q in P}; G = T.share(P, 6, slow); assert max(sum(k.startswith("s1.") for k in g) for g in G) <= 2   # lo que la otra vez costó más se reparte
    assert T.share([{**q, "how": "look"} for q in P], 8)   # si al final no se puede mirar, se dibuja


def test_cada_maquina_dibuja_con_varios_chrome_y_ninguno_empieza_a_ciegas(tmp_path, monkeypatch):
    """Cuatro a la vez, cada uno su tramo seguido; a cada uno se le dicen los planos, para que dibuje antes el primer fotograma y el de justo antes del suyo."""
    todo = [{"key": "a", "a": 100, "b": 159, "seed": 40}, {"key": "b", "a": 300, "b": 339, "seed": 300}]; L = T.lanes(todo, 4)
    assert [len(v) for v in L] == [25] * 4 and [f for v in L for f in v] == [*range(100, 160), *range(300, 340)] and len(T.lanes(todo[1:], 4)) == 3 and len(T.lanes([{"a": 0, "b": 5}], 4)) == 1
    seen = []; (tmp_path / "plan.json").write_text(json.dumps({"pieces": todo})); (tmp_path / "props.json").write_text("{}"); monkeypatch.setattr(T, "encode", lambda d, a, b, dest: dest.write_text(str(sorted(int(f.stem) for f in d.glob("*.png") if a <= int(f.stem) <= b)))); monkeypatch.setattr(T, "mend", lambda *a: [])
    def photos(props, frames, dest, *, bundle=None, shots_=None, **k):
        dest.mkdir(parents=True); seen.append((frames, shots_)); [(dest / f"{f:06d}.png").write_text("") for f in [40, *frames]]; return {f: 4000 for f in frames}
    monkeypatch.setattr(T, "photos", photos); info = T.draw(tmp_path, ["a", "b"], bundle=tmp_path, procs=4)
    assert len(seen) == 4 and seen[0][1] == [[40, 159], [300, 339]] and (tmp_path / "parts" / "a.mp4").read_text() == str(list(range(100, 160))) and info["spf"] == {"a": 1.0, "b": 1.0}
    seen.clear(); monkeypatch.setattr(T, "ROLL", 80); T.draw(tmp_path, ["a", "b"], bundle=tmp_path, procs=1); assert [len(f) for f, _ in seen] == [60, 40] and not (tmp_path / "fotos").exists()   # por tandas: las fotos de un vídeo entero no caben en el disco
    js = (T.RENDER / "tools" / "tomas.mjs").read_text(encoding="utf-8"); assert "out.add(s[0]); out.add(f - 1)" in js and "runs(due())" in js


def test_final_en_bucle_solo_ata_la_ultima_escena(monkeypatch):
    monkeypatch.setattr(T, "LITTLE", 0)
    p = {**video(), "loop": True}; P = T.plan(longer(p, 1, 10), before(p), "E1"); assert {q["shot"].split(".")[0] for q in how_(P, "keep")} >= {"s4"}
    n = copy.deepcopy(p); n["scenes"][0]["visual"]["beats"][0]["tag"] = "DAY 1"; P = T.plan(n, before(p), "E1"); assert {q["shot"].split(".")[0] for q in how_(P, "look")} == {"s1", "s2", "s4"}   # el final enseña el principio


def how_(P, h):
    return [q for q in P if q["how"] == h]


def test_se_nota_o_no_se_nota():
    np = pytest.importorskip("numpy"); cv2 = pytest.importorskip("cv2"); a = np.full((576, 324, 3), 180, np.uint8); cv2.circle(a, (160, 300), 60, (20, 20, 20), 3, cv2.LINE_AA); b = a.copy()
    assert T.changed(a, b) == 0
    b[:] = np.clip(a.astype(int) + 6, 0, 255); assert T.changed(a, b) == 0                      # un pelo más claro
    b = a.copy(); cv2.ellipse(b, (160, 380), (14, 8), 0, 0, 360, (0, 0, 220), -1); assert T.changed(a, b) > T.SEEN   # una boca abierta
    b = a.copy(); b[100, 100] = 0; assert T.changed(a, b) == 0                                   # un punto suelto


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="sin ffmpeg")
def test_unir_no_cambia_ni_un_fotograma(tmp_path):
    """Una toma nueva entre dos de antes: el vídeo es la suma de las tres, fotograma a fotograma, con todos los tiempos en su sitio."""
    np = pytest.importorskip("numpy"); cv2 = pytest.importorskip("cv2"); p = video(1, 60); p["scenes"][0]["visual"]["beats"] = [{"at": 0}, {"at": 0.7}, {"at": 1.4}]; P = T.plan(p, before(p), "E1", "s1.2"); assert [q["how"] for q in P] == ["keep", "draw", "keep"]
    (tmp_path / "plan.json").write_text(json.dumps({"engine": "E2", "pieces": P})); (tmp_path / "antes").mkdir(); (tmp_path / "parts").mkdir(); fotos = tmp_path / "f"; fotos.mkdir()
    for f in range(60):
        g = np.full((192, 108, 3), (30 + 3 * f, 90, 200 - 2 * f), np.uint8); cv2.circle(g, (10 + f, 90), 9, (0, 0, 0), -1); cv2.imwrite(str(fotos / f"{f:06d}.png"), g)
    for q in P:
        T.encode(fotos, q["a"], q["b"], tmp_path / ("antes" if q["how"] == "keep" else "parts") / f"{q['key']}.mp4")
    r = T.join(tmp_path, tmp_path / "v.mp4"); md5 = lambda f: [x.split(",")[-1].strip() for x in subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-f", "framemd5", "-"], capture_output=True, text=True).stdout.splitlines() if not x.startswith("#")]
    assert md5(tmp_path / "v.mp4") == [m for q in P for m in md5(tmp_path / ("antes" if q["how"] == "keep" else "parts") / f"{q['key']}.mp4")] and len(md5(tmp_path / "v.mp4")) == 60
    t = sorted(float(x) for x in subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", str(tmp_path / "v.mp4")], capture_output=True, text=True).stdout.replace(",", "").split()); assert all(abs(x - i / 30) < 1e-3 for i, x in enumerate(t))
    assert r["tally"]["lost"] == [] and r["new"] == [[P[1]["a"], P[1]["b"]]] and sorted(f.stem for f in (tmp_path / "tomas").glob("*.mp4")) == sorted(q["key"] for q in P)   # y quedan las tres guardadas para la próxima


def test_lo_que_falte_se_dibuja_al_unir(tmp_path, monkeypatch):
    p = video(1, 60); P = T.plan(p, before(p), "E1", "s1.1"); (tmp_path / "plan.json").write_text(json.dumps({"engine": "E", "pieces": P})); (tmp_path / "antes").mkdir(); size, asked = {}, []
    monkeypatch.setattr(T, "frames_in", lambda f: sum(q["b"] - q["a"] + 1 for q in P) if f.name == "v.mp4" else size.get(f.name, 0) if f.exists() else 0)
    def draw(out, keys, log=None, bundle=None):
        asked.extend(keys)
        for q in P:
            if q["key"] in keys:
                (out / "parts").mkdir(exist_ok=True); (out / "parts" / f"{q['key']}.mp4").write_bytes(b"v"); size[f"{q['key']}.mp4"] = q["b"] - q["a"] + 1
    monkeypatch.setattr(T, "draw", draw); monkeypatch.setattr(T.subprocess, "run", lambda cmd, **k: Path(cmd[-1]).write_bytes(b"v"))
    r = T.join(tmp_path, tmp_path / "v.mp4"); assert sorted(asked) == sorted(q["key"] for q in P) == sorted(r["tally"]["lost"])   # ni llegaron las de antes ni la nueva: el vídeo sale igual


def test_una_sola_compresion_y_dibujado_mas_grande():
    toon, tool, run = ((ROOT / f).read_text(encoding="utf-8") for f in ("cutaway/render/src/Toon3D.tsx", "cutaway/render/tools/tomas.mjs", "cutaway/engine/run.py"))
    assert "const Qr = () => Q_ENV ||" in toon and "REMOTION_Q: process.env.TOMAS_Q" in tool and float(T.Q) >= 1.5
    assert '"-c:v", "copy"' in run and "copy=bool(made)" in run and 'process.env.TOMAS_FMT || "png"' in tool and T.ENC[T.ENC.index("-crf") + 1] == "15"


def test_si_las_tomas_fallan_el_video_sale_como_antes():
    run = (ROOT / "cutaway/engine/run.py").read_text(encoding="utf-8"); f = run[run.index("def finish("):]
    assert f.index("takes.join(out, silent, log)") < f.index('log.log("takes_failed"') < f.index("if made is None:\n            render(props_path, silent, log, frames)")


def test_cada_maquina_mira_las_suyas_y_dibuja_las_que_cambian(tmp_path, monkeypatch):
    """Mirarlo todo en una máquina tardaba 254 s para 34 s de vídeo, y las demás esperando (29-12-2026). Repartido, menos de uno; y lo que nadie llega a mirar, se dibuja."""
    p = video(); P = T.plan(p, before(p), "E2"); G = T.share(P, 6); assert len(G) == 6 and sorted(k for g in G for k in g) == sorted(q["key"] for q in P)
    who = {k: j for j, g in enumerate(G) for k in g}; assert all(who[x["key"]] != who[y["key"]] for x, y in zip(P, P[1:]))   # dos seguidas, en máquinas distintas: suelen cambiar juntas
    T._write(tmp_path, P, p, before(p), "E2", 6); (tmp_path / "props.json").write_text("{}"); drawn = []; monkeypatch.setattr(T, "bundled", lambda d, *a: d); monkeypatch.setattr(T, "draw", lambda out, keys, log, bundle: drawn.append(keys) or {})
    monkeypatch.setattr(T, "look", lambda out, L, now, log: {q["key"]: {"how": "draw" if q["key"] == G[0][1] else "keep", "why": "x"} for q in L})
    T.work(tmp_path, G[0]); T.work(tmp_path, G[1]); assert drawn == [[G[0][1]]]   # la segunda no tiene nada que dibujar
    S = {q["key"]: q["how"] for q in T.settle(tmp_path)}; assert S[G[0][1]] == "draw" and {S[k] for k in [G[0][0], *G[0][2:], *G[1]]} == {"keep"} and {S[k] for g in G[2:] for k in g} == {"draw"} and T.fresh(tmp_path) is not None


def test_si_no_se_puede_mirar_se_dibuja(tmp_path, monkeypatch):
    p = video(); P = T.plan(p, before(p), "E2"); T._write(tmp_path, P, p, before(p), "E2", 2); monkeypatch.setattr(T, "before", lambda *a: (_ for _ in ()).throw(RuntimeError("ese commit ya no está")))
    assert {v["how"] for v in T.look(tmp_path, P[:3], tmp_path).values()} == {"draw"}


def test_el_flujo_dibuja_solo_lo_que_cambia_y_no_cambia_lo_programado_sin_pedirlo():
    w = next(f for f in (WF / "cutaway-render.yml", WF / "motor-render.yml") if f.exists()); J = yaml.safe_load(w.read_text(encoding="utf-8"))["jobs"]
    assert "look" not in J and J["part"]["needs"] == "prep" and J["part"]["continue-on-error"] is True and J["part"]["strategy"]["matrix"]["part"] == "${{ fromJSON(needs.prep.outputs.parts) }}"
    assert "inputs.programado == 'cambiar'" in J["cambiar"]["if"] and "needs.render.outputs.ok == 'si'" in J["cambiar"]["if"] and J["cambiar"]["uses"].endswith("cambiar-video.yml")
    up = [s["with"] for s in J["render"]["steps"] if str(s.get("uses", "")).startswith("actions/upload-artifact")]; assert up and up[0]["name"].startswith("tomas-") and up[0]["retention-days"] == T.KEEP_DAYS
    fin = next(s for s in J["render"]["steps"] if s.get("id") == "fin")["run"]; assert '"$D/antes"' in fin and '"$D/plan.json"' in fin   # lo de paso no acaba en la rama `renders`


def test_un_render_no_borra_lo_publicado():
    """29-12-2026: al volver a dibujar tres vídeos ya programados se perdieron sus ids de Buffer, y sin ellos no se confirma la salida ni se puede cambiar el vídeo."""
    s = (ROOT / "scripts/dev/push_renders.py").read_text(encoding="utf-8"); assert 'not t["path"].endswith("/published.json")' in s
