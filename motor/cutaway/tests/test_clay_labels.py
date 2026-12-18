"""Verifica en SVG los rótulos que antes se montaban sobre personaje, titular o karaoke."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_tarjetas_y_canticos_dentro_de_su_franja():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict"), React=require("react");
const {renderToStaticMarkup}=require("react-dom/server");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/ClayLabels.tsx"],
  bundle:true,external:["react"],format:"cjs",platform:"node",write:false});
const {Chant,Route,Diagnosis,Mission,Boss}=new Function("module","require",outputFiles[0].text+
  "; return module.exports;")({},require);
const g={words:["ONE","TWO","THREE"],hp:1.9,drain:30,organ:"HEART",
        text:"MISSION: WATER",day:"SATURDAY",name:"CASHIER",from:"chest",to:"belly"};
function svg(type,bt=0){
  return renderToStaticMarkup(React.createElement(type,{g,bt,t:bt,cx:5,cy:6,path:"M 260 885 V 980"}));
}
for(const [type,content] of [[Chant,"ONE"],[Route,"SATURDAY"],[Diagnosis,"HEART"],
                              [Mission,"MISSION: WATER"],[Boss,"CASHIER"]]){
  const frame=svg(type);
  assert(frame.includes(content));
  assert(frame.includes('y="630"') && frame.includes('height="140"') && frame.includes('overflow="hidden"'));
  for(let f=0;f<60;f++){
    assert(!/NaN|Infinity|width="-/.test(svg(type,f/30)));
  }
}
assert(svg(Chant,.4).includes("TWO") && !svg(Chant,.4).includes("ONE"));
assert.equal(svg(Chant,1.1),"");
assert(svg(Diagnosis).includes("CHEST") && svg(Diagnosis).includes("BELLY"));
assert.notEqual(svg(Boss),svg(Boss,1.2));
"""], cwd=RENDER, check=True)
