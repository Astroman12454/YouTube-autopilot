"""La boca sigue el sonido y el cuerpo marca las palabras fuertes (26-12-2026, C-79 y C-80), y los cuatro arreglos cortos de esa noche."""
import inspect
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import lips as L
from cutaway.engine import run

RENDER = Path(__file__).resolve().parents[1] / "render"
SR = 44100


def _words(text, t=0.3, dur=0.3, gap=0.04, fps=30):
    out = []
    for w in text.split():
        out.append({"w": w, "s": int(round(t * fps)), "e": int(round((t + dur) * fps)) - 1}); t += dur + gap + (0.35 if w[-1] in ".!?" else 0)
    return out, int(t * fps) + 12


# ---------------------------------------------------------------- cómo suena cada palabra
def test_las_palabras_se_leen_como_suenan_y_no_por_sus_letras():
    assert L.pron("enough") == ["IH0", "N", "AH1", "F"] and L.pron("phone")[0] == "F" and L.pron("knife")[0] == "N" and "GH" not in L.pron("through")
    assert L.pron("Grandma's")[-1] == "Z" and L.pron("bike,") == ["B", "AY1", "K"]
    for w in ("zaza", "rizz", "gyatt", "skibidi", "Walmarting", "shhh"): assert L.pron(w), w          # las inventadas, por reglas
    assert L.pron("911")[:3] == ["N", "AY1", "N"] and L.pron("$20")[-1] == "Z" and L.pron("4th")[0] == "F" and L.spell(1200) == "one thousand two hundred" and L.spell(45) == "forty five"


def test_el_diccionario_lleva_su_permiso():
    d = Path(L.__file__).with_name("data"); note = (d / "README.md").read_text(encoding="utf-8"); assert (d / "cmudict.gz").stat().st_size < 1_200_000
    assert "Carnegie Mellon" in note and "Redistribution" in note


def test_cada_sonido_cae_donde_suena_de_verdad():
    # «see» con la ese larguísima: 24 tramos de silbido y 10 de vocal. Por duración normal, la ese acabaría antes de la mitad
    e = np.r_[np.full(24, 0.5), np.full(10, 1.0)]; s = np.r_[np.full(24, 0.95), np.full(10, 0.05)]
    free, heard = L.place(["S", "IY1"], 34), L.place(["S", "IY1"], 34, e, s); assert free[0][1] < 18 and abs(heard[0][1] - 24) <= 3   # tres centésimas, un fotograma
    for ph, n in ((L.pron("screwdriver"), 60), (L.pron("bike"), 9), (["AH0"], 3)):
        sp = L.place(ph, n); assert sp[0][0] == 0 and sp[-1][1] == n and all(a[1] == b[0] and a[1] >= a[0] for a, b in zip(sp, sp[1:]))


# ---------------------------------------------------------------- la boca de cada fotograma
TEXT = "You finished the bike. Mom bought five more waffles for the whole family! Now stop. It is ^fucking^ broken, and nobody came."


def test_la_boca_de_cada_fotograma():
    words, n = _words(TEXT); r = L.track(words, n, 30); m, lv = r["mouth"], r["level"]
    assert len(m) == len(lv) == n and set(m) <= {".", *L.OPEN} and len(set(m)) >= 9
    for f in range(n): assert (m[f] == ".") == (lv[f] == 0.0) and (m[f] == "m") == (lv[f] == 0.001) and 0 <= lv[f] <= 1
    for w in words:   # se cierran los labios en las emes, bes y pes, y toda palabra abre la boca
        span = m[max(0, w["s"] - 1):w["e"] + 2]; assert re.search("[aAoeurslhtfk]", span), w
        if "^" not in w["w"] and any(p in ("M", "B", "P") for p in L.pron(w["w"])): assert "m" in span, (w, span)
        if any(p in ("F", "V") for p in L.pron(w["w"])) and "^" not in w["w"]: assert "f" in span, (w, span)
    assert m[: words[0]["s"] - 2] == "." * (words[0]["s"] - 2) and m[-4:] == "...."
    lone = [f for f in range(1, n - 1) if m[f] not in ".mf" and m[f - 1] != m[f] != m[f + 1] and m[f - 1] not in ".mf" and m[f + 1] not in ".mf"]; assert not lone, [(f, m[f - 2:f + 3]) for f in lone]   # nada tiembla


