"""Luz en coordenadas 3D y acceso solo por la vista previa local."""
import json
from pathlib import Path
import subprocess

import pytest

from cutaway.engine import experiments, validate
from cutaway.tests.refdata import ref

RENDER = Path(__file__).parents[1] / "render"


def test_clay_is_the_norm_for_humor():
    """Luis, 18-12-2026: el acabado de Codex es norma en todo el humor 3D (ya no se escribe en el episodio)."""
    from cutaway.engine.validate import hook_upgrades
    ep = json.loads(ref("2026-12-14-brain-chip-01-en.json").read_text())
    for lane in ["main", "test"]:
        ep.update(lane=lane, upgrades=["clay_depth"])
        assert any("clay_depth ya va siempre" in msg for msg in validate.validate(ep))
        ep["upgrades"] = []
        assert "clay_depth" in hook_upgrades(ep)
    assert experiments.bank()["upgrade"]["options"]["clay_depth"]["retired"]
    assert "clay_depth" not in hook_upgrades({"format": "case", "upgrades": []})
    code = (RENDER / "src/Toon3D.tsx").read_text()
    assert "return { studio, rtC, rtN" in code
    assert "if (p.studio)" in code and "setStudio(p.studio" in code
    assert "insert && b.focus ? [] : cast" in code


def test_reconstructs_floor_positions_and_clears_previous_lights():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict");
const T = require("three");
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/ClayDepth.ts"],bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {studioUniforms,setStudio}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const u=studioUniforms(new T.DepthTexture(810,1440));
const c=new T.PerspectiveCamera(42,9/16,0.1,400);
for (const x of [-3,0,2]) {
  c.position.set(x,2.4,8); c.lookAt(0,1.4,-1); c.updateMatrixWorld();
  c.updateProjectionMatrix(); c.projectionMatrix.elements[8]+=0.12;
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  setStudio(u,c,"toon_clubhall",{hx:5.5,ceil:4,z0:-3.2,z1:9.4},0,[{X:0.73,Z:0.5}]);
  const pos=new T.Vector3(0.73,0,0.5), q=pos.clone().project(c).applyMatrix4(u.toWorld.value);
  assert(q.distanceTo(pos)<1e-8);
  assert.deepEqual(u.marks.value[0].toArray(), [0.73,0.5]);
  assert(u.colors.value[0].r > 0);
}
setStudio(u,c,"toon_suburb",undefined,0xe2f3ff,[]);
assert.equal(u.roomLimits.value.w,0);
assert(u.colors.value.every(c=>c.getHex()===0));
assert(u.marks.value.every(v=>v.x>500));
"""], cwd=RENDER,check=True)


def test_display_rings_rest_on_tray_and_do_not_intersect():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict");
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/ClayDecor.ts"],bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {pastryParts}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const {dough, icing, center} = pastryParts();
dough.computeBoundingBox(); icing.computeBoundingBox();
assert(Math.abs(dough.boundingBox.min.y + center) < 1e-6);
assert(Math.abs(dough.boundingBox.max.y - icing.boundingBox.min.y) < 1e-6);
assert(icing.boundingBox.max.x < 0.19);
"""], cwd=RENDER,check=True)
    src = (RENDER / "src/Toon3D.tsx").read_text()
    assert "ROOMS.toon_coffee.ceil - lamp.position.y" in src
    assert "0.25 + pastry.center" in src


def test_sky_surrounds_day_sets_but_leaves_the_night_clear():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/ClaySky.ts"],bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {cloudRing}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
assert.equal(cloudRing("#0a1030","#2a3a7a"), undefined);
const clouds=cloudRing("#5aa8e8","#dff1ff");
assert(clouds.isInstancedMesh && clouds.userData.air && clouds.userData.decor);
const arcs=new Set();
for (let i=0;i<clouds.count;i++) {
 const m=new T.Matrix4(); clouds.getMatrixAt(i,m);
 const v=new T.Vector3().setFromMatrixPosition(m);
 assert(v.y>20 && v.length()<200);
 arcs.add(Math.floor((Math.atan2(v.z,v.x)+Math.PI)*4/Math.PI));
}
assert.equal(arcs.size,8);
"""], cwd=RENDER,check=True)


def test_bookshelf_clears_the_wall_trim_and_the_sofa():
    """Mantén estos cuatro objetos dentro del control de choques del escenario."""
    text = (RENDER / "src/Toon3D.tsx").read_text()
    room = text.split("function living(): Built {")[1].split("return camera(k,")[0]
    for item in ["rail", "skirting", "sh", "so"]:
        assert f"k.solid({item}," in room
    # El fondo del mueble queda delante de las dos molduras. Su lateral deja libre el sofá.
    import re
    placement = re.search(r'has\("clay_depth"\) \? k.group\(([-.\d]+), 0, ([-.\d]+)\)', room)
    assert placement
    x, z = map(float, placement.groups())
    assert z - 0.18 >= max(-3.0 + 0.34 / 2, -3.02 + 0.36 / 2) + 0.019
    assert x - 0.60 > -2.4 + 1.55 + 0.35 / 2


def test_headline_never_blurs_closeups_details_or_actors():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/HeadlineBand.ts"],bundle:true,format:"cjs",platform:"node",write:false});
const {headlineBand,protectTitle}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
for (const name of ["toon_airport","toon_trainstation"]) {
  assert(protectTitle(name,true,"orbit"));
  assert(!protectTitle(name,false));
  assert(!protectTitle(name,true,"face"));
  assert(!protectTitle(name,true,"crash","board"));
}
assert(!protectTitle("toon_living",true));
assert(!headlineBand(0,false,false));
for(const rows of [1,2,3,4]) for(const tag of [false,true]) for(const cover of [false,true]) {
  const b=headlineBand(rows,tag,cover);
  assert(b.top>=0 && b.top + b.height <= 780);
  assert(b.top+110 <= (tag?268:cover?303:350));
  assert(b.backdropFilter.startsWith("blur("));
}
"""], cwd=RENDER,check=True)
    src = (RENDER / "src/InfoScene.tsx").read_text()
    assert 'protectTitle(cur.bg, cutFix()' in src and "...band" in src


def test_cut_fixes_always_on_without_clay_look():
    """18-12-2026: los arreglos de corte de Codex (barrido con el reparto en plano, corte en la palabra, titular protegido)
    van siempre; el aspecto (materiales, luz, ojos, labios, titulares en relieve) sigue detrás de clay_depth."""
    up = (RENDER / "src/upgrades.ts").read_text()
    assert "export const cutFix = () => true" in up
    toon = (RENDER / "src/Toon3D.tsx").read_text()
    assert 'move === "whip" && cutFix()' in toon and "frameCast(c, cast, PERSON_M" in toon   # con gigante: PERSON_M * giantFrame(hero)
    assert 'has("clay_depth") && move === "whip"' not in toon
