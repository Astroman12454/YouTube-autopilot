"""Visibilidad de la boca y sincronía con los cierres de la voz."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_jaw_clearance_and_closed_consonants():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({stdin: {contents: `
  export * from "./src/ClaySpeech";
  export {mouthAt} from "./src/Speech";
  export {faceSurface} from "./src/ClayEyes";
  export {setUpgrades} from "./src/upgrades";`,resolveDir:process.cwd()},
  bundle:true,format:"cjs",platform:"node",external:["three","react"],write:false});
const {shapeLips,lipShape,drawLips,faceSurface,setUpgrades,mouthAt}=
  new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
setUpgrades(["clay_depth"]);
const face=faceSurface({x:92,y:100,rx:25,ry:28},.318,.24*Math.PI,.52*Math.PI,.26*Math.PI,.5*Math.PI);
const {uv,position}=face.attributes, before=position.clone();
shapeLips(face);
let checked=0;
for(let i=0;i<position.count;i++){
  const x=uv.getX(i)*256,y=(1-uv.getY(i))*256;
  const v=new T.Vector3().fromBufferAttribute(position,i);
  if(y<=135) assert(v.equals(new T.Vector3().fromBufferAttribute(before,i)));
  if(Math.abs(x-128)>40 || y<153 || y>226) continue;
  for(let f=0;f<=30;f++){
    const jaw=new T.Vector3(0,-.03*f/30,.02);
    assert(v.distanceTo(jaw)>.306+.004);
    checked++;
  }
}
assert(checked>1000);
for(const kind of ["muzzle","beard"]){
  const words=[{s:0,e:4,w:"pop"}];
  const h=f=>lipShape(kind,mouthAt(words,f,1)).height;
  assert(h(0)===0 && h(2)>20 && h(3)===0 && h(7)===0);
  assert(lipShape(kind,mouthAt(words,2,0)).height===0);
  for(const a of [0,.15,.4,.7,1]){
    let clipped=false,teeth=0;
    const c=new Proxy({clip(){clipped=true},fillRect(){assert(clipped);teeth++}},
      {get:(t,k)=>t[k]??(()=>{})});
    drawLips(c,kind,a,"happy");
    if (a>.06) assert(teeth>=2); else assert.equal(teeth,0);   // las dos paletas y, si cabe, las de al lado (26-12-2026)
  }
}
"""], cwd=RENDER,check=True)
    src = (RENDER/"src/Toon3D.tsx").read_text()
    assert 'if (has("clay_depth")) shapeLips(face.geometry)' in src
    assert src.count('if (has("clay_depth")) drawLips(c,') + src.count('if (has("clay_depth")) { drawLips(c,') == 2   # Rocco lo abre en bloque (bigote del padre, 18-12-2026)
