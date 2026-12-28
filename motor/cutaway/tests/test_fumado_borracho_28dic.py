"""FUMADO Y BORRACHO (28-12-2026, Luis: «hay que mejorar las caras y eso de los vídeos de fumado y bebido»).

Fumado eran dos rendijas rojas que con el antifaz de Rocco parecían de demonio, y al pedir susto o risa se le pasaba el colocón. Borracho no existía: «you're so drunk you can't walk straight» salía con la cara y el
andar de siempre. Ahora es un estado que cuenta la historia (`buzz.py`) y se ve en la cara, en el cuerpo, en los andares y en el sonido (`Tipsy.ts`)."""
import json
import re
import subprocess

import numpy as np
import pytest

from cutaway.engine import buzz, foley, sfx, sfx_lib, validate

from .test_andar_27dic import MODS, RUN
from .test_grupos_25dic import RENDER, _node, needs_node
from .test_limpio_26dic import src

M = MODS + ' export * as TP from "./Tipsy"; export * as CE from "./ClayEyes"; export * as AT from "./Attitudes";'
# `pon(q, p, t)`: el personaje colocado como en un fotograma de verdad (gesto y después el pase de dibujos, que es donde va el estado)
BODY = RUN + """const { TP } = MOD, rig = () => [0, 0, 0, 0, 0, 0], S0 = new THREE.Scene();
const pon = (q, p, t) => { S0.add(q.e.root); q.e.root.visible = true; TP.BUZZ.now = t; q.e.pose({ fx: 0.5, bt: t, pose: "stand", mood: "happy", ...p }, t, 0, 0, 0); CT.cartoonPass(q.e.root, { fx: 0.5, bt: t, pose: "stand", mood: "happy", ...p }, t, rig); q.e.root.updateMatrixWorld(true); };
const cara = (q) => q.H.localToWorld(V3(0, 0.26, 0.2)), pies = (q) => q.e.root.userData.legs.map((l) => l.knee.localToWorld(V3(0, -(l.hip.position.y + l.knee.position.y) * 2 / 3, 0)));   // los tobillos
"""


# ------------------------------------------------------------------ lo que cuenta la historia
@pytest.mark.parametrize("text,want", [
    ("You're so drunk you can't walk straight.", {"hero": "drunk"}), ("Rocco goes ice fishing, hammered on eggnog.", {"hero": "drunk"}), ("Earl shows up to the family gift swap absolutely hammered.", {"hero": "drunk"}),
    ("You got hammered at your cousin's wedding.", {"hero": "drunk"}), ("What if you got hammered on a flight to Vegas?", {"hero": "drunk"}), ("It's 4 AM, you're on zaza, and you're sneaking in.", {"hero": "stoned"}),
    ("Earl finds Grandma's Christmas cookies, cooked on zaza.", {"hero": "stoned"}), ("You're so high you can see your house.", {"hero": "stoned"}), ("You wake up with a hangover.", {"hero": "hungover"}),
    ("Finally you sober up.", {"hero": "sober"}), ("Grandma is hammered.", {"grandma": "drunk"}), ("Dad is completely wasted.", {"dad": "drunk"}),
    # no va borracho él
    ("He hammered the nail into the wall.", {}), ("You wasted ten years.", {}), ("You wasted my time.", {}), ("A drunk guy walks in.", {}), ("Your uncle is drunk again.", {}), ("You jump so high.", {}), ("You fly high up in the sky.", {}),
    ("You're high in the mountains.", {}), ("You baked a cake.", {}), ("You're cooked.", {})])
def test_quien_va_como_segun_la_frase(text, want):
    assert buzz.told(text) == want


def _ep(*lines, **k):
    return {"format": "humor", "scenes": [{"id": f"s{i}", "narration": t, "visual": {"kind": "info", "bg": "toon_bar", "beats": [{"at": 0, "graphic": {"type": "mascot", "who": "earl", **(m or {})}}]}} for i, (t, m) in enumerate((x, None) if isinstance(x, str) else x for x in lines)], **k}


