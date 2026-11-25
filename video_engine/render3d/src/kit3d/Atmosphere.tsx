// Seeded, shot-driven effects adapted from the supplied c_fx.py pooled
// ambient sparks and fading puffs. One batched geometry per particle layer.
import React,{useMemo,useEffect} from "react";
import * as THREE from "three";
import {rng} from "./paint";
import {Vec3,clamp} from "./motion";
export type AmbientSpec={kind:"dust"|"rain"|"mist"|"smoke"|"leaves";origin?:Vec3;size?:Vec3;density?:number;seed?:number;at?:number;duration?:number;physical?:boolean};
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
// Real 3D geometry in one instanced mesh per particle class.
const PhysicalParticles:React.FC<{spec:AmbientSpec;t:number}>=({spec:s,t})=>{
 const rain=s.kind==="rain",leaves=s.kind==="leaves",density=clamp(s.density??.5,0,1);
 const count=Math.max(1,Math.round((rain?180:leaves?42:80)*density));
 const origin=s.origin??[0,2,-1],size=s.size??[9,5,8],dt=t-(s.at??0);
 const seeds=useMemo(()=>{const r=rng(s.seed??79);return Array.from({length:count},()=>[r(),r(),r(),r()]);},[count,s.seed]);
 const mesh=useMemo(()=>{
  const geo=rain?new THREE.CylinderGeometry(.009,.006,.24,5):new THREE.IcosahedronGeometry(1,0);
  const mat=new THREE.MeshBasicMaterial({color:rain?"#c5d5de":leaves?"#8b8050":"#e8dec4",transparent:true,opacity:rain?.28:leaves?.70:.34,depthWrite:false});
  const m=new THREE.InstancedMesh(geo,mat,count);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;return m;
 },[rain,leaves,count]);
 useEffect(()=>()=>{mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();mesh.dispose();},[mesh]);
 const obj=new THREE.Object3D();
 seeds.forEach(([x,y,z,k],i)=>{
  obj.position.set(origin[0]+wrap(x*size[0]+dt*(rain?.55:leaves?.27:.07),size[0])-size[0]/2,
   origin[1]+wrap(y*size[1]+dt*(rain?-7.2:leaves?-.38:.11),size[1])-size[1]/2,
   origin[2]+(z-.5)*size[2]+Math.sin(dt*.8+k*6)*.14);
  obj.rotation.set(rain?0:dt*.6+k*4,dt*.4+k*6,rain?-.12:dt*.8+k*2);
  if(rain)obj.scale.set(1,.65+k,1);
  else if(leaves)obj.scale.set(.045+k*.03,.008,.025+k*.02);
  else obj.scale.setScalar(.009+k*.012);
  obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 });
 mesh.instanceMatrix.needsUpdate=true;
 return <primitive object={mesh} dispose={null}/>;
};
const PhysicalPuffs:React.FC<{spec:AmbientSpec;t:number}>=({spec:s,t})=>{
 const mist=s.kind==="mist",dt=t-(s.at??0),density=clamp(s.density??.4,0,1);
 const origin=s.origin??[0,.3,-3],size=s.size??[7,1,4];
 const seeds=useMemo(()=>{const r=rng(s.seed??31);return Array.from({length:mist?8:6},()=>[r(),r(),r()]);},[s.seed,mist]);
 const geometry=useMemo(()=>new THREE.SphereGeometry(1,16,12),[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <>{seeds.map(([a,b,c],i)=>{
  const p=wrap(dt*(mist?.13:.55)+a,1),r=mist?size[0]*(.18+b*.12):.13+p*.45;
  return <mesh key={i} geometry={geometry} position={[mist?origin[0]+(p-.5)*size[0]:origin[0]+p*.45,mist?origin[1]+b*.25:origin[1]+p*size[1],origin[2]+(c-.5)*size[2]*(mist?1:.12)]} scale={[r*(mist?1.65:1),r*(mist?.15:1),r*(mist?.55:1)]}>
   <shaderMaterial transparent depthWrite={false} uniforms={{opacity:{value:Math.sin(p*Math.PI)*density*(mist?.13:.28)},tint:{value:new THREE.Color(mist?"#c3d1c9":"#c7c2b8")}}}
    vertexShader={"varying vec3 n;varying vec3 v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}"}
    fragmentShader={"uniform float opacity;uniform vec3 tint;varying vec3 n;varying vec3 v;void main(){float edge=pow(max(0.,dot(normalize(n),normalize(v))),1.8);gl_FragColor=vec4(tint,edge*opacity);}"}/>
  </mesh>;
 })}</>;
};
export const Atmosphere:React.FC<{effects?:AmbientSpec[];t:number}>=({effects=[],t})=>
 <>{effects.map((s,i)=>t<(s.at??0)||t>(s.at??0)+(s.duration??Infinity)?null:
 s.kind==="mist"||s.kind==="smoke"?(s.physical?<PhysicalPuffs key={i} spec={s} t={t}/>:<Puffs key={i} spec={s} t={t}/>):(s.physical?<PhysicalParticles key={i} spec={s} t={t}/>:<DustRain key={i} spec={s} t={t}/>))}</>;
