"""Actuación natural (Luis, 20-12-2026: «los personajes no deberían repetir varias veces el mismo gesto»). Se comprueba en Node
la lógica pura de Natural.ts: golpes irregulares, nunca dos gestos iguales seguidos y el mismo resultado para el mismo fotograma."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

SRC = Path(__file__).parents[1] / "render/src"
TOON = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def _run_ts(code: str):
    node, esb = shutil.which("node"), SRC.parent / "node_modules/.bin/esbuild"
    if not node or not esb.exists():
        pytest.skip("sin node o sin esbuild (node_modules)")
    f = SRC.parent / ".natural_probe.ts"
    f.write_text((SRC / "Natural.ts").read_text(encoding="utf-8") + "\n" + code, encoding="utf-8")
    try:
        js = subprocess.run([str(esb), str(f), "--format=cjs", "--log-level=error"], capture_output=True, text=True, timeout=60)
        assert js.returncode == 0, js.stderr[-800:]
        out = subprocess.run([node, "-e", js.stdout], capture_output=True, text=True, timeout=60)
    finally:
        f.unlink(missing_ok=True)
    assert out.returncode == 0, out.stderr[-800:]
    return json.loads(out.stdout.strip().splitlines()[-1])


def test_talk_gestures_vary_and_never_repeat_back_to_back():
    r = _run_ts("""
const all: { at: number; kind: number }[] = []; const seed = seedOf(0.5, 3.2);
for (let bt = 0; bt < 30; bt += 0.05) { const h = hits(bt, seed).at(-1); if (h && (!all.length || all.at(-1)!.at !== h.at)) all.push(h); }
const gaps = all.slice(1).map((h, i) => +(h.at - all[i].at).toFixed(2));
const same = all.slice(1).filter((h, i) => h.kind === all[i].kind).length;
const kinds = new Set(all.map((h) => h.kind)).size;
const a = talkGesture(4.1, seed, 1), b = talkGesture(4.1, seed, 1);
console.log(JSON.stringify({ n: all.length, same, kinds, gaps, det: JSON.stringify(a) === JSON.stringify(b), e0: envelope(0), e1: envelope(1) }));
""")
    assert r["n"] >= 10                       # en 30 s de beat hay gestos de sobra
    assert r["same"] == 0                     # nunca el mismo gesto dos veces seguidas
    assert r["kinds"] >= 5                    # vocabulario variado
    assert len(set(r["gaps"])) >= len(r["gaps"]) - 1 and max(r["gaps"]) - min(r["gaps"]) > 0.8   # intervalos irregulares, no un metrónomo
    assert r["det"]                           # mismo fotograma, mismo gesto (Remotion pinta fotogramas sueltos)
    assert r["e0"] == 0 and r["e1"] == 0      # entra y sale en reposo


def test_old_metronome_loops_are_gone():
    assert "((t + ph) % 2.3) / 2.3" not in TOON                       # palmas cada 2,3 s exactos
    assert "(0.6 + 0.4 * Math.sin(t * 7.3))" not in TOON              # cabeza en bucle
    assert "talkGesture(p.bt, seed," in TOON and "headNod(p.bt, seed," in TOON
    assert "const sd = seedOf(p0.fx, t0 - p0.bt), t = warp(t0, sd), k = swell(t0, sd);" in TOON   # bucles con ritmo y fuerza que cambian
    assert "danceArms(t, sd)" in TOON
    assert "0.15 * Math.sin(t * 0.7)" not in TOON                     # el cuerpo ya no gira como un péndulo
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "const t = t0 + 1.4 * noise(t0 * 0.17, ph * 31)" in kit and "Math.sin(t * 0.9 + ph * 3)" not in kit   # figurantes sin metrónomo


def test_face_follows_meaningful_gesture_without_moving_the_crowd():
    r = _run_ts("""
