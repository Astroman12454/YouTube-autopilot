"""Se ve lo que se dice (26-12-2026, repaso de otros trece guiones): en la segunda frase en el mismo sitio la cámara se cerraba siempre sobre él y dejaba fuera lo que se
estaba nombrando («THE MOON» sin luna); lo que lleva a su lado se separaba medio metro largo con la cámara de lado, y empujaba y tiraba sin tocar."""
import json
import re
from pathlib import Path

from cutaway.tests.test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")
SETUP = 'const set = (n) => { const b = R.SETS["toon_" + n](); b.s.updateMatrixWorld(true); return b; }, stars = (n) => NM.starsOf(set(n).s);\n'


@needs_node
def test_el_segundo_plano_va_a_lo_que_nombra_la_frase():
    d = _node(SETUP + """const cat = stars("catmoon"), por = stars("gtvporch"), plug = stars("gtvplug");
console.log(JSON.stringify({ moon: !!NM.starFor(cat, "THE MOON"), she: !!NM.starFor(cat, "SHE THINKS ABOUT IT"), you: !!NM.starFor(cat, "ON YOUR KNEES"), his: ["You tape everything", "and then you push it", "You're a genius", "The moon", "She pushes your car", "Your car", "Not the moon"].map(NM.hisDoing),
  three: NM.starsNamed(por, "THREE GRANDMAS").length, all: por.length, plug: plug.map((s) => s.words), cable: !!NM.starFor(plug, "THE BIG PLUG") }));""")
    assert d["moon"] and d["she"] and not d["you"] and d["his"] == [True, True, True, False, False, False, False], d
    assert d["three"] == d["all"] == 2 and d["cable"] and "plug" in d["plug"][0], d
    toon = read("Toon3D.tsx")
    assert 'star = !busy && (punch || (again && !hisDoing(named ?? ""))) && calm' in toon and "const stay = !onStar && again && !punch && calm" in toon and 'has("cel_look") && !stay && !wide' in toon
    assert "sweat.update(false, null, t); stream?.update(false, null, t); dizzy.update(false, null, t);" in toon   # quien no sale en el plano no deja sus gotas en el borde


@needs_node
def test_un_letrero_a_su_lado_no_sale_cortado():
    """«WORTH $9,000,000» con el cartel de «se vende» a su lado: se leía «FOR SAL». Si la frase dice lo que pone, el corte va al cartel; si no, el plano no se cierra."""
    d = _node(SETUP + """const p = stars("pulprice"), c = stars("catmoon"); console.log(JSON.stringify({ price: !!NM.starFor(p, "WORTH $9,000,000"), sale: !!NM.starFor(p, "IT IS FOR SALE"), other: !!NM.starFor(p, "YOU CRY WITH THIS"), read: [NM.starsRead(p), NM.starsRead(c)], text: p[0].text }));""")
    assert d == {"price": True, "sale": True, "other": False, "read": [True, False], "text": "FOR SALE $9,000,000"}, d
    toon = read("Toon3D.tsx")
    assert "(busy || starsTold(stars, named ?? \"\") || readsBeside)" in toon and toon.count("if (seeBeside) beside();") == 2   # y otra vez cuando la cámara se acerca de golpe


