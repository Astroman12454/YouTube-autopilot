"""LO QUE LLEVAN PUESTO, A NIVEL DE ESTUDIO (27-12-2026; una hoja con los 27 gorros en Earl, su familia y los mapaches). Debajo del traje de astronauta y de la chaqueta de cocinero se veían rayas rotas
(el bolsillo, los cordones, la cazadora, pintados de blanco sobre blanco); el moño salía por encima del sombrero; la gorra de cartero tapaba los ojos; los botones flotaban a un palmo de la barriga de los
mapaches, y el cristal del casco o del coche dejaba la cara gris."""
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, src

WHO = """const RIGS = { earl: (k) => R.buildEarl3D(k), rocco: (k) => R.buildRocco3D(k), papa: (k) => R.buildRocco3D(k, { role: "dad", fur: 0x7a7f88, hood: 0x7a5a3a, scarf: null, glasses: true, stache: true }), dad: (k) => R.buildFamily3D(k, "dad"), mom: (k) => R.buildFamily3D(k, "mom"), brother: (k) => R.buildFamily3D(k, "brother"), sister: (k) => R.buildFamily3D(k, "sister"), girlfriend: (k) => R.buildFamily3D(k, "girlfriend"), cop: (k) => R.buildFamily3D(k, "cop") };
const dressed = (n, pose = "stand") => { const k = new R.Kit(), a = RIGS[n](k); CT.setHatKit(() => k); a.pose({ pose, mood: "happy", bt: 1, bd: 2, fx: 0.5, turn: -0.4 }, 1, 0, 0, 0); a.root.visible = true; k.s.updateMatrixWorld(true); let torso = null, head = null; a.root.traverse((o) => { if (!torso && o.userData.head) { head = o; torso = o.parent; } });
  const hat = (h) => { CT.hatPass(a.root, h, 9); k.s.updateMatrixWorld(true); }, box = (m, at) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(at.matrixWorld.clone().invert().multiply(m.matrixWorld)); }, worn = () => torso.children.filter((o) => o.isMesh && o.visible && !o.userData.armSide && !o.userData.addon); return { k, a, torso, head, hat, box, worn }; };
"""


@needs_node
def test_debajo_del_traje_no_asoma_la_ropa_de_calle():
    d = _node(CLEAN + WHO + """const W = {}; for (const n of ["earl", "rocco", "papa", "dad", "mom", "brother", "girlfriend"]) for (const pose of ["stand", "think"]) { const q = dressed(n, pose), was = q.worn().length; q.hat("helmet"); const on = q.worn().map((m) => { const b = q.box(m, q.torso); return +(b.max.y - b.min.y).toFixed(2); }); q.hat(undefined); W[n + " " + pose] = { was, on, back: q.worn().length }; } console.log(JSON.stringify(W));""")
    for n, q in d.items():
        assert len([h for h in q["on"] if h > 0.55]) == 1 and all(h < 0.12 for h in q["on"] if h <= 0.55), (n, q)   # el cuerpo y, como mucho, la cintura
        assert q["back"] == q["was"], (n, q)   # al quitárselo vuelve su ropa


