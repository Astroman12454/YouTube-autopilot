/**
 * Executes the actual shared TypeScript movement equations without rendering.
 * Uses the TypeScript already present in the renderer's dev dependencies.
 */
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const ts = require("typescript");
const path = require("node:path");
const filename = path.resolve(__dirname, "../src/HumanMotion.ts");
const src = fs.readFileSync(filename, "utf8");
const compiled = ts.transpileModule(src, {
  compilerOptions: {target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS},
  fileName:filename,
});
const mod = {exports:{}};
vm.runInNewContext(compiled.outputText, {exports:mod.exports,module:mod});
const {cycleFromTravel,gaitEnvelope,motionEase,signedTurnWidth,environmentTravel} = mod.exports;
const close = (actual, expected, tolerance=1e-6) =>
  assert.ok(Math.abs(actual-expected)<=tolerance, `expected ${actual} ≈ ${expected}`);

// A character with 260 pixels of travel has the same phase every time it
// reaches that location, independent of how long the clip lasts.
const stride = 4*278*Math.sin(22*Math.PI/180)*.95*.62;
close(cycleFromTravel(330,200,stride),.5*cycleFromTravel(460,200,stride));
close(cycleFromTravel(200,460,stride),cycleFromTravel(460,200,stride));
close(environmentTravel(460,200),234);
close(environmentTravel(200,460),-234);
close(environmentTravel(460,460),0);

// The gait ramps continuously, lands at idle, and stays stopped.
close(gaitEnvelope(1,1,5),0);
close(gaitEnvelope(5,1,5),0);
close(gaitEnvelope(5.4,1,5),0);
assert.ok(gaitEnvelope(2,1,5)>.99);
let last = 0;
for(let t=0;t<=6;t+=1/120){
  const v=gaitEnvelope(t,1,5);
  assert.ok(v>=0 && v<=1);
  assert.ok(Math.abs(v-last)<.2,`gait jump near t=${t}`);
  last=v;
}
// The signed turn is edge-on halfway through; no instantaneous face flip.
close(signedTurnWidth(2,2),-1);
close(signedTurnWidth(2.16,2),0,1e-9);
close(signedTurnWidth(2.32,2),1,1e-9);
for(let t=2;t<=2.32;t+=1/120){
  const w=signedTurnWidth(t,2);
  assert.ok(w>=-1.0001 && w<=1.0001);
}
close(motionEase(-10),0);
close(motionEase(10),1);
console.log("ORYNAX human motion: 260+ numeric assertions passed");