@needs_node
def test_lo_que_nombra_cabe_entero_en_el_plano_general():
    d = _node("""const cam = () => { const c = new THREE.PerspectiveCamera(34, 9 / 16, 0.1, 100); c.position.set(0, 1.6, 8); c.lookAt(0, 1.2, 0); c.updateMatrixWorld(); return c; }, X = (c, x) => new THREE.Vector3(x, 1.2, 0).project(c).x, Y = (c) => new THREE.Vector3(-0.35, 0, 0).project(c).y;
const run = (x0, x1) => { const c = cam(), y0 = Y(c), did = F.fitBeside(c, { X: -0.35, Z: 0 }, new THREE.Box3(new THREE.Vector3(x0, 0.6, 0), new THREE.Vector3(x1, 1.8, 0))); return { did, left: X(c, -0.79), right: X(c, 0.09), a: X(c, x0), b: X(c, x1), feet: Y(c) - y0 }; };
console.log(JSON.stringify({ in: run(0.1, 0.6), cut: run(0.9, 1.6), wide: run(0.6, 3.4), other: run(-1.7, -1.1) }));""")
    assert not d["in"]["did"]
    for k in ("cut", "other"): assert d[k]["did"] and d[k]["a"] > -0.96 and d[k]["b"] < 0.96 and d[k]["left"] > -0.96 and d[k]["right"] < 0.96, (k, d[k])
    assert d["wide"]["did"] and d["wide"]["left"] > -0.96 and d["wide"]["b"] < 1.75 and abs(d["wide"]["feet"]) < 1e-6, d["wide"]   # si no caben, él no se sale y los pies no se mueven


@needs_node
def test_lo_que_tiene_al_lado_sigue_al_lado_con_la_camara_de_lado():
    """El enchufe a metro y medio de sus manos y una abuela tapada por él: con la cámara de lado, lo que está más atrás se corría."""
    d = _node(SETUP + """const gap = (n, i, fix) => [0, 1, 2, 3].map((shot) => { const b = set(n), name = "toon_" + n, w = R.personWorld(name, 0.42, 0.33, 0, shot), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); R.poseCamera(c, R.camDef(name), 0, 0, shot, MOD.K.INDOOR_OF?.(name)); c.updateMatrixWorld();
  Object.assign(MOD.B.BEAT, { on: true, x: w.X, z: w.Z, bt: 1, close: 1, skew: fix ? MOD.T.lookSkew(name, shot) : 0, insert: false }); b.ups.forEach((u) => { if (u.near) u(1); }); const q = b.s.children.filter((o) => typeof o.userData.nearX === "number")[i], P = (x, z) => new THREE.Vector3(x, 1.2, z).project(c).x, r = P(q.position.x, q.position.z) - P(w.X, w.Z); MOD.B.BEAT.on = false; MOD.B.BEAT.skew = 0; return r; });
console.log(JSON.stringify({ was: gap("gtvporch", 2, false), now: gap("gtvporch", 2, true), plug: gap("gtvplug", 0, true) }));""", 'export * as B from "./Beat"; export * as K from "./KitSets"; export { lookSkew } from "./Toon3D"; export * as T from "./Toon3D";')
    spread = lambda L: max(L) - min(L)
    assert spread(d["was"]) > 0.35 and spread(d["now"]) < 0.16 and spread(d["plug"]) < 0.2, d
    assert max(d["now"]) < -0.25, d   # la abuela de la izquierda, siempre a su izquierda


@needs_node
def test_empuja_y_tira_tocando():
    d = _node("""const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildRocco3D(k); e.root.visible = true; const at = (pose) => { e.pose({ fx: 0.5, mood: "angry", pose, bt: 1.2, from: "stand", pair: 1, gap: 0.74, wrap: 0 }, 1.2, 0, 0, 0); e.root.updateMatrixWorld(true); return Math.max(...e.root.userData.arms.map((A) => MOD.HW(A).x)); }; console.log(JSON.stringify({ shove: at("shove") }));""", 'export { handWorld as HW } from "./Gestures";')
    assert d["shove"] > 0.62, d   # la puerta está a 0,74 m: las palmas llegan


