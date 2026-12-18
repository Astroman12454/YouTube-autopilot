"""Límites de lectura y continuidad del titular al revelar una cifra."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_carteles_sin_recortes_y_revelacion_en_el_fotograma_de_la_voz():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", r"""
const assert=require("node:assert/strict"), React=require("react");
const {renderToStaticMarkup}=require("react-dom/server");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/ClayTitles.tsx"],
  bundle:true,external:["react"],format:"cjs",platform:"node",write:false});
const {titleLayout,ClayTitles}=new Function("module","require",outputFiles[0].text+
  "; return module.exports;")({},require);
const b={head:"YOUR BLOOD",hi:"40% MARINARA",hiFrame:18};
const other={pre:"THREE HOURS LATER",head:"WALLET\nEMPTY",hi:"$2,190.00",sub:"TAX",note:"TIP?"};
for(const item of [b,other,{head:"3:00 AM",hi:"W".repeat(45)},{head:"STEP 2", hi:"YOU PAY"}]){
  for(const compact of [false,true])for(const upper of [false,true]){
    const lines=titleLayout(item,"ROUND ONE",compact,upper);
    let bottom=upper?365:285;
    for(const l of lines){
      assert(l.w>0 && l.w*1.033<930);
      assert(l.cy-l.size*.43>=bottom);
      bottom=l.cy+l.size*.43;
      assert(bottom<(compact?550:620));
    }
  }
}
assert(titleLayout({head:"3:00 AM",hi:"TIPS"})[0].badge);
assert.equal(titleLayout({head:"today",hi:"TODAY"}).length,1);
assert.deepEqual(titleLayout({}),[]);
function frame(frame,opener=false,item=b) {
  return renderToStaticMarkup(React.createElement(ClayTitles,
    {b:item,uid:"x",frame,fps:30,opener,elapsed:frame/30}));
}
assert(!frame(17).includes("40%"));
assert(frame(17).includes("YOUR BLOOD"));
assert(frame(18).includes("40% MARINARA"));
assert(frame(0,true).includes("40% MARINARA"));
assert(frame(0,false,{hi:"$12"}).includes("$12"));
assert(!frame(0,true,{head:"<script>"}).includes("<script>"));
assert.equal(frame(18),frame(18));
"""], cwd=RENDER, check=True)
