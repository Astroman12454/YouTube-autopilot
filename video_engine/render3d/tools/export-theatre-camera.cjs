#!/usr/bin/env node
/* ORYNAX Theatre.js bridge: deterministic core timeline -> Remotion camera keyframes.
   Input: state.json exported from Theatre.js Studio (not the Studio runtime).
   Usage: node tools/export-theatre-camera.cjs state.json output.json 5 [sheet] [object]
   Output can be inserted as scene.animation.camera in a storyboard.
   @theatre/core Apache-2.0; Studio/editor is deliberately NOT bundled into production.
*/
"use strict";
const fs=require("node:fs");
const {getProject,types}=require("@theatre/core");
async function main(){
  const [stateFile,outFile,durationArg,sheetName="Scene",objectName="Camera"]=process.argv.slice(2);
  if(!stateFile||!outFile)throw new Error("usage: export-theatre-camera.cjs state.json out.json duration [sheet] [object]");
  const duration=Number(durationArg);
  if(!(duration>0&&duration<=60))throw new Error("duration must be 0-60 seconds");
  const state=JSON.parse(fs.readFileSync(stateFile,"utf8"));
  const project=getProject("ORYNAX-theatre-camera-export",{state});
  const sheet=project.sheet(sheetName);
  const camera=sheet.object(objectName,{
    zoom:types.number(1.10,{range:[1.02,1.6]}),
    x:types.number(0,{range:[-300,300]}),
    y:types.number(0,{range:[-500,500]})
  });
  await project.ready;
  const count=6,keys=[];
  for(let i=0;i<count;i++){
    const t=duration*i/(count-1);
    sheet.sequence.position=t;
    const v=camera.value;
    keys.push({t:Number(t.toFixed(2)),zoom:Number(Math.max(1.02,Math.min(1.6,v.zoom)).toFixed(3)),
      x:Number(v.x.toFixed(1)),y:Number(v.y.toFixed(1)),ease:"inOut"});
  }
  fs.writeFileSync(outFile,JSON.stringify({version:1,camera:keys,actions:[],ambient:[]},null,2)+"\n");
  process.stdout.write("Exported "+keys.length+" camera keyframes to "+outFile+"\n");
}
main().catch(err=>{process.stderr.write(String(err)+"\n");process.exitCode=1});
