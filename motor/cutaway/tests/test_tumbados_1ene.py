"""1-1-2027 (Luis, 30-12: «hay que seguir mejorando los gráficos, escenarios y personajes y cómo se ven los vídeos»), de ver en movimiento los vídeos de enero: en los planos puestos a mano, quien se tumba queda de cara al público y quien
se cae se queda donde cae (Lying.ts); su sombra es larga (Tidy.longShade); quien tira de otro lo coge (Lying.hauled, Tugs.ts); y a quien va por el aire se le ve la cara (Framing.chinUp)."""
import json

import pytest

from cutaway.tests.test_decorado_30dic import PLACES, rig
from cutaway.tests.test_gestos_31dic import SETUP

ROOM = {"indoor": True, "dress": False, "wall": "#e6d3b0", "floor": "#8a5a3a", "windows": False, "walls": False, "desc": "an empty room for a test"}
STREET = {"indoor": False, "dress": False, "life": False, "ground": "#4a4e5a", "floor": "#4a4e5a", "sky": ["#5aa8e8", "#dff1ff"], "desc": "an empty street for a test"}


def plano(x=0.0, z=0.0, ry=0.0, **o):
    return ["plano", x, z, ry, {"focus": True, "y": 1.0, "pitch": 0.05, "d": 6.2, **o}]


def actor(x, z, ry, who, *seq, **o):
    return ["actor", x, z, ry, {"who": who, "keep": True, "seq": [{"t": t, "pose": p, "mood": m, "prop": "none"} for t, p, m in seq], **o}]


MADE = [
    {"name": "zzlie", **ROOM, "props": [actor(0, 0.1, 0, "hero", (0, "lie", "smug")), plano()]},
    {"name": "zzlieback", **ROOM, "props": [actor(0.2, 0, 3.1, "hero", (0, "lie", "scared")), plano()]},
    {"name": "zzside", **STREET, "props": [actor(0, 0, 0, "gary", (0, "lie", "love")), plano(0, 0, 1.5708)]},
    {"name": "zzfall", **ROOM, "props": [["table", 0.9, 0.35, 0, {"w": 1.5, "d": 0.7, "h": 0.75}], actor(-0.3, 0.3, 0, "gary", (0, "cover", "shock"), (0.35, "fall", "dead"), (1.0, "lie", "dead")), plano(-0.1, 0.2, 0, d=5.6)]},
    {"name": "zzlean", **ROOM, "props": [["actor", 0, 0.2, 0, {"who": "hero", "keep": True, "seq": [{"t": 0, "pose": "cross_arms", "mood": "smug", "rz": -0.2}, {"t": 0.4, "pose": "fall", "mood": "shock"}, {"t": 1.25, "pose": "lie", "mood": "shock"}]}], plano()]},
    {"name": "zzduo", **STREET, "props": [actor(-0.42, 0, 0.15, "hero", (0, "stand", "shock")), actor(0.45, 0, -0.2, "gary", (0, "stand", "happy"), (0.3, "fall", "happy")), plano(d=5.9)]},
    {"name": "zzhaul", **STREET, "props": [actor(0, 0, 0, "gary", (0, "lie", "bored")), actor(-0.05, 0.85, 3.0, "hero", (0, "pull", "angry")), plano(0, -0.15, 1.5708, d=8)]},
    {"name": "zztug", **ROOM, "props": [actor(0, -0.2, 0, "hero", (0, "stand", "scared")), actor(-1.0, -0.25, 0.7, "dad", (0, "pull", "angry")), actor(1.0, -0.25, -0.7, "mom", (0, "pull", "angry")), plano()]},
    {"name": "zzfly", **STREET, "props": [["actor", 0, 0.2, 0.9, {"who": "hero", "keep": True, "rx": 0.8, "y": 0.3, "seq": [{"t": 0, "pose": "hang", "mood": "shock"}]}], plano(d=6)]},
]
JS = SETUP + f"""{json.dumps(MADE)}.forEach((p) => addPlace(p));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eye = () => {{ const v = Vw.VIEW.at[0]; return V(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry)); }};
const face = (r) => {{ const h = r.userData.rig.head, c = h.localToWorld(V(0, 0.3, 0)), f = V(0, 0, 1).transformDirection(h.matrixWorld); return {{ c, to: f.dot(eye().sub(c).normalize()) }}; }}, upright = (r) => {{ const e = r.userData.rig.torso.matrixWorld.elements; return e[5] / Math.hypot(e[4], e[5], e[6]); }}, palm = (r, i) => r.userData.rig.torso.localToWorld(armShot(r.userData.arms[i]).hand.clone()), elbow = (r, i) => r.userData.rig.torso.localToWorld(armShot(r.userData.arms[i]).elbow.clone());
"""
LIE = [n for n in ("pzlie", "pzrug", "gzfloor", "gzlow", "zbnice", "yqbh", "zplive") if n in PLACES]
DROP = [n for n in ("gzlean", "gzfaint", "mcdie", "zpbed", "zbfaint") if n in PLACES]


