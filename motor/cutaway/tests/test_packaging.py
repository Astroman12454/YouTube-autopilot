"""Comprueba el interior de cada estantería, que desde fuera es un único sólido."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_stock_is_supported_and_fits_between_shelves():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict"), T = require("three");
const {outputFiles} = require("esbuild").buildSync({stdin: {contents: `
  export { PROPS, KIT_PLACES } from "./src/KitSets";
  export { setUpgrades } from "./src/upgrades";`, resolveDir: process.cwd()},
  write:false, bundle:true, format:"cjs", platform:"node", external:["three"]});
const kit = new Function("module","require",outputFiles[0].text + "; return module.exports;")({},require);
const ctx = new Proxy({}, {get:()=>()=>{}});
global.document = {createElement:()=>({getContext:()=>ctx})};

function build(kind, options, mode) {
  kit.setUpgrades(mode);
  const shelf = new T.Group();
  const k = {
    group:()=>shelf, solid:g=>g,
    box:(w,h,d,tint,x,y,z,r,parent)=>{
      const m = new T.Mesh(new T.BoxGeometry(w,h,d));
      m.position.set(x,y,z);
      parent.add(m);
    }
  };
  // Coordenadas locales del estante. Un giro del grupo no altera los apoyos.
  kit.PROPS[kind]({}, k, 0, 0, 0, options);
  return shelf.children;
}

let bottles = 0, cases = 0;
for (const p of kit.KIT_PLACES) for (const [kind,,,, options={}] of p.props) {
  if (kind !== "store_shelf" && kind !== "rack") continue;
  const normal = build(kind, options, []), preview = build(kind, options, ["clay_depth"]);
  assert.equal(normal.length, preview.length);
  assert.ok(normal.every(m => !m.material.map));
  const stock = preview.filter(m => m.material.map);
  assert.equal(new Set(stock.map(m=>m.material)).size, 1);
  assert.ok(stock.every(m => m.material.map.colorSpace===T.SRGBColorSpace));
  if (kind==="rack") cases += stock.length;
  else bottles += stock.filter(m=>m.geometry.type==="LatheGeometry").length;
  for (const parts of [normal, preview]) {
    const boxes = parts.map(m=>new T.Box3().setFromObject(m));
    const eps = 1e-6;
    for (const [i,a] of boxes.entries()) {
      // Los envases tienen que estar apoyados enteros dentro de una bandeja.
      if (preview[i].material.map)
        assert.ok(boxes.some(b=>Math.abs(a.min.y-b.max.y) < eps &&
          ["x","z"].every(t=>b.min[t]<=a.min[t]+eps && b.max[t]>=a.max[t]-eps)),
          p.name + " producto sin apoyo " + i);
      for (let j = 0; j < i; j++) {
        const b = boxes[j];
        const overlap = ["x","y","z"].every(t=>Math.min(a.max[t], b.max[t])-Math.max(a.min[t], b.min[t]) > eps);
        assert.ok(!overlap, p.name + " piezas solapadas " + i + " y " + j);
      }
    }
  }
}
assert.ok(bottles>0 && cases>0);
"""], cwd=RENDER, check=True)
