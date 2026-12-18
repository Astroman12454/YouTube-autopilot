"""Luz de estudio sobre el reparto, mobiliario y suelo de la sala."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_room_shadow_and_ceiling():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), T=require("three");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/ClayInterior.ts"],
  bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {roomKey, lightGrid, panelCeiling}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const centers=[];
const ctx=new Proxy({translate:(x,y)=>centers.push([x,y])},{get:(target,k)=>target[k]??(()=>{})});
global.document={createElement:()=>({getContext:()=>ctx})};
for(const [hx,z0,ceil] of [[5.5,-3.2,4],[6.5,-12.2,4.6],[15,-26,17]]) {
  const r={hx,z0,z1:9.4,ceil};
  const scene=new T.Scene(), key=new T.DirectionalLight(), fill=new T.DirectionalLight();
  const top=new T.Mesh(new T.BoxGeometry(hx*2+.3,.2,9.4-z0+.3)), prop=new T.Mesh();
  top.castShadow=prop.castShadow=key.castShadow=true;
  scene.add(top,prop,fill,key);
  const old=key.shadow.mapSize.clone();
  roomKey(scene,top,r);
  assert(!top.castShadow && top.visible && prop.castShadow && key.castShadow);
  assert(old.equals(key.shadow.mapSize) && fill.intensity===1);
  assert(key.shadow.camera.right>=hx && key.shadow.camera.right<=22);
  centers.length=0;
  panelCeiling(top,r,0xeeeef4);
  const lamps=lightGrid(r);
  assert.equal(centers.length,lamps.length);
  assert(lamps.length>=6);
  lamps.forEach(({x,y,z},i)=>{
    assert(Math.abs(y+.025-ceil)<1e-8 && Math.abs(x)+.6<hx && z>z0 && z<9.4);
    assert.deepEqual(centers[i],[x,z-(z0+9.4)/2]);
  });
}
"""], cwd=RENDER,check=True)
    src = (RENDER/"src/Toon3D.tsx").read_text()
    assert 'has("clay_depth") && !r.plane' in src and "if (studio) roomKey(k.s, cl, r)" in src