const c: [number, string][] = [[1.0, "big"], [2.5, "ask"]];
console.log(JSON.stringify({ a: cueMood(1.05, c, "smug"), b: cueMood(2.6, c, "smug"), before: cueMood(0.2, [[0.3, "big"]], "smug"),
  far: cueMood(1.9, c, "smug"), keep: cueMood(1.05, c, "cry"), none: cueMood(1.05, undefined, "happy") }));
""")
    assert r == {"a": "shock", "b": "confused", "before": "smug", "far": "smug", "keep": "cry", "none": "happy"}
    assert "drawEyes(c, eyes, faceOf(p), t, open)" in TOON and "moodBody(faceOf(p).mood, t, head, torso);" in TOON
    assert re.search(r'ema\.update\(!solo \|\| [^?]*hero\.take === "soul"[^?]*\? undefined : String\(hero\.mood\)', TOON)   # el símbolo y el público siguen con el mood del beat


def test_listener_nods_on_the_speakers_beats():
    r = _run_ts("""
const L: [number, string][] = [[1.0, "count"]];
console.log(JSON.stringify({ before: listenNod(0.9, L), during: listenNod(1.35, L), after: listenNod(2.0, L), none: listenNod(1.35, undefined) }));
""")
    assert r["before"] == 0 and r["during"] > 0.05 and r["after"] == 0 and r["none"] == 0
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "listen: hero?.cues" in info and "(open < 0.05 ? listenNod(p.bt, p.listen) : 0); head.rotation.x += nod;" in TOON


def test_eyes_make_small_saccades_and_brief_look_aways():
    eyes = (SRC / "ClayEyes.ts").read_text(encoding="utf-8")
    assert "export function saccade(bt: number, seed = 0)" in eyes
    assert "fear || point || think ? { x: 0, y: 0 } : saccade(bt, fx * 97)" in eyes   # no con miedo ni al señalar o pensar
    assert "ease((bt - 0.6) / 0.1)" in eyes                                           # nunca en el primer medio segundo del plano


def test_brows_lift_on_emphasis_not_on_every_syllable():
    eyes = (SRC / "ClayEyes.ts").read_text(encoding="utf-8")
    assert "speech * 3 -" not in eyes and "browAccent(p, t, speech, side)" in eyes   # antes subían con cada sílaba
    import re
    fn = re.search(r"export function browAccent[\s\S]*?\n}\n", eyes).group(0)
    hsh = re.search(r"const hash = \(n: number\).*\n", eyes).group(0).replace("const hash", "const hash1")
    r = _run_ts("type Cue = any;\n" + hsh + fn.replace("hash(", "hash1(") + """
const p = { pose: "talk", mood: "", bt: 0, fx: 0.5 }; const v: number[] = [];
for (let bt = 0; bt < 12; bt += 0.04) v.push(browAccent({ ...p, bt }, 3 + bt, 0.6, 1));
const quiet = browAccent({ ...p, bt: 2 }, 5, 0, 1);
const up = v.filter((x) => x > 0.5).length, rest = v.filter((x) => x < 0.05).length;
console.log(JSON.stringify({ quiet, up, rest, max: Math.max(...v), n: v.length }));
""")
    assert r["quiet"] == 0                    # callado, cejas en reposo
    assert r["up"] > 15 and r["rest"] > 60    # se levantan a golpes y descansan entre medias
    assert 2 < r["max"] < 10                  # unos píxeles, nada de cejas volando


def test_background_people_react_to_the_weather():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'export const WEATHER = { w: "" }' in kit
    assert "const u = umb ?? makeUmb()" in kit             # el paraguas se construye al llover: no cuenta para la altura ni para check_sets
    assert "Math.hypot(f.x - x, f.z - z) < 1.15" in kit      # nunca dos paraguas que se atraviesen
    assert "weather(t, ph); };" in kit                       # cada fotograma, después del resto del gesto
    assert '!INDOOR.has(toonBase(b.name)) && !insert ? weather : ""' in toon   # solo en exteriores
