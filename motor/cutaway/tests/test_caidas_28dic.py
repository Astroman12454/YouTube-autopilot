"""CAÍDAS Y RESBALONES (28-12-2026, Luis: «hay que mejorar las caídas y los resbalones y eso»).

Había una sola caída para todo —tieso, girando alrededor de los pies como un tablón— y el desmayado se iba de espaldas hacia el fondo. Ahora la frase elige (`engine/spills.py`), cada una se dibuja por fotogramas clave
(`Spills.ts`), el cuerpo se apoya en el suelo sea quien sea, y el sonido, el polvo, la sacudida y las estrellas van con sus golpes."""
import json
import re

import numpy as np
import pytest

from cutaway.engine import foley, spills

from .test_fumado_borracho_28dic import BODY, M
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import src

MODS = M + ' export * as SP from "./Spills"; export * as FXS from "./SpillFx"; export * as TH from "./SlipThings";'
RUN = BODY + "const { SP, FXS, TH } = MOD, GARY = () => quien((k) => R.buildGary3D(k)), KINDS = Object.keys(SP.SPILLS), cae = (q, kind, f, more = {}) => pon(q, { pose: 'fall', spill: kind, mood: 'shock', bt: f / 30, bd: 3, ...more }, 9 + f / 30);\n"


# ------------------------------------------------------------------ la imagen y el sonido, con los mismos números
@needs_node
def test_los_golpes_del_dibujo_y_los_del_sonido_son_los_mismos():
    cases = [dict(kd=k, dur=d, path=p, cover=c, on=o) for k in spills.KINDS for d in (None, 0.7, 0.9, 1.3, 1.6, 2.4, 6.0) for p, c in ((False, False), (True, False), (False, True)) for o in (None, "banana", "puddle")]
    d = _node(RUN + "const C = %s; console.log(JSON.stringify({ hits: C.map((c) => SP.hitsOf({ pose: 'fall', spill: c.kd, bt: 0, bd: c.dur ?? undefined, path: c.path || undefined, cover: c.cover, thing: c.on ?? undefined })), names: SP.SPILL_POSE, cover: Object.fromEntries(KINDS.map((k) => [k, SP.SPILLS[k].cover])), plop: SP.PLOP_AT, things: TH.THINGS }));" % json.dumps(cases), MODS)
    assert d["names"] == spills.NAMES and d["cover"] == spills.COVER and d["plop"] == foley.PLOP_AT and set(d["things"]) == set(spills.THINGS)
    for c, js in zip(cases, d["hits"]):
        py = spills.hits(c["kd"], c["dur"], c["path"], c["cover"], c["on"])
        assert len(js) == len(py) and all(abs(a - b) < 1e-6 and v == w for (a, v), (b, w) in zip(js, py)), (c, js, py)
    lead = float(re.search(r"const CUT_LEAD = ([\d.]+)", src("InfoScene.tsx")).group(1))
    assert lead == spills.CUT_LEAD and "o.lead ?? 0.3" in src("KitSets.ts") and spills.ACTOR_LEAD == 0.3


def test_en_un_plano_corto_el_golpe_llega_a_verse():
    """El desmayo de un plano de 0,9 s se cortaba con él todavía de pie."""
    for k in ("slip", "trip", "plank", "faint", "blast", "splat"):
        for dur in (0.8, 0.9, 1.0, 1.2, 1.6, 3.0):
            big = max(spills.hits(k, dur), key=lambda h: h[1])[0]
            assert big < 0.72 * dur, (k, dur, big)
    assert spills.haste("slip", 3.0) == 1.0 and spills.haste("faint", 0.5) == spills.HASTE and spills.haste("faint", 0.9, True) == 1.0


# ------------------------------------------------------------------ qué caída cuenta la frase
@pytest.mark.parametrize("text,kd", [
    ("you slip.", "slip"), ("rocco slips on a banana peel.", "slip"), ("you hit black ice.", "slip"), ("he trips over a rock.", "trip"), ("you're so drunk you can't walk straight.", "trip"), ("he faceplants.", "plank"),
    ("so do you.", "plank"), ("a lady faints.", "faint"), ("he passes out.", "faint"), ("your knees buckle.", "faint"), ("the turkey explodes.", "blast"), ("you smash right through the wall.", "blast"), ("you tackle him.", "blast"),
    ("you land in a gas station.", "splat"), ("you fall off the roof.", "splat"), ("you roll all the way down the hill.", "tumble"), ("he falls down the stairs.", "tumble"), ("you slide past your gate.", "slide"),
    ("you almost fall.", "close")])
def test_la_frase_elige_la_caida(text, kd):
    assert spills.told(text) == kd == spills.kind(text)


