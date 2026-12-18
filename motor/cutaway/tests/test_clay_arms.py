"""Apoyo del hombro, alcance de los brazos y transición de gesto a carrera."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_arm_reach_and_stride():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    source = (RENDER / "src/Toon3D.tsx").read_text()
    assert source.count('if (has("clay_depth")) return clayArm(') == 3   # Earl, Rocco y la familia (18-12-2026)
    assert source.count('if (has("clay_depth")) strideArms(') == 3
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict"), T = require("three");
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/ClayArms.ts"],
  bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {clayArm,poseArm,strideArms} = new Function(
  "module","require",outputFiles[0].text+"; return module.exports;")({},require);
const add = (o,x,y,z,g)=>{o.position.set(x,y,z);g.add(o);return o};
const kit = {group:(x,y,z,g)=>add(new T.Group(),x,y,z,g),
  mesh:(geo,c,x,y,z,line,g)=>add(new T.Mesh(geo),x,y,z,g)};
for(const [x,y,length] of [[.33,.6,.30],[.34,.55,.28]]) {
  const torso = new T.Group();
  const [l,r] = [-1,1].map(side=>clayArm(kit,torso,x*side,y,length,1,2,3));
  assert.equal(l.sh.children[0].geometry,r.sh.children[0].geometry);
  for(const [a,b] of [[-10,5],[150,30],[165,10],[120,130],[150,-40],[25,120]]) {
    for(let i=0;i<=30;i++) {
      poseArm(l,-1,a,b,i/30); poseArm(r,1,a,b,i/30);
      const hand = r.hand.getWorldPosition(new T.Vector3());
      const mirror = l.hand.getWorldPosition(new T.Vector3());
      assert.ok(Math.abs(hand.x+mirror.x)<1e-8);
      assert.ok(hand.x>x+.045);
      if(hand.y>0.85) assert.ok(hand.x>.68);
      const shoulder = new T.Box3().setFromObject(r.sh.children[0]);
      assert.ok(shoulder.min.x<.25);
      const forearm = new T.Box3().setFromObject(r.el.children[0]);
      assert.ok(shoulder.intersectsBox(forearm));
      assert.ok(forearm.intersectsBox(new T.Box3().setFromObject(r.hand)));
    }
  }
  for(const run of [false,true]) {
    poseArm(r,1,60,110,1); poseArm(l,-1,60,110,1);
    strideArms(l,r,run);
    for(const arm of [l,r]) assert.deepEqual(arm.el.rotation.toArray().slice(0,3),[run?-1.4:-.3,0,0]);
  }
}
"""], cwd=RENDER,check=True)
