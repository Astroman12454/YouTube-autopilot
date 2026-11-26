const MODES={
  "present": {
    "tint": "#000000",
    "strength": 0,
    "edge": "#000000",
    "border": 0,
    "transition": "cut"
  },
  "memory": {
    "tint": "#c49661",
    "strength": 0.13,
    "edge": "#493526",
    "border": 0.17,
    "transition": "wash"
  },
  "hypothesis": {
    "tint": "#608fbb",
    "strength": 0.11,
    "edge": "#29425f",
    "border": 0.22,
    "transition": "wipe"
  },
  "thought": {
    "tint": "#a894c9",
    "strength": 0.1,
    "edge": "#483961",
    "border": 0.25,
    "transition": "iris"
  },
  "future": {
    "tint": "#93c7c3",
    "strength": 0.09,
    "edge": "#284b54",
    "border": 0.16,
    "transition": "wipe"
  },
  "reconstruction": {
    "tint": "#b7a485",
    "strength": 0.07,
    "edge": "#564739",
    "border": 0.12,
    "transition": "wash"
  },
  "dream": {
    "tint": "#a5a1cf",
    "strength": 0.16,
    "edge": "#574a74",
    "border": 0.24,
    "transition": "iris"
  }
};
function narrativeVisual(spec){
 const q=typeof spec==="string"?{kind:spec}:spec||{kind:"present"},kind=q.kind||"present";
 if(!Object.hasOwn(MODES,kind))throw Error("Unknown narrative mode "+kind);
 const base=MODES[kind],branch=q.branch??"default";
 if(typeof branch!=="string"||!/^[a-zA-Z0-9_-]{1,64}$/.test(branch))throw Error("Invalid narrative branch");
 const strength=q.strength??base.strength;
 if(!Number.isFinite(strength)||strength<0||strength>.35)throw Error("Narrative tint outside bounds");
 if(q.label!==undefined&&(typeof q.label!=="string"||q.label.length>40))throw Error("Invalid narrative label");
 return {...base,kind,branch,strength,label:q.label||"",autoTransition:q.autoTransition!==false};
}

function narrativeLocation(location,spec){
 const mode=narrativeVisual(spec);
 return mode.kind==="present"?location:"@"+mode.kind+":"+mode.branch+":"+location;
}

function narrativeTransition(previous,current,frames){
 if(!previous||!current.autoTransition||previous.kind===current.kind&&previous.branch===current.branch||frames<18)return null;
 const kind=current.kind==="present"?previous.transition:current.transition;
 if(kind==="cut")return null;
 return {kind,frames:Math.min(12,Math.floor(frames/3)),color:current.kind==="present"?previous.edge:current.edge};
}

function drawNarrativeTreatment(g,mode,w,h,f){
 if(!mode||mode.kind==="present"&&mode.strength===0&&!mode.label)return;
 g.save();
 if(mode.strength>0){g.globalAlpha=mode.strength;g.fillStyle=mode.tint;g.fillRect(0,0,w,h);}
 g.globalAlpha=1;
 if(mode.border){const gr=g.createRadialGradient(w*.5,h*.48,w*.25,w*.5,h*.48,h*.63);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(.58,"rgba(0,0,0,0)");gr.addColorStop(1,mode.edge+Math.round(mode.border*255).toString(16).padStart(2,"0"));g.fillStyle=gr;g.fillRect(0,0,w,h);}
 if(mode.kind==="hypothesis"){g.globalAlpha=.35;g.strokeStyle="#c5ddec";g.lineWidth=2;g.setLineDash([12,9]);g.strokeRect(18,18,w-36,h-36);g.setLineDash([]);}
 if(mode.kind==="thought"||mode.kind==="dream"){g.globalAlpha=.13;g.fillStyle=mode.tint;for(let i=0;i<4;i++){g.beginPath();g.ellipse(w*(.16+i*.22)+Math.sin(f*.015+i)*13,h*(.12+(i%2)*.73),24+i*9,16+i*5,0,0,Math.PI*2);g.fill();}}
 if(mode.label){g.globalAlpha=.88;g.fillStyle="#19242e";g.fillRect(22,36,w-44,42);g.globalAlpha=1;g.fillStyle="#edf1ef";g.font="bold 20px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(mode.label,w/2,57,w-64);}
 g.restore();
}

function drawNarrativeTransition(g,shot,f,w,h){
 const t=shot.transition;if(!t||!["wash","wipe","iris"].includes(t.kind))return false;
 const n=Math.max(1,Math.min(t.frames??9,Math.floor((shot.b-shot.a+1)/3)||1)),u=Math.max(0,Math.min(1,(f-shot.a)/n)),e=u*u*(3-2*u);
 if(u>=1)return true;
 g.save();g.fillStyle=t.color||"#283645";
 if(t.kind==="wash"){g.globalAlpha=(1-e)*.82;g.fillRect(0,0,w,h);}
 else if(t.kind==="wipe"){const x=w*e,edge=40;g.fillRect(x+edge,0,w-x-edge>0?w-x-edge:0,h);const gr=g.createLinearGradient(x-edge,0,x+edge,0);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,t.color||"#283645");g.fillStyle=gr;g.fillRect(x-edge,0,edge*2,h);}
 else{const radius=Math.hypot(w,h)*.5*e;g.beginPath();g.rect(0,0,w,h);g.moveTo(w*.5+radius,h*.5);g.ellipse(w*.5,h*.5,Math.max(.001,radius),Math.max(.001,radius),0,0,Math.PI*2);g.fill("evenodd");}
 g.restore();return true;
}
export {MODES,narrativeVisual,narrativeLocation,narrativeTransition,drawNarrativeTreatment,drawNarrativeTransition};
