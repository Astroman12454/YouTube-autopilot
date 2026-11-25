// Original geometry-edge ink, adapted to the source kit's near-black
// screen-space stroke target. No reference footage, no extra render pass.
// Explicit geometry creases rather than image gradients; exclude card quads,
// transparent effects and room-shell surfaces. Perspective-correct depth
// prevents drawing edges through foreground objects.
import React,{useLayoutEffect,useRef} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {LineSegments2} from "three/addons/lines/LineSegments2.js";
import {LineSegmentsGeometry} from "three/addons/lines/LineSegmentsGeometry.js";
import {LineMaterial} from "three/addons/lines/LineMaterial.js";

type InkEntry={line:LineSegments2;geometry:LineSegmentsGeometry;source:THREE.BufferGeometry};
const eligible=(o:THREE.Object3D):o is THREE.Mesh=>{
 if(!(o instanceof THREE.Mesh)||o instanceof THREE.InstancedMesh||!o.geometry||!o.castShadow)return false;
 if(o.userData.orynaxInk)return false;
 const mats=Array.isArray(o.material)?o.material:[o.material];
 if(mats.some(m=>m.transparent||m instanceof THREE.MeshBasicMaterial||m instanceof THREE.ShaderMaterial))return false;
 const g=o.geometry;
 if(g.type==="PlaneGeometry"||g.type==="CircleGeometry"||g.type==="SphereGeometry")return false;
 if(!g.boundingBox)g.computeBoundingBox();
 const size=g.boundingBox?.getSize(new THREE.Vector3());if(!size)return false;
 const dims=[size.x,size.y,size.z].sort((a,b)=>a-b);
 // Skip floor/wall shell slabs and extremely fine internal trim.
 if(dims[2]>4.5&&dims[0]<.30)return false;
 if(dims[2]<.095)return false;
 return true;
};
export const WorldInk:React.FC<{children:React.ReactNode;enabled:boolean;frame:number}>=({children,enabled,frame})=>{
 const root=useRef<THREE.Group>(null);
 const entries=useRef(new Map<THREE.Mesh,InkEntry>());
 const material=useRef<LineMaterial|null>(null);
 const {size}=useThree();
 useLayoutEffect(()=>{
  if(!root.current)return;
  if(!enabled){for(const [o,e] of entries.current){o.remove(e.line);e.geometry.dispose();}entries.current.clear();return;}
  if(!material.current)material.current=new LineMaterial({color:0x191518,linewidth:2.1,worldUnits:false,depthTest:true,depthWrite:false,transparent:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  material.current.resolution.set(size.width,size.height);
  const present=new Set<THREE.Mesh>();
  root.current.traverse(o=>{if(eligible(o))present.add(o);});
  for(const [o,e] of entries.current){if(!present.has(o)||e.source!==o.geometry){o.remove(e.line);e.geometry.dispose();entries.current.delete(o);}}
  // Bound work and GPU memory for complex sets. Keep already allocated
  // geometry while an articulated prop moves across frames.
  for(const o of present){
   if(entries.current.has(o)||entries.current.size>=180)continue;
   const edges=new THREE.EdgesGeometry(o.geometry,30);
   const vertices=edges.getAttribute("position");
   if(!vertices||vertices.count<2||vertices.count>18000){edges.dispose();continue;}
   const geometry=new LineSegmentsGeometry();
   geometry.setPositions(vertices.array as Float32Array);
   edges.dispose();
   const line=new LineSegments2(geometry,material.current);
   line.userData.orynaxInk=true;line.frustumCulled=false;
   line.renderOrder=1;o.add(line);entries.current.set(o,{line,geometry,source:o.geometry});
  }
 },[enabled,frame,size.width,size.height]);
 useLayoutEffect(()=>()=>{for(const [o,e] of entries.current){o.remove(e.line);e.geometry.dispose();}entries.current.clear();material.current?.dispose();material.current=null;},[]);
 return <group ref={root}>{children}</group>;
};
