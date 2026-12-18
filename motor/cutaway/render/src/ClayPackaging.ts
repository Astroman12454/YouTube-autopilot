/** Envases tridimensionales con la impresión en la propia superficie.
 * Un solo material por estante para que mergeStatic lo dibuje de una pasada. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const SIZE = 192;
type Brush = CanvasRenderingContext2D;

function carton(c: Brush, variant: number) {
  // Precinto centrado, asas, flechas de orientación y etiqueta de expedición.
  const ink = ["#9a3721", "#244964", "#217065", "#532845"][variant % 4];
  c.fillStyle = "#ffda8b";
  c.fillRect(81, 0, 30, 42);
  c.fillStyle = "#734222";
  c.fillRect(95, 0, 2, 42);
  c.fillRect(74, 54, 44, 10);
  c.fillStyle = ink;
  c.fillRect(0, 131, SIZE, 30);
  for (const x of [25, 50]) {
    c.fillRect(x + 6, 90, 8, 24);
    c.beginPath();
    c.moveTo(x, 94); c.lineTo(x + 10, 78); c.lineTo(x + 20, 94);
    c.fill();
  }
  c.fillRect(23, 116, 50, 5);
  c.fillStyle = "#fffae8";
  c.fillRect(106, 84, 66, 60);
  c.fillStyle = "#322b30";
  c.fillRect(114, 91, 39, 5);
  c.fillRect(114, 101, 28, 4);
  for (let i = 0; i < 10; i++) c.fillRect(114 + i * 5, 116, i % 3 === 1 ? 4 : 2, 20);
}

function label(c: Brush, variant: number, bottle: boolean) {
  // Los motivos no dependen de fuentes web ni de marcas reales.
  const ink = ["#402660", "#8d282e", "#17375a", "#16454a"][variant % 4];
  c.fillStyle = ink;
  c.fillRect(0, 0, SIZE, bottle ? 21 : 14);
  c.fillRect(0, 138, SIZE, 24);
  c.fillStyle = "#fffbde";
  c.fillRect(0, 142, SIZE, 4);
  c.fillRect(0, 153, SIZE, 3);
  c.save();
  c.translate(96, bottle ? 106 : 82);
  // El dibujo de la botella ocupa solo el arco frontal, no toda su circunferencia.
  c.scale(bottle ? 0.29 : 1, bottle ? 0.7 : 1);
  c.fillStyle = ink;
  c.beginPath(); c.ellipse(0, 0, 68, 47, -0.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff4cb";
  c.beginPath(); c.ellipse(0, -4, 56, 38, -0.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(4, -33); c.lineTo(-26, 3); c.lineTo(-4, 3); c.lineTo(-17, 26);
  c.lineTo(27, -11); c.lineTo(4, -11); c.lineTo(20, -33);
  c.fill();
  c.restore();
}

function flask() {
  // Perfil continuo desde la base hasta el tapón. Sin piezas superpuestas.
  const profile = [[0, 0], [.42, 0], [.5, .04], [.5, .66], [.47, .72],
    [.22, .82], [.20, .84], [.20, .89], [.26, .89], [.26, .98], [.23, 1], [0, 1]];
  const geometry = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 16, Math.PI);
  const { uv, position } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i));
  return geometry.translate(0, -0.5, 0);
}

export function packaging(colors: number[], freight: boolean) {
  // Por color se reserva una columna, con una fila para cada superficie.
  const rows = freight ? 2 : 3;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE * colors.length;
  canvas.height = SIZE * rows;
  const c = canvas.getContext("2d")!;
  colors.forEach((color, i) => {
    c.save();
    c.translate(i * SIZE, 0);
    c.fillStyle = "#" + color.toString(16).padStart(6, "0");
    c.fillRect(0, 0, SIZE, canvas.height);
    if (freight) {
      carton(c, i);
      c.fillStyle = "#ffda8b";
      c.fillRect(81, SIZE, 30, SIZE);
      c.fillStyle = "#734222";
      c.fillRect(95, SIZE, 2, SIZE);
    } else {
      label(c, i, false);
      c.translate(0, 2 * SIZE);
      label(c, i, true);
    }
    c.restore();
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({map, roughness: freight ? 0.82 : 0.52});
  const shapes = new Map<number, THREE.BufferGeometry>();
  return (parent: THREE.Object3D, sku: number, x: number, base: number, z: number,
          w: number, h: number, d: number, bottle = false) => {
    const col = sku % colors.length, key = col * 2 + Number(bottle);
    let geo = shapes.get(key);
    if (!geo) {
      geo = bottle ? flask() : new RoundedBoxGeometry(1, 1, 1, 2, freight ? 0.045 : 0.08);
      const { uv } = geo.attributes;
      for (let i = 0; i < uv.count; i++) {
        const face = Math.floor(6 * i / uv.count);
        const row = bottle ? 2 : (face === 2 || face === 3) ? 1 : 0;
        // Margen de seguridad para que los mipmaps no mezclen etiquetas vecinas.
        uv.setXY(i, (col + 0.04 + 0.92 * uv.getX(i)) / colors.length,
          1 - (row + 0.04 + 0.92 * (1 - uv.getY(i))) / rows);
      }
      shapes.set(key, geo);
    }
    const pack = new THREE.Mesh(geo, material);
    pack.castShadow = pack.receiveShadow = true;
    pack.scale.set(w, h, d);
    pack.position.set(x, base + h / 2, z);
    if (z < 0) pack.rotation.y = Math.PI;
    parent.add(pack);
  };
}
