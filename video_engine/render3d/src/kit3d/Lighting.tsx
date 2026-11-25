// Adapted from main_template.js applyLight/placeSun and c_fx.py key/fill rig
// (supplied MIT kit). Shared light presets for 3D scenery and illustrated cards.
import React,{useMemo} from "react";
import * as THREE from "three";
import {Vec3} from "./motion";
export type LightMood="day"|"overcast"|"dusk"|"night"|"interior"|"moonlight";
type Preset={sky:string;ground:string;fill:number;key:string;intensity:number;fog:string;near:number;far:number;az:number;el:number;tint:string;vignette:number};
export const LIGHT_PRESETS:Record<LightMood,Preset>={
 day:{sky:"#e2e9df",ground:"#6a5844",fill:1.42,key:"#fff0d5",intensity:2.0,fog:"#b9c7c9",near:18,far:48,az:125,el:48,tint:"#fff7e8",vignette:.18},
 overcast:{sky:"#ced8db",ground:"#687068",fill:1.6,key:"#e9ebef",intensity:.85,fog:"#aab6b4",near:10,far:32,az:130,el:58,tint:"#e3e6df",vignette:.20},
 dusk:{sky:"#d7ad92",ground:"#6c5348",fill:.95,key:"#ffd2a1",intensity:1.55,fog:"#aa9690",near:12,far:35,az:135,el:19,tint:"#f3dac1",vignette:.25},
 night:{sky:"#91a9cc",ground:"#43434b",fill:.65,key:"#b2c7ef",intensity:.75,fog:"#242e3b",near:10,far:26,az:130,el:36,tint:"#bac8d9",vignette:.35},
 interior:{sky:"#dce1dc",ground:"#74604d",fill:1.28,key:"#fff0d9",intensity:1.30,fog:"#a49b8b",near:22,far:55,az:120,el:42,tint:"#f5e6d2",vignette:.22},
 moonlight:{sky:"#819ac0",ground:"#404651",fill:.57,key:"#bdd3fa",intensity:.88,fog:"#293443",near:8,far:24,az:105,el:49,tint:"#b7c9e1",vignette:.30}
};
export type PracticalLight={position:Vec3;color?:string;intensity?:number;distance?:number;flicker?:boolean;seed?:number};
export const Lighting:React.FC<{mood:LightMood;focus?:Vec3;extent?:number;practicals?:PracticalLight[];t:number;fog?:boolean;cinematicFear?:boolean}>=({mood,focus=[0,0,0],extent=10,practicals=[],t,fog=true,cinematicFear=false})=>{
 const p=LIGHT_PRESETS[mood],dark=mood==="night"||mood==="moonlight",az=(cinematicFear?95:p.az)*Math.PI/180,el=p.el*Math.PI/180;
 const position:Vec3=[focus[0]+Math.cos(el)*Math.cos(az)*18,focus[1]+Math.sin(el)*18,focus[2]+Math.cos(el)*Math.sin(az)*18];
 const target=useMemo(()=>new THREE.Object3D(),[]);
 target.position.set(...focus);target.updateMatrixWorld();
 return <>
  <color attach="background" args={[p.fog]}/>
  {fog&&<fog attach="fog" args={[p.fog,p.near,p.far]}/>}
  <hemisphereLight args={[p.sky,p.ground,cinematicFear?(dark?Math.max(.82,p.fill):p.fill*.88):p.fill]}/>
  {cinematicFear&&<directionalLight position={[-5,4,-4]} color={dark?"#91b7ef":"#d3c7ab"} intensity={dark?.65:.33}/>}
  <primitive object={target}/>
  <directionalLight position={position} target={target} color={p.key} intensity={p.intensity} castShadow
   shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-extent} shadow-camera-right={extent}
   shadow-camera-top={extent} shadow-camera-bottom={-extent} shadow-camera-near={.2} shadow-camera-far={60}
   shadow-bias={-.0006} shadow-normalBias={.025} shadow-radius={2}/>
  {practicals.map((l,i)=>{
   const flicker=l.flicker?1+.045*Math.sin(t*8.4+(l.seed??i)*1.7)+.025*Math.sin(t*17.7+i):1;
   return <group key={i} position={l.position}>
    <pointLight color={l.color??"#ffe2a3"} intensity={(l.intensity??4)*flicker} distance={l.distance??4}/>
    {cinematicFear&&<mesh scale={Math.min(.26,Math.max(.06,(l.distance??4)*.035))}>
     <sphereGeometry args={[1,16,12]}/>
     <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
      uniforms={{tint:{value:new THREE.Color(l.color??"#ffe2a3")},power:{value:Math.min(.22,(l.intensity??4)*.035*flicker)}}}
      vertexShader={"varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}"}
      fragmentShader={"uniform vec3 tint;uniform float power;varying vec3 n;varying vec3 v;void main(){float a=pow(max(0.,dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(tint,a*power);}"}/>
    </mesh>}
   </group>;
  })}
 </>;
};