@pytest.fixture(scope="module")
def floor() -> dict:
    return rig(JS + f"""for (const n of {json.dumps(["zzlie", "zzlieback", "zzside", *LIE])}) {{ const {{ b }} = site(n); at(b, 1.2); const r = cast(b).find((q) => /^(lie|sleep)$/.test(q.userData.act.pose)), f = face(r), v = Vw.VIEW.at[0]; out[n] = {{ to: f.to, u: Vw.seen(v, f.c.x, f.c.y, f.c.z).u, up: upright(r), y: f.c.y }}; }}
for (const n of {json.dumps(["zzfall", "zzlean", *DROP])}) {{ const {{ b }} = site(n); let down = 0, back = 0, jump = 0, was = null; const r = () => cast(b).find((q) => q.parent && (b.s.children.find((g) => g.userData.tumba && g.getObjectById(q.id)))); for (let i = 0; i <= 84; i++) {{ at(b, i / 30, [1.0, 2.4, 3.6]); const q = r(), h = face(q).c; if (h.y < 0.75) down = 1; if (down) back = Math.max(back, h.y); if (was && q.userData.act.pose === "lie") jump = Math.max(jump, h.distanceTo(was)); was = h.clone(); }} const f = face(r()); out["drop_" + n] = {{ down, back, jump, to: f.to, x: f.c.x, z: f.c.z }}; }}""")


def test_whoever_lies_down_faces_the_audience(floor):
    """Atravesado en la pantalla y con la cara a la vista y dentro del cuadro, mire hacia donde mire el sitio; antes, dos suelas y una visera."""
    for n, v in floor.items():
        if not n.startswith("drop_"):
            assert v["to"] > 0.35 and abs(v["u"]) < 0.9 and v["up"] < 0.85 and v["y"] < 1.05, (n, v)


def test_whoever_falls_stays_on_the_floor(floor):
    """De caerse a quedarse tumbado no vuelve a ponerse de pie, ni salta de sitio."""
    for n, v in floor.items():
        if n.startswith("drop_"):
            assert v["down"] and v["back"] < 1.1 and v["jump"] < 0.16 and v["to"] > 0.25, (n, v)


def test_he_falls_in_front_of_the_table_not_through_it(floor):
    v = floor["drop_zzfall"]
    assert not (0.05 < v["x"] < 1.75 and -0.1 < v["z"] < 0.8), v


def test_the_fall_does_not_cross_the_face_of_the_other():
    r = rig(JS + """const { b } = site("zzduo"); at(b, 0.1); const g = who(b, "gary"), e = face(who(b, "hero")).c.clone(); let near = 9; for (let i = 6; i <= 60; i++) { at(b, i / 30); const c = face(g).c; near = Math.min(near, Math.hypot(c.x - e.x, c.y - e.y)); if (i === 30) out.x = c.x - g.userData.rig.torso.getWorldPosition(V()).x; } out.near = near;""")
    assert r["near"] > 0.5 and r["x"] > 0.25, r   # la cabeza, hacia fuera; los pies, hacia él


