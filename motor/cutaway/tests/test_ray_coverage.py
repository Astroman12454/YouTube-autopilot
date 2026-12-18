"""El control de huecos debe dar exactamente el mismo veredicto al parar en la primera superficie."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_first_hit_matches_all_intersections():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/RayCoverage.ts"],
  bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {coverage}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const objects=[new T.Mesh(new T.BoxGeometry()),new T.Mesh(new T.RingGeometry(1,3,32)),
               new T.Mesh(new T.PlaneGeometry(10,8))];
objects[0].position.set(-1.4,0,-1);
objects[1].position.z=-3;
objects[2].layers.set(31);
objects[2].position.z=-8;
objects.forEach(o=>o.updateMatrixWorld());
const test=coverage(objects), rc=new T.Raycaster();
const results=new Set();
for(const all of [false,true]) for(const far of [2,6,20]) {
  if(all) rc.layers.enableAll();
  rc.far=far;
  for(let x=-10;x<=10;x++) for(let y=-10;y<=10;y++) {
    rc.set(new T.Vector3(),new T.Vector3(x*.14,y*.14,-1).normalize());
    const hit=rc.intersectObjects(objects,false).length>0;
    assert.equal(test(rc),hit);
    results.add(hit);
  }
}
assert.equal(results.size,2);
assert(!coverage([])(rc));
"""], cwd=RENDER,check=True)
