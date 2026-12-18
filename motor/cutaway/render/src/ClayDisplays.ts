/** Expositores del kit. Las posiciones se calculan en metros en el espacio del
 * mueble. Las copias comparten geometría y material incluso en pilas grandes. */
import * as THREE from "three";

export const radius = .11;
type Piece = { x: number; y: number; z: number; flavor: number };

export function pyramid(levels: number) {
  if (!Number.isInteger(levels) || levels < 1 || levels > 5)
    throw new Error("La torre no cabe en la bandeja de 1,3 m");
  const parts: Piece[] = [];
  let y = .75 + radius;
  for (let n = levels; n > 0; n--) {
    const rows = Math.min(3, n);
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
      parts.push({x: (2*i-n+1)*radius, y, z: (2*j-rows+1)*radius, flavor: (i+j+n)%3});
    }
    // El siguiente piso apoya cada bola en dos o cuatro de la fila anterior.
    if (n > 1) y += Math.sqrt(n > 3 ? 3 : 2) * radius;
  }
  return {parts, top: y + radius};
}

function print(width: number, height: number, paint: (c: CanvasRenderingContext2D)=>void) {
  const cv = document.createElement("canvas");
  cv.width = width; cv.height = height;
  paint(cv.getContext("2d")!);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function buffet(color: number) {
  const map = print(384, 224, c => {
    c.fillStyle = "#" + color.toString(16).padStart(6,"0");
    c.fillRect(0,0,384,224);
    // Filete esmaltado y emblema de plato caliente sin rótulos ni logotipos reales.
    c.fillStyle = "#ffca62";
    for (const y of [26, 193]) c.fillRect(0,y,384,6);
    c.fillStyle = "#fff1bd";
    c.beginPath(); c.arc(192,112,68,0,Math.PI*2); c.fill();
    c.fillStyle = "#90252d";
    c.beginPath(); c.arc(192,119,44,0,Math.PI); c.fill();
    c.fillRect(141,112,102,7);
    c.strokeStyle = "#90252d"; c.lineCap = "round"; c.lineWidth = 7;
    for (const x of [169,192,215]) {
      c.beginPath(); c.moveTo(x,96); c.bezierCurveTo(x-15,80,x+16,83,x,67); c.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({map, roughness: .43});
}

function repeat(geo: THREE.BufferGeometry, mat: THREE.Material, pieces: Piece[], shades: number[]) {
  const batch = new THREE.InstancedMesh(geo, mat, pieces.length);
  const m = new THREE.Matrix4(), tint = new THREE.Color();
  pieces.forEach(({x,y,z,flavor},i) => {
    batch.setMatrixAt(i, m.makeRotationY(i * 2.4).setPosition(x,y,z));
    batch.setColorAt(i, tint.setHex(shades[flavor]));
  });
  batch.castShadow = batch.receiveShadow = true;
  batch.computeBoundingBox(); batch.computeBoundingSphere();
  return batch;
}

export function servings(pieces: Piece[]) {
  const map = print(256,128,c => {
    c.fillStyle = "#e68444"; c.fillRect(0,0,256,128);
    // Moteado fijo, sin ruido temporal al mover la cámara.
    for(let i=0;i<200;i++){
      c.fillStyle = ["#a13e25","#ffac55","#c85628","#964022","#f3a043"][i%5];
      c.beginPath();
      c.ellipse(128+126*Math.sin(i*113),64+63*Math.cos(i*13.7),3+i%6,2+i%4,i,0,2*Math.PI);
      c.fill();
    }
  });
  return repeat(new THREE.SphereGeometry(radius, 24, 16), new THREE.MeshStandardMaterial({map, roughness:.49}),
    pieces, [0xffd69a,0xffefcb,0xe6b184]);
}

/** Sección cerrada. La banda se imprime sobre la propia superficie, sin
 * cilindros concéntricos superpuestos. El hueco central deja ver el cartón. */
export function rolls(cols: number, rows: number) {
  const profile = [[.055,0],[.202,0],[.215,.013],[.215,.387],[.202,.4],[.055,.4],[.055,0]];
  const geo = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24);
  const {uv} = geo.attributes;
  const heights = [.001,.06,.10,.69,.73,.80,.99];
  for(let i=0;i<uv.count;i++) uv.setY(i, heights[i%heights.length]);
  const map = print(512,256,c=>{
    c.fillStyle="#fffef2"; c.fillRect(0,0,512,256);
    c.fillStyle="#916543"; c.fillRect(0,0,512,51);
    c.fillStyle="#358cd6"; c.fillRect(0,118,512,48);
    c.fillStyle="#1d5baa"; c.fillRect(0,158,512,8);
    for(let x=0;x<512;x+=64){
      c.fillStyle="#f2fcff";
      c.beginPath(); c.arc(x+32,138,14,0,Math.PI*2); c.fill();
      c.fillStyle="#48a6cc";
      c.beginPath(); c.moveTo(x+32,128); c.lineTo(x+39,143); c.lineTo(x+25,143); c.fill();
      c.fillStyle="#d8e6e7";
      for(let y=87;y<215;y+=12) if(y<115 || y>168) c.fillRect(x+4,y,2,7);
    }
  });
  const pieces: Piece[] = [];
  for(let i=0;i<cols;i++) for(let j=0;j<rows;j++)
    pieces.push({x:(i-(cols-1)/2)*.46, y:j*.4, z:0, flavor:(i+j)%2});
  return repeat(geo,new THREE.MeshStandardMaterial({map,roughness:.89}),pieces,[0xffffff,0xeff4ff]);
}
