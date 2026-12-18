/** Acabados para escenarios construidos a mano. Texturas del propio objeto y
 * piezas en metros. Se generan una vez al construir el decorado. */
import * as THREE from "three";

export function brickFinish(ctx: CanvasRenderingContext2D) {
  // Juntas finas. La pared queda por detrás de los textos incluso en móvil.
  const row = 16;
  const colors = ["#ae5d45", "#a14f39", "#ac5642", "#995039", "#b5634c"];
  ctx.fillStyle = "#713b33";
  ctx.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
    const x = i * 32 + (j % 2 ? 16 : 0), y = j * row;
    ctx.fillStyle = colors[((i + 4) % 4 + j * 3) % colors.length];
    ctx.fillRect(x, y, 31, 15);
    ctx.fillStyle = "rgba(255,209,146,.34)";
    ctx.fillRect(x, y, 31, 1);
  }
}

/** Cuadro del salón. Diseño propio sobre el lienzo enmarcado, el sol ya está modelado en 3D. */
export function sunsetPrint() {
  const cv = document.createElement("canvas");
  cv.width = 420; cv.height = 300;
  const c = cv.getContext("2d")!;
  for (const [y, color] of [[0,"#ec6e50"],[68,"#ff9953"],[137,"#ffbd67"],[192,"#4f99aa"]] as const) {
    c.fillStyle = color;
    c.fillRect(0, y, 420, 300-y);
  }
  for (let row = 0; row < 2; row++) {
    c.fillStyle = row ? "#364470" : "#965478";
    c.beginPath(); c.moveTo(0, 202);
    for (let i = 0; i <= 8; i++) {
      const y = 176 - Math.abs(4-i) * 13 + 36 * row + Math.sin(i*3.5+row) * 25;
      c.lineTo(i*53, y);
    }
    c.lineTo(420, 210); c.lineTo(0, 210); c.fill();
  }
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? "#ffc567" : "#ff965d";
    c.fillRect(215+i*4, 213+i*10, 78-7*i, 5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map: tex});
}

/** Dos medias superficies de revolución que comparten los bordes, con glaseado
 * arriba y masa abajo. La base queda exactamente a la altura de la bandeja. */
export function pastryParts(radius = 0.091, tube = 0.048) {
  const half = (from: number) => new THREE.LatheGeometry(
    Array.from({length: 9}, (_, i) => {
      const a = from + Math.PI * i / 8;
      return new THREE.Vector2(radius + tube * Math.cos(a), tube * Math.sin(a));
    }), 24);
  return {dough: half(Math.PI), icing: half(0), center: tube};
}
