// Seeded, shot-driven effects adapted from the supplied c_fx.py pooled
// ambient sparks and fading puffs. One batched geometry per particle layer.
import React,{useMemo,useEffect} from "react";
import * as THREE from "three";
import {rng} from "./paint";
import {Vec3,clamp} from "./motion";
export type AmbientSpec={kind:"dust"|"rain"|"mist"|"smoke"|"leaves";origin?:Vec3;size?:Vec3;density?:number;seed?:number;at?:number;duration?:number};
const wrap=(x:number,n:number)=>((x%n)+n)%n;
const DustRain:React.FC<{spec:AmbientSpec;t:number}>=({spec:s,t})=>{
 const rain=s.kind==="rain",leaves=s.kind==="leaves",density=clamp(s.density??.5,0,1);
 const count=Math.round((rain?260:leaves?45:90)*density);
 const origin=s.origin??[0,2,-1],size=s.size??[9,5,8];
 const seeds=useMemo(()=>{const r=rng(s.seed??79);return Array.from({length:count},()=>[r(),r(),r(),r()]);},[s.seed,count]);
 const geo=useMemo(()=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*(rain?6:3)),3).setUsage(THREE.DynamicDrawUsage));return g;},[count,rain]);
 useEffect(()=>()=>geo.dispose(),[geo]);
 const attr=geo.getAttribute("position") as THREE.BufferAttribute;
 const a=attr.array as Float32Array;
 const dt=t-(s.at??0);
 seeds.forEach(([x,y,z,k],i)=>{
  const px=origin[0]+(wrap(x*size[0]+dt*(rain?.55:leaves?.27:.07),size[0])-size[0]/2);
  const py=origin[1]+wrap(y*size[1]+dt*(rain?-7.2:leaves?-.38:.11),size[1])-size[1]/2;
  const pz=origin[2]+(z-.5)*size[2]+(rain?0:Math.sin(dt*.8+k*6)*.14);
  if(rain)a.set([px,py,pz,px-.035,py+.17+k*.16,pz],i*6);else a.set([px,py,pz],i*3);
 });
 attr.needsUpdate=true;geo.computeBoundingSphere();
 return rain?<lineSegments geometry={geo}><lineBasicMaterial color="#c5d5de" transparent opacity={.37} depthWrite={false}/></lineSegments>:
 <points geometry={geo}><pointsMaterial color={leaves?"#8b8050":"#e8dec4"} size={leaves?.055:.024} transparent opacity={leaves?.72:.45} depthWrite={false} sizeAttenuation/></points>;
};
const Puffs:React.FC<{spec:AmbientSpec;t:number}>=({spec:s,t})=>{
 const mist=s.kind==="mist",dt=t-(s.at??0),density=clamp(s.density??.4,0,1);
 const origin=s.origin??[0,.3,-3],size=s.size??[7,1.0,4];
 const data=useMemo(()=>{const r=rng(s.seed??31);return Array.from({length:mist?8:6},()=>[r(),r(),r()]);},[s.seed,mist]);
 const map=useMemo(()=>{
  const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d")!;
  const grad=g.createRadialGradient(64,64,2,64,64,62);grad.addColorStop(0,"rgba(255,255,255,.85)");grad.addColorStop(.45,"rgba(255,255,255,.42)");grad.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=grad;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
 },[]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <>{data.map(([a,b,c],i)=>{
  const p=wrap(dt*(mist?.13:.55)+a,1),r=mist?size[0]*(.22+b*.2):.13+p*.45;
  const x=mist?origin[0]+(p-.5)*size[0]:origin[0]+p*.45;
  const y=mist?origin[1]+b*.38:origin[1]+p*size[1];
  const z=origin[2]+(c-.5)*size[2]*(mist?1:.12);
  return <sprite key={i} position={[x,y,z]} scale={[r*(mist?1.8:1),r*(mist?.28:1),1]}>
   <spriteMaterial map={map} color={mist?"#c3d1c9":"#c7c2b8"} transparent opacity={Math.sin(p*Math.PI)*density*(mist?.26:.55)} depthWrite={false}/>
  </sprite>;
 })}</>;
};
export const Atmosphere:React.FC<{effects?:AmbientSpec[];t:number}>=({effects=[],t})=>
 <>{effects.map((s,i)=>t<(s.at??0)||t>(s.at??0)+(s.duration??Infinity)?null:
 s.kind==="mist"||s.kind==="smoke"?<Puffs key={i} spec={s} t={t}/>:<DustRain key={i} spec={s} t={t}/>)}</>;
