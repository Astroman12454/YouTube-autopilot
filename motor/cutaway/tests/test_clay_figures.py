"""Los figurantes del kit apoyan ambos zapatos y sostienen sus accesorios con los brazos del modelo."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_figurantes_del_kit():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict"), T = require("three");
const {outputFiles} = require("esbuild").buildSync({
  stdin: {contents: 'export {PROPS, KIT_PLACES} from "./src/KitSets"; export {setUpgrades} from "./src/upgrades";', resolveDir: process.cwd()},
  bundle:true, format:"cjs", platform:"node", external:["three"], write:false});
const {PROPS, KIT_PLACES, setUpgrades} = new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const A = { THREE:T, T:color=>new T.MeshStandardMaterial({color}), shade:(c,k)=>new T.Color(c).multiplyScalar(k).getHex() };
function build(o,angle) {
  const root = new T.Group();
  function add(mesh,x,y,z,g) { mesh.position.set(x,y,z); g.add(mesh); return mesh; }
  const kit = {
    solid:(g,kind)=>{g.userData.kind=kind; return g;},
    group:(x,y,z,g=root)=>add(new T.Group(),x,y,z,g),
    box:(w,h,d,c,x,y,z,r,g)=>add(new T.Mesh(new T.BoxGeometry(w,h,d),A.T(c)),x,y,z,g),
    cyl:(a,b,h,c,x,y,z,g)=>add(new T.Mesh(new T.CylinderGeometry(a,b,h),A.T(c)),x,y,z,g),
    ball:(r,c,x,y,z,g)=>add(new T.Mesh(new T.SphereGeometry(r),A.T(c)),x,y,z,g),
  };
  PROPS.figure(A,kit,0,0,angle,o);
  const g = root.children[0];
  assert.equal(g.userData.kind,"person");
  assert.equal(g.rotation.y,angle);
  g.rotation.y=0; // Medidas en el espacio del propio figurante.
  g.updateMatrixWorld(true);
  return g;
}
const box = m=>new T.Box3().setFromObject(m);
setUpgrades([]);
assert(!build({dress:true},0).getObjectByName("suela"));
setUpgrades(["clay_depth"]);
const variants = KIT_PLACES.flatMap(p=>p.props.filter(([kind])=>kind==="figure"));
assert(variants.some(p=>p[4]?.phone) && variants.some(p=>p[4]?.ketchup));
for (const [,,,rotation=0,o={}] of variants) {
  const g = build(o,rotation), bounds = box(g);
  // 19-12-2026: cada figurante con su altura (1,45–1,94 m con pelo o gorra) y sus piernas y brazo en grupos con eje
  assert(Math.abs(bounds.min.y)<1e-3 && bounds.max.y>=1.45 && bounds.max.y<=1.95, String(bounds.max.y));
  const all = []; g.traverse(m=>all.push(m));
  const find = name=>all.filter(m=>m.name===name);
  for (const pair of ["ojo","pupila","brazo","antebrazo","mano","suela"]) assert.equal(find(pair).length,2,pair);
  for (const shoe of find("suela")) assert(Math.abs(box(shoe).min.y)<1e-3);
  assert.equal(find("falda").length,Number(!!o.dress));
  const hairy = ["pelo","afro","pincho"].some(n=>find(n).length);
  if (o.cap) assert(!hairy);
  // Ninguna caja de los brazos antiguos se conserva. La mano toca la base del objeto.
  const accessories = all.filter(m=>m.isMesh && !m.name && m.parent===g);
  assert(!accessories.some(m=>m.geometry.parameters?.height>=.3 && m.geometry.type==="BoxGeometry" && m.geometry.parameters.width===.1));
  if (o.phone || o.ketchup) {
    const prop = accessories.find(m=>m.geometry.type===(o.phone?"BoxGeometry":"CylinderGeometry") && m.position.y<1.6);
    const hand = find("mano")[Number(!o.phone)];
    const hp = new T.Vector3(); hand.getWorldPosition(hp); const pp = new T.Vector3(); prop.getWorldPosition(pp);
    assert(Math.abs(box(hand).max.y-box(prop).min.y)<1e-3);
    assert(Math.abs(hp.x-pp.x)<1e-3 && Math.abs(hp.z-pp.z)<1e-3);
  }
}
"""], cwd=RENDER, check=True)
