"""Todas las piezas de la pila se sostienen incluso al cambiar su altura."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_display_support_without_overlap():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({stdin: {contents: `
  export * from "./src/ClayDisplays";
  export {PROPS, KIT_PLACES} from "./src/KitSets";
  export {setUpgrades} from "./src/upgrades";`,resolveDir:process.cwd()},
  bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {PROPS,KIT_PLACES,radius,pyramid,setUpgrades}=
  new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const ctx=new Proxy({}, {get:()=>()=>{}});
global.document={createElement:()=>({getContext:()=>ctx})};
const eps=1e-6;
const near=(x,y)=>Math.abs(x-y)<eps;
for(let n=1;n<=5;n++){
  const {parts,top}=pyramid(n);
  for(const [i,p] of parts.entries()){
    assert(Math.abs(p.x)+radius<.65 && Math.abs(p.z)+radius<.45);
    let supports=0;
    for(const q of parts.slice(0,i)){
      const d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
      assert(d>=2*radius-eps);
      if(q.y<p.y && near(d,2*radius)) supports++;
    }
    assert(near(p.y-radius,.75) || supports===2 || supports===4);
  }
  assert(near(parts.at(-1).y+radius,top));
}
assert.throws(()=>pyramid(6));
for(const p of KIT_PLACES) for(const [type,,,,o={}] of p.props){
  if(!["tp_stack","meatball_tower"].includes(type)) continue;
  for(const clay of [true,false]){
    setUpgrades(clay?["clay_depth"]:[]);
    const g=new T.Group();
    function add(geo,x,y,z){
      const m=new T.Mesh(geo); m.position.set(x,y,z); g.add(m); return m;
    }
    PROPS[type]({},{
      group:()=>g, solid:o=>o,
      box:(w,h,d,c,x,y,z)=>add(new T.BoxGeometry(w,h,d),x,y,z),
      cyl:(a,b,h,c,x,y,z)=>add(new T.CylinderGeometry(a,b,h),x,y,z),
      ball:(r,c,x,y,z)=>add(new T.SphereGeometry(r),x,y,z)
    },0,0,0,o);
    const bounds=new T.Box3().setFromObject(g);
    assert(near(bounds.min.y,0));
    const batches=g.children.filter(m=>m.isInstancedMesh);
    assert.equal(batches.length,Number(clay));
    if(type==="tp_stack"){
      const rows=o.rows??5, cols=o.cols??4;
      assert(near(bounds.max.y,rows*.4));
      if(clay){
        const batch=batches[0], matrix=new T.Matrix4();
        assert.equal(batch.count,rows*cols);
        batch.geometry.computeBoundingBox();
        for(let i=0;i<batch.count;i++){
          batch.getMatrixAt(i,matrix);
          const box=batch.geometry.boundingBox.clone().applyMatrix4(matrix);
          assert(near(box.min.y,(i%rows)*.4));
          assert(near(box.max.y,(i%rows+1)*.4));
        }
      }
    }else{
      const {parts,top}=pyramid(o.n??4);
      assert(near(bounds.max.y,top+.25));
      assert(near(new T.Box3().setFromObject(g.children[1]).max.y,.75));
      assert(near(new T.Box3().setFromObject(g.children.at(-2)).min.y,top));
      if(clay) assert.equal(batches[0].count,parts.length);
    }
  }
}
"""], cwd=RENDER,check=True)