def test_el_estado_dura_hasta_que_la_historia_diga_otra_cosa():
    assert buzz.states(_ep("You're at the drive-thru.", "You're absolutely cooked on zaza.", "You order nuggets.", "Surprise! The cops.")) == ["stoned"] * 4     # ya lo iba en el primer plano, y en el susto también
    assert buzz.states(_ep("You got hammered at a wedding.", "You toast a chandelier.", "You wake up in Hawaii.")) == ["drunk", "drunk", "hungover"]
    assert buzz.states(_ep("You're on zaza.", "You wake up in Canada.")) == ["stoned", "stoned"]                                                                 # del colocón no hay resaca
    assert buzz.states(_ep("You're drunk.", "You sober up.", "You go home.")) == ["drunk", None, None]
    assert buzz.states(_ep("You go to work.", "You buy a car.")) == [None, None]
    assert buzz.states(_ep(("You go out.", {"state": "drunk"}), "You dance.", ("Morning.", {"state": "sober"}))) == ["drunk", "drunk", None]                     # a mano manda
    assert buzz.states(_ep(("Rocco goes ice fishing, hammered on eggnog.", {"mood": "stoned"}), "Then something bites.")) == ["drunk", "drunk"]                  # los guiones de antes usaban la cara de fumado para los borrachos
    assert buzz.states(_ep(("You stare at the ham.", {"mood": "stoned"}), "Then your phone buzzes.")) == ["stoned", "stoned"]


def _scenes(state="drunk", gaps=(0.5, 0.05, 0.6, 0.5, 0.5), beat=None):
    """Cinco frases de 4 s con su hueco detrás, todas en la misma escena menos la última."""
    ws, t = [], 10
    for g in gaps:
        for k in range(8):
            ws.append({"w": "word" + ("." if k == 7 else ""), "s": t, "e": t + 15}); t += 15
        t += round(g * 30)
    cut = ws[31]["e"] + 6
    v = {"kind": "info", "bg": "toon_bar", "beats": [{"at": 0, "graphic": {"type": "mascot", "who": "earl"}, **(beat or {})}]}
    return [{"id": "a", "start": 0, "frames": cut, "visual": v, "words": ws[:32], "buzz": state}, {"id": "b", "start": cut, "frames": t + 60 - cut, "visual": v, "words": ws[32:], "buzz": state}]


def test_el_hipo_cae_en_las_pausas_de_la_voz_y_no_encima_de_una_palabra():
    sc = _scenes(); ends = [w["e"] / 30 for s in sc for w in s["words"] if w["w"].endswith(".")]; got = buzz.hic_times(sc)
    assert got and all(any(0 <= t - e <= 0.11 for e in ends) for t in got), (got, ends)
    assert all(b - a >= buzz.HIC_EVERY_S for a, b in zip(got, got[1:])) and len(got) <= buzz.HIC_MAX
    assert not any(abs(t - ends[1]) < 0.2 for t in got)                                                     # detrás de la segunda frase no hay hueco
    assert not any(abs(t - ends[3]) < 0.3 for t in got)                                                     # y detrás de la cuarta cae el corte: el bote se quedaría a medias
    assert buzz.hic_times(_scenes("stoned")) == [] and buzz.hic_times(_scenes(beat={"insert": "prop"})) == []   # solo borracho, y con él en el plano
    assert buzz.hic_times(_scenes(beat={"graphic": {"type": "mascot", "who": "cop"}})) == []


def test_se_apunta_en_cada_escena_y_a_mano_se_quita():
    ep = _ep("You're so drunk you can't walk straight.", "Grandma is hammered."); sc = _scenes(); [s.pop("buzz") for s in sc]
    sc[1]["visual"] = {"kind": "info", "bg": "toon_bar", "beats": [{"at": 0, "graphic": [{"type": "mascot", "who": "earl"}, {"type": "mascot", "who": "grandma"}]}]}
    assert buzz.apply(ep, sc) == 2 and [s["buzz"] for s in sc] == ["drunk", "drunk"] and sc[0].get("hics") and sc[1]["visual"]["beats"][0]["graphic"][1]["state"] == "drunk"
    sc = _scenes(); assert buzz.apply({**ep, "hics": False}, sc) == 2 and not any(s.get("hics") for s in sc)
    assert buzz.apply({**ep, "format": "documental"}, _scenes()) == 0


