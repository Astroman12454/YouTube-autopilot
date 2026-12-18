"""Inspección de los rótulos físicos de los interiores del kit."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_placas_del_kit_apoyadas_y_legibles():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/ClaySigns.ts"],
  bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {signWidth,signLayout,shopSign,signPalette,contrast}=
  new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const stamps=[];
const ctx=new Proxy({measureText:s=>({width:115*s.length}), fillText:(...a)=>stamps.push(a)},
  {get:(target,k)=>target[k]??(()=>{})});
global.document={createElement:()=>({getContext:()=>ctx})};
const styles=new Set();
for(const p of require("./src/kit_places.json").places){
  if(!p.indoor || !p.sign) continue;
  const [text,bg,fg]=p.sign;
  const {field,ink}=signPalette(bg,fg);
  assert(contrast(field,ink)>=5,p.name);
  const x=p.signX??0,y=p.signY??(p.deep?3.1:2.55);
  const windows=p.windows?(p.deep?[-3.65,3.65]:[-1.9,1.9]):[];
  const normal=Math.min(4,.6+text.length*.3);
  const w=signWidth(normal,x,y,windows);
  assert(w>0 && w<=normal);
  const layout=signLayout(p.props);
  styles.add(layout);
  stamps.length=0;
  const mesh=shopSign(p.sign,w,layout);
  mesh.position.set(x,y,.16);
  const {min,max}=new T.Box3().setFromObject(mesh);
  const near=(a,b)=>Math.abs(a-b)<1e-5;
  assert(near(min.z,.15) && near(max.z,.16),p.name);
  assert(near(max.x-min.x,w) && near(max.y-min.y,.6),p.name);
  for(const cx of windows)
    assert(min.y>=2.4 || max.y<=1.1 || min.x>=cx+.75 || max.x<=cx-.75,p.name);
  const {image}=mesh.material.map;
  assert(image.width>=Math.floor(320*w));
  assert(stamps.length===2 && stamps.every(([copy,cx,cy,limit])=>copy===text &&
      cx===image.width/2 && cy<image.height && limit>0 && limit<image.width));
}
assert.deepEqual([...styles].sort(),["brass","enamel","marquee"]);
assert(Math.abs(signWidth(3.3,0,2.55,[-1.9,1.9])-2.2)<1e-6);
assert.equal(signWidth(3.3,0,3.1,[-1.9,1.9]),3.3);
assert.throws(()=>signWidth(2.4,1.9,1.8,[1.9]),/ventana/);
"""], cwd=RENDER,check=True)
