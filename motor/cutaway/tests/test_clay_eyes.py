"""Revisión de la mirada al entrar en plano, la actuación y el relieve del propio rostro."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_reaction_and_volume_on_the_face_mesh():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict");
const T = require("three");
const {outputFiles} = require("esbuild").buildSync({stdin: {contents: `
  export * from "./src/ClayEyes";
  export { setUpgrades } from "./src/upgrades";`, resolveDir: process.cwd()},
  write:false, bundle:true, format:"cjs", platform:"node", external:["three"]});
const {gaze,faceSurface,drawEyes,setUpgrades} = new Function(
  "module","require",outputFiles[0].text + "; return module.exports;")({},require);
const cue = {fx:0.5, mood:"shock", pose:"point", bt:0};
for (const fps of [15,30]) {
  for (let frame=0; frame<=fps; frame++)
    assert.equal(gaze({...cue,bt:frame/fps},frame/fps).aperture,1);
}
assert.equal(gaze(cue,1.48).aperture,1); // corte durante un parpadeo
assert.equal(gaze({...cue,bt:1.48},1.48).aperture,0);
assert.ok(gaze({...cue,bt:0.12},0.12).x > 7);
assert.equal(gaze({...cue,bt:0.7},0.7).x,0);
assert.ok(gaze({...cue,pose:"think",bt:0.12},0.12).y < 0);
assert.ok(gaze(cue,0).iris < gaze({...cue,bt:0.5},0.5).iris);

for(const [x,y,rx,ry,r] of [[92,100,25,28,0.318],[88,108,24,26,0.312]]) {
  const shape = {x,y,rx,ry,iris:"#472",brow:"#fef",thickness:12};
  const args = [r,0.6,1.8,0.75,1.75];
  setUpgrades([]);
  assert.deepEqual(faceSurface(shape,...args).attributes.position.array,
    new T.SphereGeometry(r,24,16,...args.slice(1)).attributes.position.array);
  setUpgrades(["clay_depth","cartoon_face"]);
  const {uv,position} = faceSurface(shape,...args).attributes;
  const max = [0,0];
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i)*256, v=(1-uv.getY(i))*256;
    const rise = new T.Vector3().fromBufferAttribute(position,i).length()-r;
    assert.ok(rise > -1e-6 && rise < 0.02201);
    if(v>145 || Math.abs(u-128)<2) assert.ok(Math.abs(rise)<1e-6);
    const side=Number(u>128);
    max[side]=Math.max(max[side],rise);
  }
  assert.ok(max.every(n=>n>0.020));
  function draw(t) {
    const ops=[];
    const c=new Proxy({}, {get:(_,key)=>(...args)=>ops.push([key,...args])});
    drawEyes(c,shape,{...cue,bt:t},t,0.4);
    assert.equal(ops.filter(o=>o[0]==="save").length,ops.filter(o=>o[0]==="restore").length);
    return ops;
  }
  const first = draw(0);
  assert.equal(first.filter(o=>o[0]==="clip").length,2);
  assert.equal(draw(1.48).filter(o=>o[0]==="clip").length,0);
  assert.deepEqual(draw(0),first);
}
"""], cwd=RENDER,check=True)
