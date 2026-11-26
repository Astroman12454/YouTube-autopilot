// Original baked vector microtextures. No external images, filters, runtime noise or 8-digit SVG colors.
// Patterns are rendered once with the stage background; material grain never drifts between frames.
function materialDefs(){
 const n=(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);};
 const f=x=>x.toFixed(2),path=(d,c,o,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
 const dots=(count,w,h,seed)=>Array.from({length:count},(_,i)=>`<circle cx="${f(n(i,seed)*w)}" cy="${f(n(i,seed+1)*h)}" r="${f(.12+n(i,seed+2)*.65)}" fill="${i%2?"#a2aaa6":"#11191d"}" fill-opacity="${i%2?".12":".17"}"/>`).join("");
 const pattern=(id,w,h,body)=>`<pattern id="tex-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern>`;
 const wood=Array.from({length:35},(_,i)=>{const x=n(i,4)*75;return path(`M${f(x)} -5 Q${f(x+5*n(i,5))} 20 ${f(x-2)} 37 T${f(x+1)} 80`,i%3?"#151b1c":"#b2a08a",i%3?.17:.13,.35+n(i,6)*.6);}).join("")+path("M18 17Q29 28 18 39Q9 28 18 17M20 22Q26 28 20 34","#191b19",.22,.7);
 const fabric=Array.from({length:16},(_,i)=>path(`M${i*2} 0v32M0 ${i*2}h32`,"#b4c0bb",.085,.38)).join("")+dots(75,32,32,17);
 const metal=Array.from({length:64},(_,i)=>{const y=n(i,20)*48,x=n(i,21)*80;return path(`M${f(x)} ${f(y)}h${f(3+n(i,22)*31)}`,i%2?"#b6c4c4":"#172328",i%2?.10:.12,.28);}).join("");
 const glass=Array.from({length:22},(_,i)=>{const x=n(i,31)*100,y=n(i,32)*120;return path(`M${f(x)} ${f(y)}l-1 ${f(2+n(i,33)*14)}`,"#c3d4d4",.065,.45);}).join("");
 const floor=Array.from({length:42},(_,i)=>{const y=n(i,41)*64,x=n(i,42)*116;return path(`M${f(x)} ${f(y)}q${f(8+n(i,43)*19)} -1 ${f(16+n(i,44)*45)} 0`,i%2?"#989a88":"#0e1519",.13,.4);}).join("");
 return '<defs>'+pattern("plaster",64,64,dots(240,64,64,9)+Array.from({length:8},(_,i)=>`<ellipse cx="${f(n(i,51)*64)}" cy="${f(n(i,52)*64)}" rx="${f(3+n(i,53)*7)}" ry="${f(2+n(i,54)*4)}" fill="#141b20" fill-opacity=".025"/>`).join(""))+pattern("wood",75,75,wood)+pattern("fabric",32,32,fabric)+pattern("steel",80,48,metal)+pattern("glass",100,120,glass)+pattern("floor",116,64,floor)+pattern("ceramic",72,72,dots(42,72,72,57)+path("M2 70V2H70","#c5d2cc",.10,.7))+'</defs>';
}
const textured=new Set(["plaster","wood","fabric","steel","glass","floor","ceramic"]);
function textureFill(color){const m=/^url\(#([a-z]+)\)$/.exec(color);return m&&textured.has(m[1])?"url(#tex-"+m[1]+")":null;}
export {materialDefs,textureFill};
