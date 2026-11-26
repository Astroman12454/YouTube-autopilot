function compileCameraSequence(spec,first,last,ids){
 if(!spec)return null;
 const n=last-first+1,valid=new Set(ids),presets=["wide","full","medium","portrait","close","detail"];
 const validate=(keys,mapper)=>{if(!Array.isArray(keys)||!keys.length||keys.length>12||keys[0].frame!==0||keys.some((q,i)=>!Number.isInteger(q.frame)||q.frame<0||q.frame>=n||i&&q.frame<=keys[i-1].frame))throw Error("Invalid camera cue timing");return keys.map(q=>({...mapper(q),f:first+q.frame}));};
 const camera=spec.camera?validate(spec.camera,q=>{if(q.subject!=="wide"&&!valid.has(q.subject))throw Error("Unknown camera subject "+q.subject);const framing=q.framing||(q.subject==="wide"?"wide":"medium"),offset=q.offset||[0,0],zoom=q.zoom??1;if(!presets.includes(framing)||!Array.isArray(offset)||offset.length!==2||!offset.every(v=>Number.isFinite(v)&&Math.abs(v)<=100)||!Number.isFinite(zoom)||zoom<.7||zoom>1.4)throw Error("Invalid camera composition");return {subject:q.subject,framing,offset,zoom};}):null;
 const focus=spec.focus?validate(spec.focus,q=>{if(!valid.has(q.subject))throw Error("Unknown focus subject "+q.subject);const range=q.range??24,strength=q.strength??4;if(!Number.isFinite(range)||range<0||range>180||!Number.isFinite(strength)||strength<0||strength>8)throw Error("Invalid focus cue");return {subject:q.subject,range,strength};}):null;
 return {camera,focus};
}

function bracket(keys,f){if(!keys?.length)return null;if(f<=keys[0].f)return [keys[0],keys[0],0];if(f>=keys.at(-1).f)return [keys.at(-1),keys.at(-1),0];const j=keys.findIndex(q=>q.f>f),a=keys[j-1],b=keys[j],u=(f-a.f)/(b.f-a.f);return [a,b,u*u*(3-2*u)];}

function cameraAt(sequence,f,base,resolve,frameSubject,clipCamera){
 const p=bracket(sequence?.camera,f);if(!p)return base;
 const build=q=>{const item=resolve(q.subject),target=q.subject==="wide"?{x:288,y:512,zoom:1}:item?frameSubject({...item,_frame:f},q.framing):null;if(!target)return base;return clipCamera({x:target.x+q.offset[0],y:target.y+q.offset[1],zoom:target.zoom*q.zoom});};
 const a=build(p[0]),b=build(p[1]),u=p[2];return clipCamera({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,zoom:Math.exp(Math.log(a.zoom)*(1-u)+Math.log(b.zoom)*u)});
}

function focusAt(sequence,f,layer,resolve,zoom,fallback){
 const p=bracket(sequence?.focus,f);if(!p)return fallback;
 if(["light","weather","text","counter","cinematic_fx"].includes(layer.type))return 0;
 const id=layer.holder||layer.source||layer.id;
 const ground=v=>v.type==="actor"?v.y+(v.scale??1)*201:v.groundY??(v.type==="prop"?v.y:v.y+(v.h||0));
 const blur=q=>{if(id===q.subject||layer.id===q.subject)return 0;const t=resolve(q.subject),l=resolve(id)||layer;if(!t)return fallback;const y=ground(t),z=layer.id==="background"||layer.type==="travel_scenery"?y-210:ground(l);if(!Number.isFinite(y)||!Number.isFinite(z))return fallback;return Math.min(10,Math.max(0,Math.abs(y-z)-q.range)/120*q.strength*Math.max(1,Math.min(2,zoom)));};
 return blur(p[0])*(1-p[2])+blur(p[1])*p[2];
}
export {compileCameraSequence,cameraAt,focusAt};