@needs_node
def test_los_botones_en_la_tela_y_la_ropa_del_oficio_limpia():
    d = _node(CLEAN + WHO + """const W = {}; for (const n of ["earl", "rocco", "papa", "dad", "brother"]) for (const pose of ["stand", "think"]) for (const h of ["chef", "captain", "army"]) { const q = dressed(n, pose); q.hat(h); const g = q.torso.children.find((o) => o.userData.addon && o.visible && o.children.length > 5), body = q.worn().find((m) => { const b = q.box(m, q.torso); return b.max.y - b.min.y > 0.55; });
const ray = new THREE.Raycaster(), gap = g.children.filter((o) => o.isMesh && o.geometry.type === "SphereGeometry").map((o) => { const a = q.torso.localToWorld(new THREE.Vector3(o.position.x || 0.004, o.position.y, 0.9)), c = q.torso.localToWorld(new THREE.Vector3(o.position.x || 0.004, o.position.y, 0)); ray.set(a, c.sub(a).normalize()); const p = ray.intersectObject(body, false)[0]; return p ? +(o.position.z - q.torso.worldToLocal(p.point).z).toFixed(3) : 9; });
W[[n, pose, h].join(" ")] = { gap, tall: q.worn().filter((m) => { const b = q.box(m, q.torso); return b.max.y - b.min.y > 0.4 && b.min.y > -0.2; }).length, hem: q.worn().filter((m) => m.geometry.type === "CylinderGeometry").map((m) => m.material.color.getHexString()), body: body.material.color.getHexString() }; } console.log(JSON.stringify(W));""")
    for n, q in d.items():
        assert q["gap"] and max(abs(x) for x in q["gap"]) < 0.03, (n, q["gap"])   # flotaban a 13 cm en los mapaches
        assert q["tall"] == 1, (n, q)   # la cazadora de Earl abierta sobre la camiseta, no
        if n.startswith("rocco"):
            assert q["hem"] == [q["body"]], (n, q)   # el elástico de la sudadera, también inclinado hacia delante


@needs_node
def test_debajo_de_un_sombrero_no_asoma_nada_y_los_ojos_se_ven():
    d = _node(CLEAN + WHO + """const { HT } = MOD, W = {}, seen = (q, test) => { let n = 0; q.head.traverse((o) => { if (!test(o)) return; for (let p = o; p && p !== q.head; p = p.parent) if (!p.visible) return; n++; }); return n; };
for (const [n, h, key] of [["mom", "fedora", "crownHair"], ["brother", "sunhat", "crownHair"], ["rocco", "cowboy", "ear"], ["rocco", "party", "ear"], ["rocco", "helmet", "ear"], ["cop", "mail", "ownHat"], ["cop", "headset", "ownHat"]]) { const q = dressed(n), t = (o) => o.userData[key] !== undefined, a = seen(q, t); q.hat(h); const b = seen(q, t); q.hat(undefined); W[n + " " + h] = [a, b, seen(q, t)]; }
const eyes = {}; for (const n of ["earl", "rocco", "dad", "cop", "mom"]) for (const h of ["mail", "captain", "shako"]) { const q = dressed(n), S = HT.skullOf(q.head); q.hat(h); const g = q.head.children.find((o) => o.userData.addon && o.visible), v = new THREE.Vector3(); let low = 9; g.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); q.head.worldToLocal(m.localToWorld(v)); if (v.z > S.c.z + 0.5 * S.R && Math.abs(v.x - S.c.x) < 0.6 * S.R) low = Math.min(low, v.y); } }); eyes[n + " " + h] = +((low - S.eyes[0].y) / S.er).toFixed(2); }
console.log(JSON.stringify({ W, eyes }));""", 'export * as HT from "./Hats";')
    w = d["W"]
    for k in ("mom fedora", "brother sunhat", "rocco cowboy", "cop mail"):
        assert w[k][0] > 0 and w[k][1] == 0 and w[k][2] == w[k][0], (k, w[k])
    for k in ("rocco party", "rocco helmet", "cop headset"):
        assert w[k][1] == w[k][0] > 0, (k, w[k])
    assert min(d["eyes"].values()) > 0.1, d["eyes"]   # la visera, por encima del centro del ojo


def test_un_cristal_son_sus_reflejos():
    """Un velo del 12 % se come los negros: la cara de quien va detrás salía gris."""
    assert 'has("clean_frame") ? 0.02 : 0.12)' in src("Pieces16.ts") and 'opacity: has("clean_frame") ? 0.04 : 0.16' in src("Pieces.ts") and src("Toon3D.tsx").count('opacity: has("clean_frame") ? 0.06 : 0.35') == 2
    assert ".012 + .07 * smoothstep(.5, .53, f) + .68 * smoothstep(.735, .775, f)" in src("Hats.ts")
    c = src("Cel.ts"); assert "m.castShadow && !tiny(m)" in c and "< 0.034" in c   # un botón no deja una mota al lado
    assert "!(sp.gown && has(\"clean_frame\"))" in src("Toon3D.tsx")   # la novia, de blanco entera
