"""Los acabados se adhieren al material de una sala, sin modificar su geometría ni los demás escenarios."""
import json
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_finished_rooms_have_a_continuous_wall_and_an_unpainted_floor():
    places = json.loads((RENDER / "src/kit_places.json").read_text())["places"]
    rooms = {p["name"]: p for p in places if "finish" in p}
    for name, kind in {"streamer": "acoustic", "clubhall": "deco", "techstore": "oak"}.items():
        assert rooms[name]["finish"] == kind
    for p in rooms.values():
        assert p["finish"] in ("acoustic", "deco", "oak", "panel", "plain")
        assert p["indoor"] and not p.get("windows") and not p.get("floorTex")


def test_room_finish_uses_meter_scale_and_leaves_shared_materials_alone():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert = require("node:assert/strict");
const T = require("three");
const {outputFiles} = require("esbuild").buildSync({stdin: {contents: `
  export { installKitSets, KIT_PLACES } from "./src/KitSets";
  export { setUpgrades } from "./src/upgrades";`, resolveDir: process.cwd()},
  write:false, bundle:true, format:"cjs", platform:"node", external:["three"]});
const kit = new Function("module","require",outputFiles[0].text + "; return module.exports;")({},require);
global.document = {createElement:()=>{
  const ops = [];
  return {ops,getContext:()=>new Proxy({}, {get:(_,key)=>(...args)=>ops.push([key,...args])})};
}};
const base = new T.MeshStandardMaterial({color:0x514689});
const mesh = (...dims) => new T.Mesh(new T.BoxGeometry(...dims), base);
class Kit {
  light() {}
  box(...args) {return this.back ??= mesh(...args.slice(0,3));}
}
const tools = {Kit, THREE:T, SETS:{}, ROOMS:{}, SUN:{}, CAMS:{}, INDOOR:new Set(), HORIZON:{}, BARE:new Set(),
  flat:(k,c,w,d)=>k.floor=mesh(w,d,0), shade:()=>0, camera:k=>k};
// Aislar el acabado en la construcción del kit sin muebles, ventanas ni carteles.
kit.KIT_PLACES.splice(0, kit.KIT_PLACES.length,
  ...["acoustic","deco","oak","panel"].map(finish=>({name:finish,finish,indoor:true,deep:true,props:[]})));
kit.installKitSets(tools);
for (const build of Object.values(tools.SETS)) {
  kit.setUpgrades([]);
  const old = build();
  assert.equal(old.back.material,base);
  assert.equal(old.floor.material,base);
  kit.setUpgrades(["clay_depth"]);
  const room = build(), other = build();
  for (const part of ["back","floor"]) {
    assert.equal(room[part].children.length,0);
    assert.deepEqual(room[part].geometry.parameters,old[part].geometry.parameters);
    assert.notEqual(room[part].material,base);
    assert.equal(room[part].material.map.colorSpace,T.SRGBColorSpace);
    assert.equal(room[part].material.map.isCanvasTexture,true);
    const ops = room[part].material.map.image.ops;
    assert.ok(ops.length > 2);
    assert.deepEqual(ops, other[part].material.map.image.ops);
  }
  assert.equal(base.map,null);
  assert.equal(base.color.getHex(),0x514689);
  assert.equal(room.floor.material.map.wrapS,T.RepeatWrapping);
  assert.deepEqual(room.floor.material.map.repeat.toArray(),[40/2.4,39/2.4]);
  assert.deepEqual(room.back.material.map.repeat.toArray(),[1,10/4.6]);
}
"""], cwd=RENDER, check=True)


def test_new_rooms_pick_a_finish_by_furniture_not_by_name():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict");
const {outputFiles}=require("esbuild").buildSync({entryPoints:["src/KitSurfaces.ts"],
    bundle:true,format:"cjs",platform:"node",external:["three"],write:false});
const {roomFinish}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const room = {name:"escenario_inventado",indoor:true,props:[["rack",0,-3]]};
assert.equal(roomFinish(room),"panel");
assert.equal(roomFinish({...room, finish:"oak"}),"oak");
for(const opt of [{finish:"plain"},{windows:true},{floorTex:["tiles"]},{size:"arena"},{indoor:false},{props:[]}])
  assert.equal(roomFinish({...room,...opt}),undefined);
for(const [kind,want] of [["tv_camera","acoustic"],["arcade","deco"],["plant",undefined]])
  assert.equal(roomFinish({...room,props:[[kind,0,-1]]}),want);
const all=require("./src/kit_places.json").places;
for (const p of all) if (p.finish && p.finish!=="plain") assert.equal(roomFinish(p),p.finish);
const summary={};
for(const p of all) if(!p.finish && roomFinish(p)) (summary[roomFinish(p)]??=[]).push(p.name);
console.log(JSON.stringify(summary));
"""], cwd=RENDER,check=True)
