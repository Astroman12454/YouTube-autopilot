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

// Ports of supplied engine/web/paint.js, MIT (see LICENSE).
export function planks(seed=1){
 const [c,g]=cv(512,512),r=rng(seed),n=8,w=512/n;
 for(let i=0;i<n;i++){
  const L=52+r()*10,H=30+r()*6;
  g.fillStyle=hsl(H,42,L);g.fillRect(i*w,0,w,512);
  for(let k=0;k<14;k++){g.strokeStyle=hsl(H-4,40,L-10-r()*8,.5);g.lineWidth=1+r()*2;g.beginPath();const x=i*w+4+r()*(w-8);g.moveTo(x,0);g.bezierCurveTo(x+r()*6-3,170,x+r()*6-3,340,x+r()*4-2,512);g.stroke();}
  const cut=r()*512;g.fillStyle="rgba(40,24,14,.9)";g.fillRect(i*w,cut,w,2);
  for(const y of [cut-18,cut+18]){g.fillStyle="#2b2620";for(const x of [.3,.7]){g.beginPath();g.arc(i*w+w*x,y,2.6,0,7);g.fill();}}
  g.fillStyle="rgba(30,18,10,.95)";g.fillRect(i*w,0,2,512);
  if(r()<.5){g.fillStyle=hsl(H,40,L-16,.8);g.beginPath();g.ellipse(i*w+w/2,r()*512,5,9,0,0,7);g.fill();}
 }return c;
}
export function stone(seed=4,hue=36,sat=14,lig=66,bw=128,bh=64){
 const [c,g]=cv(512,512),r=rng(seed);g.fillStyle="#4a4238";g.fillRect(0,0,512,512);
 for(let row=0;row<512/bh;row++)for(let col=-1;col<512/bw+1;col++){
  const x=col*bw+(row%2)*bw/2,y=row*bh,L=lig-6+r()*12;
  g.fillStyle=hsl(hue+r()*8-4,sat,L);g.beginPath();g.roundRect(x+1.5,y+1.5,bw-3,bh-3,3);g.fill();
  g.fillStyle=hsl(hue,sat,L+7,.6);g.fillRect(x+6,y+5,bw-14,5);
  g.fillStyle=hsl(hue,sat,L-12,.5);g.fillRect(x+6,y+bh-10,bw-12,5);
  for(let k=0;k<6;k++){g.fillStyle=hsl(hue,sat,L-8-r()*8,.6);g.beginPath();g.ellipse(x+r()*bw,y+r()*bh,2+r()*5,1+r()*3,0,0,7);g.fill();}
 }return c;
}
export const brick=(seed=4)=>stone(seed,12,36,43,128,64);
export function mossy(c0:HTMLCanvasElement,seed=5,amt=1){
 const [c,g]=cv(c0.width,c0.height),r=rng(seed);g.drawImage(c0,0,0);
 for(let i=0;i<500*amt;i++){const y=c.height*(.4+.6*Math.pow(r(),.5));g.fillStyle=hsl(90+r()*30,40,28+r()*16,.85);g.beginPath();g.ellipse(r()*c.width,y,4+r()*10,3+r()*6,0,0,7);g.fill();}
 for(let s=0;s<8*amt;s++){let x=r()*c.width,y=c.height;for(let k=0;k<40;k++){x+=(r()-.5)*18;y-=8+r()*6;g.fillStyle=hsl(100+r()*20,45,30+r()*15);g.beginPath();g.ellipse(x,y,7,5,r()*3,0,7);g.fill();g.strokeStyle="#1d2b14";g.lineWidth=1.5;g.stroke();}}
 return c;
}
export function grass(seed=6){
 const [c,g]=cv(512,512),r=rng(seed);g.fillStyle="#6fa04a";g.fillRect(0,0,512,512);
 for(let i=0;i<90;i++){g.fillStyle=hsl(85+r()*20,42,38+r()*14,.5);g.beginPath();g.ellipse(r()*512,r()*512,20+r()*50,12+r()*30,r()*3,0,7);g.fill();}
 for(let i=0;i<1400;i++){const x=r()*512,y=r()*512;g.strokeStyle=hsl(80+r()*30,45,30+r()*25,.9);g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*4-2,y-5-r()*7);g.stroke();}
 for(let i=0;i<30;i++){g.fillStyle=["#f3e27a","#ffffff","#e8a0c0"][i%3];g.beginPath();g.arc(r()*512,r()*512,2.5,0,7);g.fill();}return c;
}
export function dirt(seed=7){
 const [c,g]=cv(512,512),r=rng(seed);g.fillStyle="#a88a62";g.fillRect(0,0,512,512);
 for(let i=0;i<300;i++){g.fillStyle=hsl(30+r()*10,25,40+r()*25,.6);g.beginPath();g.ellipse(r()*512,r()*512,3+r()*14,2+r()*8,r()*3,0,7);g.fill();}return c;
}
export function plaster(seed=8,hue=40){
 const [c,g]=cv(256,256),r=rng(seed);g.fillStyle=hsl(hue,40,86);g.fillRect(0,0,256,256);
 for(let i=0;i<40;i++){g.fillStyle=hsl(hue,30,76+r()*8,.5);g.beginPath();g.ellipse(r()*256,r()*256,10+r()*30,6+r()*16,0,0,7);g.fill();}
 g.fillStyle=hsl(hue,20,60,.5);g.fillRect(0,236,256,20);return c;
}
export function roof(seed=9){
 const [c,g]=cv(256,256),r=rng(seed);g.fillStyle="#7b2e1c";g.fillRect(0,0,256,256);
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const x=col*32+(row%2)*16,y=row*32;g.fillStyle=hsl(12+r()*8,58,42+r()*10);g.beginPath();g.ellipse(x+16,y+16,14,17,0,0,Math.PI);g.lineTo(x+2,y);g.fill();g.fillStyle="rgba(255,220,180,.25)";g.fillRect(x+6,y+2,5,22);
 }return c;
}
export function marble(seed=10){
 const [c,g]=cv(256,512),r=rng(seed);g.fillStyle="#efe7d6";g.fillRect(0,0,256,512);
 for(let i=0;i<8;i++){g.fillStyle="rgba(160,140,110,.25)";g.fillRect(i*32+2,0,6,512);}
 for(let k=0;k<10;k++){g.strokeStyle="rgba(150,140,130,.35)";g.lineWidth=1.5;g.beginPath();let x=r()*256,y=0;g.moveTo(x,y);while(y<512){x+=r()*30-15;y+=20+r()*30;g.lineTo(x,y);}g.stroke();}return c;
}
export const MATERIALS={planks,beam,stone,brick,grass,dirt,plaster,roof,marble,woodlandSoil};
export type MaterialKind=keyof typeof MATERIALS;
