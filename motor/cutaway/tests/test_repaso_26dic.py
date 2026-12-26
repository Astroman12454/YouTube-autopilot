"""Repaso de los doce guiones del 26-12-2026 con el motor de esa noche: lo que se vio mal, arreglado en el motor para todos los vídeos."""
import json
import re
from pathlib import Path

from cutaway.engine import validate as V

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")


def test_le_duele_la_espalda_tiene_su_gesto():
    assert "sore" in V.POSES_3D and '"sore"' in read("Toon3D.tsx") and "  sore: ({ p, q, t, bt, e }, flat) =>" in read("Gestures.ts") and "painPass(" in read("Cartoon.ts")
    row = {r[0]: r for r in V._SEEN}["dolor de espalda"]; assert V._SEEN_SINCE[row[0]] == "2026-12-27" and row[2][0] == "sore"
    for said in ("Your back hurts.", "He threw out his back.", "My back is killing me."): assert re.search(row[1], said, re.I), said
    assert not re.search(row[1], "You go back home.", re.I) and not re.search(row[1], "He comes back.", re.I)


@needs_node
def test_el_pinchazo_da_y_los_ojos_se_aprietan():
    d = _node("console.log(JSON.stringify([0, 0.2, 0.45, 0.53, 0.6, 1.2, 1.5].map((t) => { const p = MOD.G.sorePain(t); return [t, p.x, p.bend, MOD.A.POSE_EYES.sore(t)]; })));", 'export * as G from "./Gestures"; export * as A from "./Attitudes";')
    at = {t: (x, b, e) for t, x, b, e in d}; assert at[0][1] == 0.5 and at[0.45][1] < 0.24 and at[0.6][1] > 0.5 and at[0.45][2] is None and at[0.6][2] == {"shut": 1} and at[1.5][2] is None


@needs_node
def test_el_signo_no_tapa_la_cara_de_nadie_ni_se_corta():
    """El corazón de uno, encima de la cara de la otra madre; y al acercarse la cámara, medio corazón fuera del cuadro."""
    d = _node(r"""const T = MOD.THREE, run = (side, faces, camX = 0) => { const s = new T.Scene(), e = MOD.C.buildEmanata(s, new Set()), h = new T.Vector3(0, 1.5, 0); e.update("love", h, 0.5, side); const c = new T.PerspectiveCamera(30, 9 / 16, 0.1, 100); c.position.set(camX, 1.5, 7); c.lookAt(camX, 1.4, 0); c.updateMatrixWorld(true);
  e.fit(c, h, faces.map((x) => new T.Vector3(x, 1.4, 0)), 0); const q = s.children.find((o) => o.isSprite && o.visible); return q ? q.position.x : null; };
console.log(JSON.stringify({ free: run(1, []), moved: run(1, [0.6]), both: run(1, [0.6, -0.6]), edge: run(1, [], -0.75) }));""", 'export * as C from "./Cartoon";')
    assert abs(d["free"] - 0.54) < 1e-6 and abs(d["moved"] + 0.54) < 1e-6 and d["both"] is None and d["edge"] < -0.4, d
    toon = read("Toon3D.tsx"); assert toon.index("ema.fit(") > toon.index("REACT_ZOOM.has(String(hero.take))) {")      # con la cámara ya quieta


@needs_node
def test_cada_sitio_sabe_de_que_habitacion_es():
    """«The shelves fly by, the cart goes left» es el supermercado de esa historia: ni bodegones ni un cactus al atardecer."""
    P = {p["name"]: p for p in json.loads(read("kit_places.json"))["places"]}; S = [P[n] for n in ("lcgo", "lcwheel", "lcaisle", "fifliv") if n in P]
    d = _node("console.log(JSON.stringify(%s.map((p) => [p.name, MOD.W.roomKind(MOD.W.roomText(p))])));" % json.dumps(S), 'export * as W from "./WallLife";'); k = dict(d); assert k["lcgo"] == k["lcwheel"] == "store" and k["fifliv"] == "living", k


@needs_node
def test_con_los_abrigos_puestos_lleva_dos_zapatos_y_la_bola_es_redonda():
    d = _node(r"""const T = MOD.THREE, n = (big) => { const g = new T.Group(); MOD.P.clothesBall(g, (c) => new T.MeshBasicMaterial({ color: c }), big); let shoes = 0; g.traverse((o) => { if (o.isMesh && o.geometry.type === "SphereGeometry" && o.position.y < 0.12) shoes++; }); return shoes; };
console.log(JSON.stringify({ shoes: [n(false), n(true)], round: [MOD.RB.ballSegments(1)[0], MOD.RB.ballSegments(0.1)[0], MOD.RB.roundSegments(0.9)] }));""", 'export * as P from "./Pieces4"; export * as RB from "./RBox";')
    assert d["shoes"] == [0, 2] and d["round"][0] >= 48 and d["round"][1] == 24 and d["round"][2] >= 40


def test_reaccion_de_cerca_y_muebles_detras():
    info = read("InfoScene.tsx"); assert 'reactCut ? "face"' in info and "const reactCut = !!shot?.extra && !!(cur.b as { insert?: string }).insert" in info
    kit = read("KitSets.ts"); assert '"tv"' in re.search(r"SOLID_AT_HIM = new Set\((.*?)\)", kit).group(1) and "g.userData.along = 0.72 + o.hang" in kit and "o.userData.along ?" in read("Toon3D.tsx")
    assert "chapitas" not in read("Dressing.ts") and "boxers(k, fly)" in read("Pieces10.ts")
