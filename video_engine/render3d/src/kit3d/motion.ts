// Adapted from ricksclips-style/kit/engine/motion.js (MIT, see LICENSE).
// Camera interpolation and deterministic idle motion. No reference footage.
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export type Vec3=[number,number,number];
export const lerp3=(a:Vec3,b:Vec3,t:number):Vec3=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const M={
 smooth:(t:number)=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10);},
 easeOut:(t:number)=>1-Math.pow(1-clamp(t),3),
 easeIn:(t:number)=>Math.pow(clamp(t),3),
 back:(t:number,s=1.7)=>{t=clamp(t)-1;return t*t*((s+1)*t+s)+1;},
 anticip:(t:number,s=.12):number=>{t=clamp(t);return t<.25?-s*Math.sin(t/.25*Math.PI):M.back((t-.25)/.75);},
 spring:(t:number,freq=3,damp=5)=>{t=Math.max(0,t);return 1-Math.exp(-damp*t)*Math.cos(freq*2*Math.PI*t);}
};
export type CameraKey={f:number;pos:Vec3;look:Vec3;fov:number};
export const camFromKeys=(K:CameraKey[],f:number):CameraKey=>{
 if(f<=K[0].f)return {...K[0]};
 if(f>=K[K.length-1].f)return {...K[K.length-1]};
 const i=K.findIndex((k,j)=>j+1<K.length&&f>=k.f&&f<=K[j+1].f),a=K[i],b=K[i+1];
 const t=M.smooth((f-a.f)/(b.f-a.f));
 return {f,pos:lerp3(a.pos,b.pos,t),look:lerp3(a.look,b.look,t),fov:lerp(a.fov,b.fov,t)};
};
export const idle=(f:number,seed=1)=>({
 bob:.006*Math.sin((f+seed*11)*.11),
 tilt:1.2*Math.sin((f+seed*7)*.05),
 headTilt:1.5*Math.sin((f+seed*5)*.037+1)
});
export const blinkAt=(f:number,seed:number)=>{const per=38+(seed*17)%31,ph=(f+seed*13)%per;return ph<2?.5:ph<4?1:0;};
export const walk=(f:number,f0:number,speed=1.1,stride=.8)=>{const t=Math.max(0,f-f0)/30;return {dist:t*speed,phase:(t*speed/(2*stride))%1};};