@needs_node
def test_ni_cuadros_en_la_bodega_ni_tablas_en_el_barro():
    P = {p["name"]: p for p in json.loads(read("kit_places.json"))["places"]}
    d = _node("const T = %s; console.log(JSON.stringify(T.map(([n, t]) => [n, MOD.WL.nowhere(t), MOD.WL.roomKind(t)])));" % json.dumps([[n, f"{n} {P[n]['desc']}"] for n in ("lbshold", "vetwait", "waitingroom", "lbsgate", "bankvault", "saucelab", "police") if n in P]))
    k = {n: (a, b) for n, a, b in d}
    assert k["lbshold"][0] and k["bankvault"][0] and not any(k[n][0] for n in ("vetwait", "waitingroom", "lbsgate", "saucelab", "police")), k
    assert k["vetwait"][1] == k["waitingroom"][1] == "clinic" and k["police"][1] == "police", k   # una pecera en la sala de espera no la convierte en pecera
    kit = read("KitSets.ts"); assert 'String(p.desc ?? "").split(/[,:]/)[0]}`) && floorKind(' in kit   # «a dry lake, … a dock»: el suelo es el del lago


@needs_node
def test_lo_que_coge_se_ve():
    d = _node('console.log(JSON.stringify([["grab", "YOU TAKE HIS WALLET"], ["grab", "YOU CHECK HIS MAIL"], ["grab", "YOU STEAL ONE PACKAGE"], ["grab", "YOU GRAB IT"], ["give", "SHE GIVES YOU A SWEATER"]].map(([p, s]) => MOD.FP.propFromText(p, s) ?? null)));', 'export * as FP from "./FoodProps";')
    assert d == ["wallet", "letter", "parcel", None, "sweater"], d
    assert re.search(r"\bsweater: t\(", read("HandThings.ts")) and '"sweater"' in read("Toon3D.tsx")


def test_cada_uno_vestido_de_lo_que_dice_la_frase():
    from cutaway.engine import roles as R
    for text, hat in (("THE MAILMAN HAD IT", "mail"), ("It's the captain", "captain"), ("And then the pilot sits down", "captain"), ("your bride says no", "veil"), ("The cook quits", "chef")): assert R.hat_for(text) == hat, text
    for text in ("You call the mailman", "The mailman's truck", "The cooked turkey", "The general public", "Your dad had it"): assert R.hat_for(text) is None, text
    m = lambda who, **k: {"type": "mascot", "who": who, **k}
    beat = lambda head, *g: {"at": 0.0, "head": head, "hi": "", "graphic": list(g)}
    B = [beat("THE MAILMAN HAD IT", m("dad")), beat("HE LAUGHS", m("dad")), beat("THE MAILMAN WAVES", m("dad"), m("mom")), beat("THE CHEF CRIES", m("earl"), m("brother", hat="helmet")), beat("THE CAPTAIN", m("doctor"))]
    for k, b in enumerate(B): b["at"] = 2.0 * k
    sc = [{"start": 0, "frames": 300, "words": [], "visual": {"kind": "info", "bg": "toon_x", "beats": B}}]
    assert R.apply({"format": "humor"}, sc) == 3
    assert [[g.get("hat") for g in b["graphic"]] for b in B] == [["mail"], ["mail"], ["mail", None], [None, "helmet"], [None]]
    from cutaway.engine import timeline
    import inspect
    assert "roles.apply(ep, scenes, fps)" in inspect.getsource(timeline)


def test_elige_a_o_b():
    """`choice`: dos botones y un reloj que cuenta tres, dos, uno; suena con la imagen."""
    import numpy as np
    from cutaway.engine import sfx2
    from cutaway.tests.test_look_upgrades import _ep
    from cutaway.engine import validate as V
    e = lambda b: (lambda errs: (V._look_rules(_ep(b), errs), errs)[1])([])
    assert e({"choice": ["CALL MOM", "RUN"]}) == [] and e({"choice": ["ONE"]}) and e({"choice": ["A", "B"]}) and e({"choice": ["CALL MOM", "RUN"], "vs": ["EGO", "WALLET"]})
    band, info = read("BandCards.tsx"), read("InfoScene.tsx")
    assert "export const Choice" in band and '"choice", "poll"' in info and "<Choice a=" in info
    t0, step = (float(re.search(rf"{k} = ([\d.]+)", band).group(1)) for k in ("CHOICE_T0", "CHOICE_STEP"))
    def hits(beat):
        buf = np.zeros((4 * sfx2.S.SR, 2)); sfx2.scene_extras(buf, {"kind": "info", "bg": "navy", "beats": [beat]}, 0, 0.0, 3.6); return buf[:, 0]
    x = hits({"at": 0.0, "choice": ["CALL MOM", "RUN"]}); sr = sfx2.S.SR
    for j in range(3):
        a = int((t0 + step * j) * sr); assert np.abs(x[a:a + int(0.03 * sr)]).max() > 1.5 * np.abs(x[a - int(0.03 * sr):a - 10]).max() + 1e-4, j   # el clic, cuando cambia el número


