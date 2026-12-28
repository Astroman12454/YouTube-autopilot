"""LOS ACTORES DE LOS PLANOS PUESTOS A MANO, VIVOS (27-12-2026, «You clicked I agree» visto fotograma a fotograma).

Con `seq`, todos heredaban la pose sostenida de quien está de pie: celebrar, reír, bailar o comer se paraban al medio segundo, y el protagonista se pasaba dos segundos y medio clavado con el dedo en el
botón, en el primer plano del vídeo. Eran así 576 de los 1289 actores de los planos a mano."""
import json

from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src

MODS = EXTRA + ' export * as NA from "./Natural"; export * as BT from "./Beat"; export * as KY from "./Keys";'
# `mira(quien, opciones, pasos)`: el actor en marcha con cuatro palabras fuertes; devuelve la cabeza y las manos de cada fotograma
RUN = CLEAN + """const { NA, BT, KY } = MOD, V3 = (x, y, z) => new THREE.Vector3(x, y, z), VOZ = [[0.3, 0.9], [1.4, 0.8], [2.3, 0.9], [3.1, 0.7]];
const mira = (who, o, q = {}, n = 100, L = VOZ) => { NA.VOICE.start = 0; NA.VOICE.list = L; const a = R.setActor(new R.Kit(), who, o), root = a.root, OUT = []; let H; root.traverse((x) => { if (!H && x.userData.head) H = x; });
  for (let i = 0; i < n; i++) { const bt = i / 30; NA.VOICE.now = bt; BT.BEAT.bt = bt; a.run(10 + bt, o.seq ? { ...o.seq[0], bt: bt + 0.3, ...q } : undefined); root.updateMatrixWorld(true); OUT.push({ h: H.localToWorld(V3(0, 0.26, 0)), n: H.localToWorld(V3(0, 0.26, 0.27)), a: root.userData.arms.map((A) => A.el.localToWorld(V3(0, -0.3, 0))), e: root.userData.arms.map((A) => A.el.getWorldPosition(V3())), s: root.userData.arms.map((A) => A.sh.getWorldPosition(V3())), g: root.userData.arms.map((A) => A.el.children.find((c) => c.userData.handRig)?.userData.pin?.to) }); } return OUT; };
const viaje = (S, k, a = 20) => { let d = 0; for (let i = a + 1; i < S.length; i++) d += Math.max(...[].concat(S[i][k]).map((v, j) => v.distanceTo([].concat(S[i - 1][k])[j]))); return (d / (S.length - a)) * 30; };   // m/s
const lejos = (S, a = 20) => Math.max(...S.slice(a).map((s) => s.h.distanceTo(S[a].h)));
"""


@needs_node
def test_el_gesto_que_es_movimiento_se_mueve_tambien_con_la_actuacion_escrita():
    d = _node(RUN + """const OUT = []; for (const who of ["hero", "cop"]) for (const pose of ["cheer", "laugh", "wave", "dance", "eat", "clap", "scream"]) { const a = mira(who, { pose, mood: "happy", sync: true }), b = mira(who, { seq: [{ t: 0, pose, mood: "happy" }] }); OUT.push([who, pose, +viaje(a, "a").toFixed(2), +viaje(b, "a").toFixed(2)]); } console.log(JSON.stringify(OUT));""", MODS)
    for who, pose, solo, seq in d:
        assert seq > 0.2 * solo and seq > 0.2, (who, pose, solo, seq)   # celebrar: de 1,3 m/s se quedaba en 0,17


@needs_node
def test_quien_cuenta_la_historia_cambia_de_figura_con_la_voz_y_los_demas_a_su_ritmo():
    d = _node(RUN + """const OUT = []; for (const pose of ["stand", "talk", "point", "look", "phone", "cross_arms", "recoil", "plead"]) for (const mood of ["smug", "shock", "sad"]) { const s = (o) => +lejos(mira(o.who ?? "hero", o)).toFixed(3); OUT.push([pose, mood, s({ seq: [{ t: 0, pose, mood }] }), s({ who: "cop", seq: [{ t: 0, pose, mood }] }), s({ seq: [{ t: 0, pose, mood }], calm: true })]); }
      const k = (L) => KY.poseKeys(2.6, 12, false, 0.3)?.[1]; void k; console.log(JSON.stringify(OUT));""", MODS)
    for pose, mood, lead, other, calm in d:
        assert lead > 0.03 and other > 0.02, (pose, mood, lead, other)   # eran 0,6–1,1 cm en tres segundos
        assert calm < 0.045, (pose, mood, calm)   # `calm: true`: quieto a propósito


@needs_node
def test_el_protagonista_sin_actuacion_escrita_y_sentado_tambien_actua():
    d = _node(RUN + """const OUT = []; for (const o of [{ pose: "stand", mood: "scared" }, { pose: "point", mood: "happy" }, { pose: "sit", mood: "shock" }, { seq: [{ t: 0, pose: "sit", mood: "sad" }] }]) { const S = mira("hero", o); let top = 0; for (let i = 3; i < S.length; i++) top = Math.max(top, S[i].h.distanceTo(S[i - 1].h));
      const quieto = S.slice(20).filter((s, i) => s.h.distanceTo(S[19 + i].h) < 0.0025).length / (S.length - 20); OUT.push([JSON.stringify(o), +lejos(S).toFixed(3), +top.toFixed(3), +quieto.toFixed(2)]); } console.log(JSON.stringify(OUT));""", MODS)
    for o, far, top, still in d:
        assert far > (0.02 if "sit" in o else 0.03) and top < 0.09 and still > 0.4, (o, far, top, still)   # cambia en la palabra fuerte y sostiene


