"""ENSAYO SIN DIBUJAR (C-75, C-76) y control de color (C-77), 26-12-2026: lo que se mide y los tirones de cámara que encontró en 29 vídeos."""
import json
import re
from pathlib import Path

import numpy as np

from cutaway.engine import color_qa, ensayo
from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
Q0, E0 = [0, 0, 0, 1], [6.7, 3.77, 0, 0]


def row(f, x=0.0, e=None, **k):
    return {"f": f, "id": "toon_x|0", "p": [x, 1.5, 9.0], "q": Q0, "v": 35.0, "e": e or E0, "who": [], "hits": [], "bt": f / 30, "m": None, "i": False, "fx": None, **k}


def test_un_salto_de_camara_se_ve_y_uno_pedido_no_cuenta():
    rows = [row(f, 0.003 * f, [6.7, 3.77, 0.2 if f >= 30 else 0.0, 0]) for f in range(60)]
    c = ensayo.camera(rows); assert [j[0] for j in c["jumps"]] == [30] and 100 < c["jumps"][0][1] < 120
    assert not ensayo.camera(rows, {30})["jumps"]
    assert ensayo.camera([row(f) for f in range(60)])["still_pct"] == 100 and c["still_pct"] < 5
    # los cuatro saltos seguidos de la moneda en la gorra están escritos en la cámara de ese sitio
    assert ensayo.cuts_of({"scenes": [{"start": 100, "frames": 60, "visual": {"beats": [{"at": 1, "bg": "toon_qtflash", "insert": "plano"}]}}]}) == {130, 138, 146, 154}


def test_cuerpos_y_caras_se_cuentan_por_frase():
    props = {"scenes": [{"start": 0, "frames": 60, "visual": {"beats": [{"at": 0, "on": "table"}, {"at": 1, "on": "truck"}]}}]}
    rows = [row(f, who=[["rocco", "talk", [0.95, 0, 0.3]]], hits=[["rocco", "talk", "brazo", "table", 0.12, "Box", [0, 1, 0]]] if f % 6 == 0 else [], pop=["-person@1.0,1.0,0.2"] if f == 20 else []) for f in range(60)]
    r = ensayo.report(props, rows); assert [(q["beat"], q["cm"], q["n"]) for q in r["bodies"]] == [(0, 12.0, 5), (1, 12.0, 5)]
    assert r["faces"] == [(0, 60, "rocco", "cortada")] and r["pops"][0][0] == 20
    w = ensayo.warnings(props, r); assert any("dentro de table (12 cm)" in x for x in w) and any("sale de golpe (person)" in x for x in w)


def test_medir_nunca_para_un_video(tmp_path):
    (tmp_path / "props.json").write_text("{}", encoding="utf-8")
    assert ensayo.check(tmp_path / "props.json", tmp_path / "ensayo.json") == [] and not (tmp_path / "ensayo.jsonl").exists()
    run = (SRC.parents[1] / "engine/run.py").read_text(encoding="utf-8"); assert run.index("ensayo.check, props_path") < run.index("render(props_path, silent") and "rehearsal.result() if rehearsal" in run


def test_se_ensaya_un_guion_sin_gastar_nada(tmp_path, monkeypatch):
    from cutaway.engine import run
    calls = []; monkeypatch.setattr(run, "produce", lambda ep, out, voice, draw: calls.append((voice, draw)))
    (tmp_path / "props.json").write_text('{"total_frames": 9}', encoding="utf-8"); (tmp_path / "ep.json").write_text('{"scenes": []}', encoding="utf-8")
    assert ensayo.props_for(tmp_path / "props.json") == tmp_path / "props.json" and not calls
    assert ensayo.props_for(tmp_path / "ep.json").name == "props.json" and calls == [("silence", False)]


@needs_node
def test_lo_que_mide_el_ensayo():
    """Dentro de un mueble, cuántos centímetros; y fuera, cero. La boca de la caja, el poste y una forma cualquiera."""
    r = _node(r"""
const E = MOD.EE, at = (m, x, y, z) => { m.updateMatrixWorld(true); return +E.depthIn(m, new THREE.Vector3(x, y, z)).toFixed(3); };
const box = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 0.6)); box.position.set(2, 0.4, 0); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2)); pole.position.y = 1; const lathe = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.8], [0, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)), 24));
const s = new THREE.Scene(), g = new THREE.Group(); g.userData.kind = "table"; g.add(box); s.add(g); const who = new THREE.Group(); who.userData.kind = "person"; who.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))); s.add(who);
console.log(JSON.stringify({ box: [at(box, 2, 0.4, 0), at(box, 2.45, 0.4, 0), at(box, 3, 0.4, 0)], pole: [at(pole, 0, 1, 0), at(pole, 0.19, 1, 0.19)], lathe: [at(lathe, 0.1, 0.4, 0.1) > 0.1, at(lathe, 0.6, 0.4, 0)], muebles: E.furniture(s, []).length, apagado: E.ENSAYO }));
""", 'export * as EE from "./Ensayo";')
    assert r["box"] == [0.3, 0.05, 0] and r["pole"] == [0.2, 0] and r["lathe"] == [True, 0] and r["muebles"] == 1 and r["apagado"] is False