def test_el_jinete_del_toro_tambien_es_el():
    assert buzz.hero_piece("toon_mbhand") and buzz.hero_piece("toon_mbbet") and not buzz.hero_piece("toon_mbreal")


def test_el_control_de_guiones_conoce_los_estados():
    e: list[str] = []; ep = {**_ep(("You're drunk.", {"mood": "drunk"}), ("You dance.", {"state": "tipsy"}), ("You sing.", {"state": "drunk", "mood": "happy"}))}; ep["episode_id"] = "2026-12-29-x"
    validate._mood_rules(ep, e)
    assert len(e) == 2 and '"state": "drunk"' in e[0] and "tipsy" in e[1]


# ------------------------------------------------------------------ el sonido
def test_suena_el_hipo_en_su_segundo_y_la_pompa_al_romperse():
    sc = {**_scenes()[0], "hics": [4.3]}; buf = np.zeros((int(48000 * 20), 2)); done = foley.place(buf, sc, 0, 30)
    assert (4.3, "hic") in done and (round(4.3 + foley.BUBBLE_S, 2), "pop") in done
    a = int(4.3 * 48000); assert np.abs(buf[a:a + 9000]).max() > 0.1 and np.abs(buf[a - 9000:a - 10]).max() < 1e-6
    x = foley.hic(1); assert 0.12 < len(x) / 48000 < 0.3 and len(sfx_lib.takes("hic")) == 3
    assert f"0.95 + 0.12 * i" in src("Tipsy.ts") and abs(0.04 + 0.95 - foley.BUBBLE_S) < 0.05               # la primera pompa se rompe cuando suena


def test_borracho_pisa_como_un_borracho_tambien_en_el_sonido():
    h = {"type": "mascot", "pose": "walk", "mood": "happy", "path": [[0.2, 0], [0.8, 0]]}
    assert buzz.gait_mood(h, "drunk") == "drunk" and buzz.gait_mood({**h, "mood": "scared"}, "drunk") == "scared" and buzz.gait_mood(h) == "happy" and buzz.gait_mood({**h, "state": "sober"}, "drunk") == "happy"
    assert sfx.step_times("walk", 9, {**h, "mood": "drunk"}, 4.0) != sfx.step_times("walk", 9, h, 4.0)
    s = src("Tipsy.ts"); assert 'FLEES = new Set(["scared", "shock"])' in s and "gaitMood" in src("Gait.ts") and "gaitMood" in src("Pace.ts") and "stroll(far, T, v, how(s)" in src("KitSets.ts")


# ------------------------------------------------------------------ la cara y el cuerpo
@needs_node
def test_el_estado_no_se_pierde_al_cambiar_de_cara():
    d = _node(BODY + """setUpgrades(["clean_frame", "cel_look", "clay_depth"]); const b = TP.buzzOf; const con = [b({ state: "drunk", mood: "shock", bt: 1 }), b({ mood: "stoned", bt: 1 }), b({ mood: "shock", mood0: "stoned", bt: 1 }), b({ state: "sober", mood: "stoned", bt: 1 }) ?? null, b({ mood: "happy", bt: 1 }) ?? null];
      const g = TP.gaitMood, an = [g({ state: "drunk", mood: "happy", bt: 0 }), g({ state: "drunk", mood: "scared", bt: 0 }), g({ mood: "angry", bt: 0 })]; setUpgrades(["cel_look"]); console.log(JSON.stringify({ con, an, viejo: b({ mood: "stoned", bt: 1 }) ?? null }));""", M)
    assert d["con"] == ["drunk", "stoned", "stoned", None, None] and d["an"] == ["drunk", "scared", "angry"] and d["viejo"] is None


