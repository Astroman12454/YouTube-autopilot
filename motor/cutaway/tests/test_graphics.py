"""Contratos entre las props del motor, el lienzo 3D y la capa de texto."""
from pathlib import Path
from cutaway.engine import experiments

SRC = Path(__file__).parents[1] / "render/src"


def test_native_motion_uses_the_same_clock_for_camera_and_world():
    code = (SRC / "Toon3D.tsx").read_text()
    assert 'ON_TWOS && !has("smooth_30")' in code
    assert "t = onTwos ?" in code and "btq = move ? (onTwos ?" in code
    assert experiments.bank()["upgrade"]["options"]["smooth_30"]["ready"] is False
    assert "frameCast(c, cast, PERSON_M * (insert ? 1 : hero?.pole ? 1.5 : giantFrame(hero) * (vista ?? 1)))" in code
    assert "r.shadowMap.enabled = shadows" in code
    assert "root.removeFromParent()" in code


def test_faces_patterns_and_gesture_are_on_the_3d_models():
    code = (SRC / "Toon3D.tsx").read_text()
    assert code.count("gesture(p.bt, t, p.from)") == 4   # Earl, Rocco, Gary y la familia (18-12-2026; con muelle desde la pose anterior 19-12-2026)
    assert code.count("expression(c, mood, t") == 5   # cuatro caras y la nueva de Gary
    assert "CanvasTexture(cv)" in code.split("function buildCaricature")[1].split("const shY")[0]
    assert "body.position.y = p.pose ===" not in code
    assert "rimLight(actor.root)" in code and "squash(p.bt" in code


def test_word_captions_and_impact_are_visible_but_never_cover_opener():
    ep = (SRC / "Episode.tsx").read_text()
    info = (SRC / "InfoScene.tsx").read_text()
    assert 'mode === "karaoke" || mode === "word" ? scenes' in ep
    assert 'has("impact_frame") && !open0' in info
    assert 'has("hook_freeze")' in info and 'freeze && t < 0.4' in info
    assert 'shot?.k ?? k' in info and 't={worldT}' in info
    assert 'p.voiceLevel?.[frame]' in ep


def test_face_needs_test_lane_and_no_insert_even_on_old_scripts():
    from cutaway.engine.validate import _cam_rules
    for lane, insert in [("main", None), ("test", "sign"), ("test", None)]:
        ep = {"lane": lane, "exp": {"camera": "closeup"}, "scenes": [
              {"visual": {"bg": "toon_club", "beats": [{"cam": "face", "insert": insert}]}}]}
        errs = []
        _cam_rules(ep, errs)
        assert bool(errs) == (lane != "test" or bool(insert))


def test_local_fps_cannot_be_smuggled_into_production():
    from cutaway.engine.validate import validate
    from cutaway.tests.refdata import ref
    import json
    ep = json.loads(ref("2026-12-14-brain-chip-01-en.json").read_text())
    ep["upgrades"] = ["smooth_30"]
    assert any("solo se puede medir" in err for err in validate(ep))
    ep["upgrades"] = ["rim_light"]
    assert any("única mejora" in err for err in validate(ep))


def test_long_caption_never_spills_out_of_the_phone():
    import subprocess
    import pytest
    if not (SRC.parent / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/Karaoke.ts"],write:false,bundle:true,format:"cjs"});
const {karaoke} = new Function("module", outputFiles[0].text + "; return module.exports;")({});
const assert = require("node:assert/strict");
const ws = ["His","subscription","expired.","WWWWWWWWWWWW","^secret"].map(w=>({w}));
assert.deepEqual(karaoke(ws,0).labels, ["HIS","SUBSCRIPTION"]);
assert.deepEqual(karaoke(ws,0), karaoke(ws,1));
assert.deepEqual(karaoke(ws,2).labels, ["EXPIRED"]);
assert.ok(karaoke(ws,3).fontSize * 12 * 1.206 + 24 <= 900);
assert.deepEqual(karaoke(ws,4).labels, ["#$%!"]);
"""], cwd=SRC.parent, check=True)


def test_smooth_opening_is_test_only_and_does_not_restart():
    import subprocess
    import pytest
    assert experiments.bank()["upgrade"]["options"]["hook_30"]["test_only"]
    if not (SRC.parent / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/upgrades.ts"],write:false,bundle:true,format:"cjs"});
const {has,setUpgrades} = new Function("module", outputFiles[0].text + "; return module.exports;")({});
const assert = require("node:assert/strict");
for (const frame of [0,29,30,31,90,8]) {
  setUpgrades(["hook_30"], frame, 30);
  assert.equal(has("smooth_30"),frame < 30);
  setUpgrades([],frame,30);
  assert.equal(has("smooth_30"),false);
}
"""], cwd=SRC.parent, check=True)


def test_cartoon_motion_layer():
    """19-12-2026 (Luis): movimientos de dibujos que se vean bien: muelle desde la pose anterior, vida en las poses y cuerpo que se asienta."""
    code = (SRC / "Toon3D.tsx").read_text(encoding="utf-8") if "SRC" in globals() else open("cutaway/render/src/Toon3D.tsx").read()
    assert code.count("alive(rigFor(p, t), p, t, open)") == 4 and code.count("settle(p, t, open, body, head, L, R)") == 4
    assert "export function spring(bt: number)" in code and "if (done) hero = { ...hero, bt: person.bt - trav.tArrive, from:" in code
    info = open("cutaway/render/src/InfoScene.tsx").read()
    assert 'from: (prv ? person3d(prv.gr, 0)?.pose : undefined) ?? "stand"' in info


def test_new_poses_match_engine_and_render():
    """19-12-2026: 22 movimientos nuevos (los que pedían los guiones del canal y en 3D salían «de pie»)."""
    import re
    from cutaway.engine import validate
    code = open("cutaway/render/src/Toon3D.tsx").read()
    ts = re.search(r"export const POSES_3D = \[(.*?)\] as const;", code, re.S).group(1)
    assert tuple(re.findall(r'"(\w+)"', ts)) == validate.POSES_3D
    for p in ("flex", "scream", "salute", "hang", "hide", "bow", "lie", "shiver", "punch", "hug", "phone", "cover", "clap", "give", "grab", "write", "pull", "eat"):
        assert f"{p}:" in code or f'case "{p}"' in code, p
    assert 'dead: "lie"' in code and 'struggle: "pull"' in code