def test_sin_pista_no_se_repite_y_la_cuenta_le_desmaya():
    assert [spills.kind("then this happens", nth=n) for n in range(4)] == ["slip", "trip", "plank", "slip"]
    assert spills.kind("insurance.", "shock") == "faint" and spills.kind("insurance.", "happy") == "slip" and spills.kind("oh no", place="toon_icerink", nth=1) == "slip" and spills.kind("oh no", state="drunk") == "trip"


def test_bajo_techo_nadie_cae_del_cielo():
    """«You laugh so hard you go out the window» lo dejaba caer del techo de la sala de juntas."""
    assert spills.kind("out the window.", inside=True) == "blast" and spills.kind("out the window.") == "splat"
    assert spills.kind("wednesday.", around="you arrive wednesday.", inside=True) == "tumble" and spills.kind("thursday.", around="you arrive thursday.") == "splat"
    assert spills.kind("you fall through the ceiling.", inside=True) == "splat"


def test_lo_que_pisa_solo_si_la_frase_lo_dice():
    T = lambda t, p="": spills.thing(spills.kind(t), t, "", p)  # noqa: E731
    assert [T("he slips on a banana peel."), T("you slip on the wet floor."), T("you hit black ice."), T("he trips over a sprinkler."), T("he trips over a rock.")] == ["banana", "puddle", "ice", "sprinkler", "rock"]
    assert T("you slip.") is None and T("a lady faints.") is None and T("you slip on the ice.", "toon_icerink") is None and T("the rockstar trips.") is None


def _ep(text: str, *beats: dict, bg="toon_suburb", fps=30):
    ws = [{"w": w, "s": 6 + 9 * i, "e": 12 + 9 * i} for i, w in enumerate(text.split())]
    sc = {"id": "s1", "start": 0, "frames": 6 + 9 * len(ws) + 40, "words": ws, "visual": {"kind": "info", "bg": bg, "beats": [{"at": 0.0, **b} for b in beats]}}
    return {"format": "humor", "scenes": [{"id": "s1", "narration": text}]}, [sc]


def test_se_apunta_en_el_guion_y_a_mano_manda():
    g = lambda **k: {"graphic": {"type": "mascot", "who": "earl", **k}}  # noqa: E731
    ep, sc = _ep("You slip on a banana.", {**g(pose="fall"), "cam": "face"}); b = sc[0]["visual"]["beats"][0]
    assert spills.apply(ep, sc) == 1 and b["graphic"]["spill"] == "slip" and b["graphic"]["thing"] == "banana" and b["nudge"] is False and "cam" not in b        # de cerca, una caída es un trozo de camisa
    ep, sc = _ep("You slip.", g(pose="faint")); spills.apply(ep, sc); m = sc[0]["visual"]["beats"][0]["graphic"]; assert (m["pose"], m["spill"]) == ("fall", "faint")
    ep, sc = _ep("He passes out.", g(pose="lie")); spills.apply(ep, sc); m = sc[0]["visual"]["beats"][0]["graphic"]; assert (m["pose"], m.get("spill")) == ("fall", "faint")
    ep, sc = _ep("He passes out.", g(pose="lie"), bg="toon_bedroom"); assert spills.apply(ep, sc) == 0 and sc[0]["visual"]["beats"][0]["graphic"]["pose"] == "lie"   # en la cama, ya está tumbado
    ep, sc = _ep("He trips on a banana peel.", g(pose="fall")); spills.apply(ep, sc); m = sc[0]["visual"]["beats"][0]["graphic"]; assert (m["spill"], m["thing"]) == ("slip", "banana")
    ep, sc = _ep("You slip.", g(pose="fall")); assert spills.apply({**ep, "format": "documental"}, sc) == 0


# ------------------------------------------------------------------ cómo suena
def test_el_batacazo_suena_cuando_pega():
    def sounds(text, beat, si=1, frames=90, **m):
        s = {"id": "s", "start": 60, "frames": frames, "words": [], "visual": {"kind": "info", "bg": "toon_suburb", "beats": [{"at": 0.0, "graphic": {"type": "mascot", "who": "earl", "pose": "fall", "mood": "shock", **m}, **beat}]}}
        buf = np.zeros((48000 * 12, 2)); return spills.place(buf, s, si, 30), buf
    done, buf = sounds("", {}, spill="trip"); hit = 2.0 + 21 / 30 - spills.CUT_LEAD
    assert any(n == "fall_soft" and abs(t - hit) < 0.02 for t, n in done), done
    a = int(hit * 48000); assert np.abs(buf[a:a + 6000]).max() > 0.05
    done, _ = sounds("", {}, si=0, spill="trip"); assert any(n == "fall_soft" and abs(t - (2.0 + (21 - spills.COVER["trip"]) / 30)) < 0.02 for t, n in done), done           # la portada entra ya cayendo
    done, _ = sounds("", {}, spill="slip", thing="puddle"); assert any(n == "splash" for _, n in done)
    done, _ = sounds("", {}, spill="slide"); assert done and not any(n.startswith("fall") for _, n in done)
    done, _ = sounds("", {}, frames=27, spill="faint"); assert any(n == "flop" and t < 2.0 + 0.62 for t, n in done), done                                              # plano corto: el golpe, dentro