@needs_node
def test_la_camara_no_persigue_orejas_ni_saltos():
    """Cada respingo de una oreja bajaba la imagen 28 px, y al saltar saltaba la casa entera (270 px)."""
    r = _node(r"""
const k = new R.Kit(), T3 = MOD.TT, FR = MOD.FF, RES = {}, cam = () => { const c = new THREE.PerspectiveCamera(35, 9 / 16, 0.1, 400); c.position.set(0, 1.5, 10.5); c.lookAt(0, 1.3, 0); c.updateMatrixWorld(); return c; };
for (const [n, e] of [["earl", R.buildEarl3D(k)], ["rocco", R.buildRocco3D(k)]]) { e.root.visible = true; const top = (pose, t, bt) => { const c = cam(); e.pose({ fx: 0.5, mood: "happy", from: pose, pose, bt }, t, 0, 0, 1); e.root.updateMatrixWorld(true); FR.keepHeadsBelowTitle(c, [e.root], 1920, 1400); return c.projectionMatrix.elements[9] * 960; };
  const span = (L) => +(Math.max(...L) - Math.min(...L)).toFixed(1); RES[n] = { quieto: span([...Array(60)].map((_, i) => top("point", 5 + i / 15, 5 + i / 15))), salto: span([...Array(30)].map((_, i) => top("jump", 7 + i / 30, 1 + i / 30))), anda: span([...Array(30)].map((_, i) => top("walk", 7 + i / 30, 1 + i / 30))) }; }
console.log(JSON.stringify(RES));
""", 'export * as TT from "./Toon3D"; export * as FF from "./Framing";')
    for who, q in r.items():
        assert q["quieto"] < 8 and q["salto"] < 8 and q["anda"] < 8, (who, q)


@needs_node
def test_al_acabar_de_acercarse_la_imagen_no_salta():
    r = _node(r"""
const FR = MOD.FF, L = []; for (let z = 0; z <= 6; z += 0.02) { const c = new THREE.PerspectiveCamera(35, 9 / 16, 0.1, 400); c.position.set(1.2, 1.5, 11); c.lookAt(0, 1.3, 0); c.updateMatrixWorld(); FR.followIn(c, { X: -0.5, Z: z }, 1.98); const p = new THREE.Vector3(-0.5, 1.2, z).project(c); L.push([p.x * 540, p.y * 960]); }
console.log(JSON.stringify({ most: Math.max(...L.slice(1).map((q, i) => Math.hypot(q[0] - L[i][0], q[1] - L[i][1]))), fin: L.length }));
""", 'export * as FF from "./Framing";')
    assert r["most"] < 9, r


@needs_node
def test_quien_habla_corta_con_el_plano():
    r = _node(r"""
const S = [{ start: 100, frames: 120, turns: [{ from: 100, who: "main" }, { from: 163, who: "loretta" }, { from: 190, who: "main" }], visual: { beats: [{ at: 0 }, { at: 2 }] } }], at = (f) => MOD.EP.turnAt(S, f)?.who; console.log(JSON.stringify([159, 160, 163, 189, 190].map(at)));
""", 'export * as EP from "./Speech";')
    assert r == ["main", "loretta", "loretta", "loretta", "main"]


@needs_node
def test_la_gente_del_sitio_decide_el_cuadro_una_vez():
    """Bailaban y, según se balanceaban, el cuadro metía a tres o a cuatro. La marca va con su sitio: si se les mueve de lado, también."""
    r = _node(r"""
const FR = MOD.FF, g = new THREE.Group(), h = new THREE.Group(); h.userData.head = true; h.position.y = 1.4; h.add(new THREE.Mesh(new THREE.SphereGeometry(0.3))); g.add(h); const c = new THREE.PerspectiveCamera(35, 9 / 16, 0.1, 400); c.position.set(0, 1.5, 10); c.updateMatrixWorld();
const live = FR.headAt(c, g).u; FR.holdHeads([g]); h.position.x = 0.5; g.updateMatrixWorld(true); const held = FR.headAt(c, g).u; g.position.x = 1; g.updateMatrixWorld(true); const moved = FR.headAt(c, g).u; console.log(JSON.stringify([live, held, moved].map((v) => +v.toFixed(3))));
""", 'export * as FF from "./Framing";')
    assert r[0] == r[1] == 0 and r[2] > 0.3


@needs_node
def test_con_otro_al_lado_la_mesa_va_detras():
    r = _node(r"""
const B = MOD.BB.BEAT, s = new THREE.Scene(), g = new THREE.Group(); g.userData.kind = "table"; g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.8))); g.children[0].position.y = 0.4; g.position.set(0.1, 0, 0.5); s.add(g); s.updateMatrixWorld(true);
const mv = MOD.TT.elbowRoom(s, [{ X: -0.5, Z: 0.9 }, { X: 0.55, Z: 0.9 }], () => false); console.log(JSON.stringify({ z: +g.position.z.toFixed(2), n: mv.length, beat: "two" in B }));
""", 'export * as TT from "./Toon3D"; export * as BB from "./Beat";')
    assert r["n"] == 1 and abs(r["z"] - (0.9 - 0.5 - 0.45)) < 0.02 and r["beat"]
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8"); assert "behindTwo(g)" in kit