@needs_node
def test_borracho_se_tambalea_con_los_pies_en_el_suelo():
    """La cabeza se le va a los dos lados, cada vez a su aire, y los pies no se mueven del sitio; sobrio, ni la mitad."""
    d = _node(BODY + """const OUT = {}; for (const [who, q] of [["earl", EARL()], ["rocco", ROCCO()]]) for (const state of ["drunk", "stoned", "sober"]) { const X = [], F = []; let top = 0, P = null; for (let i = 0; i < 240; i++) { const t = 1 + i / 30; pon(q, { state }, t); const c = cara(q); X.push(c.x); if (P) top = Math.max(top, c.distanceTo(P)); P = c; F.push(Math.min(...pies(q).map((p) => p.y))); }
      OUT[who + "/" + state] = [+(Math.max(...X) - Math.min(...X)).toFixed(3), +top.toFixed(3), +Math.min(...F).toFixed(3), +Math.max(...F).toFixed(3)]; } console.log(JSON.stringify(OUT));""", M)
    for who in ("earl", "rocco"):
        wide, step, lo, hi = d[who + "/drunk"]
        assert wide > 0.3 and wide > 1.35 * d[who + "/sober"][0], d
        assert step < 0.11 and hi - lo < 0.05, d                                                               # sin un salto, y sin que los pies floten ni se hundan
        assert d[who + "/stoned"][1] < 0.11, d


@needs_node
def test_el_pasito_no_saca_la_pierna_por_la_falda():
    """Cada vértice del muslo, por dentro de la tela: la falda se vuelve a colocar después de tambalearse (la madre, 28-12-2026)."""
    d = _node(BODY + """const q = quien((k) => R.buildFamily3D(k, "mom")); let falda = null; q.e.root.traverse((o) => { if (o.userData.skirt) falda = o; }); const P = V3(), rc = new THREE.Raycaster(), W = (x, y, z) => falda.localToWorld(V3(x, y, z)); let peor = -9, n = 0;
      for (let i = 0; i < 180; i++) { const t = 1 + i / 30; pon(q, { state: "drunk" }, t); const inv = falda.matrixWorld.clone().invert(); for (const L of q.e.root.userData.legs) for (const v of [0.1, 0.16, 0.22, 0.28]) { P.set(0, -v, 0.064); L.hip.localToWorld(P).applyMatrix4(inv); const a = W(P.x, P.y, 2), b = W(P.x, P.y, 0); rc.set(a, b.sub(a).normalize()); falda.geometry.computeBoundingBox(); const h = rc.intersectObject(falda, false)[0]; if (!h) continue; n++; peor = Math.max(peor, P.z - h.point.clone().applyMatrix4(inv).z); } }
      console.log(JSON.stringify([+peor.toFixed(3), n]));""", M)
    assert d[1] > 400 and d[0] < 0.012, d


@needs_node
def test_en_orden_o_salteado_sale_el_mismo_fotograma():
    """Los fotogramas se dibujan sueltos y en varias máquinas: el tambaleo es función del segundo, no de lo que se dibujó antes."""
    d = _node(BODY + """const T = [2.2, 5.1, 3.3, 9.7, 1.4], uno = EARL(), otro = EARL(), a = T.map((t) => { pon(uno, { state: "drunk", hics: true }, t); return cara(uno).toArray(); }); [...T].reverse().forEach((t, i) => pon(otro, { state: "drunk", hics: true }, t)); const b = T.map((t) => { pon(otro, { state: "drunk", hics: true }, t); return cara(otro).toArray(); });
      console.log(JSON.stringify(Math.max(...a.flatMap((p, i) => p.map((x, k) => Math.abs(x - b[i][k]))))));""", M)
    assert d < 1e-6


