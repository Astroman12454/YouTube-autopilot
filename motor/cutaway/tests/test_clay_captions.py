"""Lectura del karaoke por plano, frase y palabra en el acabado de revisión."""
from pathlib import Path
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"


def test_caption_timing_and_fit_across_cuts():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict");
const {outputFiles}=require("esbuild").buildSync({stdin: {contents: `
  export * from "./src/ClayCaptions";
  export {width} from "./src/Karaoke";`,resolveDir:process.cwd()},
  bundle:true,format:"cjs",platform:"node",external:["react","react/jsx-runtime"],write:false});
const {captionAt,ClayCaptions,width}=new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const React=require("react"), {renderToStaticMarkup}=require("react-dom/server");
function scene(start, tokens) {
  return {start,frames:tokens.length*6+5,
    visual:{kind:"info",bg:"toon_office",beats:[{at:0}]},
    words:tokens.map((w,i)=>({s:start+6*i,e:start+6*i+5,w}))};
}
const at=(s,f,mode="karaoke")=>captionAt([s],f,30,mode);
const bill=scene(30,["You","pay","$","9.99","for","air.","^hidden","again"]);
assert.deepEqual(at(bill,30).labels,["YOU","PAY"]);
assert.deepEqual(at(bill,42).labels,["$","9.99"]);
assert.deepEqual(at(bill,48).labels,at(bill,42).labels);
assert.equal(at(bill,48).active,1);
assert.deepEqual(at(bill,42,"word").labels,["$"]);
assert.deepEqual(at(bill,54).labels,["FOR","AIR"]);
assert.equal(at(bill,66).labels[0],"#$%!");
assert.equal(at(bill,29),null);
const amount=scene(0,["That","costs","ninety","bucks!"]);
assert.deepEqual(at(amount,0).labels,["THAT","COSTS"]);
const compound=scene(0,["pay","twenty","five","dollars."]);
assert.deepEqual(at(compound,0).labels,["PAY"]);
assert.deepEqual(at(compound,6).labels,["TWENTY","FIVE","DOLLARS"]);
const cut=scene(0,["go","right","now"]);
cut.visual.shots=[{at:0,beat:0},{at:8/30,beat:0,extra:true}];
assert.deepEqual(at(cut,1).labels,["GO","RIGHT"]);
assert.deepEqual(at(cut,8).labels,["RIGHT"]);
assert.equal(at(cut,11),null);
assert.deepEqual(at(cut,12).labels,["NOW"]);
delete cut.visual.shots;
cut.visual.beats.push({at:0.2});
assert.deepEqual(at(cut,0).labels,["GO"]);
assert.deepEqual(at(cut,7).labels,["RIGHT","NOW"]);
cut.visual.beats[1].bg="paper";
assert.equal(at(cut,7),undefined);
const pause=scene(0,["no","way"]);
pause.words[1]={w:"way",s:15,e:16};
assert.deepEqual(at(pause,4).labels,["NO"]);
assert.equal(at(pause,11),null);
const prev=scene(0,["old"]), next=scene(11,["new"]);
next.words[0].s=14;
assert.deepEqual(captionAt([prev,next],4,30,"karaoke").labels,["OLD"]);
assert.equal(captionAt([prev,next],12,30,"karaoke"),null);
for(const mode of ["karaoke","word"]){
  const example=scene(0,["His","subscription","expired.","WWWWWWWWWWWW","^secret","$39.99","per","year."]);
  for(const w of example.words){
    const cue=at(example,w.s,mode);
    assert(cue.labels.length<=(mode==="word"?1:3));
    assert.deepEqual(cue.labels,at(example,w.s+3,mode).labels);
    assert.equal(cue.size,at(example,w.s+3,mode).size);
    assert(cue.size*cue.labels.reduce((s,t)=>s+width(t),0)+(cue.labels.length-1)*30<=824);
    const markup=renderToStaticMarkup(React.createElement(ClayCaptions,{cue,top:false}));
    assert(!markup.includes("secret") && !markup.includes("SECRET"));
    assert.equal((markup.match(/scaleX/g)||[]).length,1);
  }
}
"""], cwd=RENDER, check=True)
    episode = (RENDER / "src/Episode.tsx").read_text()
    assert episode.index('has("pop_words")') < episode.index("const cue = captionAt(")
    assert 'has("clay_depth") && (mode === "karaoke" || mode === "word")' in episode