def test_de_noche_el_sofa_no_cambia_de_color_a_la_mitad():
    """El escalón de la penumbra cruzaba el respaldo del sofá y medio cojín: una mancha gris. La penumbra entera es solo de paredes, techo y suelo."""
    paint = read("Paint.ts"); i = paint.index("vec3 nightRoom("); body = paint[i:paint.index("vec3 gouache(", i)]
    keep = "p0.z > roomLimits.x + 0.05 && abs(p0.x) < roomLimits.z - 0.32"
    assert keep in body and body.index(keep) > body.index("b = max(b, cb);") and body.index(keep) < body.index("float lu =")   # después de las lámparas y antes de apagar el color


@needs_node
def test_nadie_con_la_cara_partida_por_el_borde():
    """El vecino, el banquero y la chica de la perrera, con media cara fuera: o caben enteros o no salen, y él nunca se sale."""
    d = _node("""const cam = () => { const c = new THREE.PerspectiveCamera(34, 9 / 16, 0.1, 100); c.position.set(0, 1.6, 8); c.lookAt(0, 1.2, 0); c.updateMatrixWorld(); return c; };
const man = (x) => { const g = new THREE.Group(), h = new THREE.Group(); g.position.x = x; h.position.y = 1.25; h.scale.setScalar(0.62); h.userData.head = true; h.add(new THREE.Mesh(new THREE.SphereGeometry(0.4))); g.add(h); g.updateMatrixWorld(true); return g; };
const run = (me, xs, own) => { const c = cam(), M = man(me), O = xs.map(man), did = F.wholeFaces(c, M, O, own ?? []), seen = (o) => { const h = F.headAt(c, o); return [+(h.u - h.r).toFixed(3), +(h.u + h.r).toFixed(3)]; }; return { did, me: seen(M), all: O.map(seen), gone: F.cutFaces(c, O).map((o) => O.indexOf(o)) }; };
console.log(JSON.stringify({ ok: run(-0.5, [0.6]), cut: run(-0.5, [1.35]), two: run(0, [-1.35, 1.35]), far: run(-0.5, [2.6]), hopeless: run(-1.0, [1.5, 2.1]), star: run(-0.5, [1.35], [[-0.95, 0.2]]) }));""")
    assert not d["ok"]["did"] and d["ok"]["gone"] == []
    for k in ("cut", "two"): assert d[k]["did"] and d[k]["gone"] == [] and all(-0.96 < a and b < 0.96 for a, b in [d[k]["me"], *d[k]["all"]]), (k, d[k])
    assert not d["far"]["did"] and d["far"]["gone"] == [0]                      # el que apenas asoma, fuera del todo
    assert 1 in d["hopeless"]["gone"] and d["hopeless"]["me"][0] > -1, d["hopeless"]
    assert d["star"]["did"] and d["star"]["me"][0] > -0.96
    toon = read("Toon3D.tsx"); assert "wholeFaces(c, me, [...folk" in toon and "for (const o of cutFaces(cc, facing, many ? 0.34 : undefined))" in toon and "of creatures(b.s)" in toon and "!o.userData.going && !o.userData.big" in toon
