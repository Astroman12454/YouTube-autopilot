// Adapted from ricksclips-style/kit/engine/paint.js (MIT, see LICENSE).
// Deterministic canvas-painted bark and soil; existing Three.js dependency.
import * as THREE from "three";
export const rng=(seed:number)=>{let s=seed>>>0||1;return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};
const hsl=(h:number,s:number,l:number,a=1)=>"hsla("+h+","+s+"%,"+l+"%,"+a+")";
const cv=(w:number,h:number):[HTMLCanvasElement,CanvasRenderingContext2D]=>{const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");if(!g)throw Error("2D canvas unavailable");return [c,g];};
export const tex=(c:HTMLCanvasElement,rx=1,ry=1)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
export function beam(seed=2,base=[30,40,40]){
 const [c,g]=cv(256,512),r=rng(seed);
 g.fillStyle=hsl(base[0],base[1],base[2]);g.fillRect(0,0,256,512);
 for(let k=0;k<40;k++){g.strokeStyle=hsl(base[0]-3,base[1],base[2]-8-r()*10,.45);g.lineWidth=1+r()*3;g.beginPath();const x=r()*256;g.moveTo(x,0);g.bezierCurveTo(x+8,170,x-8,340,x+r()*10-5,512);g.stroke();}
 return c;
}
// ORYNAX original forest litter, following the kit's seeded paint method.
export function woodlandSoil(seed=7){
 const [c,g]=cv(512,512),r=rng(seed);g.fillStyle="#655a3d";g.fillRect(0,0,512,512);
 for(let i=0;i<1400;i++){g.fillStyle=hsl(24+r()*33,22+r()*25,23+r()*28,.65);g.beginPath();g.ellipse(r()*512,r()*512,2+r()*9,1+r()*4,r()*Math.PI,0,Math.PI*2);g.fill();}
 return c;
}