def test_lo_que_lleva_pitido_no_se_lee_en_los_labios():
    words, n = _words("It is ^fucking^ broken."); r = L.track(words, n, 30); w = words[2]; assert set(r["mouth"][w["s"] + 1:w["e"]]) <= {"a", "s", "k"}


def test_los_golpes_son_palabras_con_peso_y_no_se_amontonan():
    words, n = _words(TEXT); loud = {"bike", "waffles", "broken"}; A = L.track(words, n, 30, loud=loud)["accents"]; assert A == sorted(A) and len(A) >= 5
    assert all(b[0] - a[0] >= 0.52 - 1e-3 for a, b in zip(A, A[1:])) and all(0 < k <= 1 for _, k in A) and max(k for _, k in A) == 1.0
    said = [next(w["w"] for w in words if w["s"] / 30 - 0.02 <= at <= (w["e"] + 1) / 30 + 0.02).strip(".,!^").lower() for at, _ in A]
    assert not set(said) & {"the", "is", "it", "for", "and", "you"} and loud <= set(said), said


def test_las_palabras_amarillas_del_titular_van_con_fuerza():
    sc = [{"visual": {"beats": [{"head": "ONE SCREW", "hi": "LEFT"}, {"head": "OFF AND", "hi": "ON AGAIN"}]}}, {"visual": {}}]; assert L.headline_words(sc) == {"left", "again"}


def test_si_la_boca_nueva_falla_el_video_sale_con_la_de_siempre():
    src = inspect.getsource(run); i = src.index("headline_words(tl[\"scenes\"])"); assert "try:" in src[i - 500:i] and "mouth_failed" in src[i:i + 700] and "voiceLevel=m[\"level\"]" in src[i:i + 400]