def test_the_shadow_of_whoever_lies_down_is_long():
    r = rig(JS + """const g = (n, u) => { const { b } = site(n); at(b, u); const r = cast(b)[0], f = feetOf(r); return longShade(r, [f.x, 0, f.z, 0.38]); }; out.lie = g("zzfall", 2.0); out.lounge = g("zzlie", 1.2); out.stand = g("zztug", 1); out.air = g("zzlean", 0.62);""")
    L = r["lie"]
    assert len(r["stand"]) == 1 and len(L) == 3 and L[0][3] < 0 and L[1][3] < 0 < L[2][3], r
    assert ((L[0][0] - L[2][0]) ** 2 + (L[0][2] - L[2][2]) ** 2) ** 0.5 > 0.9, L
    assert len(r["air"]) == len(r["lounge"]) == 3, r


def test_pulling_him_by_the_feet_holds_his_ankles():
    """«He weighs more than a piano»: tiraba del aire a medio metro del que estaba tumbado."""
    r = rig(JS + """const { b } = site("zzhaul"); for (const u of [0.3, 0.8, 1.6]) { at(b, u); const a = who(b, "hero"), q = who(b, "gary"), K = q.userData.legs.map((l) => l.knee.localToWorld(V(0, -0.24, 0.01))), H = [0, 1].map((i) => palm(a, i)); out[u] = { far: Math.min(Math.max(H[0].distanceTo(K[0]), H[1].distanceTo(K[1])), Math.max(H[0].distanceTo(K[1]), H[1].distanceTo(K[0]))), up: Math.min(...K.map((k) => k.y)), to: face(a).to, his: face(q).to }; }""")
    assert all(v["far"] < 0.2 and v["up"] > 0.3 and v["to"] > 0.2 and v["his"] > 0.35 for v in r.values()), r


def test_pulling_his_arm_holds_his_arm():
    names = ["zztug", *[n for n in ("ddwrap", "rhbreak") if n in PLACES]]
    r = rig(JS + f"""for (const n of {json.dumps(names)}) {{ const {{ b }} = site(n); at(b, 1.5); const S = new THREE.Line3(), p = V(); out[n] = cast(b).filter((q) => q.userData.act.pose === "pull").map((a) => {{ const o = cast(b).filter((q) => q !== a && q.userData.act.pose !== "pull"); return Math.min(...o.flatMap((q) => [0, 1].map((k) => {{ S.set(elbow(q, k), palm(q, k)); const d = [0, 1].map((i) => {{ const h = palm(a, i); return S.closestPointToPoint(h, true, p).distanceTo(h); }}); return Math.min(...d) < 0.18 ? Math.max(...d) : 9; }}))); }}); }}""")
    assert all(d < 0.38 for v in r.values() for d in v) and len(r["zztug"]) == 2, r   # una mano cerrada sobre su brazo y la otra, al lado


def test_flying_behind_the_leash_his_face_is_seen():
    r = rig(JS + """const { b } = site("zzfly"); at(b, 0.8); const q = cast(b)[0], c = new THREE.PerspectiveCamera(40, 0.5625, 0.1, 60), g = b.s.children.find((o) => o.getObjectById(q.id)); c.position.copy(eye()); c.updateMatrixWorld(true); const tall = () => { const h = q.userData.rig.head, v = h.worldToLocal(c.position.clone()); return Math.atan2(v.y - 0.27, Math.hypot(v.x, v.z)); }; out.was = tall(); out.up = camChin(g, c); out.now = tall();""")
    assert r["was"] > 0.5 and r["up"] > 0.3 and r["now"] < 0.3, r


@pytest.mark.skipif("zpbeach" not in PLACES, reason="la correa roja va con las réplicas de enero")
def test_the_leash_is_where_his_hand_is_now():
    """La correa se colocaba antes de posar a quien la lleva: iba donde estaba en el último fotograma dibujado."""
    r = rig(JS + """const end = (b) => { const g = b.s.children.find((o) => o.userData.pieza === "red_leash"); return g.children[0].getWorldPosition(V()); }; const a = site("zpbeach").b; at(a, 2.4); at(a, 0.5); const p = end(a); const c = site("zpbeach").b; at(c, 0.5); at(c, 0.5); out.d = p.distanceTo(end(c));""")
    assert r["d"] < 1e-3, r