@needs_node
def test_tumbado_o_quieto_a_proposito_no_se_tambalea():
    d = _node(BODY + """const q = EARL(), mv = (p) => { const X = []; for (let i = 0; i < 90; i++) { const t = 2 + i / 30; pon(q, { ...p, state: "sober" }, t); const a = cara(q); pon(q, { ...p, state: "drunk" }, t); X.push(a.distanceTo(cara(q))); } return +Math.max(...X).toFixed(3); };
      console.log(JSON.stringify({ lie: mv({ pose: "lie" }), calm: mv({ calm: true, mood: "scared" }), pie: mv({}), cara: mv({ pose: "facepalm" }) }));""", M)
    assert d["lie"] < 0.09 and d["calm"] < 0.02 and d["pie"] > 0.15 and d["cara"] < d["pie"], d               # con la mano en la cara, menos: la mano tiene que seguir en la cara


@needs_node
def test_el_hipo_es_suyo_da_un_bote_y_echa_pompas():
    d = _node(BODY + """const q = EARL(); TP.BUZZ.hics = [3]; const n = (t, hics = true, bt = t) => { TP.BUZZ.now = t; return +TP.hicNow({ bt, hics, state: "drunk" }).toFixed(2); };
      const at = (t, on) => { pon(q, { state: "drunk", hics: on }, t); const B = S0.children.filter((o) => o.isSprite && o.visible).length; return [cara(q).y, B]; }; const con = [2.5, 3.08, 3.5].map((t) => at(t, true)), sin = [2.5, 3.08, 3.5].map((t) => at(t, false));
      console.log(JSON.stringify({ n: [n(2.95), n(3.1), n(3.1, false), n(5.5), n(3.4, true, 0.1)], con, sin }));""", M)
    assert d["n"] == [-0.05, 0.1, -1, -1, -1], d                                                               # coge aire un poco antes; no es de otro, no dura, y no sigue en el plano siguiente
    assert d["con"][1][0] > d["sin"][1][0] + 0.015 and d["con"][2][1] >= 1 and all(b == 0 for _, b in d["sin"]), d


@needs_node
def test_la_nariz_se_pone_roja_y_vuelve_a_su_color():
    d = _node(BODY + """const OUT = []; for (const mk of [(k) => R.buildEarl3D(k), (k) => R.buildRocco3D(k), (k) => R.buildGary3D(k), (k) => R.buildFamily3D(k, "mom")]) { const q = quien(mk); let N; q.e.root.traverse((o) => { if (!N && o.userData.nose) N = o; }); const c = () => N.material.color.getHex(), a0 = (pon(q, { state: "sober" }, 1), c()), b = (pon(q, { state: "drunk" }, 1.5), c()), a1 = (pon(q, { state: "stoned" }, 2), c()); OUT.push([a0, b, a1]); }
      console.log(JSON.stringify(OUT));""", M)
    for a, b, c in d:
        r, g, bl = b >> 16, (b >> 8) & 255, b & 255
        assert a == c != b and r > 150 and r > 2.4 * max(g, bl), (hex(a), hex(b))


@needs_node
def test_al_fumado_el_susto_le_llega_tarde_y_en_la_portada_no():
    d = _node(BODY + """const L = (bt, now, s = "stoned") => { TP.BUZZ.now = now; return +TP.lands({ bt }, s).toFixed(2); }; console.log(JSON.stringify([L(0.1, 9), L(0.28, 9), L(0.5, 9), L(0.1, 0.1), L(0.1, 9, "drunk")]));""", M)
    assert d == [0, 0, 1, 1, 1]


@needs_node
def test_se_le_cierran_los_ojos_despacio_y_los_abre_de_golpe():
    d = _node(BODY + """const S = []; for (let i = 0; i < 360; i++) S.push(TP.nodOff(i / 30, 48, "stoned")[0]); let up = 0, down = 0; for (let i = 1; i < S.length; i++) { up = Math.max(up, S[i] - S[i - 1]); down = Math.max(down, S[i - 1] - S[i]); } const T = []; for (let i = 0; i < 900; i++) T.push(TP.teeter(i / 30, 7).lean); let j = 0; for (let i = 1; i < T.length; i++) j = Math.max(j, Math.abs(T[i] - T[i - 1]));
      console.log(JSON.stringify({ up, down, first: S.findIndex((x) => x > 0), closed: S.filter((x) => x > 0.6).length / S.length, lados: [Math.min(...T), Math.max(...T)], j }));""", M)
    assert d["up"] < 0.12 < 0.25 < d["down"] and d["first"] > 30 and d["closed"] < 0.2, d                       # nunca en el primer segundo del plano, y casi siempre se le ven
    assert d["lados"][0] < -0.7 and d["lados"][1] > 0.7 and d["j"] < 0.26, d