@needs_node
def test_el_dedo_se_queda_en_el_boton():
    """Señalar sostenido se quedaba con el brazo recogido y el dedo hacia el techo; y al cambiar de figura, la mano se iba con el cuerpo."""
    d = _node(RUN + """const OUT = []; for (const mood of ["smug", "angry", "shock", "sad", "confused", "neutral"]) { const S = mira("hero", { seq: [{ t: 0, pose: "point", mood }] }), k = S[20].g.indexOf("point"); let slip = 0, turn = 0; const D = S.slice(20).map((s) => s.a[k].distanceTo(S[20].a[k])).sort((a, b) => a - b), puesto = D[Math.floor(D.length * 0.6)];
      for (const s of S.slice(20)) { slip = Math.max(slip, s.a[k].distanceTo(S[20].a[k])); turn = Math.max(turn, s.a[k].clone().sub(s.e[k]).angleTo(S[20].a[k].clone().sub(S[20].e[k]))); } OUT.push([mood, +slip.toFixed(3), +turn.toFixed(2), +lejos(S).toFixed(3), +puesto.toFixed(3)]); } console.log(JSON.stringify(OUT));""", MODS)
    for mood, slip, turn, head, held in d:   # `k`: la mano que señala (28-12-2026: por la más estirada, a veces miraba la de la cadera)
        assert held < 0.025 and turn < 0.45 and head > 0.03, (mood, held, turn, head)   # donde se la puso quien compuso el plano
        assert 0.03 < slip < 0.095, (mood, slip)   # y en la palabra fuerte recoge unos centímetros y la vuelve a clavar


@needs_node
def test_cambia_de_figura_sin_salirse_de_su_sitio():
    """Al teléfono, junto al borde del plano, la figura se lo llevaba 15 cm a un lado y se le cortaba media cara: en un plano puesto a mano la cadera compensa y la cara se queda donde la pusieron."""
    d = _node(RUN + """const OUT = []; for (const who of ["hero", "cop"]) for (const pose of ["stand", "talk", "phone", "point", "look", "cross_arms", "hold", "think"]) for (const mood of ["angry", "sad", "scared"]) { const A = mira(who, { seq: [{ t: 0, pose, mood }] }, {}, 130), B = mira(who, { seq: [{ t: 0, pose, mood }], calm: true });
      const x = A.map((s) => s.n.x - B[60].n.x), quieto = x.filter((v, i) => i > 20 && Math.abs(v - x[i - 1]) < 0.003 && Math.abs(v - x[i - 2]) < 0.006); OUT.push([who, pose, mood, +Math.max(...quieto.map(Math.abs)).toFixed(3), +Math.max(...x.slice(20).map(Math.abs)).toFixed(3)]); } console.log(JSON.stringify(OUT));""", MODS)
    for who, pose, mood, held, most in d:
        assert held < 0.085 and most < 0.1, (who, pose, mood, held, most)   # eran 15–20 cm
    # junto al borde del plano, solo hacia dentro: el actor en x = 0 y la cámara mirando a su derecha (a la izquierda del plano) o a su izquierda
    d = _node(RUN.replace("a = R.setActor(new R.Kit(), who, o)", "KK = new R.Kit(), a = (KK.focus = Object.assign(new THREE.Object3D(), { userData: { plano: true, dist: 4 } }), KK.focus.position.set(o.lado, 1.1, 0), R.setActor(KK, who, o))") + """
      const OUT = []; for (const lado of [0.8, -0.8]) for (const pose of ["stand", "talk", "phone", "look"]) for (const mood of ["angry", "sad"]) { const A = mira("hero", { lado, seq: [{ t: 0, pose, mood }] }, {}, 130), B = mira("hero", { lado, seq: [{ t: 0, pose, mood }], calm: true }), x = A.map((s) => (s.n.x - B[60].n.x) * Math.sign(lado)), v = x.filter((v, i) => i > 20 && Math.abs(v - x[i - 1]) < 0.003);
      OUT.push([lado, pose, mood, +Math.min(...v).toFixed(3), +Math.max(...v).toFixed(3)]); } console.log(JSON.stringify(OUT));""", MODS)
    for lado, pose, mood, fuera, dentro in d:
        assert fuera > -0.06 and dentro < 0.13, (lado, pose, mood, fuera, dentro)
    assert sum(x[4] for x in d) / len(d) > 0.02, d


def test_la_norma_y_la_puerta_de_salida():
    t = src("Toon3D.tsx")
    assert "still = q?.calm ?? o.calm, rest = !!(q?.asleep ?? o.asleep)" in t and "calm: still }, was = " in t and 'lead = who === "hero" || !!o.voice || !!o.seq?.some((a) => a.voice)' in t
    n = (__import__("pathlib").Path(__file__).resolve().parents[2] / "NORMAS.md")
    if n.exists():
        assert '`"calm": true`' in n.read_text(encoding="utf-8")
    json.dumps({})