def test_quien_actua_en_un_plano_a_mano_tambien_suena():
    C = lambda o, dur=3.0: spills.actor_cues([["actor", 0, 0, 0, o]], dur, True)  # noqa: E731
    assert any(n == "fall" for _, n, _ in C({"who": "dad", "seq": [{"t": 0, "pose": "stand"}, {"t": 1.0, "pose": "slip"}]}))
    assert any(n == "flop" for _, n, _ in C({"who": "mom", "pose": "faint"})) and C({"who": "mom", "pose": "faint", "calm": True}) == [] and C({"who": "mom", "pose": "wave"}) == []


# ------------------------------------------------------------------ el cuerpo
@needs_node
def test_ni_atraviesa_el_suelo_ni_flota_ni_se_sale_de_lo_que_mide_el_encuadre():
    d = _node(RUN + """const OUTX = [], v = V3();
      const box = (root) => { const B = [9, -9, 9], inv = root.matrixWorld.clone().invert(), walk = (o) => { if (o !== root && (!o.visible || o.userData.air || o.userData.addon)) return; const P = o.isMesh && o.geometry.attributes.position; if (P) { const st = Math.max(1, Math.floor(P.count / 160)); for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (!isFinite(v.x)) continue; B[0] = Math.min(B[0], v.x); B[1] = Math.max(B[1], v.x); B[2] = Math.min(B[2], v.y); } } o.children.forEach(walk); }; walk(root); return B; };
      for (const [who, q] of [["earl", EARL()], ["rocco", ROCCO()], ["gary", GARY()]]) for (const kind of KINDS) for (const side of [1, -1]) { let x0 = 9, x1 = -9, low = 9, high = -9; const end = SP.SPILLS[kind].end; for (let f = 0; f <= 60; f += 2) { cae(q, kind, f, { side, bd: 2.0, cover: true }); const b = box(q.e.root); x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[1]); low = Math.min(low, b[2]); if (f > end) high = Math.max(high, b[2]); } const s = SP.spillSpan({ pose: "fall", spill: kind, side, bt: 0 }); OUTX.push([who, kind, side, x0 - s[0], s[1] - x1, low, high]); }
      console.log(JSON.stringify(OUTX));""", MODS)
    for who, kind, side, a, b, low, high in d:
        out = 0.46 if who == "rocco" else 0.2                                              # a Rocco le asoma la cola; el encuadre ya deja más aire que eso (SPILL_AIR)
        assert a > -out and b > -out, (who, kind, side, "se sale", a, b)
        assert low > -0.13 and high < 0.04, (who, kind, side, "suelo", low, high)


@needs_node
def test_nada_salta_y_cada_fotograma_sale_igual_en_cualquier_orden():
    d = _node(RUN + """const q = EARL(), z = ROCCO(), foto = (Q) => [Q.H.localToWorld(V3(0, 0.26, 0)), ...Q.e.root.userData.arms.map((a) => a.el.localToWorld(V3(0, -0.3, 0))), ...Q.e.root.userData.legs.map((l) => l.knee.localToWorld(V3(0, -0.35, 0)))].map((p) => p.toArray()), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), OUTX = [];
      for (const [who, Q] of [["earl", q], ["rocco", z]]) for (const kind of KINDS) { const S = []; for (let f = 0; f <= 100; f++) { cae(Q, kind, f); S.push(foto(Q)); } let head = [0, 0], limb = [0, 0]; for (let f = 1; f < S.length; f++) { const h = far(S[f][0], S[f - 1][0]); if (h > head[0]) head = [h, f]; for (let j = 1; j < 5; j++) { const l = far(S[f][j], S[f - 1][j]); if (l > limb[0]) limb = [l, f]; } }
        let odd = 0; for (const f of [77, 12, 40, 3, 25, 61]) { cae(Q, kind, f); const P = foto(Q); P.forEach((p, j) => { odd = Math.max(odd, far(p, S[f][j])); }); } OUTX.push([who, kind, head, limb, odd]); } console.log(JSON.stringify(OUTX));""", MODS)
    for who, kind, head, limb, odd in d:
        assert odd < 1e-4, (who, kind, "depende del orden", odd)
        assert head[0] < (0.62 if kind == "splat" else 0.46), (who, kind, "cabeza", head)
        assert limb[0] < 0.9, (who, kind, "manos o pies", limb)


