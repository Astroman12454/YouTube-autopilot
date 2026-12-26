"""USAR LO QUE LLEVA (26-12-2026, Tools.ts): `"pose": "use"` con su `prop`. La punta trabaja donde toca, las manos la tienen cogida, los pies no se mueven y el sonido lleva el mismo compás."""
import json
import re
from pathlib import Path

from cutaway.engine import catalogo, foley, validate as V
from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
TS = (SRC / "Tools.ts").read_text(encoding="utf-8")
EXTRA = 'export * as TT from "./Toon3D"; export * as TO from "./Tools"; export * as H2 from "./Hold2"; export * as GA from "./Gait";'


def test_mismo_compas_en_el_dibujo_y_en_el_sonido():
    ts = {m.group(1): float(m.group(2)) for m in re.finditer(r"^  (\w+): \{ T: ([\d.]+),", TS, re.M)}
    assert ts == {n: t for n, (t, _) in foley.TOOLS.items()}
    own = dict(re.findall(r'(\w+): "(\w+)"', TS[TS.index("const OWN"):TS.index("export const useAs")]))
    assert {n: p for n, p in foley.USE_OWN.items() if n != "smartphone"} == own and set(own.values()) <= set(V.POSES_3D)
    for n, (turn, hits) in foley.TOOLS.items():
        ev = foley.events("use", 3.0, prop=n)
        assert all(name in foley.MAKE for _, name, _ in hits) and len(ev) <= 14 and bool(ev) == bool(hits), n
    assert set(catalogo.USE_IS) == set(foley.TOOLS) and any("broom" in how for _, _, how in catalogo.find("sweeping", sites=False))


def test_use_sin_herramienta_se_rechaza():
    def errs(prop):
        m = {"type": "mascot", "who": "earl", "pose": "use", **({"prop": prop} if prop else {})}
        e: list[str] = []; V._pose_rules({"format": "humor", "episode_id": "2026-12-28-x", "scenes": [{"id": "s1", "visual": {"beats": [{"graphic": m}]}}]}, e); return e
    assert not errs("broom") and not errs("hammer") and errs(None) and "broom" in errs("burger")[0]


@needs_node
def test_cada_herramienta_se_usa_de_verdad():
    d = _node("""
const RES = {}, k = new R.Kit(), T3 = MOD.TT, hands = (root) => { const r = []; root.traverse((o) => { if (o.userData.handRig) r.push(o.getWorldPosition(new THREE.Vector3())); }); return r; };
for (const [who, e] of [["earl", R.buildEarl3D(k)], ["rocco", R.buildRocco3D(k)]]) { e.pose({ pose: "stand", mood: "neutral", bt: 1, fx: 0.4 }, 21, 0, 0, 0); let H = 0; e.root.updateMatrixWorld(true); e.root.traverse((o) => { if (o.userData.armSide) H = Math.max(H, o.getWorldPosition(new THREE.Vector3()).y); }); e.root.userData.shY = H;
  for (const n of Object.keys(MOD.TO.TOOLS)) { const F = [], T = MOD.TO.TOOLS[n].T; for (let i = 0; i < 9; i++) { const bt = 0.6 + (i / 8) * T; e.pose({ pose: "use", prop: n, mood: "neutral", from: "stand", bt, fx: 0.4 }, 20 + bt, 0, 0, 0); e.root.visible = true; T3.uprightProps(e.root, 20 + bt); e.root.updateMatrixWorld(true);
      let o = null, head = null; e.root.traverse((q) => { if (q.userData.propName === n && q.visible) o = q; if (!head && q.userData.head) head = q; }); const B = MOD.H2.boxOf(o), box = new THREE.Box3(B.c.clone().sub(B.h), B.c.clone().add(B.h)), near = hands(e.root).map((h) => { const l = o.worldToLocal(h.clone()); return +(box.distanceToPoint(l) * o.getWorldScale(new THREE.Vector3()).x).toFixed(3); }), w = new THREE.Box3().setFromObject(o), hw = head.getWorldPosition(new THREE.Vector3());
      F.push({ near, low: +w.min.y.toFixed(3), at: o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3)), s: +o.getWorldScale(new THREE.Vector3()).x.toFixed(3), feet: MOD.GA.solesOf(e.root).map((v) => +v.y.toFixed(3)), bad: [...o.matrixWorld.elements].some((v) => !Number.isFinite(v)) }); }
    RES[who + " " + n] = F; } }
console.log(JSON.stringify(RES));""", EXTRA)
    two = {"broom", "snow_shovel", "baseball_bat", "golf_club", "plunger", "laptop", "controller"}
    floor = {"broom", "vacuum", "snow_shovel", "plunger", "golf_club"}
    still = {"umbrella", "laptop", "controller", "toothbrush", "tv_remote", "leaf_blower", "hand_fan"}   # estos giran, tiemblan o van cogidos con las dos manos
    for n, F in d.items():
        t = n.split()[1]
        assert not any(f["bad"] for f in F), n
        assert all((max if t in two else min)(f["near"]) < 0.13 for f in F), (n, "la mano no la coge", [f["near"] for f in F])
        assert max(f["s"] for f in F) / min(f["s"] for f in F) < 1.04, (n, "cambia de tamaño")
        assert all(f["low"] > -0.09 for f in F), (n, "se mete en el suelo", [f["low"] for f in F])
        if t in floor:
            assert min(f["low"] for f in F) < 0.12, (n, "no llega al suelo", [f["low"] for f in F])
        if t not in still:
            move = max(max(f["at"][i] for f in F) - min(f["at"][i] for f in F) for i in range(3))
            assert move > 0.04, (n, "no se mueve", move)


def test_va_de_cuerpo_entero_si_llega_al_suelo():
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert toon.count("fullBody(") >= 2 and 'a === "use" && LOW_TOOLS.has' in toon and '"use", "push"' in toon
    assert 'NO_FACE_POSES = ["use", "grab"' in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")   # el acercamiento automático del final dejaba fuera la herramienta
    low = set(re.findall(r'"(\w+)"', TS[TS.index("export const LOW_TOOLS"):TS.index("/** `use` con algo")]))
    assert {"broom", "vacuum", "snow_shovel", "plunger", "golf_club"} <= low <= set(foley.TOOLS)
