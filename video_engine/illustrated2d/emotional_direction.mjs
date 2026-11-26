const EMOTIONS={
  "neutral": {
    "expression": "neutral",
    "lean": 0,
    "tilt": 0,
    "breath": 1
  },
  "uneasy": {
    "expression": "doubt",
    "lean": -3,
    "tilt": 4,
    "breath": 1.3,
    "freeHand": [
      36,
      82
    ]
  },
  "surprise": {
    "expression": "shock",
    "lean": -8,
    "tilt": -6,
    "breath": 1.5,
    "freeHand": [
      30,
      45
    ]
  },
  "fear": {
    "expression": "fear",
    "lean": -6,
    "tilt": -3,
    "breath": 1.6,
    "freeHand": [
      33,
      61
    ]
  },
  "relief": {
    "expression": "relief",
    "lean": 2,
    "tilt": 3,
    "breath": 1.2
  },
  "grief": {
    "expression": "sad",
    "lean": 9,
    "tilt": 12,
    "breath": 0.65,
    "freeHand": [
      31,
      84
    ]
  },
  "frustration": {
    "expression": "angry",
    "lean": 5,
    "tilt": -4,
    "breath": 1.2,
    "freeHand": [
      47,
      82
    ]
  },
  "curiosity": {
    "expression": "focus",
    "lean": 6,
    "tilt": 6,
    "breath": 0.85
  },
  "joy": {
    "expression": "smile",
    "lean": -2,
    "tilt": -4,
    "breath": 1.15,
    "freeHand": [
      48,
      65
    ]
  },
  "fatigue": {
    "expression": "tired",
    "lean": 7,
    "tilt": 8,
    "breath": 0.7
  },
  "suspicion": {
    "expression": "doubt",
    "lean": 2,
    "tilt": -5,
    "breath": 0.9
  },
  "resolve": {
    "expression": "focus",
    "lean": 3,
    "tilt": -2,
    "breath": 0.85
  }
};
function compileEmotion(cues,first,n){
 let prev=-1;return (cues||[]).map(c=>{const from=c.from??0,to=c.to??n-1,intensity=c.intensity??1,attack=c.attack??Math.min(8,Math.floor((to-from)/3)),release=c.release??Math.min(10,Math.floor((to-from)/3));
 if(!Object.hasOwn(EMOTIONS,c.kind)||![from,to,attack,release].every(Number.isInteger)||from<=prev||from<0||to>=n||to<=from||attack<0||release<0||attack+release>to-from||!Number.isFinite(intensity)||intensity<0||intensity>1)throw Error("Invalid emotional cue");
 if(c.lookAt!==undefined&&!(typeof c.lookAt==="string"||Array.isArray(c.lookAt)&&c.lookAt.length===2&&c.lookAt.every(Number.isFinite)))throw Error("Invalid emotional gaze");
 if(c.hand!==undefined&&!["left","right","none"].includes(c.hand))throw Error("Invalid emotional hand");
 prev=to;return {...c,from:first+from,to:first+to,attack,release,intensity};});
}

function emotionalPose(p,a,f){
 const cue=(a.emotionCues||[]).find(c=>f>=c.from&&f<=c.to);if(!cue)return p;
 const e=EMOTIONS[cue.kind],smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const weight=cue.intensity*Math.min(cue.attack?smooth((f-cue.from)/cue.attack):1,cue.release?smooth((cue.to-f)/cue.release):1);
 const out={...p,emotionExpression:e.expression,emotionWeight:weight};
 if(!a.tracks?.bodyLean&&a.bodyLean===undefined)out.bodyLean=(p.bodyLean||0)+e.lean*weight;
 if(!a.tracks?.headTilt&&a.headTilt===undefined)out.headTilt=(p.headTilt||0)+e.tilt*weight;
 out.breath=(p.breath??0)*(1+(e.breath-1)*weight);
 if(cue.lookAt!==undefined&&weight>0)out.emotionalLook={target:cue.lookAt,weight};
 // Only use a truly free hand: locomotion, carrying, tool gestures and explicit contacts take priority.
 const freeActions=["idle","listen","look","wait","talk","phone","sit"];
 if(e.freeHand&&cue.hand!=="none"&&freeActions.includes(a.action||"idle")){
 const side=cue.hand||((a.action==="talk"||a.action==="phone")?"left":"right");
 if(!(side==="right"&&["phone","talk"].includes(a.action))&&!a.tracks?.[side+"Hand"]&&a[side+"Hand"]===undefined&&!a.contacts?.some(c=>c.side===side&&f>=c.from&&f<=c.to)&&!(a.occupiedHands||[]).includes(side)){
 const old=p[side+"Hand"]||[side==="left"?-44:44,118],target=[e.freeHand[0]*(side==="left"?-1:1),e.freeHand[1]];
 out[side+"Hand"]=old.map((v,i)=>v+(target[i]-v)*weight*.8);
 }}
 return out;
}

function compileBeatEmotions(beat,actors,first,n){
 const byId=new Map(actors.map(a=>[a.id,a]));
 const grouped=new Map();
 for(const cue of beat.emotionalEvents||[]){
 const ids=cue.actors||[];for(const [i,id] of ids.entries()){if(!byId.has(id))throw Error("Unknown emotional actor "+id);const delay=(cue.stagger??0)*i;const c={...cue,from:(cue.from??0)+delay,to:Math.min(n-1,(cue.to??n-1)+delay)};delete c.actors;delete c.stagger;(grouped.get(id)||grouped.set(id,[]).get(id)).push(c);}
 }
 for(const a of actors){const all=[...(a.emotions||[]),...(grouped.get(a.id)||[])].sort((a,b)=>(a.from??0)-(b.from??0));a.emotionCues=compileEmotion(all,first,n);const owned=(beat.props||[]).filter(p=>p.holder===a.id||p.tracks?.holder?.some(k=>k.v===a.id));a.occupiedHands=[...new Set(owned.flatMap(p=>p.side==="both"?["left","right"]:[p.side||"right"]))];}
}
export {EMOTIONS,compileEmotion,emotionalPose,compileBeatEmotions};