@needs_node
def test_se_levanta_pasando_por_cuclillas_y_por_el_mismo_lado():
    """Se levantaba tieso, como un vampiro del ataúd, y en el plano siguiente aparecía con la cabeza en el otro lado."""
    d = _node(RUN + """const q = EARL(), OUTX = {}; for (const side of [1, -1]) { cae(q, "slip", 60, { side, bd: 2 }); const a = q.H.getWorldPosition(V3()); const L = []; for (let f = 0; f <= 24; f++) { pon(q, { pose: "cheer", mood: "happy", from: "fall", fromSpill: "slip", fromSide: side, fromBd: 2, fromBt: 2 + f / 30, bt: f / 30, bd: 3 }, 11 + f / 30); const h = q.H.getWorldPosition(V3()), k = q.e.root.userData.legs.map((l) => l.knee.rotation.x); L.push([h.x, h.y, Math.max(...k)]); } OUTX[side] = { a: a.toArray(), L }; } console.log(JSON.stringify(OUTX));""", MODS)
    for side, o in d.items():
        L = o["L"]; assert abs(L[0][0] - o["a"][0]) < 0.25, (side, L[0], o["a"])
        low = [q for q in L[3:9] if q[1] < 0.8 * L[-1][1] and abs(q[0]) < 0.3 and q[2] > 1.2]; assert low, (side, L)      # en algún momento está en cuclillas, con los pies debajo
        assert max(abs(b[1] - a[1]) for a, b in zip(L, L[1:])) < 0.3, (side, L)
    s = src("InfoScene.tsx"); assert "fromSide: spillSide({" in s and "fromLead: lead" in s


@needs_node
def test_la_cascara_sale_volando_y_el_aspersor_se_queda():
    d = _node(RUN + """const q = EARL(), G = () => { let g; q.e.root.traverse((o) => { if (o.userData.spillFx) g = o; }); return g; }, OUTX = {}; for (const [kind, thing] of [["slip", "banana"], ["slip", "puddle"], ["trip", "sprinkler"], ["trip", "toy"]]) { const L = []; for (const f of [0, 4, 9, 30, 60]) { cae(q, kind, f, { thing, side: 1, cover: true }); const t = G().children.filter((c) => c.isGroup && c.visible && c.children.some((m) => m.isMesh && m.castShadow !== undefined) && c.children.length > 2 && !c.children.every((m) => m.geometry === c.children[0].geometry)); const w = t.map((x) => { x.updateWorldMatrix(true, false); return x.getWorldPosition(V3()).toArray(); }); L.push(w[0] ?? null); } OUTX[thing] = L; }
      cae(q, "slip", 10, { side: 1 }); OUTX.nada = G().children.filter((c) => c.isGroup && c.visible && c.children.length > 2 && !c.children.every((m) => m.geometry === c.children[0].geometry)).length; console.log(JSON.stringify(OUTX));""", MODS)
    assert abs(d["banana"][0][0]) < 0.2 and d["banana"][2][0] > 0.6 and d["banana"][2][1] > 0.4 and d["banana"][4] is None, d["banana"]              # sale hacia donde se le van los pies, por el aire
    for n in ("puddle", "sprinkler", "toy"):
        assert all(p and abs(p[0] - d[n][0][0]) < 0.02 and p[1] < 0.02 for p in d[n]), (n, d[n])
    assert d["nada"] == 0


@needs_node
def test_en_un_plano_puesto_a_mano_cae_dentro_del_cuadro():
    d = _node(RUN + """const OUTX = []; for (const kind of KINDS) for (const [lo, hi] of [[-2.6, 0.8], [-0.8, 2.6], [-1.7, 1.7]]) { const p = { pose: "fall", spill: kind, bt: 1, bd: 2 }, f = SP.spillFit(p, lo, hi), s = SP.spillSpan({ ...p, side: f.side }); OUTX.push([kind, lo, hi, s[0] + f.dx, s[1] + f.dx]); } console.log(JSON.stringify(OUTX));""", MODS)
    for kind, lo, hi, a, b in d:
        assert a >= lo - 1e-6 and b <= hi + 1e-6, (kind, lo, hi, a, b)


def test_lo_que_se_ve_en_el_plano_va_con_la_caida():
    t = src("Toon3D.tsx")
    assert 'q.kind === "brick_burst"' in t                                                                # por la pared rota sale LEJOS del agujero, no de vuelta hacia él
    assert 'hero.spill === "faint" ? 99' in t                                                             # un desmayo no lleva fotograma de impacto
    assert "p.bt - hitAt(p) + 0.1" in t                                                                   # el alma sale cuando ya está en el suelo
    assert 'person.spill === "slide"' in t and "o = { ...o, sync: true };" in t
    assert t.index("la caída entera manda sobre el curioso del borde") < t.index("wholeFaces(c, me, [...folk")
