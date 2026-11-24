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
// Camera via-points and easing adapted from the supplied engine/web/motion.js.
// Deliberately bound camera roll and creep for documentary scenes.
export type CameraEase="smooth"|"easeIn"|"easeOut"|"linear";
export type CameraKey={f:number;pos:Vec3;look:Vec3;fov:number;roll?:number;ease?:CameraEase;path?:Vec3[];focus?:Vec3;aperture?:number};
export type CameraKick={f:number;a:number};
export type CameraOptions={creep?:number;kicks?:CameraKick[]};
export function spline(pts:Vec3[],u:number):Vec3{
 if(pts.length<2)return pts[0]??[0,0,0];
 const n=pts.length-1,x=clamp(u)*n,i=Math.min(n-1,Math.floor(x)),t=x-i;
 const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)];
 return p1.map((_,k)=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t)) as Vec3;
}
export const camFromKeys=(K:CameraKey[],f:number,options:CameraOptions={}):CameraKey=>{
 if(!K.length)return {f,pos:[0,2.5,9],look:[0,1.6,0],fov:44,roll:0};
 const keys=[...K].sort((a,b)=>a.f-b.f);
 let c:CameraKey;
 if(f<=keys[0].f)c={...keys[0]};
 else if(f>=keys[keys.length-1].f)c={...keys[keys.length-1]};
 else{
  const i=keys.findIndex((k,j)=>j+1<keys.length&&f>=k.f&&f<=keys[j+1].f),a=keys[i],b=keys[i+1];
  const u=clamp((f-a.f)/Math.max(1,b.f-a.f)),t=b.ease==="linear"?u:M[b.ease??"smooth"](u);
  c={f,pos:b.path?.length?spline([a.pos,...b.path,b.pos],t):lerp3(a.pos,b.pos,t),
   look:lerp3(a.look,b.look,t),fov:lerp(a.fov,b.fov,t),roll:lerp(a.roll??0,b.roll??0,t),
   focus:lerp3(a.focus??a.look,b.focus??b.look,t),aperture:lerp(a.aperture??0,b.aperture??0,t)};
 }
 c.f=f;c.look=[...c.look] as Vec3;
 c.fov=clamp(c.fov*(1-Math.min(.07,(options.creep??0)*Math.max(0,f-keys[0].f)*.15)),22,75);
 for(const k of options.kicks??[]){
  const d=f-k.f;if(d>=0&&d<7){const s=(d%2?-1:1)*clamp(k.a,0,.12)*(1-d/7);c.look[1]+=s*.4;c.roll=(c.roll??0)+s*12;}
 }
 c.roll=clamp(c.roll??0,-8,8);
 return c;
};
export const idle=(f:number,seed=1)=>({
 bob:.006*Math.sin((f+seed*11)*.11),
 tilt:1.2*Math.sin((f+seed*7)*.05),
 headTilt:1.5*Math.sin((f+seed*5)*.037+1)
});
export const blinkAt=(f:number,seed:number)=>{
 // Individual cadence, soft eyelid closure and quicker opening.
 const per=69+(seed*17)%53,ph=((f+seed*13)%per+per)%per;
 return ph<2?M.smooth(ph/2):ph<3?1:ph<6?1-M.smooth((ph-3)/3):0;
};
export const walk=(f:number,f0:number,speed=1.1,stride=.8)=>{const t=Math.max(0,f-f0)/30;return {dist:t*speed,phase:(t*speed/(2*stride))%1};};
