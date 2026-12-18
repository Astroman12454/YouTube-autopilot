import * as THREE from "three";

/** La textura de la cara se curva también delante de la barba. Su radio
 * exterior al hablar es 306 mm + el desplazamiento del mentón (hasta 37 mm).
 * Se deja margen en toda la boca y se vuelve gradualmente al pómulo. */
export function shapeLips(g: THREE.BufferGeometry) {
  const { position, uv } = g.attributes;
  const smooth = THREE.MathUtils.smoothstep;
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(uv.getX(i) * 256 - 128), y = (1 - uv.getY(i)) * 256;
    const mask = (1 - smooth(x, 42, 69)) * smooth(y, 135, 153) * (1 - smooth(y, 226, 249));
    if (mask === 0) continue;
    const v = new THREE.Vector3().fromBufferAttribute(position, i);
    v.setLength(v.length() + 0.036 * mask);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export type Mouth = "beard" | "muzzle";
export function lipShape(profile: Mouth, amount: number) {
  const a = THREE.MathUtils.clamp(amount, 0, 1);
  const large = profile === "beard";
  return {
    y: (large ? 188 : 203) + a * 2, width: (large ? 36 : 29) - a * 6,
    height: a <= 0.06 ? 0 : (large ? 5 + a * 27 : 4 + a * 22),
  };
}

/** Apertura de la voz limpia. Las consonantes cerradas y el personaje que
 * escucha no enseñan lengua ni dientes. Los dientes conservan el hueco
 * central o las dos paletas y quedan recortados dentro de los labios. */
export function drawLips(c: CanvasRenderingContext2D, profile: Mouth, amount: number, mood: string) {
  const {y, width, height} = lipShape(profile, amount);
  const smile = mood === "smug" || mood === "happy";
  c.save();
  c.translate(128, y);
  c.lineCap = "round"; c.strokeStyle = "#200f19"; c.lineWidth = 6;
  if (profile === "muzzle") {
    c.beginPath(); c.moveTo(0, 168 - y); c.lineTo(0, -height); c.stroke();
  }
  if (!height) {
    c.beginPath();
    c.moveTo(-width * .84, smile ? -7 : 3);
    c.quadraticCurveTo(0, smile ? 21 : -10, width * .84, smile ? -7 : 3);
    c.stroke();
  } else {
    c.fillStyle = "#431020";
    c.beginPath(); c.ellipse(0, 0, width, height, 0, 0, 2 * Math.PI);
    c.fill(); c.stroke(); c.clip();
    c.fillStyle = "#f36c77";
    c.beginPath();
    c.ellipse(0, height, width * .83, height * .63, -.1, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = "#fff9e6";
    const tooth = profile === "beard" ? 22 : 10, gap = profile === "beard" ? 4 : 1;
    const length = Math.min(profile === "beard" ? 13 : 16, height * .83);
    for (const x of [-tooth-gap, gap]) c.fillRect(x, -height, tooth, length);
  }
  c.restore();
}