@needs_node
def test_los_ojos_que_se_salen_son_suyos():
    """Se montan al usarlos y salían con la luz del decorado y una raya gris."""
    r = _node(r"""
const k = new R.Kit(), e = R.buildEarl3D(k); MOD.CC.takePass(e.root, "eyes_pop", 0.5, 1); const n = []; e.root.traverse((o) => { if (o.userData.st) o.traverse((m) => { if (m.isMesh) n.push(!!m.material.defines && "CEL_CAST" in m.material.defines); }); }); console.log(JSON.stringify(n));
""", 'export * as CC from "./Cartoon";')
    assert len(r) >= 6 and all(r)


def test_el_color_se_mide_como_se_ve():
    def frame(rgb):
        return np.broadcast_to(np.array(rgb, np.uint8), (320, 180, 3)).copy()
    good = frame((90, 140, 200)); good[:, :60] = (230, 180, 120); good[:, 60:90] = (40, 30, 60)
    dark, grey = frame((5, 5, 8)), frame((200, 170, 130)); grey[:, :60] = (45, 45, 45)
    rows = lambda f, n=6: [{"t": i / 2, **color_qa.look(f)} for i in range(n)]
    assert color_qa.verdict(rows(good)) == []
    assert any("negro" in w for w in color_qa.verdict(rows(dark))) and any("sombras grises" in w for w in color_qa.verdict(rows(grey)))
    assert color_qa.verdict(rows(good) + [{"t": 3, **color_qa.look(dark)}] + rows(good)) == []   # un fundido a negro no es un fallo


def test_lo_que_decide_el_cuadro_no_depende_del_fotograma():
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "holdStill(c," in s and "holdHeads(b.s.children" in s and "detailHold" in s
    assert re.search(r"poseCamera\(SIGHT_CAM, camDef\(b\.name\), has\(\"cel_look\"\) \? t - bt : t", s)
    assert (SRC.parent / "tools" / "ensayo.mjs").exists()


@needs_node
def test_las_letras_de_cerca_sin_tirones():
    """La carta de la hipoteca salía un tercio más lejos por unas letras que caían fuera de la pantalla; el oso y el algodón daban un tirón al rozar el subtítulo."""
    r = _node(r"""
const box = [655, 1444]; console.log(JSON.stringify([F.textsFar([557, 1537], box), F.textsFar([700, 1400], box), F.textsFar([600, 3000], box), F.textsUp([700, 1500], 900, box), F.textsUp([700, 1500], 600, box), F.textsUp([700, 1446], 900, box), F.textsUp(null, 900, box)].map((v) => +v.toFixed(2))));
""")
    assert r == [1.24, 1, 1.5, 56, 25, 0, 0]
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); assert "Math.abs(y[0] + y[1] - H) < H" in s and "US = [0, 0.25, 0.5, 0.75, 1]" in s   # solo lo que se ve, y mirado en todo el plano


def _eight(**change):
    say = {1: "You put wheels on your couch.", 2: "Rent is due in one hour.", 3: "Your landlord laughs at you.", 4: "Your neighbor has a real truck.", 5: "The couch passes him.", 6: "Then the hill starts.", 7: "Wait, it has wheels and a ticket? It's a car. You built a car.", 8: "So you put wheels on the fridge."}
    say.update(change.get("say", {})); who = {3: "boss", 4: "secondary"}; who.update(change.get("who", {}))
    return {"format": "humor", "exp": {"format": "eight_beats"}, "scenes": [{"id": f"s{k}", "step": change.get("step", {}).get(k, k), "narration": say[k], "visual": {"beats": [{"graphic": [{"type": "mascot", "who": "earl"}, *([{"type": "mascot", "who": who[k]}] if who.get(k) else [])]}]}} for k in say]}


def test_guion_en_ocho_tiempos():
    from cutaway.engine import experiments, story
    bank = json.loads((SRC.parents[1] / "experiments.json").read_text(encoding="utf-8"))["dims"]["format"]["options"]["eight_beats"]
    assert bank["test_only"] and experiments
    assert story.story_errors(_eight()) == []
    bad = lambda **k: " ".join(story.story_errors(_eight(**k)))
    assert "van en orden" in bad(step={2: 3, 3: 2}) and "falta 4" in bad(step={4: 5}) and "de 1 a 8" in bad(step={4: None})
    assert "quien duda sale en plano" in bad(who={3: None}) and "Wait… what?" in bad(say={7: "Then the cop leaves."}) and "comparación" in bad(say={7: "Wait, what?"})
    assert "vuelve al principio" in bad(say={8: "Everybody claps."})
    other = _eight(); other["exp"] = {"format": "story"}; assert story.story_errors(other) == []