# ---------------------------------------------------------------- el dibujo y la actuación
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true }); globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "boca-")), "s.mjs");
await build({ stdin: { contents: 'export * from "./ClaySpeech"; export {VOICE, PEAK, SOFT, hits, headNod, hearNod, accentCurve, talkGesture, onVoice, strongBeat} from "./Natural"; export {shrugUp} from "./Attitudes"; export {yesNo} from "./Body"; export {mouthFor} from "./Gestures"; export {thingAndFace, seenPoints, THING_MOST} from "./Framing"; export * as THREE from "three";', resolveDir: path.resolve("src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const M = await import(pathToFileURL(out).href), { THREE, VOICE } = M, res = {};
const draw = (v, amount, who = "beard", mood = "happy", before = v) => { const ops = []; const c = new Proxy({}, { get: (_, k) => (...a) => { ops.push([k, ...a.map((x) => (typeof x === "number" ? Math.round(x * 10) / 10 : x))]); }, set: (_, k, v2) => { ops.push([k, v2]); return true; } }); M.setViseme(v, before); M.drawLips(c, who, amount, mood); return JSON.stringify(ops); };
const LET = Object.keys(M.LIPS); res.letters = LET; res.shapes = {}; for (const who of ["beard", "muzzle"]) for (const mood of ["happy", "angry", "sad", "shock"]) res.shapes[who + mood] = new Set(LET.map((v) => draw(v, 0.7, who, mood))).size;
res.closed = [draw("m", 0.001) === draw("m", 0), draw("m", 0.001) === draw("m", 0.001, "beard", "angry"), draw(".", 0) === draw("m", 0)];
res.half = [draw("A", 1, "beard", "happy", "e") === draw("A", 1), draw("A", 1, "beard", "happy", ".") === draw("A", 1)];
// celebrar cierra los labios si la voz lo dice; gritar o reírse, no
M.setViseme("m", "a"); res.gesture = ["cheer", "point", "scream", "laugh"].map((p) => M.mouthFor({ pose: p, mood: "happy", bt: 1.1 }, 0.001)); M.setViseme("A"); res.old = M.mouthFor({ pose: "cheer", mood: "happy", bt: 1.1 }, 0.02);
// golpes de la voz
VOICE.list = [[1, 1], [2, 0.5], [3, 0.95], [4, 0.9]]; VOICE.start = 0.4; const H = M.hits(3.9, 77).concat(M.hits(1.9, 77)); res.hits = H.map((h) => [h.at + M.PEAK * h.dur + VOICE.start, h.kind, h.amp]); res.soft = M.SOFT;
const nod = []; for (let t = 0; t < 4.4; t += 1 / 30) nod.push([t + VOICE.start, M.headNod(t, 77, 1), M.hearNod(t, 5)[0] + Math.abs(M.hearNod(t, 5)[1])]); res.nod = nod;
// un gesto en bucle (vuelta de 2,3 s, golpe a los 0,2) y el dedo que señala
VOICE.list = [[0.9, 0.8], [1.5, 0.9], [2.1, 0.5], [3.4, 1], [8.9, 0.95], [9.6, 0.9]]; VOICE.start = 0.4; res.loop = []; for (let t = 0; t < 11; t += 1 / 30) { const [c, n] = M.onVoice(t, 2.3, 0.2); res.loop.push([t, c, n, M.shrugUp(c, n), M.strongBeat(t, 77)]); }
VOICE.list = null; res.free = [M.onVoice(5, 2.3, 0.2), M.strongBeat(1, 77)]; res.before = [M.hits(3, 77).length, M.hearNod(1, 5)];
res.yesno = {}; for (const ps of ["nod", "shake_head"]) { res.yesno[ps] = []; for (let t = 0; t < 4; t += 1 / 30) { const h = new THREE.Group(), b = new THREE.Group(); M.yesNo(ps, t, h, b); res.yesno[ps].push([h.rotation.x, h.rotation.y]); } }
// la cara y la cosa, enteras y entre el titular y los subtítulos
const frame = (x0, x1, y0, y1) => { const c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 100); c.position.set(0.4, 1.6, 9); c.lookAt(0.1, 1.2, 0); c.updateMatrixWorld(); const b = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [-0.3, 0.3]) b.push(new THREE.Vector3(x, y, z)); const ok = M.thingAndFace(c, b, 0.5), p = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [-0.3, 0.3]) { const v = new THREE.Vector3(x, y, z).project(c); p.push([(v.x + 1) * 540, (1 - v.y) * 960]); } return [ok, Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; };
res.shot = [frame(-0.4, 0.6, 1.2, 2.1), frame(-0.35, 0.3, 1.3, 2.0), M.thingAndFace(new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 100), [], 0)];
{ const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), hat = new THREE.Mesh(new THREE.BoxGeometry(1, 9, 1)); hat.visible = false; g.add(a, hat); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromPoints(M.seenPoints(g, [])); res.seen = [b.max.y - b.min.y, M.seenPoints(g, []).filter((v) => Math.abs(v.x) > 0.4 && Math.abs(v.y) > 0.4).length]; }
console.log("JSON" + JSON.stringify(res));
"""


@pytest.fixture(scope="module")
def js():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=240); assert "JSON" in p.stdout, p.stderr[-1500:]
    return json.loads(p.stdout.split("JSON", 1)[1])


def test_cada_sonido_tiene_su_dibujo(js):
    assert set(js["letters"]) == set(L.OPEN) - {".", "m"} and set(L.SHAPE.values()) <= set(L.OPEN)
    assert all(n == len(js["letters"]) for n in js["shapes"].values()), js["shapes"]
    assert js["closed"] == [False, False, True] and js["half"] == [False, False]   # apretados ≠ cerrada en reposo; el primer fotograma, a medio camino


def test_el_gesto_no_le_quita_la_boca_a_la_voz(js):
    cheer, point, scream, laugh = js["gesture"]; assert cheer == point == 0.001 and scream > 0.3 and laugh > 0.3 and js["old"] > 0.05


def test_las_manos_y_la_cabeza_golpean_en_la_palabra(js):
    assert all(min(abs(at - v) for v in (1, 2, 3, 4)) < 0.01 for at, *_ in js["hits"]); by = {round(at): (k, a) for at, k, a in js["hits"]}
    assert by[2][0] == 5 and by[4][1] > by[2][1]                       # la floja solo la marca la cabeza
    n = np.array(js["nod"]); t, me, him = n.T
    for at in (1, 3, 4): q = np.abs(me) * (abs(t - at) < 0.4); assert abs(t[q.argmax()] - at) < 0.12, at
    k = abs(him) > 0.02; assert k.any() and all(min(abs(x - v) for v in (1, 3, 4)) < 1.0 for x in t[k]); assert js["before"][0] and js["before"][1] == [0, 0]


def test_el_plano_corto_ensena_la_cara_y_la_cosa_enteras(js):
    for ok, x0, x1, y0, y1 in js["shot"][:2]: assert ok and x0 > 20 and x1 < 1060 and y0 > 560 and y1 < 1480, (x0, x1, y0, y1)
    assert js["shot"][2] is False and abs(js["seen"][0] - 1) < 1e-6 and js["seen"][1] == 0   # ni el gorro escondido ni las esquinas vacías de la caja
    toon = (RENDER / "src/Toon3D.tsx").read_text(encoding="utf-8"); assert "thingAndFace(" in toon and "seenPoints(" in toon


def test_el_salon_tiene_libros_y_la_alarma_y_el_timbre_estan_dibujados():
    toon, kit = (RENDER / "src/Toon3D.tsx").read_text(encoding="utf-8"), (RENDER / "src/KitSets.ts").read_text(encoding="utf-8"); i = toon.index("function living("); assert "bookshelf(" in toon[i:i + 9000]
    for p in ("smoke_alarm", "doorbell_door"): assert p in kit


# ---------------------------------------------------------------- lo que lleva en la mano existe
def test_un_objeto_de_mano_que_no_existe_se_rechaza():
    from cutaway.engine import catalogo as C
    from cutaway.engine import validate as V
    ep = lambda p, day="2026-12-27": {"format": "humor", "episode_id": f"{day}-x-01-en", "scenes": [{"id": "s1", "visual": {"beats": [{"graphic": [{"type": "mascot", "who": "earl", "prop": p}]}]}}]}
    def errs(e): out = []; V._hand_rules(e, out); return out
    assert any("mano sale vacía" in x for x in errs(ep("lettuce_letter"))) and not errs(ep("lettuce_letter", "2026-12-19"))
    for p in ("smartphone", "beer", "whistle", "pizza", "crown", "none", "banana"): assert p in C.any_hand_prop() and not errs(ep(p)), p
    assert "_hand_rules(ep, errs)" in inspect.getsource(V.validate)


def test_no_parpadea_dos_veces_seguidas(js):
    src = (RENDER / "src/ClayEyes.ts").read_text(encoding="utf-8"); assert "taken?.some((q) => Math.abs(q - s) < 0.55)" in src and "blinkAt(t, fx, ps || kb ?" in src


# ---------------------------------------------------------------- parpadeos y saltos en un vídeo hecho
def test_el_buscador_encuentra_un_parpadeo_y_un_salto_y_no_se_queja_de_lo_que_se_mueve():
    import importlib.util
    pytest.importorskip("cv2"); f = Path(__file__).resolve().parents[2] / "scripts/dev/parpadeos.py"
    if not f.exists(): pytest.skip("solo en el repo del motor")
    sp = importlib.util.spec_from_file_location("parpadeos", f); P = importlib.util.module_from_spec(sp); sp.loader.exec_module(P)
    F = np.full((40, P.H, P.W, 3), 90, np.uint8)
    for t in range(40): F[t, 200:260, 10 + 3 * t:40 + 3 * t] = 200      # algo que anda: ni una cosa ni la otra
    assert not P.find(F); F[12, 60:120, 60:120] = 250; F[25:, 300:360, 120:200] = 20; r = P.find(F); kinds = {(k, t) for k, t, *_ in r}; assert kinds == {("parpadeo", 12), ("salto", 25)}, r


def test_los_gestos_en_bucle_van_en_hora_con_la_voz(js):
    """Encogerse de hombros cae en la palabra fuerte, entre dos lejanas da las vueltas que quepan (nunca se para) y ninguna vuelta da un tirón."""
    L = np.array(js["loop"]); t, c, n, up, jab = L.T; key = [float(t[(abs(c - 0.2)).argmin()])]
    hit = [t[i] for i in range(1, len(t)) if c[i - 1] < 0.2 <= c[i]]; assert all(min(abs(h + 0.4 - a) for h in hit) < 0.08 for a in (0.9, 3.4, 8.9)), (hit, key)
    assert max(b - a for a, b in zip(hit, hit[1:])) < 1.6 * 2.3 and (np.diff(n) >= 0).all() and n[-1] >= 4
    assert np.abs(np.diff(up)).max() < 0.36, np.abs(np.diff(up)).max()          # el hombro sube en seis fotogramas, no en uno
    for a in (0.9, 1.5, 3.4): assert jab[abs(t + 0.4 - a).argmin()] > 0.4
    assert abs(js["free"][0][0] - 5 % 2.3) < 1e-6 and js["free"][0][1] == 2 and js["free"][1] is None


# ---------------------------------------------------------------- sí y no con la cabeza, y gestos que no existen
def test_un_gesto_que_no_existe_se_rechaza_y_decir_que_si_o_que_no_se_ve():
    from cutaway.engine import validate as V
    ep = lambda p, day="2026-12-27": {"format": "humor", "episode_id": f"{day}-x-01-en", "scenes": [{"id": "s1", "visual": {"beats": [{"graphic": [{"type": "mascot", "who": "earl", "pose": p}]}]}}]}
    def errs(e): out = []; V._pose_rules(e, out); return out
    assert any("no existe" in x for x in errs(ep("swim"))) and any('"mood": "cry"' in x for x in errs(ep("cry"))) and not errs(ep("swim", "2026-12-19")) and not any(errs(ep(p)) for p in ("nod", "shake_head", "talk", "yell", "surrender"))
    toon = (RENDER / "src/Toon3D.tsx").read_text(encoding="utf-8"); alias = set(re.findall(r"(\w+): \"", re.search(r"POSE_ALIAS[^=]*= \{(.*?)\};", toon, re.S).group(1))); assert alias == V.OLD_POSES | {"nod", "shake_head"}, alias ^ V.OLD_POSES
    rows = {r[0]: r for r in V._SEEN}
    assert re.search(rows["asentir"][1], "Then he nods.") and re.search(rows["negar con la cabeza"][1], "She shakes her head.") and not re.search(rows["asentir"][1], "He nods off")


def test_la_cabeza_dice_que_si_o_que_no(js):
    yes, no = (np.array(js["yesno"][k]) for k in ("nod", "shake_head")); t = np.arange(len(yes)) / 30
    assert yes[:, 0].max() > 0.35 and abs(yes[:, 1]).max() == 0 and ((yes[1:-1, 0] > yes[:-2, 0]) & (yes[1:-1, 0] >= yes[2:, 0]) & (yes[1:-1, 0] > 0.1))[t[1:-1] < 1.2].sum() == 3      # dos cabezadas y una pequeña
    assert no[:, 1].max() > 0.33 and no[:, 1].min() < -0.33 and (np.diff(np.sign(no[(t > 0.1) & (t < 1.3), 1])) != 0).sum() >= 4                                                     # a un lado y a otro
    assert max(np.abs(np.diff(yes[:, 0])).max(), np.abs(np.diff(no[:, 1])).max()) < 0.24


# ---------------------------------------------------------------- «ONE SCREW LEFT» entero (26-12-2026): el sol salía delante de los cerros y la caja flotaba
def test_el_sol_sale_por_detras_de_los_cerros_y_la_caja_esta_en_el_suelo():
    kit = (RENDER / "src/KitSets.ts").read_text(encoding="utf-8"); far = float(re.search(r"sunrise\(A, k, x, z, ry, o\) \{ const F = Math\.max\(1, (\d+) /", kit).group(1)); assert 222 < far < 262      # cerros a 150–220 m, cúpula del cielo a 265
    box = re.search(r"export function boxNote\(.*?\n\}", (RENDER / "src/Pieces4.ts").read_text(encoding="utf-8"), re.S).group(0)
    half, tall = float(re.search(r"y = ([\d.]+) \* s", box).group(1)), float(re.search(r"k\.box\(1\.7, ([\d.]+),", box).group(1)); assert abs(half - tall / 2) < 1e-6