@needs_node
def test_en_las_pausas_de_verdad_pone_cara_de_bobo_y_entre_silabas_no():
    d = _node(BODY + """const H = TP.hushes("..aab.eee......aa...", [], 30), W = TP.hushes(undefined, [{ s: 4, e: 9 }, { s: 9, e: 14 }, { s: 30, e: 40 }], 30); const r = (q, speaks) => { TP.BUZZ.quiet = q; return TP.resting({ bt: 1, speaks }); };
      console.log(JSON.stringify({ H, W: W.slice(0, 2), r: [r([0.05, 0.6], true), r([0.2, 0.6], true), r([0.15, 0.3], true), r([-1, 0], true), r([-1, 0], false)] }));""", M)
    assert d["H"] == [[0, 2], [5, 6], [9, 15], [17, 20]] and d["W"] == [[0, 4], [14, 30]] and d["r"] == [False, True, False, False, True]


@needs_node
def test_los_pies_del_borracho_no_patinan():
    out = subprocess.run(["node", "tools/foot_skate.mjs", "earl,rocco", "drunk,hungover"], cwd=RENDER, capture_output=True, text=True, timeout=240).stdout
    res = json.loads(out[out.index("{"):]); assert res
    for k, v in res.items():
        slide, sink = (float(x) for x in re.findall(r"([\d.]+) m/s resbala.*hunde ([\d.]+) cm", v)[0])
        assert slide < (0.25 if "hungover" in k else 0.2) and sink < 0.9, (k, v)   # el de resaca arrastra los pies: es así a propósito


def test_cada_uno_tiene_su_postura_su_oreja_y_el_ojo_dentro_de_las_gafas():
    a, c, t = src("Attitudes.ts"), src("Critter.ts"), src("Toon3D.tsx")
    names = set(re.findall(r'"(\w+)"', re.search(r"BUZZ_STANCES[^=]*= (\{.*?\});", a).group(1))); have = set(re.findall(r"^  (\w+): st\(|, (\w+): st\(|\s(\w+): st\(", a, re.M)); have = {x for q in have for x in q if x}
    assert names <= have, names - have
    assert 'loll === "drunk"' in c and "glass: !!v.glasses" in t and "if (sp.glasses) eyes.glass = true" in t and "roof: 39" in t
    assert "BUZZ.state" in src("InfoScene.tsx") and "Object.assign(BUZZ" in src("Episode.tsx")


@needs_node
def test_en_el_gancho_se_le_ven_los_ojos():
    """«It's 4 AM, you're on ZAZA» le pillaba con los ojos cerrados: en los tres primeros segundos del vídeo la cabeza apenas se le cae; después, sí."""
    d = _node(BODY + """const q = EARL(), giro = (now) => { let top = 0; for (let i = 0; i < 150; i++) { const bt = 1 + i / 30; TP.BUZZ.now = now(bt); const p = { fx: 0.5, pose: "stand", mood: "happy", bt, calm: true }; q.e.root.visible = true; S0.add(q.e.root); const X = [undefined, "stoned"].map((state) => { q.e.pose({ ...p, state: "sober" }, 9, 0, 0, 0); const h0 = q.e.root.userData.rig.head.rotation.x; TP.tipsyPass(q.e.root, { ...p, state: state ?? "sober" }, 9, rig); return q.e.root.userData.rig.head.rotation.x - h0; }); top = Math.max(top, X[1] - X[0]); } return +top.toFixed(3); };
      console.log(JSON.stringify([giro(() => 1.5), giro((bt) => bt + 20)]));""", M)
    assert 0 < d[0] < 0.09 and d[1] > 0.2, d
